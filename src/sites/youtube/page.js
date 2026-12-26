/* Zeef - what only YouTube needs: channels, videos with an AI label or an AI title, and the video that is open.
 * What an adapter can do is described in ../../page/content.js. */
(function () {
  const Z = globalThis.Zeef;
  let aiVideos = new Set(); // videos that YouTube labelled as AI
  let myVideos = new Set(); // videos you marked as AI
  let allowed = new Set(); // channels you always want to see
  let labelSeen = { id: '', at: 0 }; // see rememberLabel
  let inLists = new Map(); // item in a list -> its channels, for the scan that is running
  const verdicts = new Map(); // channel -> why it is hidden, or '' when it is fine

  /* ---------- channels ---------- */

  const CHANNEL_LINKS = 'a[href^="/@"], a[href^="/channel/UC"], a[href*="youtube.com/@"], a[href*="youtube.com/channel/UC"]';
  const channelsIn = el => [...new Set([...el.querySelectorAll(CHANNEL_LINKS)].map(a => Z.channelKey(a.getAttribute('href'))).filter(Boolean))];

  /** The channels of a video in a list, also when only YouTube could tell. */
  const channelsOf = post => {
    const found = channelsIn(post);
    return found.length ? found : [Z.videos.ownerOf(Z.videos.videoIn(post), Z.page.rescan)].filter(Boolean);
  };

  /** Asks the background about channels we have not seen yet, all in one message. */
  async function lookUp(keys) {
    const ask = [...new Set(keys)].filter(k => k && !verdicts.has(k));
    if (!ask.length) return;
    const found = await Z.page.send({ type: 'check', keys: ask });
    if (found) for (const k of ask) verdicts.set(k, found[k] || '');
  }

  /** The first hidden channel of an item, or ''. */
  const hitOf = post => (inLists.get(post) || []).find(k => verdicts.get(k)) || '';
  const isMine = post => myVideos.size > 0 && myVideos.has(Z.videos.videoIn(post));
  const openTitle = () => document.title.replace(/^\(\d+\) | - YouTube$/g, '');
  const isLabelled = post => Z.page.settings().labels && aiVideos.has(Z.videos.videoIn(post));

  /* ---------- the video or channel that is open right now ---------- */

  function pageChannel() {
    const own = Z.channelKey(location.pathname); // a channel's own page
    if (own) return own;
    const box = location.pathname.startsWith('/shorts/') ? Z.page.site.shortsOwner : location.pathname === '/watch' ? Z.page.site.owner : '';
    const link = box && [...document.querySelectorAll(box)].map(b => b.querySelector(CHANNEL_LINKS)).find(Boolean);
    return link ? Z.channelKey(link.getAttribute('href')) : '';
  }

  /** YouTube's own disclosure ("altered or synthetic content") below the open video, or a title that says it itself. */
  function openVideoLabel() {
    if (!Z.page.settings().labels || !/^\/(watch|shorts\/)/.test(location.pathname)) return false;
    for (const box of document.querySelectorAll(Z.page.site.description)) {
      const why = Z.page.settings().labels && labelOnly(box);
      if (why) {
        Z.note(pageChannel(), Z.t('noteLabel'), 'label');
        rememberLabel();
        return true;
      }
    }
    if (!Z.page.settings().titles || !Z.titleSaysAI(document.title.replace(/ - YouTube$/, ''))) return false;
    Z.note(pageChannel(), Z.t('noteTitle'), 'label', [[Z.t('hideChannel'), () => Z.page.send({ type: 'block', key: pageChannel() })]]);
    return true;
  }
  /** Remembers that YouTube labels this video, so that it can be hidden in lists. When you go to another video, the old
   *  label can stay on the page for a moment. So it only counts when it is still there after a few seconds. */
  function rememberLabel() {
    const id = Z.videos.videoId(location.href);
    if (!id || aiVideos.has(id)) return;
    if (labelSeen.id !== id) {
      labelSeen = { id, at: Date.now() };
      setTimeout(Z.page.rescan, 4200);
    } else if (Date.now() - labelSeen.at >= 4000) Z.page.send({ type: 'aiVideo', id, title: openTitle() });
  }
  function labelOnly(box) {
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());)
      if (n.nodeValue.length < 60 && !n.parentElement?.closest('.caption-window') && Z.page.isLabel(n.nodeValue)) return n.nodeValue.trim();
    return '';
  }

  /* ---------- what page/content.js asks ---------- */

  (Z.adapters ??= {}).youtube = {
    load(cfg) {
      aiVideos = new Set(cfg.aiVideos);
      myVideos = new Set(cfg.videos);
      allowed = new Set(cfg.allowed.map(Z.channelKey));
      verdicts.clear();
    },
    /** Finds the channels of all items, so that one message to the background is enough. */
    async prepare(posts) {
      inLists = new Map();
      if (!Z.page.settings().channels) return;
      for (const el of posts) inLists.set(el, channelsOf(el));
      const open = pageChannel();
      await lookUp([...inLists.values()].flat().concat(open));
      const why = verdicts.get(open);
      if (why) Z.note(open, Z.t({ whyMine: 'noteMine', whyVoice: 'noteVoiceChannel', whyArtist: 'noteArtist' }[why] || 'noteChannel'));
      else if (!openVideoLabel()) document.querySelector('#zeef-note[data-kind="channel"], #zeef-note[data-kind="label"]')?.remove();
    },
    counts: 'videos',
    id: post => Z.videos.videoIn(post),
    // The marks of AI pictures only survive in the largest size. Not every video has the first one.
    thumbs(post) {
      const id = Z.videos.videoIn(post),
        short = post.querySelector('a[href*="/shorts/"]');
      return id ? (short ? ['oardefault'] : ['maxresdefault', 'hq720']).map(size => `https://i.ytimg.com/vi/${id}/${size}.jpg`) : [];
    },
    mark(post) {
      const id = Z.videos.videoIn(post);
      return id ? { type: 'video', id, title: Z.videos.titleOf(post) } : null;
    },
    video() {
      const id = Z.videos.videoId(location.href);
      return id ? { id, title: openTitle() } : null;
    },
    print: post => `${isMine(post)}|${hitOf(post)}|${isLabelled(post)}|${inLists.get(post) || ''}`,
    reason(post) {
      if (isMine(post)) return ['whyVideoMine'];
      const hit = hitOf(post);
      if (hit) return [verdicts.get(hit), hit];
      if (isLabelled(post)) return ['whyYoutube'];
      const mayStay = (inLists.get(post) || []).some(k => allowed.has(k));
      return Z.page.settings().titles && !mayStay && Z.titleSaysAI(Z.videos.titleOf(post)) ? ['whyTitle'] : null;
    },
    /** Items without any channel mean that YouTube changed, although the items themselves were found. */
    works: posts => posts.length < 10 || !Z.page.settings().channels || [...inLists.values()].some(l => l.length),
    whose: post => channelsOf(post)[0] || '',
    hideAll: key => ({ type: 'block', key }),
    showAgain(post, why) {
      if (why === 'whyVideoMine') return { type: 'unvideo', id: Z.videos.videoIn(post) };
      if (why === 'whyYoutube') return { type: 'notAiVideo', id: Z.videos.videoIn(post) };
      if (!['whyMine', 'whyChannel', 'whyArtist', 'whyVoice'].includes(why)) return null;
      return { type: 'allow', key: channelsOf(post).find(k => verdicts.get(k)) };
    },
    open: pageChannel,
    /** The channel under the mouse, for the right-click menu. */
    clicked(target, post) {
      const link = target.closest(CHANNEL_LINKS);
      return link ? Z.channelKey(link.getAttribute('href')) : post ? channelsOf(post)[0] || '' : pageChannel();
    }
  };
})();
