// The colours that Zeef takes from a website.
const test = require('node:test');
const assert = require('node:assert');
require('../../src/page/blend.js');
const Z = globalThis.Zeef;

const light = c => {
  const [r, g, b] = c.match(/\d+/g).map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

test('only a background that covers what is behind it counts', () => {
  assert.deepStrictEqual(Z.solidColor('rgb(15, 15, 15)'), [15, 15, 15]);
  assert.deepStrictEqual(Z.solidColor('rgba(21, 32, 43, 0.98)'), [21, 32, 43]);
  for (const c of ['rgba(0, 0, 0, 0)', 'rgba(255, 255, 255, 0.5)', 'transparent', 'oklch(1 0 0)', '', undefined])
    assert.strictEqual(Z.solidColor(c), null);
});

test('text is easy to read on every background', () => {
  for (let v = 0; v <= 255; v += 5)
    for (const page of [
      [v, v, v],
      [v, 60, 90],
      [240, v, 200]
    ]) {
      const s = Z.shades(page);
      assert.ok(contrast(s.page, s.ink) >= 4.5, `${page}: ${contrast(s.page, s.ink)}`);
      assert.ok(contrast(s.page, s.text) >= 4.5, `${page}: ${contrast(s.page, s.text)}`);
    }
});
