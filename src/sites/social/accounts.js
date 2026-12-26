/* Zeef - turns links to accounts on social media into keys that can be compared. */
(function (root) {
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

  root.Zeef = Object.assign(root.Zeef || {}, { accountKey });
})(globalThis);
