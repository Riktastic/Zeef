/* Zeef - your own lists, the community list and the site rules. Runs in the background.
 *
 * The browser stops the background when it is idle and starts it again on demand,
 * so everything that must survive lives in storage and not in variables. */
const Z = globalThis.Zeef,
  api = globalThis.browser ?? globalThis.chrome;

/* The community list: AiSList by Override92 and contributors, CC BY-NC 4.0.
   It is downloaded by each user and is not part of this project. https://github.com/Override92/AiSList */
const LISTS = ['aislist_blocklist.txt', 'aislist_blocklist_channelids.txt'].map(
  f => `https://raw.githubusercontent.com/Override92/AiSList/HEAD/AiSList/${f}`
);

let sets = null; // the lists in a form that is fast to search
async function getSets() {
  if (sets) return sets;
  const s = { ...(await Z.read('blocked', 'allowed', 'heard', 'community')), ...(await api.storage.local.get('listText')) };
  const keys = list => new Set(list.map(Z.channelKey).filter(Boolean));
  return (sets = {
    mine: keys(s.blocked),
    allow: keys(s.allowed),
    heard: s.heard,
    all: s.community && typeof s.listText === 'string' ? new Set(s.listText.split('\n')) : new Set()
  });
}

/** Downloads the community list. Keeps the old one when anything looks wrong, and then tries again in half an hour. */
async function refresh() {
  const { community } = await Z.read('community');
  if (!community) return { ok: false, error: 'The community list is turned off.' };
  try {
    const all = new Set();
    for (const url of LISTS) {
      const r = await Z.download(url, 60, { cache: 'no-cache' });
      for (const k of Z.parseList(await r.text())) all.add(k);
    }
    if (all.size < 100) throw new Error('The new list looks empty, so the old one was kept.');
    const listInfo = { count: all.size, at: Date.now() };
    await api.storage.local.set({ listText: [...all].join('\n'), listInfo, listFailed: 0 });
    await api.alarms.clear('retry');
    return { ok: true, ...listInfo };
  } catch (e) {
    console.warn('Zeef: the channel list was not updated.', e);
    api.alarms.create('retry', { delayInMinutes: 30 });
    await api.storage.local.set({ listFailed: Date.now() }).catch(() => {}); // shown in the settings
    return { ok: false, error: String(e.message || e) };
  }
}

/** Downloads newer site rules. The file is checked piece by piece, see rules.js. */
async function refreshRules() {
  const { autoRules } = await Z.read('autoRules'),
    { rules } = await api.storage.local.get('rules');
  if (!Z.RULES_URL) return { ok: false, error: 'This copy of Zeef has no address for updates yet.' };
  if (!autoRules) return { ok: false, error: 'Automatic updates are turned off.' };
  try {
    const text = await (await Z.download(Z.RULES_URL, 30, { cache: 'no-cache' })).text();
    if (text.length > 300000) throw new Error('The file is too large.');
    const fresh = Z.checkRules(JSON.parse(text));
    if (fresh.version > Math.max(Z.RULES_VERSION, rules?.version || 0)) await api.storage.local.set({ rules: fresh });
    await api.storage.local.set({ rulesAt: Date.now() });
    return { ok: true };
  } catch (e) {
    console.warn('Zeef: the site rules were not updated.', e);
    return { ok: false, error: String(e.message || e) };
  }
}

/** Puts a channel on one personal list and takes it off the other. */
async function put(input, to) {
  const key = Z.channelKey(input);
  if (!key) return false;
  const s = await Z.read('blocked', 'allowed');
  const from = to === 'blocked' ? 'allowed' : 'blocked';
  const without = list => list.filter(x => Z.channelKey(x) !== key);
  await api.storage.local.set({ [to]: [...without(s[to]), key], [from]: without(s[from]) });
  return true;
}

// One change at a time, so two tabs can't overwrite each other's change.
// eslint-disable-next-line prefer-const -- background.js and pictures.js put new work in it
let saving = Promise.resolve();
