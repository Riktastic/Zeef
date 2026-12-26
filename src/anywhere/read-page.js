/* Zeef - finds the article on a page that Zeef doesn't know, and what the page says about itself.
 * Every website is built differently, so this only uses what most websites share. checks/evidence.js judges the result. */
(function (root) {
  /** Collects what pageSigns() needs. Quotes, code and comments are skipped: those are not the author's words. */
  function readPage(doc = document) {
    const main = doc.querySelector('article, main, [role="main"]') || doc.body;
    const skip = 'script, style, noscript, code, pre, blockquote, q, textarea, nav, [class*="comment" i], [id*="comment" i], #zeef-note, #zeef-image';
    const walk = doc.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    let text = '';
    for (let n; (n = walk.nextNode()) && text.length < 400000;) if (n.nodeValue.trim() && !n.parentElement.closest(skip)) text += n.nodeValue + ' ';
    // Hidden page data (schema.org) and the author's name.
    const json = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent);
    const authors = [...doc.querySelectorAll('meta[name="author"], meta[property="article:author"]')]
      .map(m => m.content)
      .concat(
        [...main.querySelectorAll('[rel="author"], [itemprop="author"], [class*="byline" i], [class*="author" i]')]
          .slice(0, 5)
          .map(e => e.textContent)
      );
    for (const j of json) for (const m of j.matchAll(/"author"\s*:\s*[[{\s]*[^\]]*?"name"\s*:\s*"([^"]{1,80})"/g)) authors.push(m[1]);
    // digitalSourceType on an image says something about that image and not about the text.
    const meta =
      json.filter(j => !/"@type"\s*:\s*"ImageObject"/.test(j)).join(' ') +
      [...doc.querySelectorAll('meta[name*="digitalsourcetype" i]')].map(m => m.content).join(' ');
    return { text: text.replace(/\s+/g, ' '), links: [...main.querySelectorAll('a[href]')].map(a => a.href), meta, authors };
  }

  root.Zeef = Object.assign(root.Zeef || {}, { readPage });
})(globalThis);
