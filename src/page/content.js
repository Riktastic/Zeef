/* Zeef - runs inside the websites that Zeef knows and hides AI-made posts, videos and answers.
 *
 * How it works:
 *   1. a MutationObserver tells us that the page changed; we wait a moment so many changes become one scan
 *   2. scan() looks at every post and decides, with a reason, whether to hide it
 *   3. hiding only sets a "data-zeef" attribute; content.css does the rest, so we never break the site's own code
 *
 * This file only has what all known websites share. What one kind of website needs is its "adapter", in sites/<kind>/page.js.
 * An adapter may have these functions; what it leaves out does nothing (see NOTHING below):
 *   load(settings)          the settings changed
 *   prepare(posts)          before a scan, for questions that are better asked once for all posts
 *   reason(post)            a reason to hide a post that only this kind of website has: [name of the reason, detail] or null
 *   print(post)             a text that changes when reason() may give another answer
 *   works(posts)            false when the posts look as if the website changed
 *   extra()                 hides things that aren't posts, and returns how many
 *   whose(post)             the key of the account or channel behind a post
 *   hideAll(key)            the message to the background that hides everything of that account or channel
 *   showAgain(post, why)    the message that undoes this reason for good, or null
 *   id(post)                what makes this post different from all others, to count it once
 *   mark(post)              the message to the background that adds this post to your database, when text and pictures aren't enough
 *   video()                 the id and title of the video that is open, as { id, title }
 *   thumbs(post)            addresses of the large thumbnail of a video, the best one first
 *   open()                  the channel of the open page
 *   openName()              its name for people, when the key itself isn't readable
 *   clicked(element, post)  the key under the mouse, for the right-click menu
 *
 * Nothing on the page is sent anywhere. The background script only compares channel names with a local list.
 */
(async function () {
  const Z = globalThis.Zeef,
    note = Z.note,
    api = globalThis.browser ?? globalThis.chrome;
  const site = Z.siteFor(location.hostname);
  if (!site) return;
  const NOTHING = {
    load() {},
    async prepare() {},
    reason: () => null,
    print: () => '',
    works: () => true,
    extra: () => 0,
    whose: () => '',
    hideAll: () => null,
    showAgain: () => null,
    id: () => '',
    mark: () => null,
    video: () => null,
    thumbs: () => [],
    open: () => '',
    openName: () => '',
    clicked: (_element, post) => (post ? adapter.whose(post) : '')
  };
  const adapter = { ...NOTHING, ...Z.adapters[site.kind] };

  let cfg; // current settings
  let on = false; // is Zeef active on this site?
  let texts = Z.packTexts([]); // fingerprints of texts you marked as AI
  let labels, tags; // texts and hashtags to look for
  let timer = 0,
    busy = false,
    again = false;
  let count = 0,
    lastCount = -1;
  let lastClicked = '', // channel under the last right-click, for the context menu
    lastPost = null; // and the post
  let rules = 0; // version of the site rules in use
  let seconds = 0,
    healthy = false,
    broken = false; // see "Does this site still work?"

  const state = new WeakMap(); // post -> what we decided; forgotten automatically when the post disappears
  const style = document.createElement('style');
  const colors = document.createElement('style'); // the colours of the website, see blend.js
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
    const saved = await api.storage.local.get({ rules: null, filters: null });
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
    adapter.load(cfg);
    // Somebody who uses the AI of this website also wants its buttons, and a filter list may hide those.
    const own = Z.usesAi(cfg, site.id);
    style.textContent = on && !own && cfg.answers && site.css ? `${site.css.join(',')}{display:none!important}` : '';
    // Every line of a filter list is a rule of its own, so one that the browser doesn't understand can't stop the others.
    const extra =
      on && !own ? Object.entries(saved.filters || {}).flatMap(([url, list]) => (cfg.filterLists.includes(url) ? list[site.id] || [] : [])) : [];
    style.textContent += extra
      .filter(usable)
      .map(s => `\n${s}{display:none!important}`)
      .join('');
    if (!style.isConnected) (document.head || document.documentElement).append(style);
  }

  /* ------------------------------------------------------------------ *
   * What is in a post?
   * ------------------------------------------------------------------ */

  /** True for text inside a part we should ignore, such as a comment below the post. */
  function ignored(node, post) {
    const part = site.ignore && node.closest(site.ignore);
    return !!part && part !== post && post.contains(part);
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
    const own = post ? adapter.mark(post) : null;
    if (own) return { text: false, pictures: 0, own: await send(own) };
    const urls = [...post.querySelectorAll('img')]
      .filter(i => i.naturalWidth >= 200 && i.naturalHeight >= 200)
      .map(i => i.currentSrc)
      .filter(u => /^https?:/.test(u));
    const text = mainText(post);
    return send({ type: 'remember', text: Z.textPrint(text), words: text.slice(0, 200), urls });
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
      if (site.author && !Z.usesAi(cfg, site.id) && post.querySelector(site.author)) return ['whyAuthor'];
    }
    return hashtag ? ['whyHashtag', hashtag] : null;
  }

  /* ------------------------------------------------------------------ *
   * Hiding and showing
   * ------------------------------------------------------------------ */

  /** Puts a post in the right state. Only touches the page when something changes, which avoids needless scans. */
  function mark(el, reason, shown, card = false) {
    // A bar of one line fits in a list, but would break a row of pictures or cards.
    const look = cfg.mode === 'bar' && (card || (site.cards && el.matches(site.cards))) ? 'blur' : cfg.mode;
    const want = reason && !shown ? look : null,
      text = ['bar', 'blur'].includes(want) ? `${reason}, ${Z.t('clickToShow')}` : reason;
    if (el.getAttribute('data-zeef') === want && (!want || el.getAttribute('data-zeef-why') === text)) return;
    if (want) {
      // The reason is drawn on top, for which the element needs a position. One that has a position keeps it.
      if (getComputedStyle(el).position === 'static') el.setAttribute('data-zeef-lift', '');
      el.setAttribute('data-zeef', want);
      el.setAttribute('data-zeef-why', text);
    } else {
      el.removeAttribute('data-zeef');
      el.removeAttribute('data-zeef-lift');
      el.removeAttribute('data-zeef-why');
    }
  }

  /** Hides something that isn't a post. It stays visible when somebody clicked it.
   *  why: [name of the reason, detail], or null to show it again. id: see "Counting". */
  function hide(box, why, id, card) {
    const s = state.get(box) || { shown: false };
    state.set(box, s);
    mark(box, why ? Z.t(...why) : '', s.shown, card);
    if (why) caught(why[0], id);
  }

  /* ---------- Counting: how many of each kind, see background/stats.js ---------- */

  const KINDS = {
    whyAnswer: 'answers',
    whySummary: 'summaries',
    whyText: 'texts',
    whyNearText: 'texts',
    whyLeft: 'texts',
    whySite: 'pictures',
    whyPicture: 'pictures',
    whyPictureEdited: 'pictures',
    whyPictureKnown: 'pictures',
    whyVideo: 'videos'
  };
  const counted = new Set(); // what this page already reported
  let toCount = [];
  /** Remembers that something was hidden. "id" makes sure that the same thing counts once; only a code of it is used. */
  function caught(why, id) {
    const kind = KINDS[why] || adapter.counts || 'posts';
    let h = 0x811c9dc5;
    for (const c of `${site.id}|${kind}|${id}`) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
    const code = `${h.toString(36)}${String(id).length.toString(36)}`;
    if (counted.has(code)) return;
    counted.add(code);
    toCount.push([kind, code]);
  }
  function sendCount() {
    if (toCount.length && cfg.countStats) send({ type: 'tally', items: toCount });
    toCount = [];
  }

  function clearAll() {
    for (const el of document.querySelectorAll('[data-zeef]')) mark(el, '');
    document.getElementById('zeef-note')?.remove();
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
      await adapter.prepare(posts);

      for (const el of posts)
        try {
          // Sites reuse the same element for a new post while you scroll. The fingerprint tells us when to look again.
          const text = el.textContent;
          const picture = (cfg.images && Z.pictureReason?.(el)) || '';
          const print = `${adapter.print(el)}|${picture}|${text.length}|${text.slice(0, 160)}|${el.getElementsByTagName('*').length}`;
          let s = state.get(el);
          if (!s || s.print !== print || s.cfg !== cfg) {
            const own = adapter.reason(el);
            const copy = !own && texts.size ? Z.findText(Z.textPrint(mainText(el)), texts) : '';
            const why =
              own ||
              (copy ? [copy === 'same' ? 'whyText' : 'whyNearText'] : null) ||
              (cfg.labels || cfg.hashtags ? reasonIn(el) : null) ||
              (picture ? [picture] : null);
            const reason = why ? Z.t(...why) : '';
            s = { print, cfg, reason, why: why?.[0], shown: !!s?.shown && s.reason === reason };
            state.set(el, s);
            if (why) caught(why[0], adapter.id(el) || mainText(el).slice(0, 200) || text.slice(0, 160));
          }
          mark(el, s.reason, s.shown);
          if (s.reason) count++;
        } catch (e) {
          oops(e);
        } // this post stays visible, the others are still checked
      if (posts.length && adapter.works(posts)) {
        if (broken) document.querySelector('#zeef-note[data-kind="broken"]')?.remove();
        healthy = true;
        broken = false;
      }
      count += adapter.extra();
      const first = document.querySelector('[data-zeef], [data-zeef-guess]');
      if (first) useColors(first);
      report();
      sendCount();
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
    const key = adapter.whose(post);
    return !!key && !!(await send(adapter.hideAll(key)));
  }

  /** Gives everything that Zeef draws the look of this website. Only touches the page when something changed. */
  function useColors(el) {
    const now = Z.blend(el);
    if (colors.textContent !== now) colors.textContent = now;
    if (!colors.isConnected) (document.head || document.documentElement).append(colors);
  }

  /** Updates the number on the toolbar button, only when it changed. */
  function report() {
    if (count === lastCount) return;
    lastCount = count;
    send({ type: 'count', count });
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
    const undo = adapter.showAgain(post, s.why);
    if (undo) await send(undo);
    s.shown = true;
    mark(post, '');
  }

  /** Opens "Hide or report a post". See report.js. */
  function openReport() {
    document.getElementById('zeef-note')?.remove();
    Z.report.start({
      hideAccount,
      canHideAccount: 'whose' in Z.adapters[site.kind],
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
      lastPost = post;
      lastClicked = adapter.clicked(e.target, post);
    },
    true
  );

  api.runtime.onMessage.addListener((msg, _sender, reply) => {
    if (msg.type === 'clicked') reply(lastClicked);
    if (msg.type === 'mark') {
      // The right-click menu: add the post, video or selected text to your database.
      const post = lastPost?.isConnected ? lastPost : null;
      const video = post ? null : adapter.video();
      if (!post && !(video && msg.what === 'video')) reply('none');
      else
        (post ? remember(post) : send({ type: 'video', ...video }).then(own => ({ own }))).then(
          r => reply(r?.own || r?.text || r?.pictures ? 'done' : 'short'),
          () => reply('short')
        );
      return true; // the answer comes later
    }
    if (msg.type === 'report') {
      reply(true);
      openReport();
    }
    if (msg.type === 'page')
      reply({
        site: site.id,
        name: site.name,
        count,
        broken,
        posts: !!site.posts,
        channel: adapter.open(),
        channelName: adapter.openName(),
        video: adapter.video(),
        voice: Z.voiceStatus?.() || ''
      });
  });

  // Settings apply at once in every open tab. A new voice result only needs a fresh look at the channels.
  api.storage.onChanged.addListener(async changes => {
    if (changes.knownImages && cfg.images) {
      Z.forgetPictures?.();
      for (const el of site.posts ? document.querySelectorAll(site.posts) : []) state.delete(el);
      queue();
    }
    if (!Object.keys(changes).some(k => k in Z.DEFAULTS || ['listInfo', 'rules', 'filters'].includes(k))) return;
    const all = Object.keys(changes).some(k => k !== 'heard');
    await load();
    if (all) clearAll();
    queue();
  });

  // What the adapters and the other files in this folder may use.
  Z.page = {
    site,
    send,
    mainText,
    hide,
    settings: () => cfg,
    active: () => on && alive(),
    rescan: queue,
    isLabel: text => labels.has(Z.norm(text)),
    pageChannel: adapter.open,
    thumbs: adapter.thumbs
  };
  await load();

  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href'] });
  queue();
})();
