// Fingerprints of pictures and texts you marked.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/checks/prints.js');
const { paint } = require('./paint.js');
const Z = globalThis.Zeef;

test('text fingerprints', () => {
  const t =
    'Tien jaar geleden begon ik met niets. Vandaag leid ik een team van veertig mensen! Dit is wat ik heb geleerd over groei, fouten maken en doorzetten als niemand in je gelooft.';
  const find = (text, ...known) => Z.findText(Z.textPrint(text), Z.packTexts(known.map(Z.textPrint)));
  eq(find(`  ${t.toUpperCase().replace('!', ' 🚀')} https://a.example/x `, t), 'same');
  eq(find(t.replace('veertig', 'dertig'), t), 'nearly');
  // The same subject and some of the same words, but written by somebody else.
  eq(
    find(
      'Tien jaar geleden begon ik met een klein bedrijf in Tilburg. Vandaag werken er twaalf collega’s en groeien we rustig door, zonder grote investeerders of mooie verhalen.',
      t
    ),
    ''
  );
  eq(Z.textPrint('Gelukkig nieuwjaar!'), '');
  eq(find(t), '');
  eq(find('', t), '');
  eq(Z.findText(Z.textPrint(t), Z.packTexts([Z.textPrint(t).slice(0, 16)])), 'same'); // fingerprints from version 0.7
});

test('picture fingerprints', () => {
  const scene = (size, shift = 0) =>
    paint(size, size, (x, y) => {
      const u = x / size,
        v = y / size;
      return Array(3).fill(128 + 60 * Math.sin(7 * u + 3 * v + shift) + 50 * Math.cos(11 * v - 4 * u * v + shift));
    });
  const known = Z.pack([Z.imagePrint(scene(100, 2)), Z.imagePrint(scene(640))]);
  eq(Z.findImage(Z.imagePrint(scene(210)), known), 1);
  eq(Z.findImage(Z.imagePrint(scene(300, 1)), known), -1);
  eq(Z.imagePrint(paint(64, 64, () => [9, 9, 9])), '');
  eq(Z.findImage('', known), -1);
});

test('database file', () => {
  const r = Z.readDatabase(Z.writeDatabase(['a'.repeat(32)], ['b'.repeat(16), 'c'.repeat(144), 'd'.repeat(20)]));
  eq(r.images.length + r.texts.length, 3);
  eq(Z.readDatabase('{"format":"zeef-known-ai-1","images":["<img src=x>",5],"texts":[null]}').images.length, 0);
  for (const bad of ['x', '{}', '{"format":"zeef-known-ai-1"}', 'null']) {
    let no = false;
    try {
      Z.readDatabase(bad);
    } catch {
      no = true;
    }
    eq(no, true, bad);
  }
});
