/* Zeef - reads filter lists in the format of uBlock Origin and AdGuard: "website##what to hide".
 *
 * Only the simple lines are used: ordinary CSS, for websites that Zeef knows. Lines that block connections, run scripts
 * or count for every website are skipped. So a list can hide something, and nothing else. */
(function (root) {
  const Z = (root.Zeef = root.Zeef || {});
  const SAFE = /^[^{}<\\;]{1,1000}$/; // without these characters a selector can't turn into other CSS
  // What only a real ad blocker understands.
  const SPECIAL = /^[+^]|:(-abp|has-text|contains|upward|nth-ancestor|remove|style|matches-|xpath|min-text|watch-|others|if|remove-)/;

  /** Does a website of ours belong to a name from a list? "example.*" stands for every country. */
  function isName(name, wanted) {
    const same = d => name === d || name.endsWith(`.${d}`) || `www.${name}` === d;
    if (!wanted.endsWith('.*')) return same(wanted);
    const base = wanted.slice(0, -1); // "www.example."
    const at = `.www.${name}`.indexOf(`.${base}`);
    return at >= 0 && /^[a-z]{2,4}(\.[a-z]{2,3})?$/.test(`.www.${name}`.slice(at + 1 + base.length));
  }

  /** Gives { id of the website: [selectors] }. */
  function parseFilters(text) {
    const found = {},
      not = {};
    for (const line of (text || '').split(/\r?\n/)) {
      const m = line.match(/^([^\s#!/|@]+)(##|#@#)(.+)$/);
      if (!m) continue;
      const selector = m[3].trim(),
        names = m[1].toLowerCase().split(',');
      if (!SAFE.test(selector) || SPECIAL.test(selector)) continue;
      for (const site of Z.SITES) {
        const ours = site.hosts.map(h => (site.sub ? `${site.sub}.${h}` : h));
        const matches = list => list.some(n => ours.some(h => isName(h, n)));
        if (!matches(names.filter(n => !n.startsWith('~'))) || matches(names.filter(n => n.startsWith('~')).map(n => n.slice(1)))) continue;
        ((m[2] === '##' ? found : not)[site.id] ??= new Set()).add(selector);
      }
    }
    return Object.fromEntries(Object.entries(found).map(([id, all]) => [id, [...all].filter(s => !not[id]?.has(s))]));
  }

  /** The address of a list, or ''. Lists come from GitHub, and a link to the ordinary page of a file is fine too. */
  function filterAddress(input) {
    const m = (input || '')
      .trim()
      .match(/^https:\/\/(?:github\.com\/([\w.-]+\/[\w.-]+)\/(?:blob|raw)|raw\.githubusercontent\.com\/([\w.-]+\/[\w.-]+))\/([\w./%-]+\.txt)$/);
    return m && !m[3].includes('..') ? `https://raw.githubusercontent.com/${m[1] || m[2]}/${m[3]}` : '';
  }

  Object.assign(Z, { parseFilters, filterAddress });
})(globalThis);
