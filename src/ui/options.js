/* Zeef - the settings, and the welcome page after installing ("options.html#welcome"). Started by ui.js.
 * Everything saves itself at once, so there is no "Save" button to forget. */
Zeef.settings = async function () {
  const Z = Zeef,
    {
      t,
      ui,
      ui: { api, store, cfg, phone, make, $ }
    } = Z;

  // An edition without the voice check doesn't show its settings.
  if (!Z.HAS_VOICE) for (const el of document.querySelectorAll('[data-voice]')) el.hidden = true;

  /* ---------- welcome ---------- */
  document.body.classList.toggle('welcome', location.hash === '#welcome');
  $('findZeef').textContent = t(phone ? 'welcomeFindPhone' : 'welcomeFind');
  $('more').onclick = () => {
    document.body.classList.remove('welcome');
    location.hash = 'find';
  };
  $('done').onclick = async () => {
    const tab = await api.tabs.getCurrent();
    tab ? api.tabs.remove(tab.id) : close();
  };

  /* ---------- how much to block: a slider ---------- */
  // Every step is a set of ordinary settings, so the switches below it always show what is really on.
  const FINDS = {
    labels: 'findLabels',
    answers: 'findAnswers',
    channels: 'findChannels',
    aiSites: 'findSites',
    artists: 'findArtists',
    summaries: 'findSummaries',
    hashtags: 'findHashtags',
    titles: 'findTitles',
    voice: 'findVoice',
    images: 'findPictures',
    everyPage: 'findPages'
  };
  if (!Z.HAS_VOICE) delete FINDS.voice;
  // The title check isn't part of a step: it only goes on when somebody asks for it.
  const CERTAIN = {
      labels: true,
      answers: true,
      summaries: true,
      channels: true,
      community: false,
      aiSites: false,
      artists: false,
      hashtags: false,
      voice: false
    },
    BALANCED = { ...CERTAIN, community: true, aiSites: true, artists: true, hashtags: true, voice: !phone }; // the standard values
  const LEVELS = [
    { name: 'levelCertain', values: { ...CERTAIN, images: false, everyPage: false } },
    { name: 'levelBalanced', values: { ...BALANCED, images: false, everyPage: false } },
    { name: 'levelMost', values: { ...BALANCED, voice: true, images: true, everyPage: true } }
  ];
  const ALL = { origins: ['*://*/*'] }; // the last step needs a permission
  let waiting = false; // the last step was chosen, but the browser hasn't given permission yet

  function showLevel() {
    // How many settings differ from each step? Somebody may have changed switches, then no step fits exactly.
    const off = LEVELS.map(l => Object.keys(l.values).filter(k => (k !== 'voice' || Z.HAS_VOICE) && cfg[k] !== l.values[k]).length);
    const now = waiting ? 2 : off.indexOf(Math.min(...off)),
      own = !waiting && off[now] > 0;
    $('level').value = now + 1;
    $('level').setAttribute('aria-valuetext', own ? t('levelOwn') : t(LEVELS[now].name));
    $('levelText').textContent = own ? t('levelOwn') : t(`${LEVELS[now].name}Text`);
    $('levelAllow').hidden = !waiting;
    [...$('levelNames').children].forEach((b, i) => b.classList.toggle('on', i === now && !own));
    $('levelFinds').replaceChildren(
      ...Object.entries(FINDS).map(([key, name]) => {
        const li = make('li', { className: cfg[key] ? 'on' : '' }, t(name));
        if (!cfg[key]) li.append(make('span', { className: 'unseen' }, ` (${t('levelOff')})`));
        return li;
      })
    );
    countSwitches();
  }
  async function setLevel(i) {
    const { images, everyPage, ...rest } = LEVELS[i].values;
    const allowed = !images || (await api.permissions.contains(ALL));
    waiting = !allowed;
    if (await store.set({ ...rest, images: images && allowed, everyPage: everyPage && allowed })) showLevel();
  }
  $('level').setAttribute('aria-label', t('levelTitle'));
  $('level').oninput = () => setLevel($('level').value - 1);
  $('levelNames').append(...LEVELS.map((l, i) => make('button', { tabIndex: -1, onclick: () => setLevel(i) }, t(l.name))));
  $('levelAllow').onclick = async () => {
    // The browser only allows the question directly after a click, so nothing may come before it.
    if (await api.permissions.request(ALL).catch(() => false)) setLevel(2);
    else $('levelText').textContent = t('levelRefused');
  };

  /** "2 of 3 on", beside the name of a folded part. Only the main switches count. */
  function countSwitches() {
    for (const count of document.querySelectorAll('.count')) {
      if (count.id) continue; // has a text of its own
      const inputs = [...count.closest('details').querySelectorAll('.switch:not(.sub, [hidden]) input')];
      count.textContent = t('foldOn', inputs.filter(i => cfg[i.dataset.key || i.id]).length, inputs.length);
    }
  }

  /* ---------- AI that somebody uses on purpose ---------- */
  $('ownAi').append(
    ...Z.OWN_AI.map(ai =>
      make(
        'label',
        { className: 'switch' },
        make('b', {}, ai.name),
        make('span', { className: 'soft' }, ai.where),
        make('input', { type: 'checkbox', value: ai.id, onchange: e => ui.useAi(ai.id, e.target.checked) })
      )
    )
  );
  function showOwnAi() {
    for (const input of $('ownAi').querySelectorAll('input')) input.checked = cfg.ownAi.includes(input.value);
    const names = Z.OWN_AI.filter(ai => cfg.ownAi.includes(ai.id)).map(ai => ai.name);
    $('ownAiCount').textContent = names.join(', ') || t('ownAiNone');
  }

  /* ---------- the menu ---------- */
  // The address says which page is open, so the Back button and bookmarks work. It can also name a part of a page
  // (data-part), which is then unfolded.
  const sections = [...document.querySelectorAll('[data-page]')];
  $('menu').setAttribute('aria-label', t('settings'));
  function openSection() {
    const welcome = document.body.classList.contains('welcome'),
      name = location.hash.slice(1);
    const part = document.querySelector(`[data-part="${CSS.escape(name)}"]`),
      page = (part?.closest('[data-page]') || sections.find(s => s.dataset.page === name) || sections[0]).dataset.page;
    for (const s of sections) s.hidden = !welcome && s.dataset.page !== page;
    for (const link of $('menu').children) {
      if (link.hash === `#${page}`) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (part?.localName === 'details') part.open = true;
    if (part) part.scrollIntoView();
    else scrollTo(0, 0);
  }
  addEventListener('hashchange', openSection);
  openSection();

  /* ---------- the four looks, each with a small drawing of it ---------- */
  /** Three posts. The middle one is by AI, and ui.css draws what this look does to it. */
  function example(look) {
    const post = (className = '') => make('span', { className }, make('i'), make('i'), make('i'));
    const box = make('span', { className: 'example' }, post(), post('ai'), post());
    box.dataset.look = look;
    box.setAttribute('aria-hidden', true); // the text beside it says the same
    return box;
  }

  $('looks').setAttribute('aria-label', t('lookTitle'));
  $('looks').append(
    ...[
      ['bar', 'lookBar'],
      ['blur', 'lookBlur'],
      ['icon', 'lookIcon'],
      ['hide', 'lookHide']
    ].map(([look, name]) =>
      make(
        'label',
        { className: 'look' },
        make('input', {
          type: 'radio',
          name: 'look',
          value: look,
          checked: cfg.mode === look,
          onchange: () => store.set({ mode: look })
        }),
        make('b', {}, t(name)),
        make('span', { className: 'soft' }, t(`${name}Text`)),
        example(look)
      )
    )
  );

  /* ---------- lists: accounts, channels, labels, hashtags ---------- */
  // How a line is shown, and how typed text is checked. '' means: not valid.
  const SHOW = {
    extraHashtags: h => `#${h.replace(/^#/, '')}`,
    filterLists: url => decodeURIComponent(url.split('/').slice(3, 5).concat(url.split('/').pop()).join(' / '))
  };
  const READ = {
    blocked: Z.listKey,
    allowed: Z.listKey,
    filterLists: Z.filterAddress,
    extraLabels: s => s.trim(),
    extraHashtags: s => s.trim().replace(/^#/, '')
  };
  function lists() {
    for (const box of document.querySelectorAll('[data-list]')) {
      const key = box.dataset.list;
      const save = change => Z.read(key).then(s => store.set({ [key]: change(s[key]) })); // read again: another tab may have changed it
      const ul = box.querySelector('ul') || box.appendChild(make('ul', { className: 'list', hidden: 'bare' in box.dataset }));
      ul.replaceChildren(
        ...cfg[key].map(item => {
          const name = SHOW[key]?.(item) ?? item,
            b = make('button', { className: 'plain', onclick: () => save(a => a.filter(x => x !== item)) }, t('remove'));
          b.setAttribute('aria-label', t('removeName', name));
          return make('li', {}, name, b);
        })
      );
      if (box.dataset.add && !box.querySelector('form')) {
        const input = make('input', { type: 'text', placeholder: t(box.dataset.add), autocapitalize: 'off', spellcheck: false }),
          problem = make('p', { className: 'problem', hidden: true });
        input.setAttribute('aria-label', t(box.dataset.add));
        problem.setAttribute('role', 'status');
        const form = make('form', { className: 'add' }, input, make('button', { className: 'button' }, t('add')), problem);
        form.onsubmit = async e => {
          e.preventDefault();
          if (!input.value.trim()) return;
          // Somebody may type a name without "@". A name with spaces isn't a handle, and guessing would hide another channel.
          const typed = input.value.trim(),
            value = READ[key](typed) || (/\s/.test(typed) ? '' : READ[key](`@${typed}`));
          problem.hidden = !!value;
          problem.textContent = value ? '' : t(key === 'filterLists' ? 'notAFilter' : 'notAChannel');
          if (!value) return;
          if (await save(a => (a.includes(value) ? a : [...a, value]))) input.value = ''; // keep what was typed when it didn't save
        };
        box.append(form);
      }
    }
  }

  /** Saves these values, and removes the readable names that belonged to them. */
  async function forget(values, isTheirs) {
    const { names } = await Z.read('names');
    return store.set({ ...values, names: Object.fromEntries(Object.entries(names).filter(([key]) => !isTheirs(key))) });
  }

  /* ---------- pictures and texts you marked ---------- */
  async function known() {
    const s = await Z.read('knownImages', 'knownTexts');
    $('clearKnown').hidden = !(s.knownImages.length + s.knownTexts.length);
    $('knownInfo').textContent = t('knownCount', s.knownImages.length.toLocaleString(), s.knownTexts.length.toLocaleString());
    lists();
  }
  $('exportKnown').onclick = async () => {
    const s = await Z.read('knownImages', 'knownTexts');
    const a = make('a', {
      href: URL.createObjectURL(new Blob([Z.writeDatabase(s.knownImages, s.knownTexts)], { type: 'application/json' })),
      download: 'zeef-list.json'
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  $('importKnown').onclick = () => $('knownFile').click();
  $('knownFile').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const add = Z.readDatabase(await file.text()),
        s = await Z.read('knownImages', 'knownTexts');
      const images = [...new Set([...s.knownImages, ...add.images])],
        texts = [...new Set([...s.knownTexts, ...add.texts])],
        total = images.length + texts.length;
      if (!(await store.set({ knownImages: images, knownTexts: texts }))) return;
      $('fileInfo').textContent = t('imported', (total - s.knownImages.length - s.knownTexts.length).toLocaleString(), total.toLocaleString());
    } catch {
      $('fileInfo').textContent = t('notADatabase');
    }
  };
  $('clearKnown').onclick = () => {
    if (confirm(t('clearSure'))) forget({ knownImages: [], knownTexts: [], knownThumbs: {} }, key => cfg.knownTexts.includes(key));
  };

  /* ---------- switches that need a permission ---------- */
  // The browser only allows the question directly after a click, so nothing may come before it.
  for (const [key, origins] of [
    ['everyPage', ['*://*/*']],
    ['images', Z.pictureOrigins()],
    ['synthidFeed', Z.pictureOrigins()],
    ['thumbnails', ['https://i.ytimg.com/*']]
  ]) {
    api.permissions.contains({ origins }).then(yes => {
      $(key).checked = !!cfg[key] && yes;
    });
    $(key).onchange = async () => {
      const want = $(key).checked && (await api.permissions.request({ origins }).catch(() => false));
      $(key).checked = want;
      store.set({ [key]: want });
    };
  }

  /* ---------- the optional text model ---------- */
  const showModel = (ready, text = ready ? t('guessReady') : '') => {
    $('getText').hidden = ready;
    $('removeText').hidden = !ready;
    $('textInfo').textContent = text;
  };
  $('getText').textContent = t('guessGet', Math.round(Z.textModel.size / 1e6));
  $('getText').onclick = async () => {
    $('getText').disabled = true;
    try {
      let last = -1;
      await Z.textModel.get(share => {
        const percent = Math.floor(share * 100);
        if (percent !== last) $('textInfo').textContent = t('guessBusy', (last = percent));
      });
      if (await store.set({ aiText: true })) showModel(true);
    } catch (e) {
      console.warn('Zeef: the text model was not downloaded.', e);
      showModel(false, t('guessFailed'));
    } finally {
      $('getText').disabled = false;
    }
  };
  $('removeText').onclick = async () => {
    await store.set({ aiText: false });
    await Z.textModel.remove().catch(() => false);
    showModel(false);
  };
  // The browser may have thrown the files away, for example when somebody cleared all data.
  Z.textModel.ready().then(
    ready => showModel(ready && cfg.aiText),
    () => showModel(false)
  );

  /* ---------- privacy ---------- */
  $('policy').href = `https://github.com/${Z.GITHUB}/blob/main/PRIVACY.md`;
  $('deleteAll').onclick = async () => {
    if (!confirm(t('deleteAllSure'))) return;
    await Z.textModel.remove().catch(() => false);
    await api.permissions.remove(ALL).catch(() => false);
    await Promise.all([api.storage.local.clear(), api.storage.session?.clear()]);
    location.reload();
  };

  /* ---------- help and ideas ---------- */
  // "GITHUB" comes from package.json, see scripts/build.mjs. The forms are in .github/ISSUE_TEMPLATE.
  $('help').hidden = !Z.GITHUB;
  $('github').href = `https://github.com/${Z.GITHUB}`;
  $('idea').href = `https://github.com/${Z.GITHUB}/issues/new?template=idea.md`;
  $('problem').href = `https://github.com/${Z.GITHUB}/issues/new?template=wrong.md`;

  /* ---------- voices and updates ---------- */
  function heard() {
    const all = Object.values(cfg.heard);
    $('heardInfo').textContent = t('voiceInfo', all.length, all.filter(Z.soundsAI).length);
    $('forget').hidden = !all.length;
  }
  function videos() {
    $('videosInfo').textContent = t('videosInfo', cfg.aiVideos.length.toLocaleString());
    $('forgetVideos').hidden = !cfg.aiVideos.length;
  }
  $('forgetVideos').onclick = () => forget({ aiVideos: [] }, key => key.startsWith('video:'));
  $('forget').onclick = () => store.set({ heard: {} });
  async function updates() {
    const s = await store.get(['listInfo', 'listFailed', 'rules', 'filters']);
    const lines = Object.values(s.filters || {}).flatMap(list => Object.values(list).flat());
    $('filterInfo').textContent = cfg.filterLists.length ? t('filterInfo', new Set(lines).size.toLocaleString()) : '';
    $('listInfo').textContent = s.listInfo?.at
      ? t(
          'updated',
          (s.listInfo.channels || 0).toLocaleString(),
          (s.listInfo.artists || 0).toLocaleString(),
          new Date(s.listInfo.at).toLocaleString()
        )
      : t('neverUpdated');
    if (s.listFailed && (cfg.community || cfg.artists)) $('listInfo').textContent += ` ${t('updateLate')}`;
    let version = Z.RULES_VERSION;
    try {
      version = Z.applyRules(cfg.autoRules && s.rules ? Z.checkRules(s.rules) : null);
    } catch {
      /* damaged: the built-in rules are in use */
    }
    $('version').textContent = t('version', api.runtime.getManifest().version, version);
  }
  $('refresh').onclick = async () => {
    $('listInfo').textContent = t('updating');
    const [list] = await Promise.all(['refresh', 'refreshRules'].map(type => api.runtime.sendMessage({ type }).catch(() => null)));
    if (list?.ok || !(cfg.community || cfg.artists)) updates();
    else $('listInfo').textContent = t('updateFailed');
  };

  showLevel();
  showOwnAi();
  heard();
  videos();
  await Promise.all([known(), updates(), Z.database(), Z.showStats(), Z.share()]);
  // Something changed here or in another tab: show it.
  api.storage.onChanged.addListener(changes => {
    for (const [k, c] of Object.entries(changes)) if (k in Z.DEFAULTS) Object.assign(cfg, Z.clean({ [k]: c.newValue }, [k]));
    cfg.voice ??= !phone;
    for (const el of document.querySelectorAll('[data-key]')) el.checked = cfg[el.dataset.key];
    for (const key of ['images', 'synthidFeed', 'thumbnails', 'everyPage']) if (changes[key]) $(key).checked = cfg[key];
    showLevel();
    showOwnAi();
    if (changes.stats) Z.showStats();
    if (changes.knownImages || changes.knownTexts) known();
    else lists();
    if (changes.heard) heard();
    if (changes.aiVideos) videos();
    if (changes.listInfo || changes.listFailed || changes.filters || changes.rules || changes.autoRules) updates();
  });
};
