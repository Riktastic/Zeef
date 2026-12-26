// From the scores of the text model to a careful answer.
const test = require('node:test');
const assert = require('node:assert');
require('../../src/checks/text/judge.js');
const { textPieces, soundsWritten } = globalThis.Zeef;

const EN = 'the cat and the dog walk to the shop with a bag for you ';
const NL = 'de kat en de hond lopen naar het park met een bal voor jou ';
const DE = 'der Hund und die Katze gehen mit dem Ball in den Park und das ist gut ';

test('short texts and other languages get no answer', () => {
  assert.strictEqual(textPieces(EN.repeat(4)).why, 'short');
  assert.strictEqual(textPieces('').why, 'short');
  assert.strictEqual(textPieces(DE.repeat(20)).why, 'language');
  assert.strictEqual(textPieces('多 '.repeat(200)).why, 'language');
});

test('English and Dutch are told apart', () => {
  assert.strictEqual(textPieces(EN.repeat(10)).language, 'en');
  assert.strictEqual(textPieces(NL.repeat(10)).language, 'nl');
  assert.strictEqual(textPieces((EN + NL).repeat(10)).why, 'language'); // a mix has no fair limit
});

test('a long text is judged at its start, middle and end', () => {
  const count = words => textPieces(EN.repeat(Math.ceil(words / 14))).pieces.length;
  assert.deepStrictEqual([100, 340, 700, 1200, 9000].map(count), [1, 1, 2, 3, 3]);
  for (const piece of textPieces(EN.repeat(900)).pieces) assert.strictEqual(piece.split(' ').length, 350);
});

test('of a longer text two pieces must agree', () => {
  assert.strictEqual(soundsWritten([3], 'en'), true);
  assert.strictEqual(soundsWritten([1.9], 'en'), false);
  assert.strictEqual(soundsWritten([3, -1, -1], 'en'), false);
  assert.strictEqual(soundsWritten([3, -1, 3], 'en'), true);
  assert.strictEqual(soundsWritten([0.5], 'nl'), true);
  assert.strictEqual(soundsWritten([], 'en'), false);
});

test('the outline of a model points at the numbers in the original file', () => {
  require('../../src/checks/text/outline.js');
  const { readFileSync } = require('node:fs');
  const file = new Uint8Array(readFileSync(`${__dirname}/../fixtures/tiny-model.onnx`));
  const outline = Buffer.from(globalThis.Zeef.modelOutline(file, 'model'));
  assert.ok(outline.length < file.length - 3500, 'the large block is still inside');
  // Protobuf writes a text as its length and then the letters.
  const value = key => {
    const at = outline.indexOf(key) + key.length + 1;
    return outline.toString('latin1', at + 1, at + 1 + outline[at]);
  };
  assert.strictEqual(value('location'), 'model');
  assert.strictEqual(value('length'), '4000');
  const at = Number(value('offset')); // 1000 numbers of 4 bytes; only the second one is 1
  assert.deepStrictEqual([...new Float32Array(file.slice(at, at + 12).buffer)], [0, 1, 0]);
  assert.throws(() => globalThis.Zeef.modelOutline(Uint8Array.from([255, 255, 3, 9]), 'model'));
});
