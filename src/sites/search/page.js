/* Zeef - what only search engines need: finding the block with the AI answer.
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

  function hideAnswers() {
    const { site, hide, settings } = Z.page;
    if (!settings().answers) return 0;
    const found = [...(site.answers ? document.querySelectorAll(site.answers) : []), ...(site.heads ? aroundHeadings(site) : [])];
    // One answer can match twice, as a box inside a box. The outer one is enough.
    const boxes = [...new Set(found)].filter(box => !found.some(other => other !== box && other.contains(box)));
    for (const box of boxes) hide(box, Z.t('whyAnswer'));
    return boxes.length;
  }

  (Z.adapters ??= {}).search = { extra: hideAnswers };
})();
