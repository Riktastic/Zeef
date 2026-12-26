/* Zeef - site rules that update themselves.
 *
 * Websites change often, and waiting for a store to approve a new version takes days. So Zeef downloads one small
 * file, rules.json, from its own GitHub project once a day. That file may ONLY contain:
 *   - where to look on websites Zeef already supports (CSS selectors)
 *   - the texts of AI labels, AI headings and hashtags
 * It can't contain code, add websites or ask for permissions. Anything unexpected makes Zeef refuse the whole file
 * and keep the rules it has. The worst a bad file can do is hide too much or too little.
 */
(function (root) {
  const Z = (root.Zeef = root.Zeef || {});
  const FORMAT = 2; // raise this only when old versions of Zeef can't read the new file
  const SELECTORS = [
    'posts',
    'ignore',
    'account',
    'author',
    'owner',
    'shortsOwner',
    'description',
    'headStop',
    'headResult',
    'answers',
    'tiles',
    'cards',
    'artist',
    'playing',
    'keep'
  ];
  const LISTS = ['css', 'heads', 'feeds', 'says'];
  const SAFE = /^[^{}<\\;]{1,3000}$/; // without these characters a selector can't turn into other CSS

  const bundled = { labels: Z.words.labels, hashtags: Z.words.hashtags, sites: Object.fromEntries(Z.SITES.map(s => [s.id, pick(s)])) };
  function pick(site) {
    return Object.fromEntries([...SELECTORS, ...LISTS].filter(k => site[k]).map(k => [k, site[k]]));
  }

  /** A list of short texts. */
  const texts = (a, min, max) =>
    Array.isArray(a) && a.length <= 1000 && a.every(t => typeof t === 'string' && t.trim().length >= min && t.length <= max);

  /** Returns a clean copy, or throws with the reason. Everything not named here is refused. */
  function checkRules(r) {
    const no = why => {
      throw new Error(`The rules were refused: ${why}.`);
    };
    if (!r || typeof r !== 'object' || r.format !== FORMAT || !Number.isInteger(r.version) || r.version < 1) no('unknown format');
    for (const k of Object.keys(r)) if (!['format', 'version', 'labels', 'hashtags', 'sites'].includes(k)) no(`unexpected part “${k}”`);
    if (!texts(r.labels, 2, 80) || !texts(r.hashtags, 2, 60)) no('wrong labels or hashtags');
    const sites = {};
    for (const [id, s] of Object.entries(r.sites || {})) {
      if (!Object.hasOwn(bundled.sites, id)) continue; // a site that only a newer Zeef knows
      sites[id] = {};
      for (const [k, v] of Object.entries(s)) {
        const good = SELECTORS.includes(k)
          ? texts([v], 1, 3000) && SAFE.test(v)
          : LISTS.includes(k) && texts(v, k === 'heads' ? 2 : 1, 500) && v.every(x => SAFE.test(x));
        if (!good) no(`wrong “${k}” for ${id}`);
        sites[id][k] = v;
      }
    }
    return { format: FORMAT, version: r.version, labels: r.labels, hashtags: r.hashtags, sites };
  }

  /** Uses downloaded rules, or with null the ones Zeef came with. "ok" tests a selector and is only given inside a page. */
  function applyRules(r, ok = () => true) {
    const use = r && r.version > Z.RULES_VERSION ? r : bundled;
    Z.words.labels = use.labels;
    Z.words.hashtags = use.hashtags;
    for (const site of Z.SITES) {
      for (const k of [...SELECTORS, ...LISTS]) delete site[k];
      Object.assign(site, bundled.sites[site.id]);
      for (const [k, v] of Object.entries(use.sites[site.id] || {})) {
        if (k === 'css' ? v.every(ok) : LISTS.includes(k) || k === 'headStop' || ok(v)) site[k] = v;
      }
    }
    return use === bundled ? Z.RULES_VERSION : use.version;
  }

  Object.assign(Z, { RULES_FORMAT: FORMAT, checkRules, applyRules, bundledRules: () => ({ format: FORMAT, version: Z.RULES_VERSION, ...bundled }) });
})(globalThis);
