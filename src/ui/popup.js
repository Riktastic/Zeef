/* Zeef - the popup behind the toolbar button. Started by ui.js. */
Zeef.popup = async function () {
  const {
    t,
    ui,
    ui: { api, store, cfg, make, $ }
  } = Zeef;
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  const ask = msg => (tab ? api.tabs.sendMessage(tab.id, msg).catch(() => null) : null);
  const page = await ask({ type: 'page' }); // null on websites without a feed that Zeef knows
  const website = Zeef.generatorOf(tab?.url); // a website for AI pictures. The address is known because somebody clicked the button

  /* ---------- the sieve: on or off ---------- */
  // Where the sparkles lie: the first one in the middle. More than ten looks full, and the text has the number.
  const PLACES = [
    [76, 60],
    [98, 46],
    [54, 74],
    [54, 44],
    [98, 76],
    [76, 32],
    [76, 88],
    [104, 61],
    [46, 59],
    [92, 92]
  ];
  /** A star with four points around x and y, as in the logo (tools/logo/make.py). */
  function sparkle(x, y, r) {
    const near = 0.24 * r;
    return `M${x} ${y - r}C${x} ${y - near} ${x + near} ${y} ${x + r} ${y}C${x + near} ${y} ${x} ${y + near} ${x} ${y + r}C${x} ${y + near} ${x - near} ${y} ${x - r} ${y}C${x - near} ${y} ${x} ${y - near} ${x} ${y - r}Z`;
  }
  function draw(on) {
    const n = page?.count || 0;
    $('sieve').setAttribute('aria-checked', on);
    $('state').textContent = t(on ? 'isOn' : 'isOff');
    $('act').textContent = t(on ? 'turnOff' : 'turnOn');
    $('status').textContent = !on
      ? t('offText')
      : !page
        ? website
          ? t('pageGenerator', website)
          : t('pageOther')
        : page.broken
          ? t('pageBroken', page.name)
          : n === 0
            ? t('pageNone')
            : n === 1
              ? t('pageOne')
              : t('pageMany', n.toLocaleString());
    $('grains').replaceChildren(
      ...PLACES.slice(0, n).map(([x, y], i) => {
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        for (const [k, v] of [
          ['d', sparkle(x, y, n === 1 ? 34 : n < 6 ? 19 : 16)],
          ['class', 'grain'],
          ['style', `--n:${i}`]
        ])
          c.setAttribute(k, v);
        return c;
      })
    );
  }
  draw(cfg.enabled);
  $('sieve').onclick = () => {
    cfg.enabled = !cfg.enabled;
    store.set({ enabled: cfg.enabled });
    $('sieve').classList.toggle('drop', cfg.enabled); // the sparkles fall back into the sieve
    draw(cfg.enabled);
  };
  $('options').onclick = async () => {
    await api.runtime.openOptionsPage();
    close();
  };

  $('private').onclick = async () => {
    await api.tabs.create({ url: api.runtime.getURL('ui/options.html#privacy') });
    close();
  };

  /* ---------- is this text written by AI? ---------- */
  $('check').onclick = async () => {
    const show = (...parts) => {
      $('signs').hidden = false;
      $('signs').replaceChildren(...parts);
      $('signs').scrollIntoView({ block: 'end' });
    };
    try {
      const target = { tabId: tab.id }; // works on any website, because somebody clicked
      await api.scripting.executeScript({ target, files: ['checks/evidence.js', 'anywhere/read-page.js'] });
      const [
        {
          result: { signs, text }
        }
      ] = await api.scripting.executeScript({
        target,
        func: () => {
          const read = globalThis.Zeef.readPage();
          return { signs: globalThis.Zeef.pageSigns(read), text: read.text };
        }
      });
      // Clear signs come first. The optional text model only adds a guess below them.
      const guess = make('p', { className: 'soft', hidden: !cfg.aiText }, t('guessReading'));
      if (!signs.length) show(make('p', {}, website ? t('pageGenerator', website) : t('textNone')), guess);
      else
        show(
          make('b', {}, t(signs.some(s => s.kind !== 'hint') ? 'textStrong' : 'textWeak')),
          make('ul', {}, ...signs.map(s => make('li', {}, t(s.text, s.quote)))),
          guess
        );
      if (!cfg.aiText) return;
      const r = await api.runtime.sendMessage({ type: 'guess', text }).catch(() => null);
      const ANSWERS = { ai: 'guessYes', unsure: 'guessUnsure', short: 'guessShort', language: 'guessLanguage' };
      guess.textContent = t(ANSWERS[r?.answer] || 'guessBroken');
      guess.classList.toggle('soft', r?.answer !== 'ai');
      if (r?.answer === 'ai' && !signs.length) show(guess); // not together with "no signs found"
    } catch {
      show(make('p', {}, t('textBlocked')));
    }
  };

  if (!page) return;

  /* ---------- this website and this channel ---------- */
  $('siteRow').hidden = false;
  $('siteName').textContent = t('useOn', page.name);
  $('siteOn').checked = !cfg.sitesOff.includes(page.site);
  $('siteOn').onchange = async () => {
    const { sitesOff } = await Zeef.read('sitesOff'),
      rest = sitesOff.filter(s => s !== page.site);
    store.set({ sitesOff: $('siteOn').checked ? rest : [...rest, page.site] });
  };
  // An AI that belongs to this website, and that somebody may use on purpose.
  const ai = Zeef.OWN_AI.find(a => a.sites.includes(page.site));
  $('aiRow').hidden = !ai;
  if (ai) {
    $('aiName').textContent = t('ownAiUse', ai.name);
    $('aiOn').checked = cfg.ownAi.includes(ai.id);
    $('aiOn').onchange = () => ui.useAi(ai.id, $('aiOn').checked);
  }
  $('post').hidden = !page.posts;
  $('post').onclick = async () => {
    await ask({ type: 'report' });
    close();
  };

  $('video').hidden = !page.video;
  $('video').onclick = async () => {
    const ok = await api.runtime.sendMessage({ type: 'video', ...page.video }).catch(() => false);
    $('videoHint').textContent = t(ok ? 'videoAdded' : 'notSaved');
  };

  $('share').onclick = async () => {
    await api.tabs.create({ url: api.runtime.getURL('ui/options.html#share') });
    close();
  };

  if (!page.channel) return;
  $('chan').hidden = false;
  $('channel').textContent = page.channelName || page.channel;
  $('voice').hidden = !page.voice;
  $('voice').textContent = page.voice;
  for (const [type, done] of [
    ['block', 'channelHidden'],
    ['allow', 'channelAllowed']
  ])
    $(type).onclick = async () => {
      const ok = await api.runtime.sendMessage({ type, key: page.channel, name: page.channelName }).catch(() => false);
      $('voice').hidden = false;
      $('voice').textContent = t(ok ? done : 'notSaved');
      $('share').hidden = !ok || type !== 'block';
    };
};
