/* Zeef - answers the questions of pages and popup, and handles the menu and the events of the browser.
 * Which files load before this one is decided in scripts/files.mjs. */

/* ---------- questions from the tabs and the popup ---------- */

let looking = Promise.resolve(); // the queue of pictures
let searching = Promise.resolve(); // the same for the patterns in pictures
const handlers = {
  /** Which of these channels should be hidden, and why? */
  async check({ keys }) {
    const s = await getSets(),
      out = {};
    for (const k of keys) {
      if (s.allow.has(k)) continue; // your own "always allow" wins over everything
      if (s.mine.has(k)) out[k] = 'whyMine';
      else if (s.all.has(k)) out[k] = 'whyChannel';
      else if (s.artists.has(k)) out[k] = 'whyArtist';
      else if (Z.soundsAI(s.heard[k])) out[k] = 'whyVoice';
    }
    return out;
  },
  /** No need to listen to channels you allowed, or that sounded human three times and never like AI. */
  async trusted({ channel }) {
    const s = await getSets(),
      h = s.heard[channel];
    return s.allow.has(channel) || (!!h && h.human.length >= 3 && !h.ai.length);
  },
  async heard({ channel, video, ai }) {
    const { heard } = await Z.read('heard');
    await api.storage.local.set({ heard: Z.addHeard(heard, channel, video, ai) });
    return true;
  },
  async hear({ audio }) {
    if (!Z.HAS_VOICE) throw new Error('This edition has no voice check.');
    if (Z.hear) return Z.hear(Z.unpackAudio(audio)); // Firefox
    await openEngine();
    return chrome.runtime.sendMessage({ type: 'engine', audio }); // Edge
  },
  /** Was this text probably written by AI? The answer is 'ai', 'unsure', 'short' or 'language'. Never used to hide anything. */
  async guess({ text }) {
    const { language, pieces, why } = Z.textPieces(text);
    if (why) return { answer: why };
    let r;
    if (Z.scoreText)
      r = await Z.scoreText(pieces); // Firefox
    else {
      await openEngine();
      r = await chrome.runtime.sendMessage({ type: 'engine-text', pieces }); // Edge
    }
    if (!r?.scores) throw new Error(r?.error || 'no answer');
    return { answer: Z.soundsWritten(r.scores, language) ? 'ai' : 'unsure' };
  },
  /** A picture from a feed. One at a time, and never without the permission you gave in the settings. */
  look({ url }) {
    const job = looking.then(async () =>
      !(await Z.read('offline')).offline && (await api.permissions.contains({ origins: [new URL(url).origin + '/*'] })) ? look(url) : null
    );
    looking = job.catch(() => {});
    return job;
  },
  /** Does this picture from a feed have a pattern of Google or OpenAI? Never used to hide anything. */
  pattern({ url }) {
    const job = searching.then(async () => {
      if ((await Z.read('offline')).offline || !(await api.permissions.contains({ origins: [new URL(url).origin + '/*'] }))) return null;
      if (Z.findPattern) return Z.findPattern(url); // Firefox
      await openEngine();
      return chrome.runtime.sendMessage({ type: 'engine-pattern', url }); // Edge
    });
    searching = job.catch(() => {});
    return job;
  },
  /** Remembers a post: its text, and its pictures when Zeef is allowed to download them. */
  async remember({ text, words, urls }) {
    const { knownTexts } = await Z.read('knownTexts');
    if (text && Z.findText(text, Z.packTexts(knownTexts)) !== 'same') {
      await api.storage.local.set({ knownTexts: [...knownTexts, text] });
      if (words) await saveName(text, words);
    }
    let pictures = 0;
    for (const url of urls.slice(0, 10)) {
      if (!(await api.permissions.contains({ origins: [new URL(url).origin + '/*'] }))) continue;
      if (['new', 'known'].includes(await rememberImage(url))) pictures++;
    }
    return { text: !!text, pictures };
  },
  /** A video that YouTube labels as AI. The newest few thousand are enough. */
  async aiVideo({ id, title }) {
    const { aiVideos } = await Z.read('aiVideos');
    if (!/^[\w-]{11}$/.test(id) || aiVideos.includes(id)) return false;
    await api.storage.local.set({ aiVideos: [...aiVideos, id].slice(-3000) });
    if (title) await saveName(`video:${id}`, title);
    return true;
  },
  /** A YouTube video that you marked as AI. */
  async video({ id, title }) {
    const { videos } = await Z.read('videos');
    if (!/^[\w-]{11}$/.test(id)) return false;
    if (!videos.includes(id)) await api.storage.local.set({ videos: [...videos, id] });
    if (title) await saveName(`video:${id}`, title);
    return true;
  },
  async unvideo({ id }) {
    const { videos } = await Z.read('videos');
    await api.storage.local.set({ videos: videos.filter(v => v !== id) });
    await forgetName(`video:${id}`);
    return true;
  },
  tally: ({ items }) => tally(items),
  async notAiVideo({ id }) {
    const { aiVideos } = await Z.read('aiVideos');
    await api.storage.local.set({ aiVideos: aiVideos.filter(v => v !== id) });
    await forgetName(`video:${id}`);
    return true;
  },
  async unaccount({ key }) {
    const { accounts } = await Z.read('accounts');
    await api.storage.local.set({ accounts: accounts.filter(a => a !== key) });
    return true;
  },
  /** An account on another site than YouTube. */
  async account({ key }) {
    const { accounts } = await Z.read('accounts');
    if (!/^[a-z]+:\/./.test(key)) return false;
    if (!accounts.includes(key)) await api.storage.local.set({ accounts: [...accounts, key] });
    return true;
  },
  /** One picture, from the SynthID page. Returns what rememberImage says. */
  rememberPicture: ({ url }) => rememberImage(url),
  block: ({ key, name }) => put(key, 'blocked', name),
  allow: ({ key, name }) => put(key, 'allowed', name),
  refresh,
  refreshRules,
  /** Nothing found on a page that should have posts: a mark on the button, also after the message is closed. */
  async broken(_msg, sender) {
    if (sender.tab) await api.action.setBadgeText({ tabId: sender.tab.id, text: '!' }).catch(() => {});
    // Perhaps the repair is already there. Only the rules: new lists would close the message on the page.
    if (!(await Z.read('offline')).offline) refreshRules();
    return true;
  },
  async count({ count }, sender) {
    if (sender.tab) await api.action.setBadgeText({ tabId: sender.tab.id, text: count ? String(count) : '' }).catch(() => {});
    return true;
  }
};

/** What Zeef saves without being asked. In a private window it doesn't. What somebody hides or marks there is still saved. */
const BY_ITSELF = ['tally', 'aiVideo', 'heard'];

function onMessage(msg, sender, reply) {
  if (!Object.hasOwn(handlers, msg.type)) return; // not for us
  if (sender.tab?.incognito && BY_ITSELF.includes(msg.type)) return; // nothing about a private window is saved
  const run = async () => handlers[msg.type](msg, sender);
  const changes = [
    'heard',
    'block',
    'allow',
    'account',
    'unaccount',
    'remember',
    'rememberPicture',
    'aiVideo',
    'notAiVideo',
    'video',
    'unvideo',
    'tally'
  ].includes(msg.type);
  const job = changes ? (saving = saving.then(run, run)) : run();
  job.then(reply, e => {
    console.warn(`Zeef: “${msg.type}” failed.`, e);
    reply(msg.type === 'hear' ? { error: String(e?.message || e) } : null);
  });
  return true; // the answer comes later
}
api.runtime.onMessage.addListener(onMessage);

/* ---------- checking every page (off by default) ---------- */

async function syncEveryPage() {
  const { everyPage } = await Z.read('everyPage');
  const id = 'every-page',
    has = (await api.scripting.getRegisteredContentScripts({ ids: [id] })).length > 0;
  if (everyPage && !has)
    await api.scripting.registerContentScripts([
      {
        id,
        matches: ['*://*/*'],
        js: Z.EVERY_PAGE,
        css: ['page/content.css'],
        runAt: 'document_idle'
      }
    ]);
  if (!everyPage && has) await api.scripting.unregisterContentScripts({ ids: [id] });
}

/* ---------- experimental: SynthID (off by default) ---------- */

/** Shows or hides the menu item. Firefox on Android has no such menu. */
async function syncSynthid() {
  const { synthid } = await Z.read('synthid');
  await api.contextMenus?.update('synthid', { visible: synthid });
}

/** Opens Zeef's page that guides somebody through a check at Google. Zeef never sends the picture itself: that is
 *  what Google's terms ask, and it keeps the choice with the person. */
async function openSynthid(url, page = '') {
  // Needed to show and save the picture. Must be the first step, because browsers only allow the question after a click.
  // Without the permission the page still opens, and explains how to save the picture by hand.
  if (/^https?:/.test(url)) await api.permissions.request({ origins: ['*://*/*'] }).catch(() => false);
  await api.tabs.create({ url: `${api.runtime.getURL('ui/synthid.html')}#${encodeURIComponent(url)}&${encodeURIComponent(page)}` });
}

/* ---------- the right-click menu: add to your database ---------- */

/** Adds the post, video or selected text under the mouse, and says on the page whether that worked. */
async function markFromMenu({ menuItemId: what, selectionText = '' }, tabId) {
  // On a website that Zeef knows, the page finds the whole post. A few selected words of it would never be recognised.
  let done = await api.tabs.sendMessage(tabId, { type: 'mark', what }).catch(() => 'none');
  if (what === 'text' && done !== 'done') {
    const print = Z.textPrint(selectionText);
    done = print ? 'done' : 'short';
    const add = () => handlers.remember({ text: print, words: selectionText.slice(0, 200), urls: [] });
    if (print) await (saving = saving.then(add, add));
  }
  const says = {
    video: { done: 'videoAdded', short: 'videoNone', none: 'videoNone' },
    post: { done: 'doneCopies', short: 'failCopies', none: 'postNone' },
    text: { done: 'textAdded', short: 'textShort' }
  }[what][done];
  if (says) await api.scripting.executeScript({ target: { tabId }, func: showAnswer, args: [Z.t(says)] }).catch(() => {});
}

/* ---------- browser events ---------- */

/** Downloads the lists and the site rules, unless somebody doesn't want Zeef to use the internet by itself. */
async function update() {
  if ((await Z.read('offline')).offline) return;
  await Promise.all([refresh(), refreshRules()]);
}

api.storage.onChanged.addListener(c => {
  if (c.blocked || c.allowed || c.heard || c.community || c.artists || c.listText || c.listArtists) sets = null;
  if ([c.community, c.artists, c.autoRules].some(x => x?.newValue === true) || c.offline?.newValue === false || c.filterLists) update();
  if (c.knownImages) known = null;
  if (c.synthid) syncSynthid().catch(e => console.warn('Zeef: the menu could not be changed.', e));
  if (c.everyPage) syncEveryPage().catch(e => console.warn('Zeef: checking every page could not be changed.', e));
});

api.runtime.onInstalled.addListener(({ reason, previousVersion }) => {
  // Firefox on Android has no right-click menu. There the popup does the same job.
  api.contextMenus?.removeAll(() => {
    api.contextMenus.create({
      id: 'block',
      title: Z.t('menuChannel'),
      contexts: ['link', 'image', 'page', 'video'],
      documentUrlPatterns: ['*://*.youtube.com/*']
    });
    api.contextMenus.create({
      id: 'video',
      title: Z.t('menuVideo'),
      contexts: ['link', 'image', 'page', 'video'],
      documentUrlPatterns: ['*://www.youtube.com/*', '*://m.youtube.com/*']
    });
    api.contextMenus.create({
      id: 'post',
      title: Z.t('menuPost'),
      contexts: ['link', 'image', 'page', 'video'],
      documentUrlPatterns: Z.SITES.filter(s => s.kind === 'social').flatMap(s => s.hosts.map(h => `*://*.${h}/*`))
    });
    api.contextMenus.create({ id: 'text', title: Z.t('menuText'), contexts: ['selection'] });
    api.contextMenus.create({
      id: 'account',
      title: Z.t('menuAccount'),
      contexts: ['link', 'image', 'page', 'video', 'selection'],
      documentUrlPatterns: Z.SITES.filter(s => s.account).flatMap(s => s.hosts.map(h => `*://*.${h}/*`))
    });
    api.contextMenus.create({ id: 'image', title: Z.t('menuPicture'), contexts: ['image'] });
    api.contextMenus.create({ id: 'remember', title: Z.t('menuRemember'), contexts: ['image'] });
    api.contextMenus.create({ id: 'synthid', title: Z.t('menuSynthid'), contexts: ['image'], visible: false });
    syncSynthid();
  });
  daily();
  api.action.setBadgeBackgroundColor({ color: '#1b4f9c' });
  update();
  syncEveryPage().catch(e => console.warn('Zeef:', e)); // an update removes registered scripts
  // Until 0.17 the slider also switched the title check on. Nobody chose it, so it goes off once.
  if (reason === 'update' && previousVersion && previousVersion.localeCompare('0.17', 'en', { numeric: true }) < 0)
    api.storage.local.set({ titles: false }).catch(e => console.warn('Zeef:', e));
  if (reason === 'install') api.tabs.create({ url: api.runtime.getURL('ui/options.html#welcome') });
});
const daily = () => api.alarms.create('refresh', { periodInMinutes: 24 * 60 });
api.alarms.onAlarm.addListener(a => {
  if (['refresh', 'retry'].includes(a.name)) update();
});
// Browsers may lose an alarm when they close. A computer that was off for days also gets a new list right away.
api.runtime.onStartup.addListener(async () => {
  if (!(await api.alarms.get('refresh'))) daily();
  const { listInfo } = await api.storage.local.get('listInfo');
  if (!(Date.now() - listInfo?.at < 2 * 24 * 3600 * 1000)) update();
});
api.contextMenus?.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'synthid') return openSynthid(info.srcUrl, info.pageUrl);
  if (['image', 'remember'].includes(info.menuItemId)) return checkImage(info.srcUrl, tab.id, info.menuItemId === 'remember', info.pageUrl);
  if (['video', 'post', 'text'].includes(info.menuItemId)) return markFromMenu(info, tab.id);
  const key = await api.tabs.sendMessage(tab.id, { type: 'clicked' }).catch(() => '');
  const done = key && (await (info.menuItemId === 'account' ? handlers.account({ key }) : put(key, 'blocked')).catch(() => false));
  if (!done) await api.action.setBadgeText({ tabId: tab.id, text: '?' }).catch(() => {}); // no channel under the mouse, or not saved
});
