/* Zeef - what only music websites need: songs, albums and artists of somebody on the list of AI artists.
 * What an adapter can do is described in ../../page/content.js. */
(function () {
  const Z = globalThis.Zeef;
  const verdicts = new Map(); // artist -> why it is hidden, or '' when it is fine
  let inLists = new Map(); // item in a list -> its artists, for the scan that is running
  let told = ''; // the artist of the last message about the song that plays

  /** The artists behind the links in an element. a.href is the complete address, also when the page has a short one. */
  const artistsIn = el => [...new Set([...el.querySelectorAll(Z.page.site.artist)].map(a => Z.listKey(a.href)).filter(Boolean))];
  const hitOf = post => (inLists.get(post) || []).find(k => verdicts.get(k)) || '';
  const pageArtist = () => Z.listKey(location.href);
  const player = () => document.querySelector(Z.page.site.playing);
  /** The name of an artist, as the page has it. */
  const nameOn = key =>
    [...document.querySelectorAll(Z.page.site.artist)].find(a => Z.listKey(a.href) === key && a.textContent.trim())?.textContent.trim() || '';
  const nameOf = key => [...(player()?.querySelectorAll(Z.page.site.artist) || [])].find(a => Z.listKey(a.href) === key)?.textContent.trim() || '';

  /** Asks the background about artists we have not seen yet, all in one message. */
  async function lookUp(keys) {
    const ask = [...new Set(keys)].filter(k => k && !verdicts.has(k));
    if (!ask.length) return;
    const found = await Z.page.send({ type: 'check', keys: ask });
    if (found) for (const k of ask) verdicts.set(k, found[k] || '');
  }

  /** A message on the page of an AI artist, and once for each AI artist that plays. The music is never stopped. */
  function tell(open, playing) {
    const listed = k => verdicts.get(k) === 'whyArtist';
    const now = playing.find(listed) || '';
    if (now !== told) {
      told = now;
      document.querySelector('#zeef-note[data-kind="playing"]')?.remove();
      if (now) return Z.note(now, Z.t('notePlaying', nameOf(now)), 'playing');
    }
    if (document.querySelector('#zeef-note[data-kind="playing"]')) return;
    if (listed(open)) Z.note(open, Z.t('noteArtist'), 'artist');
    else document.querySelector('#zeef-note[data-kind="artist"]')?.remove();
  }

  (Z.adapters ??= {}).music = {
    counts: 'music',
    id: post => post.querySelector('a[href*="/track/"], a[href*="watch?v="], a[href*="/album/"]')?.href.split('&')[0] || artistsIn(post)[0],
    load: () => verdicts.clear(),
    async prepare(posts) {
      inLists = new Map(posts.map(el => [el, artistsIn(el)]));
      const box = player(),
        playing = box ? artistsIn(box) : [],
        open = pageArtist();
      await lookUp([...inLists.values()].flat().concat(playing, open));
      tell(open, playing);
    },
    print: post => `${hitOf(post)}|${inLists.get(post) || ''}`,
    reason(post) {
      const hit = hitOf(post);
      return hit ? [verdicts.get(hit) === 'whyMine' ? 'whyArtistMine' : 'whyArtist'] : null;
    },
    whose: post => artistsIn(post)[0] || '',
    hideAll: key => ({ type: 'block', key, name: nameOn(key) }),
    showAgain: post => (hitOf(post) ? { type: 'allow', key: hitOf(post), name: nameOn(hitOf(post)) } : null),
    open: pageArtist,
    openName: () => (pageArtist() ? document.querySelector('main h1, h1')?.textContent.trim() || Z.page.site.name : ''),
    clicked: (target, post) => {
      const link = target.closest(Z.page.site.artist);
      return link ? Z.listKey(link.href) : post ? artistsIn(post)[0] || '' : pageArtist();
    }
  };
})();
