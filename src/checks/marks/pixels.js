/* Zeef - finds AI marks in the pixels of a picture. Pure functions: they get pixels and return an answer.
 *
 *   hiddenMark()  the invisible watermark that the standard Stable Diffusion, SDXL and FLUX programs add
 *   starLogo()    the four-pointed star that Google's apps put in the bottom right corner
 *
 * "img" is always { data, width, height } with four bytes per pixel, like the browser's ImageData.
 *
 * The hidden mark only survives in the original file: saving as JPEG or resizing destroys it. The star survives both.
 */
(function (root) {
  const bits = text => [...text].flatMap(c => [...c.charCodeAt(0).toString(2).padStart(8, '0')].map(Number));
  const MESSAGES = [
    // [name, the hidden message as bits]. These messages are public, they are part of the programs' source code.
    ['Stable Diffusion XL', [...'101100111110110010010000011110111011000110011110'].map(Number)],
    ['FLUX', [...'001010101111111010000111100111001111010100101110'].map(Number)],
    ['Stable Diffusion', bits('StableDiffusionV1')],
    ['Stable Diffusion 2', bits('SDV2')]
  ];
  const STEP = 36; // strength of the mark, fixed in those programs

  /** Reads one bit from every 8 x 8 pixels, in reading order. */
  function readBits({ data, width, height }) {
    // Same rounding as the original decoder: work on whole groups of four pixels, then on halves of that.
    const w = (width >> 2) * 2,
      h = (height >> 2) * 2,
      half = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let dy = 0; dy < 2; dy++)
          for (let dx = 0; dx < 2; dx++) {
            const i = ((y * 2 + dy) * width + x * 2 + dx) * 4,
              r = data[i],
              g = data[i + 1],
              b = data[i + 2];
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            sum += Math.max(0, Math.min(255, Math.round(0.492 * (b - luma) + 128))); // the blue colour channel
          }
        half[y * w + x] = sum / 2;
      }
    const cols = w >> 2,
      rows = h >> 2,
      out = new Uint8Array(rows * cols);
    for (let by = 0; by < rows; by++)
      for (let bx = 0; bx < cols; bx++) {
        const at = by * 4 * w + bx * 4;
        let best = 0; // the highest value in the block carries the bit; the first one never does
        for (let j = 0; j < 4; j++) for (let k = j ? 0 : 1; k < 4; k++) best = Math.max(best, half[at + j * w + k]);
        out[by * cols + bx] = best % STEP > STEP / 2 ? 1 : 0;
      }
    return out;
  }

  /** Returns the program's name, or ''. The message repeats hundreds of times, so we take a vote for each bit. */
  function hiddenMark(img) {
    if (img.width * img.height < 256 * 256) return '';
    const read = readBits(img);
    for (const [name, message] of MESSAGES) {
      const n = message.length,
        ones = new Uint32Array(n),
        all = new Uint32Array(n);
      for (let i = 0; i < read.length; i++) {
        ones[i % n] += read[i];
        all[i % n]++;
      }
      // Compare the places where the message has a 1 with those where it has a 0.
      let one = 0,
        zero = 0,
        ones1 = 0;
      const share = Array.from(ones, (v, i) => v / all[i]);
      for (let i = 0; i < n; i++)
        if (message[i]) {
          one += share[i];
          ones1++;
        } else zero += share[i];
      one /= ones1;
      zero /= n - ones1;
      const middle = (one + zero) / 2;
      const right = share.filter((v, i) => (v > middle ? 1 : 0) === message[i]).length / n;
      // Nearly every bit must be right AND the difference must be clear. By chance this practically never happens.
      if (right >= 0.9 && one - zero > 0.08) return name;
    }
    return '';
  }

  /* ---------- the star ---------- */

  const T = 20; // every candidate is scaled so that the star is 20 pixels wide

  // Backgrounds are rarely even. These six shapes describe an even area, slopes and gentle curves; taking them away
  // from both the picture and the star leaves the outline of the star, also on a sloping or curved background.
  const SMOOTH = [];
  for (const f of [() => 1, (x, y) => y, x => x, x => x * x, (x, y) => y * y, (x, y) => x * y]) {
    SMOOTH.push(
      unit(
        Float32Array.from({ length: T * T }, (_, i) => f((i % T) / T - 0.5, ((i / T) | 0) / T - 0.5)),
        SMOOTH.length > 0
      )
    );
  }
  /** Removes the smooth shapes known so far and gives the rest length 1. */
  function unit(a, clean) {
    if (clean)
      for (const s of SMOOTH) {
        let dot = 0;
        for (let i = 0; i < a.length; i++) dot += a[i] * s[i];
        for (let i = 0; i < a.length; i++) a[i] -= dot * s[i];
      }
    const len = Math.sqrt(a.reduce((n, v) => n + v * v, 0));
    return a.map(v => v / len);
  }

  /** Draws a shape with soft edges. "inside" says for x and y from 0 to 1 (centre to edge) whether a point belongs to it. */
  function draw(inside) {
    const a = new Float32Array(T * T),
      S = 6;
    for (let y = 0; y < T * S; y++)
      for (let x = 0; x < T * S; x++) {
        if (inside(Math.abs(((x + 0.5) / S / T) * 2 - 1), Math.abs(((y + 0.5) / S / T) * 2 - 1))) a[((y / S) | 0) * T + ((x / S) | 0)] += 1 / (S * S);
      }
    return unit(a, true);
  }
  const STAR = draw((x, y) => x ** 0.58 + y ** 0.58 < 1);
  // Lamps, round buttons, faces in a circle and other things that are common in a corner. A star must beat them all.
  const OTHERS = [0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95]
    .flatMap(r => [draw((x, y) => x * x + y * y < r * r), draw((x, y) => x + y < r), draw((x, y) => Math.max(x, y) < r)])
    .concat(
      [0.6, 0.7, 0.8, 0.9, 1].flatMap(r => [0.15, 0.2, 0.25, 0.3, 0.35].map(w => draw((x, y) => Math.min(x, y) < w * r && Math.max(x, y) < r)))
    ); // plus signs

  /** Brightness of a square in the image, averaged down to n x n points. */
  function shrink({ data, width }, x0, y0, side, n) {
    const out = new Float32Array(n * n),
      k = side / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const ax = Math.floor(x0 + x * k),
          bx = Math.max(ax + 1, Math.floor(x0 + (x + 1) * k));
        const ay = Math.floor(y0 + y * k),
          by = Math.max(ay + 1, Math.floor(y0 + (y + 1) * k));
        let sum = 0;
        for (let v = ay; v < by; v++)
          for (let u = ax; u < bx; u++) {
            const i = (v * width + u) * 4;
            sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          }
        out[y * n + x] = sum / ((bx - ax) * (by - ay));
      }
    return out;
  }

  /** Looks for a light star near the bottom right corner. Returns { score, size, other }; 1 is a perfect match,
   *  and "other" is how well the best ordinary shape fits the same place.
   *  "short" is the shortest side of the whole picture, needed when img is only its corner. */
  function starScore(img, short = Math.min(img.width, img.height)) {
    const { width, height } = img,
      smooth = new Float64Array(6);
    let best = { score: 0, size: 0, other: 0 };
    if (short < 160) return best;
    // The star is 48 or 96 pixels wide in the original, and smaller after a site made the picture smaller.
    for (let size = 16; size <= Math.min(104, short / 7); size *= 1.09) {
      const n = Math.round(T * 2.6),
        side = Math.round(size * 2.6),
        k = side / n;
      if (side > Math.min(width, height)) break;
      const a = shrink(img, width - side, height - side, side, n);
      for (let y = 0; y + T <= n; y++)
        for (let x = 0; x + T <= n; x++) {
          const mx = n - x - T,
            my = n - y - T; // distance to the corner
          if (Math.min(mx, my) < T * 0.35 || Math.abs(mx - my) > T * 0.2) continue;
          let sq = 0,
            dot = 0;
          smooth.fill(0);
          for (let j = 0, i = 0; j < T; j++)
            for (let at = (y + j) * n + x, end = at + T; at < end; at++, i++) {
              const v = a[at];
              sq += v * v;
              dot += v * STAR[i];
              for (let q = 0; q < 6; q++) smooth[q] += v * SMOOTH[q][i];
            }
          for (const v of smooth) sq -= v * v;
          const spread = Math.max(Math.sqrt(Math.max(0, sq)), T * 0.9); // the minimum ignores noise in even areas
          if (dot / spread <= best.score) continue;
          let other = 0;
          if (dot / spread > 0.5)
            for (const shape of OTHERS) {
              let d = 0;
              for (let j = 0, i = 0; j < T; j++) for (let at = (y + j) * n + x, end = at + T; at < end; at++, i++) d += a[at] * shape[i];
              other = Math.max(other, d / spread);
            }
          best = { score: dot / spread, size: Math.round(T * k), other };
        }
    }
    return best;
  }
  const starLogo = (img, short) => {
    const s = starScore(img, short);
    return s.score > 0.68 && s.score > s.other + 0.015;
  };

  root.Zeef = Object.assign(root.Zeef || {}, { hiddenMark, starScore, starLogo });
})(globalThis);
