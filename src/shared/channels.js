/* Zeef - turns links and names into keys that can be compared, for YouTube channels and accounts on other sites. */
(function (root) {
  /** Turns "@Name", a channel URL or path, or "UC..." into one comparable key, or '' when it is no channel. */
  function channelKey(input) {
    let s = (input || '').trim();
    try {
      s = decodeURIComponent(s);
    } catch {
      /* keep the raw text */
    }
    let m = s.match(/(?:^|\/channel\/)(UC[\w-]{22})(?![\w-])/);
    if (m) return m[1]; // ids are case sensitive
    m = s.match(/(?:^|youtube\.com\/|^\/)@([^\s/?#,|;"'<>]+)/i);
    return m ? '@' + m[1].normalize('NFC').toLowerCase() : '';
  }

  /** The account behind a link, as "site:/path". Only the part that names the account is kept; '' when it names none. */
  function accountKey(siteId, href) {
    let u;
    try {
      u = new URL(href, 'https://site.invalid');
    } catch {
      return '';
    }
    let path = u.pathname;
    try {
      path = decodeURIComponent(path);
    } catch {
      /* keep the raw text */
    }
    const part = path.split('/').filter(Boolean);
    if (siteId === 'facebook' && part[0] === 'profile.php') return u.searchParams.get('id') ? `facebook:/${u.searchParams.get('id')}` : '';
    if (siteId === 'facebook' && ['groups', 'hashtag', 'watch', 'events', 'stories', 'photo', 'reel', 'permalink.php', 'story.php'].includes(part[0]))
      return '';
    const two = ['in', 'company', 'user', 'people'].includes(part[0]); // "/in/name" and "/user/name", but "/name"
    if (!part.length || (two && part.length < 2)) return '';
    return `${siteId}:/${part
      .slice(0, two ? 2 : 1)
      .join('/')
      .normalize('NFC')
      .toLowerCase()}`;
  }

  /** One channel per line. Comments and lines that are no channel are skipped. */
  function parseList(text) {
    const out = new Set();
    for (const line of (text || '').split(/\r?\n/)) {
      if (/^\s*(#|!|\/\/|$)/.test(line)) continue;
      const k = channelKey(line);
      if (k) out.add(k);
    }
    return out;
  }

  root.Zeef = Object.assign(root.Zeef || {}, { channelKey, accountKey, parseList });
})(globalThis);
