/* Zeef - turns links of artists on Spotify into keys that can be compared, and reads the list of AI artists.
 * On YouTube Music an artist is a YouTube channel, so ../youtube/channels.js does that. */
(function (root) {
  const Z = (root.Zeef = root.Zeef || {});

  /** "https://open.spotify.com/artist/<id>" or "spotify:<id>" becomes "spotify:<id>". Anything else becomes ''. */
  function artistKey(input) {
    const m = (input || '')
      .trim()
      .match(/^(?:https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?artist\/|spotify:(?:artist:)?)([A-Za-z0-9]{22})(?![A-Za-z0-9])/);
    return m ? `spotify:${m[1]}` : ''; // ids are case sensitive
  }

  /** Reads "name,id" on every line. Only the id counts: an AI project may use the name of a real artist. */
  function parseArtists(text) {
    return new Set([...(text || '').matchAll(/,([A-Za-z0-9]{22})\s*$/gm)].map(m => `spotify:${m[1]}`));
  }

  /** The names in such a list, for people: { key: name }. */
  function artistNames(text) {
    const lines = (text || '').matchAll(/^(.*),([A-Za-z0-9]{22})\s*$/gm);
    return Object.fromEntries([...lines].map(([, name, id]) => [`spotify:${id}`, name.replace(/^"|"$/g, '').replaceAll('""', '"').slice(0, 80)]));
  }

  /** The key of anything that can be on your lists: a YouTube channel or an artist. */
  const listKey = input => artistKey(input) || Z.channelKey(input);

  Object.assign(Z, { artistKey, parseArtists, artistNames, listKey });
})(globalThis);
