/* Zeef - a small mark on long posts whose text looks written by AI. Only active after you downloaded the text model.
 *
 * This is a guess, so it never hides a post. One post at a time, and only posts that you are looking at. */
(function () {
  const Z = globalThis.Zeef,
    site = Z.siteFor(location.hostname);
  if (!site?.posts || site.channels) return; // videos have no text to judge
  const answers = new Map(); // text of a post -> is it probably AI?
  let busy = false;

  const inView = el => {
    const box = el.getBoundingClientRect();
    return box.height > 0 && box.bottom > 0 && box.top < innerHeight;
  };

  setInterval(async () => {
    if (busy || document.hidden || !Z.page) return;
    const on = Z.page.active() && Z.page.settings().aiText;
    if (!on) {
      for (const el of document.querySelectorAll('[data-zeef-guess]')) el.removeAttribute('data-zeef-guess');
      return;
    }
    let ask = '';
    for (const post of document.querySelectorAll(site.posts)) {
      if (post.hasAttribute('data-zeef') || post.parentElement?.closest(site.posts) || !inView(post)) continue;
      const text = Z.page.mainText(post);
      // Sites reuse an element for another post while you scroll, so a mark may have to go again.
      if (answers.get(text)) post.setAttribute('data-zeef-guess', Z.t('guessMark'));
      else post.removeAttribute('data-zeef-guess');
      if (!ask && !answers.has(text) && Z.textPieces(text).pieces.length) ask = text;
    }
    if (!ask) return;
    busy = true;
    const r = await Z.page.send({ type: 'guess', text: ask });
    answers.set(ask, r?.answer === 'ai');
    if (answers.size > 500) answers.delete(answers.keys().next().value); // keeps memory small on endless feeds
    busy = false;
  }, 1000);
})();
