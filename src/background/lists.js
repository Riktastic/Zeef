/* Zeef - your own lists, the lists of others and the site rules. Runs in the background.
 *
 * The browser stops the background when it is idle and starts it again on demand,
 * so everything that must survive lives in storage and not in variables. */
const Z = globalThis.Zeef,
  api = globalThis.browser ?? globalThis.chrome;

/* The lists that each user downloads. They are not part of this project.
   setting: the switch that turns it on. saved: its name in storage. least: a shorter list must be a mistake. */
const LISTS = {
  // AiSList by Override92 and contributors, CC BY-NC 4.0. https://github.com/Override92/AiSList
  channels: {
    setting: 'community',
    saved: 'listText',
    least: 100,
    read: Z.parseList,
    urls: ['aislist_blocklist.txt', 'aislist_blocklist_channelids.txt'].map(
      f => `https://raw.githubusercontent.com/Override92/AiSList/HEAD/AiSList/${f}`
    )
  },
  // loved.music, checked by hand, CC BY 4.0. https://github.com/gounetmusic/loved-music-ai-artists
  artists: {
    setting: 'artists',
    saved: 'listArtists',
    least: 500,
    read: Z.parseArtists,
    names: Z.artistNames,
    urls: ['https://raw.githubusercontent.com/gounetmusic/loved-music-ai-artists/HEAD/ai-artists.csv']
  }
};

let sets = null; // the lists in a form that is fast to search
async function getSets() {
  if (sets) return sets;
  const s = {
    ...(await Z.read('blocked', 'allowed', 'heard', 'community', 'artists')),
    ...(await api.storage.local.get(['listText', 'listArtists']))
  };
  const keys = list => new Set(list.map(Z.listKey).filter(Boolean)),
    lines = text => (typeof text === 'string' ? text.split('\n') : []);
  return (sets = {
    mine: keys(s.blocked),
    allow: keys(s.allowed),
    heard: s.heard,
    all: new Set(s.community ? lines(s.listText) : []),
    artists: new Set(s.artists ? [...Z.knownArtists, ...lines(s.listArtists)] : [])
  });
}

/** Downloads the lists that are switched on. Keeps the old one when anything looks wrong, and then tries again in half an
 *  hour. One list that fails doesn't hold up the other. */
async function refresh() {
  const cfg = await Z.read(...Object.values(LISTS).map(l => l.setting));
  const wanted = Object.entries(LISTS).filter(([, l]) => cfg[l.setting]);
  const { filterLists } = await Z.read('filterLists');
  if (!wanted.length && !filterLists.length) return { ok: false, error: 'The lists are turned off.' };
  const { listInfo: old } = await api.storage.local.get('listInfo'),
    listInfo = { ...old };
  let error = '';
  for (const [name, list] of wanted)
    try {
      const all = new Set();
      let names = null;
      for (const url of list.urls) {
        const r = await Z.download(url, 60, { cache: 'no-cache' });
        const text = await r.text();
        for (const k of list.read(text)) all.add(k);
        if (list.names) names = list.names(text);
      }
      if (all.size < list.least) throw new Error('The new list looks empty, so the old one was kept.');
      await api.storage.local.set({ [list.saved]: [...all].join('\n'), ...(names && { artistNames: names }) });
      Object.assign(listInfo, { [name]: all.size, at: Date.now() });
    } catch (e) {
      console.warn(`Zeef: the list of ${name} was not updated.`, e);
      error = String(e.message || e);
    }
  // Extra filter lists. What a list gave before stays when it can't be downloaded; a list that was removed goes.
  const { filters: before = {} } = await api.storage.local.get('filters'),
    filters = {};
  for (const url of filterLists)
    try {
      const text = await (await Z.download(url, 60, { cache: 'no-cache' })).text();
      if (text.length > 5e6 || !text.includes('##')) throw new Error('This is not a filter list.');
      filters[url] = Z.parseFilters(text);
      listInfo.at = Date.now();
    } catch (e) {
      console.warn('Zeef: an extra filter list was not updated.', e);
      error = String(e.message || e);
      if (before[url]) filters[url] = before[url];
    }
  try {
    await api.storage.local.set({ filters, listInfo, listFailed: error ? Date.now() : 0 }); // shown in the settings
  } catch (e) {
    error = String(e.message || e);
  }
  if (error) api.alarms.create('retry', { delayInMinutes: 30 });
  else await api.alarms.clear('retry');
  return error ? { ok: false, error } : { ok: true, ...listInfo };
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

/** Saves something readable for the database. The newest few thousand are enough. */
async function saveName(key, name) {
  const { names } = await Z.read('names');
  delete names[key]; // so that it becomes the newest
  names[key] = String(name).replace(/\s+/g, ' ').trim().slice(0, 100);
  await api.storage.local.set({ names: Object.fromEntries(Object.entries(names).slice(-6000)) });
}
async function forgetName(key) {
  const { names } = await Z.read('names');
  if (!(key in names)) return;
  delete names[key];
  await api.storage.local.set({ names });
}

/** Puts a channel on one personal list and takes it off the other. */
async function put(input, to, name = '') {
  const key = Z.listKey(input);
  if (!key) return false;
  const s = await Z.read('blocked', 'allowed');
  const from = to === 'blocked' ? 'allowed' : 'blocked';
  const without = list => list.filter(x => Z.listKey(x) !== key);
  await api.storage.local.set({ [to]: [...without(s[to]), key], [from]: without(s[from]) });
  if (name && name !== key) await saveName(key, name);
  return true;
}

// One change at a time, so two tabs can't overwrite each other's change.
// eslint-disable-next-line prefer-const -- background.js and pictures.js put new work in it
let saving = Promise.resolve();
