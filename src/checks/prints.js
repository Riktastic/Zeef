/* Zeef - fingerprints of pictures and texts, for your own database of known AI content.
 *
 * An ordinary hash changes completely when one pixel changes. These picture fingerprints describe the coarse shapes,
 * so a copy that was resized or compressed gets nearly the same one. "Nearly" is measured by counting different bits.
 * A fingerprint can't be turned back into the picture or the text.
 */
(function (root) {
  const SAME = { shapes: 8, steps: 9 }; // most bits (of 64) that may differ in each half; see docs/images.md

  /** Brightness of the picture, averaged down to w x h points. */
  function small({ data, width, height }, w, h) {
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const x0 = Math.floor((x * width) / w),
          x1 = Math.max(x0 + 1, Math.floor(((x + 1) * width) / w));
        const y0 = Math.floor((y * height) / h),
          y1 = Math.max(y0 + 1, Math.floor(((y + 1) * height) / h));
        let sum = 0;
        for (let v = y0; v < y1; v++)
          for (let u = x0; u < x1; u++) {
            const i = (v * width + u) * 4;
            sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          }
        out[y * w + x] = sum / ((x1 - x0) * (y1 - y0));
      }
    return out;
  }
  const hex = bits => {
    let s = '';
    for (let i = 0; i < bits.length; i += 4) s += (bits[i] * 8 + bits[i + 1] * 4 + bits[i + 2] * 2 + bits[i + 3]).toString(16);
    return s;
  };

  const N = 32,
    K = 8;
  const COS = Array.from({ length: K + 1 }, (_, k) => Float64Array.from({ length: N }, (_, n) => Math.cos(((2 * n + 1) * k * Math.PI) / (2 * N))));

  /** 32 characters: 64 bits about the coarse shapes and 64 bits about where it gets lighter. '' for a nearly empty picture. */
  function imagePrint(img) {
    const a = small(img, N, N),
      mean = a.reduce((s, v) => s + v) / a.length;
    if (Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / a.length) < 6) return ''; // an even picture looks like any other
    const rows = Array.from({ length: N }, (_, y) =>
      COS.map(c => {
        let s = 0;
        for (let x = 0; x < N; x++) s += a[y * N + x] * c[x];
        return s;
      })
    );
    const waves = [];
    for (let j = 0; j < K; j++)
      for (let k = 0; k < K; k++) {
        let s = 0;
        for (let y = 0; y < N; y++) s += rows[y][k + 1] * COS[j][y];
        waves.push(s);
      }
    const middle = [...waves].sort((p, q) => p - q)[32];
    const b = small(img, 9, 8),
      steps = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) steps.push(+(b[y * 9 + x + 1] > b[y * 9 + x]));
    return hex(waves.map(v => +(v > middle))) + hex(steps);
  }

  const words = print => [0, 8, 16, 24].map(i => parseInt(print.slice(i, i + 8), 16));
  function ones(v) {
    v -= (v >>> 1) & 0x55555555;
    v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
    return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
  }

  /** Puts fingerprints in one block of memory, so 50,000 of them can be compared in about a millisecond. */
  const pack = prints => Uint32Array.from(prints.flatMap(words));
  /** The place of the first known picture that is the same as this one, or -1. Both halves must agree. */
  function findImage(print, packed) {
    if (!print) return -1;
    const [a, b, c, d] = words(print);
    for (let i = 0; i < packed.length; i += 4) {
      if (ones(packed[i] ^ a) + ones(packed[i + 1] ^ b) <= SAME.shapes && ones(packed[i + 2] ^ c) + ones(packed[i + 3] ^ d) <= SAME.steps)
        return i / 4;
    }
    return -1;
  }

  const MIN_TEXT = 80; // shorter texts are often the same by chance: "Happy new year!"
  const clean = text =>
    (text || '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/https?:\S+/g, ' ')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();

  function exactPrint(s) {
    let a = 0xdeadbeef,
      b = 0x41c6ce57; // two 32-bit hashes; this is not for secrets, only for recognising
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return [a, b].map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }

  /* Recognising a text in which some words were changed ("MinHash").
   *
   * We cut the text into overlapping groups of three words. Each of 64 differently seeded hash functions keeps the
   * lowest value it finds among all groups. The chance that two texts keep the same value equals the part of the groups
   * they share, so counting equal values out of 64 estimates how much of the text is the same. */
  const PARTS = 64,
    GROUP = 3,
    MIN_GROUPS = 10;
  const ENOUGH = 38; // of 64: roughly 58% of all word groups. One changed word breaks three groups
  const SEEDS = Uint32Array.from({ length: PARTS }, (_, i) => Math.imul(i + 1, 0x9e3779b1));
  function mix(v) {
    v = Math.imul(v ^ (v >>> 16), 0x85ebca6b);
    v = Math.imul(v ^ (v >>> 13), 0xc2b2ae35);
    return (v ^ (v >>> 16)) >>> 0;
  }

  function roughPrint(s) {
    const list = s.split(' ').slice(0, 1500),
      groups = new Set();
    for (let i = 0; i + GROUP <= list.length; i++) {
      let h = 0x811c9dc5;
      const g = list.slice(i, i + GROUP).join(' ');
      for (let k = 0; k < g.length; k++) h = Math.imul(h ^ g.charCodeAt(k), 0x01000193);
      groups.add(h);
    }
    if (groups.size < MIN_GROUPS) return ''; // too few groups for a fair comparison
    const low = new Uint32Array(PARTS).fill(0xffffffff);
    for (const h of groups)
      for (let i = 0; i < PARTS; i++) {
        const v = mix(h ^ SEEDS[i]);
        if (v < low[i]) low[i] = v;
      }
    return Array.from(low, v => (v & 255).toString(16).padStart(2, '0')).join('');
  }

  /** Fingerprint of a text, ignoring capitals, punctuation, links and emoji. '' when it is too short.
   *  16 characters for the exact text, followed by 128 for a text that was changed a little. */
  function textPrint(text) {
    const s = clean(text);
    return s.length < MIN_TEXT ? '' : exactPrint(s) + roughPrint(s);
  }

  /** Prepares known texts for searching. */
  function packTexts(prints) {
    const rough = prints.filter(p => p.length > 16),
      bytes = new Uint8Array(rough.length * PARTS);
    rough.forEach((p, n) => {
      for (let i = 0; i < PARTS; i++) bytes[n * PARTS + i] = parseInt(p.substr(16 + i * 2, 2), 16);
    });
    return { exact: new Set(prints.map(p => p.slice(0, 16))), bytes, size: prints.length };
  }
  /** Is this text the same as a known one ('same'), nearly the same ('nearly'), or neither ('')? */
  function findText(print, known) {
    if (!print || !known.size) return '';
    if (known.exact.has(print.slice(0, 16))) return 'same';
    if (print.length <= 16) return '';
    const mine = Array.from({ length: PARTS }, (_, i) => parseInt(print.substr(16 + i * 2, 2), 16)),
      b = known.bytes;
    for (let at = 0; at < b.length; at += PARTS) {
      let equal = 0;
      // Stop as soon as the rest can't make it anymore: nearly every text is ruled out after about 30 steps.
      for (let i = 0; i < PARTS && equal + PARTS - i >= ENOUGH; i++) if (b[at + i] === mine[i]) equal++;
      if (equal >= ENOUGH) return 'nearly';
    }
    return '';
  }

  /* ---------- the file for export and import ---------- */
  const IMAGE = /^[0-9a-f]{32}$/,
    TEXT = /^[0-9a-f]{16}(?:[0-9a-f]{128})?$/;
  /** Reads a database file. Only fingerprints get in; everything else is skipped or refused. */
  function readDatabase(json) {
    let v;
    try {
      v = JSON.parse(json);
    } catch {
      throw new Error('This isn’t a Zeef database file.');
    }
    if (v?.format !== 'zeef-known-ai-1' || !Array.isArray(v.images) || !Array.isArray(v.texts)) throw new Error('This isn’t a Zeef database file.');
    if (v.images.length + v.texts.length > 200000) throw new Error('This file is too large.');
    return { images: v.images.filter(p => IMAGE.test(p)), texts: v.texts.filter(p => TEXT.test(p)) };
  }
  const writeDatabase = (images, texts) => JSON.stringify({ format: 'zeef-known-ai-1', images, texts });

  root.Zeef = Object.assign(root.Zeef || {}, { imagePrint, textPrint, packTexts, findText, pack, findImage, readDatabase, writeDatabase });
})(globalThis);
