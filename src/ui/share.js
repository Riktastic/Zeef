/* Zeef - "Give back" in the settings: helps somebody share what they hid with the makers of the lists. Started by options.js.
 *
 * The makers are volunteers, so this page protects their time:
 *   - only what somebody hid or allowed by hand can be shared, never what Zeef guessed
 *   - one at a time and with evidence, because that is what they ask for
 *   - nothing is sent by Zeef. It fills in the maker's own form, and a person reads it and sends it */
(function () {
  const Z = (globalThis.Zeef = globalThis.Zeef || {});

  /** Who made what. "add" and "correct" are for suggestions, see suggestion(). */
  const MAKERS = {
    channels: {
      name: 'AiSList',
      licence: 'CC BY-NC 4.0',
      what: 'makerChannels',
      home: 'https://github.com/Override92/AiSList',
      rules: 'https://github.com/Override92/AiSList#how-to-contribute',
      support: 'https://ko-fi.com/R6R41JCKWA'
    },
    artists: {
      name: 'loved.music',
      licence: 'CC BY 4.0',
      what: 'makerArtists',
      home: 'https://loved.music',
      rules: 'https://github.com/gounetmusic/loved-music-ai-artists#how-artists-get-on-the-list',
      email: 'contact@loved.music'
    },
    pictures: {
      name: 'Huge AI Blocklist',
      licence: 'CC0',
      what: 'makerPictures',
      home: 'https://github.com/laylavish/uBlockOrigin-HUGE-AI-Blocklist',
      rules: 'https://github.com/laylavish/uBlockOrigin-HUGE-AI-Blocklist#contributing'
    },
    filters: { name: 'Stevo’s AI Blocklist', licence: 'MIT', what: 'makerFilters', home: 'https://github.com/Stevoisiak/Stevos-AI-Blocklist' },
    known: { name: 'Zoundhub', licence: 'CC BY 4.0', what: 'makerKnown', home: 'https://github.com/xoundbyte/zoundhub' }
  };
  // In English, because the makers work in English.
  const REASONS = { voice: 'AI voice', visuals: 'AI visuals', scripts: 'AI scripts', music: 'AI music', mass: 'mass-produced content' };
  const SIGNED = 'Suggested by a user of Zeef, a browser extension that uses this list.';

  /** Is this evidence? For a channel it must be a video, for an artist any page. Returns a clean address or ''. */
  function evidence(text, isArtist) {
    let u;
    try {
      u = new URL((text || '').trim());
    } catch {
      return '';
    }
    if (u.protocol !== 'https:') return '';
    if (isArtist) return u.href;
    const id = u.href.match(/^https:\/\/(?:(?:www|m|music)\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/)|youtu\.be\/)([\w-]{11})(?![\w-])/)?.[1];
    return id ? `https://www.youtube.com/watch?v=${id}` : '';
  }

  /** Fills in the maker's form. item: { key, name, link, remove }. Gives { title, body, github, email }. */
  function suggestion(item, { reasons = [], proof = '', sure = 'high', words = '' }) {
    const isArtist = item.key.startsWith('spotify:'),
      why = reasons
        .map(r => REASONS[r])
        .filter(Boolean)
        .join(', '),
      own = words.trim().slice(0, 1000);
    const lines = [
      `- ${isArtist ? 'Artist' : 'Channel'}: ${isArtist && item.name !== item.key ? `${item.name}, ` : ''}${item.link}`,
      isArtist && `- Spotify artist id: ${item.key.slice(8)}`,
      !item.remove && `- Reason: ${why}`,
      proof && `- Evidence: ${proof}`,
      !item.remove && `- Confidence level: ${sure}`
    ].filter(Boolean);
    const body = `${lines.join('\n')}\n${own ? `\n${own}\n` : ''}\n${SIGNED}`;
    const called = isArtist ? item.name : item.key;
    const title = isArtist
      ? `${item.remove ? 'Correction' : 'Suggestion'}: ${called}`
      : item.remove
        ? `Remove ${called} from blocklist`
        : `Add ${called} to Blocklist`;
    const page = isArtist
      ? 'https://github.com/gounetmusic/loved-music-ai-artists/issues/new?'
      : `https://github.com/Override92/AiSList/issues/new?template=${item.remove ? 'removal-request' : 'report-ai-channel'}.md&`;
    return {
      title,
      body,
      github: `${page}title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`,
      email: isArtist ? `mailto:${MAKERS.artists.email}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}` : ''
    };
  }

  /** What can be shared: what somebody hid that isn't on a list yet, and what is on a list although somebody always wants to see it. */
  function shareable({ blocked, allowed, shared, names }, lists) {
    const row = remove => input => {
      const key = Z.listKey(input),
        isArtist = key.startsWith('spotify:');
      if (!key || key in shared || (isArtist ? lists.artists : lists.channels).has(key) !== remove) return [];
      const link = isArtist
        ? `https://open.spotify.com/artist/${key.slice(8)}`
        : `https://www.youtube.com/${key.startsWith('@') ? key : `channel/${key}`}`;
      return [{ key, name: names[key] || key, link, remove }];
    };
    return [...blocked.flatMap(row(false)).reverse(), ...allowed.flatMap(row(true)).reverse()];
  }

  /* ---------- on the screen ---------- */

  async function share() {
    const {
      t,
      ui: { store, make, $ }
    } = Z;
    const outside = (href, text) => make('a', { href, target: '_blank', rel: 'noreferrer' }, text);
    let lists = null,
      open = '', // the row whose form is open
      opened = null; // that form: kept when the page is drawn again, or somebody would lose what they typed

    async function load() {
      const s = await store.get(['listText', 'listArtists', 'artistNames']);
      const set = text => new Set(typeof text === 'string' ? text.split('\n') : []);
      return { channels: set(s.listText), artists: set(s.listArtists), names: s.artistNames || {} };
    }
    /** Remembers what somebody did with a suggestion, so that it isn't offered again. null forgets it. */
    async function remember(key, what) {
      const { shared } = await Z.read('shared');
      delete shared[key];
      await store.set({ shared: what ? { ...shared, [key]: { what, at: Date.now() } } : shared });
    }

    function form(item) {
      const isArtist = item.key.startsWith('spotify:'),
        maker = isArtist ? MAKERS.artists : MAKERS.channels;
      const reasons = Object.keys(REASONS)
        .filter(r => !isArtist || ['voice', 'visuals', 'music', 'mass'].includes(r))
        .map(r => make('label', {}, make('input', { type: 'checkbox', value: r }), t(`share_${r}`)));
      const proof = make('input', { type: 'url', placeholder: 'https://', spellcheck: false }),
        sure = make('select', {}, ...['high', 'medium'].map(v => make('option', { value: v }, t(`sure_${v}`)))),
        words = make('textarea', { rows: 3, maxLength: 1000 }),
        problem = make('p', { className: 'problem', hidden: true }),
        send = make('button', { className: 'button main', type: 'submit' }, t('shareOpen')),
        mail = make('button', { className: 'button', type: 'button', hidden: !isArtist }, t('shareEmail')),
        copy = make('button', { className: 'plain', type: 'button' }, t('shareCopy'));
      problem.setAttribute('role', 'status');
      const field = (name, input) => make('label', { className: 'field' }, make('b', {}, t(name)), input);

      /** The filled in suggestion, or null with an explanation when something is missing. */
      function filled() {
        const chosen = reasons.map(l => l.firstChild).filter(c => c.checked),
          link = evidence(proof.value, isArtist);
        const missing =
          !item.remove && !chosen.length
            ? 'shareNoReason'
            : !link && (!isArtist || proof.value.trim())
              ? isArtist
                ? 'shareNoLink'
                : 'shareNoVideo'
              : item.remove && words.value.trim().length < 20
                ? 'shareNoWords'
                : '';
        problem.hidden = !missing;
        problem.textContent = missing && t(missing);
        return missing ? null : suggestion(item, { reasons: chosen.map(c => c.value), proof: link, sure: sure.value, words: words.value });
      }
      const go = async address => {
        const s = filled();
        if (!s) return;
        if (address === 'email') location.href = s.email;
        else window.open(s[address], '_blank', 'noreferrer');
        open = '';
        opened = null;
        await remember(item.key, 'shared');
      };
      mail.onclick = () => go('email');
      copy.onclick = async () => {
        const s = filled();
        if (!s) return;
        const done = await navigator.clipboard.writeText(`${s.title}\n\n${s.body}`).then(
          () => true,
          () => false
        );
        copy.textContent = t(done ? 'repCopied' : 'shareCopyFail');
      };
      const f = make(
        'form',
        { className: 'share', noValidate: true },
        make(
          'p',
          { className: 'soft' },
          t(item.remove ? 'shareWrongRules' : isArtist ? 'shareArtistRules' : 'shareChannelRules'),
          ' ',
          outside(maker.rules, t('shareRules'))
        ),
        ...(item.remove ? [] : [make('fieldset', {}, make('legend', {}, t('shareWhy')), ...reasons)]),
        field(isArtist ? 'shareLink' : 'shareVideo', proof),
        ...(item.remove ? [] : [field('shareSure', sure)]),
        field(item.remove ? 'shareWordsWrong' : 'shareWords', words),
        problem,
        make('p', { className: 'soft' }, t(isArtist ? 'sharePublicArtist' : 'sharePublic')),
        make('div', { className: 'two' }, send, mail, copy)
      );
      f.oninput = () => {
        problem.hidden = true;
      };
      f.onsubmit = e => {
        e.preventDefault();
        go('github');
      };
      return f;
    }

    async function show() {
      if (location.hash !== '#share') return; // the lists are long, so they are only read when somebody looks here
      lists ??= await load();
      const s = await Z.read('blocked', 'allowed', 'shared', 'names');
      const items = shareable({ ...s, names: { ...lists.names, ...s.names } }, lists);
      $('shareNone').hidden = !!items.length;
      $('shareRows').replaceChildren(
        ...items.map(item => {
          const isArtist = item.key.startsWith('spotify:'),
            maker = (isArtist ? MAKERS.artists : MAKERS.channels).name;
          const li = make(
            'li',
            {},
            make('div', {}, outside(item.link, item.name), make('span', { className: 'soft' }, t(item.remove ? 'shareWrong' : 'shareMissing', maker)))
          );
          const start = make('button', { className: 'button', onclick: () => toggle(item.key) }, t(item.remove ? 'shareCorrect' : 'shareStart'));
          const no = make('button', { className: 'plain', onclick: () => remember(item.key, 'no') }, t(item.remove ? 'shareSkip' : 'shareNotAI'));
          for (const b of [start, no]) b.setAttribute('aria-label', `${b.textContent}: ${item.name}`);
          start.setAttribute('aria-expanded', open === item.key);
          li.append(start, no);
          if (open === item.key) li.append((opened ??= form(item)));
          return li;
        })
      );
      const done = Object.entries(s.shared).filter(([, x]) => x?.what === 'shared');
      $('shareDone').hidden = !done.length;
      $('shareDoneRows').replaceChildren(
        ...done.reverse().map(([key, x]) => {
          const name = s.names[key] || lists.names[key] || key;
          const back = make('button', { className: 'plain', onclick: () => remember(key, null) }, t('shareBack'));
          back.setAttribute('aria-label', `${t('shareBack')}: ${name}`);
          return make('li', {}, make('div', {}, name, make('span', { className: 'soft' }, t('shareOn', new Date(x.at).toLocaleDateString()))), back);
        })
      );
    }
    const toggle = key => {
      open = open === key ? '' : key;
      opened = null;
      show();
    };

    $('makers').append(
      ...Object.values(MAKERS).map(m =>
        make(
          'li',
          {},
          make('div', {}, outside(m.home, m.name), make('span', { className: 'soft' }, `${t(m.what)} (${m.licence})`)),
          ...(m.support ? [make('a', { className: 'button', href: m.support, target: '_blank', rel: 'noreferrer' }, t('makerSupport'))] : [])
        )
      )
    );
    addEventListener('hashchange', show);
    (globalThis.browser ?? globalThis.chrome).storage.onChanged.addListener(changes => {
      if (changes.listText || changes.listArtists) lists = null;
      if (['blocked', 'allowed', 'shared', 'listText', 'listArtists'].some(k => k in changes)) show();
    });
    await show();
  }

  Object.assign(Z, { suggestion, shareable, evidence, share });
})();
