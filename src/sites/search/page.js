/* Zeef - what only search engines need: finding the block with the AI answer, and pictures from websites for AI pictures.
 * What an adapter can do is described in ../../page/content.js. */
(function () {
  const Z = globalThis.Zeef;

  /** The largest block around an AI heading that contains no ordinary search result. For sites whose names change daily. */
  function aroundHeadings(site) {
    const found = [];
    for (const h of document.querySelectorAll('h1, h2, [role="heading"]')) {
      if (!site.heads.includes(Z.norm(h.textContent)) || h.closest('a')) continue;
      let box = h.closest('[data-zeef]');
      if (!box) for (let p = h; p && !p.matches(site.headStop) && !p.querySelector(site.headResult); p = p.parentElement) box = p;
      if (box) found.push(box);
    }
    return found;
  }

  /** What was asked. The rest of the address changes with every visit, and an answer should count once. */
  function question() {
    const words = new URLSearchParams(location.search);
    return words.get('q') || words.get('p') || location.pathname;
  }

  function hideAnswers() {
    const { site, hide, settings } = Z.page;
    if (!settings().answers || Z.usesAi(settings(), site.id)) return 0;
    const found = [...(site.answers ? document.querySelectorAll(site.answers) : []), ...(site.heads ? aroundHeadings(site) : [])];
    // One answer can match twice, as a box inside a box. The outer one is enough.
    const boxes = [...new Set(found)].filter(box => !found.some(other => other !== box && other.contains(box)));
    for (const box of boxes) hide(box, ['whyAnswer'], question());
    return boxes.length;
  }

  /** The addresses of a picture and of its page. Google has the page in an attribute, Bing in a small piece of data.
   *  Both also have a link to a larger version, with one of the addresses in it. */
  function addressesOf(tile) {
    const found = [tile.getAttribute('data-lpage')];
    try {
      found.push(JSON.parse(tile.querySelector('a[m]').getAttribute('m')).purl);
    } catch {
      /* no such data: this isn't Bing, or it changed */
    }
    const larger = tile.querySelector('a[href*="mediaurl="], a[href*="imgrefurl="]');
    if (larger) {
      const query = new URL(larger.href).searchParams;
      found.push(query.get('mediaurl'), query.get('imgrefurl'));
    }
    return found.filter(Boolean);
  }
  function hidePictures() {
    const { site, hide, settings } = Z.page;
    if (!settings().aiSites || !site.tiles) return 0;
    let count = 0;
    for (const tile of document.querySelectorAll(site.tiles)) {
      const addresses = addressesOf(tile),
        name = Z.generatorOf(...addresses);
      if (name || tile.hasAttribute('data-zeef')) hide(tile, name ? ['whySite', name] : null, addresses[0], true); // the tile may be used again
      if (name) count++;
    }
    return count;
  }

  (Z.adapters ??= {}).search = { extra: () => hideAnswers() + hidePictures() };
})();
