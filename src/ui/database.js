/* Zeef - "Database" in the settings: everything Zeef saved, in one list that can be searched. Started by options.js.
 *
 * What somebody can read here comes from "names" (see settings.js), because the database itself mostly has codes.
 * The lists of others are long, so they are only searched after somebody typed something. */
Zeef.database = function () {
  const Z = Zeef,
    {
      t,
      ui: { api, store, make, $ }
    } = Z;
  const FIRST = 8, // rows at the start
    MORE = 50; // and after "Show more"
  const most = { mine: FIRST, others: FIRST };
  let others = null; // the downloaded lists, read when they are needed
  let turn = 0; // only the answer to the last question may be shown

  const youtube = key => `https://www.youtube.com/${key.startsWith('@') ? key : `channel/${key}`}`;
  const linkOf = key => (key.startsWith('spotify:') ? `https://open.spotify.com/artist/${key.slice(8)}` : youtube(key));

  /** Changes one saved value, starting from what is saved now: another tab may have changed it. */
  async function change(name, how, readable = '') {
    const s = await Z.read(name, 'names');
    const next = { [name]: how(s[name]) };
    if (readable in s.names) {
      delete s.names[readable];
      next.names = s.names;
    }
    await store.set(next);
  }
  const without = item => list => list.filter(x => x !== item);
  const withoutKey = key => object => Object.fromEntries(Object.entries(object).filter(([k]) => k !== key));

  /** Everything saved, newest first, as { kind, name, detail, link, picture, again, remove }. */
  async function rows() {
    const s = await Z.read('blocked', 'allowed', 'accounts', 'knownImages', 'knownThumbs', 'knownTexts', 'videos', 'aiVideos', 'heard', 'names');
    const readable = (key, otherwise) => (typeof s.names[key] === 'string' && s.names[key]) || artistName(key) || otherwise;
    const channels = (kind, list) =>
      s[list].map(item => {
        const key = Z.listKey(item) || item;
        return {
          kind,
          name: readable(key, key),
          detail: t(list === 'blocked' ? 'dbMine' : 'dbAlways'),
          code: key,
          link: linkOf(key),
          again: list === 'blocked',
          remove: () => change(list, without(item), key)
        };
      });
    return [
      ...channels('blocked', 'blocked').reverse(),
      ...s.accounts
        .map(key => {
          const [id, path] = key.split(/:\/(.*)/),
            site = Z.SITES.find(x => x.id === id);
          const link = site && `https://www.${site.hosts[0]}/${path}`;
          return {
            kind: 'accounts',
            name: path,
            detail: `${site?.name || id}. ${t('dbMine')}`,
            link,
            again: true,
            remove: () => change('accounts', without(key))
          };
        })
        .reverse(),
      ...s.knownImages
        .map(print => ({
          kind: 'pictures',
          name: t('whyPictureKnown'),
          picture: s.knownThumbs[print],
          remove: async () => {
            await change('knownImages', without(print));
            await change('knownThumbs', withoutKey(print));
          }
        }))
        .reverse(),
      ...s.knownTexts
        .map(print => ({
          kind: 'texts',
          name: readable(print, t('dbNoWords')),
          detail: t('whyText'),
          remove: () => change('knownTexts', without(print), print)
        }))
        .reverse(),
      ...['videos', 'aiVideos'].flatMap(list =>
        s[list]
          .map(id => ({
            kind: 'videos',
            name: readable(`video:${id}`, id),
            detail: t(list === 'videos' ? 'dbMine' : 'whyYoutube'),
            link: `https://www.youtube.com/watch?v=${id}`,
            again: list === 'videos',
            remove: () => change(list, without(id), `video:${id}`)
          }))
          .reverse()
      ),
      ...Object.entries(s.heard)
        .map(([key, h]) => ({
          kind: 'voices',
          name: key,
          detail: `${t(Z.soundsAI(h) ? 'dbVoiceHidden' : 'dbVoiceShown')} ${t('dbVoice', h.ai.length, h.human.length)}`,
          link: linkOf(key),
          remove: () => change('heard', withoutKey(key))
        }))
        .reverse(),
      ...channels('allowed', 'allowed').reverse()
    ];
  }

  /* ---------- the downloaded lists ---------- */

  const artistName = key => others?.names[key] || '';
  async function loadOthers() {
    if (others) return;
    const s = await store.get(['listText', 'listArtists', 'artistNames']);
    const lines = text => (typeof text === 'string' ? text.split('\n') : []);
    others = {
      names: s.artistNames && typeof s.artistNames === 'object' ? s.artistNames : {},
      channels: lines(s.listText),
      artists: [...new Set([...lines(s.listArtists), ...Z.knownArtists])]
    };
  }
  /** Finds a name or a link in the downloaded lists. */
  function searchOthers(text) {
    const key = Z.listKey(text).toLowerCase(),
      fits = k => k.toLowerCase().includes(key || text) || (!key && artistName(k).toLowerCase().includes(text));
    const found = [];
    for (const [detail, list] of [
      ['dbArtistList', others.artists],
      ['dbChannelList', others.channels]
    ])
      for (const k of list) {
        if (!fits(k)) continue;
        found.push({ name: artistName(k) || k, detail: t(detail), link: linkOf(k), key: k });
        if (found.length > most.others) return found; // one more than fits, so that we know there is more
      }
    return found;
  }

  /* ---------- on the screen ---------- */

  function line(row, action, onclick) {
    const name = row.link ? make('a', { href: row.link, target: '_blank', rel: 'noreferrer' }, row.name) : make('span', {}, row.name);
    const button = make('button', { className: 'plain', onclick }, action);
    button.setAttribute('aria-label', `${action}: ${row.name}`);
    const text = make('div', {}, name);
    if (row.detail && row.detail !== row.name) text.append(make('span', { className: 'soft' }, row.detail));
    const li = make('li', {});
    if (row.picture) li.append(make('img', { src: row.picture, alt: '' }));
    li.append(text, button);
    return li;
  }

  async function show() {
    const mine = ++turn,
      text = $('dbSearch').value.trim().toLowerCase(),
      kind = $('dbKind').value;
    await loadOthers();
    const all = await rows();
    if (mine !== turn) return; // somebody typed on
    const key = Z.listKey($('dbSearch').value).toLowerCase(); // a link that was pasted
    const found = all.filter(
      r =>
        (!kind || r.kind === kind) &&
        (!text || `${r.name} ${r.detail || ''} ${r.code || ''}`.toLowerCase().includes(key || text) || (key && r.link?.toLowerCase().includes(text)))
    );
    $('dbRows').replaceChildren(...found.slice(0, most.mine).map(r => line(r, t(r.again ? 'showAgain' : 'remove'), () => r.remove())));
    $('dbInfo').textContent = !all.length ? t('dbEmpty') : !found.length ? t('dbNone') : t('dbFound', found.length.toLocaleString());
    $('dbMore').hidden = found.length <= most.mine;

    const listed = text.length > 2 ? searchOthers(key ? $('dbSearch').value.trim() : text) : [];
    $('dbListed').hidden = !listed.length;
    $('dbOthers').replaceChildren(
      ...listed
        .slice(0, most.others)
        .map(r => line(r, t('allowChannel'), () => api.runtime.sendMessage({ type: 'allow', key: r.key, name: r.name }).catch(() => false)))
    );
    $('dbOthersMore').hidden = listed.length <= most.others;
  }
  const restart = () => {
    most.mine = most.others = FIRST;
    show();
  };
  for (const [button, list] of [
    ['dbMore', 'mine'],
    ['dbOthersMore', 'others']
  ])
    $(button).onclick = () => {
      most[list] += MORE;
      show();
    };

  $('dbSearch').placeholder = t('dbSearch');
  $('dbSearch').setAttribute('aria-label', t('dbSearch'));
  $('dbKind').setAttribute('aria-label', t('dbKind'));
  const KINDS = {
    '': 'dbAll',
    blocked: 'mineChannels',
    accounts: 'mineAccounts',
    pictures: 'dbPictures',
    texts: 'dbTexts',
    videos: 'dbVideos',
    voices: 'voiceTitle',
    allowed: 'allowedTitle'
  };
  if (!Z.HAS_VOICE) delete KINDS.voices;
  $('dbKind').append(...Object.entries(KINDS).map(([value, name]) => make('option', { value }, t(name))));
  let wait = 0;
  $('dbSearch').oninput = () => {
    clearTimeout(wait);
    wait = setTimeout(restart, 150);
  };
  $('dbKind').onchange = restart;
  api.storage.onChanged.addListener(changes => {
    if (changes.listText || changes.listArtists || changes.artistNames) others = null;
    if (Object.keys(changes).some(k => (k in Z.STORED && k !== 'stats') || k === 'listArtists')) show();
  });
  return show();
};
