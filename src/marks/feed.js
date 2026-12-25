/* Zeef - looks for AI marks in the pictures and videos of your feed. Only active after you switch it on.
 *
 * Pictures: the background downloads the same picture again and checks it, one at a time.
 * Videos:   a small corner of the playing video is compared with Google's star, here in the page.
 * YouTube is left out: an AI thumbnail says nothing about who made the video.
 */
(function () {
  const Z = globalThis.Zeef;
  if (!Z.siteFor(location.hostname)?.pictures) return;
  const seen = new Map(); // address of a picture or video -> what we found ('' = nothing)
  const videos = new WeakMap(); // video -> { src, looks, hits }
  const MIN = 200; // smaller pictures are icons and profile photos

  /** Called by content.js for every post. Returns the name of a reason, or '' (and starts looking when needed). */
  Z.pictureReason = post => {
    for (const el of post.querySelectorAll('img, video')) {
      const src = el.currentSrc || el.src;
      if (seen.get(src)) return seen.get(src);
      if (el.localName !== 'img' || seen.has(src) || !/^https:/.test(src) || !el.complete || el.naturalWidth < MIN || el.naturalHeight < MIN)
        continue;
      seen.set(src, '');
      if (seen.size > 5000) seen.delete(seen.keys().next().value); // keeps memory small on endless feeds
      Z.page.send({ type: 'look', url: src }).then(r => {
        if (r?.kind) found(src, r.kind === 'edited' ? 'whyPictureEdited' : r.kind === 'known' ? 'whyPictureKnown' : 'whyPicture');
      });
    }
    return '';
  };
  /** After you added a picture, everything that looked fine must be compared again. */
  Z.forgetPictures = () => {
    for (const [src, why] of seen) if (!why || why === 'whyPictureKnown') seen.delete(src);
  };
  function found(src, why) {
    seen.set(src, why);
    Z.page.rescan();
  }

  const canvas = document.createElement('canvas'),
    pen = canvas.getContext('2d', { willReadFrequently: true });
  setInterval(() => {
    if (!Z.page?.active() || !Z.page.settings().images || document.hidden) return;
    for (const v of document.querySelectorAll('video')) {
      const src = v.currentSrc,
        w = v.videoWidth,
        h = v.videoHeight;
      if (!src || v.paused || v.readyState < 2 || Math.min(w, h) < MIN || seen.get(src)) continue;
      let s = videos.get(v);
      if (s?.src !== src) videos.set(v, (s = { src, looks: 0, hits: 0 }));
      if (s.looks >= 6) continue;
      try {
        // Only the corner is needed. Three hits at different moments: a star in one frame can be part of the scene.
        const side = Math.round(Math.min(w, h) * 0.5);
        canvas.width = canvas.height = side;
        pen.drawImage(v, w - side, h - side, side, side, 0, 0, side, side);
        s.looks++;
        if (Z.starLogo(pen.getImageData(0, 0, side, side), Math.min(w, h)) && ++s.hits === 3) found(src, 'whyVideo');
      } catch {
        s.looks = 6;
      } // the site doesn't let us read this video
    }
  }, 2000);
})();
