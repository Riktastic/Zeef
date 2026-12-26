/* Zeef - a small mark on posts that are probably AI, for the two experiments: the text model and the invisible patterns.
 *
 * These are guesses, so they never hide a post. One question at a time, and only about posts that you are looking at. */
(function () {
  const Z = globalThis.Zeef,
    site = Z.siteFor(location.hostname);
  if (!site?.posts) return; // pictures and titles on other websites say little about who made them
  const texts = new Map(); // text of a post -> is it probably AI?
  const pictures = new Map(); // address of a picture -> 'Google', 'OpenAI', '' for nothing, or null when it couldn't be checked
  const MIN = 256; // smaller pictures hold too little of a pattern
  let busy = false;

  const inView = el => {
    const box = el.getBoundingClientRect();
    return box.height > 0 && box.bottom > 0 && box.top < innerHeight;
  };
  const picturesOf = post =>
    [...post.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth >= MIN && i.naturalHeight >= MIN).map(i => i.currentSrc || i.src);
  function keep(answers, question, answer) {
    answers.set(question, answer);
    if (answers.size > 500) answers.delete(answers.keys().next().value); // keeps memory small on endless feeds
  }

  setInterval(async () => {
    if (busy || document.hidden || !Z.page) return;
    const cfg = Z.page.settings(),
      social = site.kind === 'social', // a video has no text to judge
      aiText = social && cfg.aiText,
      feed = social && cfg.synthid && cfg.synthidFeed && site.pictures,
      thumbs = !social && cfg.synthid && cfg.thumbnails;
    if (!Z.page.active() || !(aiText || feed || thumbs)) {
      for (const el of document.querySelectorAll('[data-zeef-guess]')) el.removeAttribute('data-zeef-guess');
      return;
    }
    let ask = null; // the first post that we know nothing about yet
    for (const post of document.querySelectorAll(site.posts)) {
      if (post.hasAttribute('data-zeef') || post.parentElement?.closest(site.posts) || !inView(post)) continue;
      const text = aiText ? Z.page.mainText(post) : '',
        large = thumbs ? Z.page.thumbs(post) : [],
        // the first size that isn't known to be missing
        images = feed ? picturesOf(post) : large.filter(src => pictures.get(src) !== null).slice(0, 1);
      const maker = images.map(src => pictures.get(src)).find(Boolean);
      const mark = [maker && Z.t(thumbs ? 'thumbMark' : 'patternMark', maker), texts.get(text) && Z.t('guessMark')].filter(Boolean).join(', ');
      // Sites reuse an element for another post while you scroll, so a mark may have to go again.
      if (mark) post.setAttribute('data-zeef-guess', mark);
      else post.removeAttribute('data-zeef-guess');
      post.toggleAttribute('data-zeef-left', !!mark && !!thumbs); // the website has its own buttons at the top right of a video
      if (ask) continue;
      const url = images.find(src => /^https:/.test(src) && !pictures.has(src));
      if (url) ask = { type: 'pattern', url };
      else if (text && !texts.has(text) && Z.textPieces(text).pieces.length) ask = { type: 'guess', text };
    }
    if (!ask) return;
    busy = true;
    const r = await Z.page.send(ask);
    if (ask.url) keep(pictures, ask.url, r ? r.maker : null);
    else keep(texts, ask.text, r?.answer === 'ai');
    busy = false;
  }, 1000);
})();
