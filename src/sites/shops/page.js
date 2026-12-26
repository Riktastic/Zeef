/* Zeef - what only web shops need: finding a summary by the sentence that says AI wrote it.
 * What an adapter can do is described in ../../page/content.js. */
(function () {
  const Z = globalThis.Zeef;

  // The same sentence in languages we have not seen yet: "AI", "generated" and "reviews" in one short text.
  const isAI = /(^|[^\p{L}])(ai|a\.i\.|ki|ia)([^\p{L}]|$)/u,
    isMade = /gener|génér|gegenereerd|samengevat|erstellt|wygener|skapa/u,
    isReview = /review|recensie|beoordeling|rezension|bewertung|commentaire|\bavis\b|opini|reseña|valoraci|recension|recenz/u;

  function saysAI(text, says) {
    if (text.length < 12 || text.length > 160) return false;
    const t = Z.norm(text);
    return says.some(s => t.includes(s)) || (isAI.test(t) && isMade.test(t) && isReview.test(t));
  }

  /** The summary around such a sentence: as large as possible, without anything that isn't part of it.
   *  Returns null when only the sentence itself would be hidden. The summary would then stay, without its warning. */
  function around(label, site) {
    let box = label;
    for (let p = label.parentElement; p && p !== document.body; p = p.parentElement) {
      const other =
        p.querySelector(site.keep) ||
        p.querySelectorAll('h2, h3, h4, [role="heading"]').length > 1 || // the next part of the page
        p.textContent.length > 2500 ||
        [...p.querySelectorAll('img')].some(i => i.width > 60);
      if (other) break;
      box = p;
    }
    return box.textContent.trim().length > label.textContent.trim().length + 40 ? box : null;
  }

  function hideSummaries() {
    const { site, hide, settings } = Z.page;
    if (!settings().summaries || !document.body) return 0;
    const boxes = new Set();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const el = n.parentElement;
      if (!el || !saysAI(n.nodeValue, site.says) || /^(script|style)$/.test(el.localName) || el.closest(site.ignore)) continue;
      const box = el.closest('[data-zeef]') || around(el, site);
      if (box) boxes.add(box);
    }
    for (const box of boxes) hide(box, ['whySummary'], location.pathname);
    return boxes.size;
  }

  (Z.adapters ??= {}).shops = { extra: hideSummaries };
})();
