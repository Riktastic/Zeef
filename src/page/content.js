/* Zeef - runs inside the supported websites and hides AI-made posts, videos and answers.
 *
 * How it works:
 *   1. a MutationObserver tells us that the page changed; we wait a moment so many changes become one scan
 *   2. scan() looks at every post and decides, with a reason, whether to hide it
 *   3. hiding only sets a "data-zeef" attribute; content.css does the rest, so we never break the site's own code
 *
 * Nothing on the page is sent anywhere. The background script only compares channel names with a local list.
 */
(async function () {
  const Z = globalThis.Zeef,
    note = Z.note,
    api = globalThis.browser ?? globalThis.chrome;
  const site = Z.siteFor(location.hostname);
  if (!site) return;

  let cfg; // current settings
  let on = false; // is Zeef active on this site?
  let texts = Z.packTexts([]); // fingerprints of texts you marked as AI
  let hidden = new Set(); // accounts you hide on this site
  let aiVideos = new Set(); // videos that YouTube labelled as AI
  let allowed = new Set(); // channels you always want to see
  let labelSeen = { id: '', at: 0 }; // see rememberLabel
  let labels, tags; // texts and hashtags to look for
  let timer = 0,
    busy = false,
    again = false;
  let count = 0,
    lastCount = -1;
  let lastClicked = ''; // channel under the last right-click, for the context menu
  let rules = 0; // version of the site rules in use
  let seconds = 0,
    healthy = false,
    broken = false; // see "Does this site still work?"

  const verdicts = new Map(); // channel -> why it is hidden, or '' when it is fine
  const state = new WeakMap(); // post -> what we decided; forgotten automatically when the post disappears
  const style = document.createElement('style');
  const observer = new MutationObserver(() => queue());
  /** Asks the background. The answer is null when that fails, and callers treat null as "nothing changed". */
  const send = async msg => {
    try {
      return await api.runtime.sendMessage(msg);
    } catch {
      return null;
    }
  };
  /** After an update or removal of Zeef, open pages still run the old script, but it can't reach anything anymore. */
  const alive = () => {
    try {
      return !!api.runtime?.id;
    } catch {
      return false;
    }
  };
  let warned = false; // one technical warning per page is enough
  const oops = e => {
    if (!warned) console.warn('Zeef: part of this page could not be checked.', e);
    warned = true;
  };

  /** Is this selector valid, and not so wide that it would hide the whole page? */
  function usable(selector) {
    try {
      return !document.documentElement.matches(selector) && !document.body?.matches(selector);
    } catch {
      return false;
    }
  }

  /** Reads the settings and prepares the lookups that depend on them. */
  async function load() {
    cfg = await Z.read();
    on = cfg.enabled && !cfg.sitesOff.includes(site.id);
    const saved = await api.storage.local.get({ rules: null });
    let fresh = null;
    try {
      if (cfg.autoRules && saved.rules) fresh = Z.checkRules(saved.rules);
    } catch (e) {
      oops(e);
    } // damaged: use the rules that came with Zeef
    rules = Z.applyRules(fresh, usable);
    labels = Z.labelSet(cfg.extraLabels);
    tags = Z.hashtagSet(cfg.extraHashtags);
    texts = Z.packTexts(cfg.knownTexts);
    aiVideos = new Set(cfg.aiVideos);
    allowed = new Set(cfg.allowed.map(Z.channelKey));
    hidden = new Set(cfg.accounts.filter(a => a.startsWith(`${site.id}:`)));
    verdicts.clear();
    style.textContent = on && cfg.answers && site.css ? `${site.css.join(',')}{display:none!important}` : '';
    if (!style.isConnected) (document.head || document.documentElement).append(style);
  }

  /* ------------------------------------------------------------------ *
   * What is in a post?
   * ------------------------------------------------------------------ */

  const CHANNEL_LINKS = 'a[href^="/@"], a[href^="/channel/UC"], a[href*="youtube.com/@"], a[href*="youtube.com/channel/UC"]';
  const channelsIn = el => [...new Set([...el.querySelectorAll(CHANNEL_LINKS)].map(a => Z.channelKey(a.getAttribute('href'))).filter(Boolean))];

  /** The channels of a video in a list, also when only YouTube could tell. */
  const channelsOf = post => {
    const found = channelsIn(post);
    return found.length ? found : [Z.videos.ownerOf(Z.videos.videoIn(post), queue)].filter(Boolean);
  };

  /** True for text inside a part we should ignore, such as a comment below the post. */
  function ignored(node, post) {
    const part = site.ignore && node.closest(site.ignore);
    return !!part && part !== post && post.contains(part);
  }

  /** The account that wrote a post, as "x:/name". */
  function accountOf(post) {
    const link = site.account && post.querySelector(site.account);
    return link ? Z.accountKey(site.id, link.getAttribute('href')) : '';
  }

  /** The written text of a post, without names, dates and buttons. Sites often give every line its own element, so we
   *  start at the longest line and take in more around it, until we would include something that isn't the text. */
  function mainText(post) {
    const walk = document.createTreeWalker(post, NodeFilter.SHOW_TEXT);
    let best = null;
    while (walk.nextNode()) {
      const n = walk.currentNode;
      if (
        n.nodeValue.length > (best ? best.nodeValue.length : 20) &&
        !/^(script|style)$/.test(n.parentElement.localName) &&
        !ignored(n.parentElement, post)
      )
        best = n;
    }
    if (!best) return '';
    const other = `button, [role="button"], video, time, input${site.account ? `, ${site.account}` : ''}`;
    let box = best.parentElement;
    while (box !== post && box.parentElement !== post && post.contains(box.parentElement) && !box.parentElement.querySelector(other))
      box = box.parentElement;
    if (box === post) return best.nodeValue;
    const lines = [],
      all = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (all.nextNode()) lines.push(all.currentNode.nodeValue);
    return lines.join(' '); // textContent would glue the last word of a line to the next line
  }

  /** Adds a post to your own database. */
  async function remember(post) {
    const urls = [...post.querySelectorAll('img')]
      .filter(i => i.naturalWidth >= 200 && i.naturalHeight >= 200)
      .map(i => i.currentSrc)
      .filter(u => /^https?:/.test(u));
    return send({ type: 'remember', text: Z.textPrint(mainText(post)), urls });
  }

  /** Looks for the site's own AI label, an AI author or an AI hashtag. Returns [name of the reason, detail], or null. */
  function reasonIn(post) {
    let hashtag = '';
    // Walking text nodes is much cheaper than checking every element.
    const walk = document.createTreeWalker(post, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const text = n.nodeValue;
      if (text.length < 3 || !n.parentElement) continue;
      // The WHOLE text must be a label. "I dislike anything made with AI" is somebody's opinion, not a label.
      if (cfg.labels && text.length < 60 && labels.has(Z.norm(text)) && !ignored(n.parentElement, post)) return ['whyLabel', text.trim()];
      if (cfg.labels && text.length > 12 && Z.leftover(text) && !ignored(n.parentElement, post)) return ['whyLeft'];
      if (cfg.hashtags && !hashtag && text.includes('#') && !ignored(n.parentElement, post)) hashtag = Z.findHashtag(text, tags);
    }
    if (cfg.labels) {
      for (const el of post.querySelectorAll('[aria-label]')) {
        // labels that are only an icon
        const text = el.getAttribute('aria-label');
        if (text.length < 60 && labels.has(Z.norm(text)) && !ignored(el, post)) return ['whyLabel', text.trim()];
      }
      if (site.author && post.querySelector(site.author)) return ['whyAuthor'];
    }
    return hashtag ? ['whyHashtag', hashtag] : null;
  }

  /* ------------------------------------------------------------------ *
   * Hiding and showing
   * ------------------------------------------------------------------ */

  /** Puts a post in the right state. Only touches the page when something changes, which avoids needless scans. */
  function mark(el, reason, shown) {
    const want = reason && !shown ? cfg.mode : null,
      text = ['bar', 'blur'].includes(want) ? `${reason}, ${Z.t('clickToShow')}` : reason;
    if (el.getAttribute('data-zeef') === want && (!want || el.getAttribute('data-zeef-why') === text)) return;
    if (want) {
      el.setAttribute('data-zeef', want);
      el.setAttribute('data-zeef-why', text);
    } else {
      el.removeAttribute('data-zeef');
      el.removeAttribute('data-zeef-why');
    }
  }

  function clearAll() {
    for (const el of document.querySelectorAll('[data-zeef]')) mark(el, '');
    document.getElementById('zeef-note')?.remove();
  }

  /** Hides the largest block around an AI heading that contains no ordinary search result. */
  function hideAnswers() {
    let n = 0;
    for (const h of document.querySelectorAll('h1, h2, [role="heading"]')) {
      if (!site.heads.includes(Z.norm(h.textContent)) || h.closest('a')) continue;
      let box = h.closest('[data-zeef]');
      if (!box) for (let p = h; p && !p.matches(site.headStop) && !p.querySelector(site.headResult); p = p.parentElement) box = p;
      if (!box) continue;
      const s = state.get(box) || { shown: false };
      state.set(box, s);
      mark(box, Z.t('whyAnswer'), s.shown);
      n++;
    }
    return n;
  }

  /** Asks the background about channels we have not seen yet, all in one message. */
  async function lookUp(keys) {
    const ask = [...new Set(keys)].filter(k => k && !verdicts.has(k));
    if (!ask.length) return;
    const found = await send({ type: 'check', keys: ask });
    if (found) for (const k of ask) verdicts.set(k, found[k] || '');
  }

  async function scan() {
    if (!alive()) return stop();
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    try {
      count = 0;
      if (!on) {
        clearAll();
        return report();
      }

      const posts = site.posts ? [...document.querySelectorAll(site.posts)].filter(el => !el.parentElement?.closest(site.posts)) : [];
      const channels = new Map();
      if (site.channels && cfg.channels) {
        for (const el of posts) channels.set(el, channelsOf(el));
        const open = pageChannel();
        await lookUp([...channels.values()].flat().concat(open));
        if (verdicts.get(open)) note(open, Z.t({ whyMine: 'noteMine', whyVoice: 'noteVoiceChannel' }[verdicts.get(open)] || 'noteChannel'));
        else if (!openVideoLabel()) document.querySelector('#zeef-note[data-kind="channel"], #zeef-note[data-kind="label"]')?.remove();
      }

      for (const el of posts)
        try {
          const list = channels.get(el) || [];
          const hit = list.find(k => verdicts.get(k)) || '';
          // Sites reuse the same element for a new post while you scroll. The fingerprint tells us when to look again.
          const text = el.textContent;
          const picture = (cfg.images && !hit && Z.pictureReason?.(el)) || '';
          const who = hidden.size ? accountOf(el) : '';
          const mine = hidden.has(who) ? ['whyAccount'] : null;
          const labelled = site.channels && cfg.labels && aiVideos.has(Z.videos.videoIn(el));
          const print = `${hit}|${labelled}|${mine}|${picture}|${list}|${text.length}|${text.slice(0, 160)}|${el.getElementsByTagName('*').length}`;
          let s = state.get(el);
          if (!s || s.print !== print || s.cfg !== cfg) {
            const copy = !mine && texts.size ? Z.findText(Z.textPrint(mainText(el)), texts) : '';
            const known = copy ? [copy === 'same' ? 'whyText' : 'whyNearText'] : null;
            const why =
              mine ||
              known ||
              (hit ? [verdicts.get(hit), hit] : null) ||
              (labelled ? ['whyYoutube'] : null) ||
              (site.channels && cfg.titles && !list.some(k => allowed.has(k)) && Z.titleSaysAI(Z.videos.titleOf(el)) ? ['whyTitle'] : null) ||
              (cfg.labels || cfg.hashtags ? reasonIn(el) : null) ||
              (picture ? [picture] : null);
            const reason = why ? Z.t(...why) : '';
            s = { print, cfg, reason, why: why?.[0], shown: !!s?.shown && s.reason === reason };
            state.set(el, s);
          }
          mark(el, s.reason, s.shown);
          if (s.reason) count++;
        } catch (e) {
          oops(e);
        } // this post stays visible, the others are still checked
      if (posts.length && !(site.channels && posts.length >= 10 && cfg.channels && ![...channels.values()].some(l => l.length))) {
        if (broken) document.querySelector('#zeef-note[data-kind="broken"]')?.remove();
        healthy = true;
        broken = false;
      }
      if (site.heads && cfg.answers) count += hideAnswers();
      report();
    } catch (e) {
      oops(e);
    } finally {
      busy = false;
      if (again) {
        again = false;
        queue();
      }
    }
  }

  /** The whole post around an element. */
  function outer(el) {
    let post = el.closest(site.posts);
    for (let up; post && (up = post.parentElement?.closest(site.posts));) post = up;
    return post;
  }

  /** Hides everything from the account behind this post. Returns false when we can't tell whose post it is. */
  async function hideAccount(post) {
    const key = site.channels ? channelsOf(post)[0] : accountOf(post);
    return !!key && !!(await send(site.channels ? { type: 'block', key } : { type: 'account', key }));
  }

  /** Updates the number on the toolbar button, only when it changed. */
  function report() {
    if (count === lastCount) return;
    lastCount = count;
    send({ type: 'count', count });
  }

  /* ------------------------------------------------------------------ *
   * The video or channel that is open right now (YouTube)
   * ------------------------------------------------------------------ */

  function pageChannel() {
    if (!site.channels) return '';
    const own = Z.channelKey(location.pathname); // a channel's own page
    if (own) return own;
    const box = location.pathname.startsWith('/shorts/') ? site.shortsOwner : location.pathname === '/watch' ? site.owner : '';
    const link = box && [...document.querySelectorAll(box)].map(b => b.querySelector(CHANNEL_LINKS)).find(Boolean);
    return link ? Z.channelKey(link.getAttribute('href')) : '';
  }

  /** YouTube's own disclosure ("altered or synthetic content") below the open video, or a title that says it itself. */
  function openVideoLabel() {
    if (!cfg.labels || !/^\/(watch|shorts\/)/.test(location.pathname)) return false;
    for (const box of document.querySelectorAll(site.description)) {
      const why = cfg.labels && labelOnly(box);
      if (why) {
        note(pageChannel(), Z.t('noteLabel'), 'label');
        rememberLabel();
        return true;
      }
    }
    if (!cfg.titles || !Z.titleSaysAI(document.title.replace(/ - YouTube$/, ''))) return false;
    note(pageChannel(), Z.t('noteTitle'), 'label', [[Z.t('hideChannel'), () => send({ type: 'block', key: pageChannel() })]]);
    return true;
  }
  /** Remembers that YouTube labels this video, so that it can be hidden in lists. When you go to another video, the old
   *  label can stay on the page for a moment. So it only counts when it is still there after a few seconds. */
  function rememberLabel() {
    const id = Z.videos.videoId(location.href);
    if (!id || aiVideos.has(id)) return;
    if (labelSeen.id !== id) {
      labelSeen = { id, at: Date.now() };
      setTimeout(queue, 4200);
    } else if (Date.now() - labelSeen.at >= 4000) send({ type: 'aiVideo', id });
  }
  function labelOnly(box) {
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());)
      if (n.nodeValue.length < 60 && !n.parentElement?.closest('.caption-window') && labels.has(Z.norm(n.nodeValue))) return n.nodeValue.trim();
    return '';
  }

  /* ------------------------------------------------------------------ *
   * Does this site still work?
   * When a site changes its layout, Zeef would find no posts and silently do nothing. So on pages that always show
   * posts we count the seconds that the page is visible. Nothing found on a long page after 20 seconds: tell the visitor.
   * ------------------------------------------------------------------ */

  const isFeed = () => !!site.feeds?.some(f => (f === '/' ? location.pathname === '/' : location.pathname.startsWith(f)));
  const health = setInterval(async () => {
    if (!alive()) return stop();
    if (healthy || broken) {
      if (healthy) clearInterval(health);
      return;
    }
    // A login page has no posts either, and a short page may still be loading.
    const waiting =
      !on ||
      document.hidden ||
      !isFeed() ||
      document.querySelector('input[type="password"]') ||
      Math.max(document.body?.scrollHeight || 0, document.scrollingElement?.scrollHeight || 0) < innerHeight * 2;
    if (waiting) {
      seconds = 0;
      return;
    }
    if (++seconds < 20) return;
    broken = true;
    send({ type: 'broken' });
    const { warned = {} } = await api.storage.local.get('warned'),
      today = new Date().toDateString();
    if (warned[site.id] === today) return; // the message once a day, the button keeps its mark
    await api.storage.local.set({ warned: { ...warned, [site.id]: today } });
    note('', Z.t('noteBroken', site.name), 'broken', [[Z.t('noteBrokenHelp'), openReport]]);
  }, 1000);

  /** "Show this post": also takes its channel or account off the list, when that was the reason. */
  async function show(post) {
    const s = state.get(post);
    if (!s) return;
    if (['whyMine', 'whyChannel', 'whyVoice'].includes(s.why)) await send({ type: 'allow', key: channelsOf(post).find(k => verdicts.get(k)) });
    else if (s.why === 'whyYoutube') await send({ type: 'notAiVideo', id: Z.videos.videoIn(post) });
    else if (s.why === 'whyAccount') await send({ type: 'unaccount', key: accountOf(post) });
    s.shown = true;
    mark(post, '');
  }

  /** Opens "Hide or report a post". See report.js. */
  function openReport() {
    document.getElementById('zeef-note')?.remove();
    Z.report.start({
      hideAccount,
      remember,
      site,
      rules,
      version: api.runtime.getManifest().version,
      reason: el => state.get(el)?.why || '',
      reasonText: el => state.get(el)?.reason || '',
      show
    });
  }

  /* ------------------------------------------------------------------ *
   * Events
   * ------------------------------------------------------------------ */

  /** Zeef was updated or removed. What is hidden stays hidden and can still be opened with a click. */
  function stop() {
    observer.disconnect();
    clearInterval(health);
  }

  const queue = () => {
    if (!timer)
      timer = setTimeout(() => {
        timer = 0;
        scan();
      }, 200);
  };

  // A click on the bar or the blur shows the post again. We listen first, so the site does not open the post.
  addEventListener(
    'click',
    e => {
      const el = e.target;
      if (
        !(el instanceof Element) ||
        !['bar', 'blur'].includes(el.getAttribute('data-zeef')) ||
        document.documentElement.hasAttribute('data-zeef-pick')
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const s = state.get(el);
      if (s) s.shown = true;
      mark(el, '');
    },
    true
  );

  // The browser does not tell a menu what was clicked, so we remember it.
  addEventListener(
    'contextmenu',
    e => {
      if (!site.posts || !(e.target instanceof Element)) return;
      const post = outer(e.target);
      if (!site.channels) {
        lastClicked = post ? accountOf(post) : '';
        return;
      }
      const link = e.target.closest(CHANNEL_LINKS);
      lastClicked = link ? Z.channelKey(link.getAttribute('href')) : post ? channelsOf(post)[0] || '' : pageChannel();
    },
    true
  );

  api.runtime.onMessage.addListener((msg, _sender, reply) => {
    if (msg.type === 'clicked') reply(lastClicked);
    if (msg.type === 'report') {
      reply(true);
      openReport();
    }
    if (msg.type === 'page')
      reply({ site: site.id, name: site.name, count, broken, posts: !!site.posts, channel: pageChannel(), voice: Z.voiceStatus?.() || '' });
  });

  // Settings apply at once in every open tab. A new voice result only needs a fresh look at the channels.
  api.storage.onChanged.addListener(async changes => {
    if (changes.knownImages && cfg.images) {
      Z.forgetPictures?.();
      for (const el of site.posts ? document.querySelectorAll(site.posts) : []) state.delete(el);
      queue();
    }
    if (!Object.keys(changes).some(k => k in Z.DEFAULTS || ['listInfo', 'rules'].includes(k))) return;
    const all = Object.keys(changes).some(k => k !== 'heard');
    await load();
    if (all) clearAll();
    queue();
  });

  await load();
  // The voice check (voice/listen.js) and the picture check (marks/feed.js) use these.
  Object.assign(Z, { page: { site, note, pageChannel, send, mainText, settings: () => cfg, active: () => on && alive(), rescan: queue } });

  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href'] });
  queue();
})();
