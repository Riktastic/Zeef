// From voice samples to a verdict.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/checks/voice/score.js');
const Z = globalThis.Zeef;

test('voice memory needs two different videos', () => {
  let h = Z.addHeard({}, '@a', 'v1', true);
  h = Z.addHeard(h, '@a', 'v1', true);
  eq(Z.soundsAI(h['@a']), false);
  h = Z.addHeard(h, '@a', 'v2', true);
  eq(Z.soundsAI(h['@a']), true);
  h = Z.addHeard(Z.addHeard(h, '@a', 'v3', false), '@a', 'v4', false);
  eq(Z.soundsAI(h['@a']), false);
});

test('several samples decide together', () => {
  const l = { ai: 3, human: -1, need: 4 };
  eq(Z.judge([9], l), 'unsure');
  eq(Z.judge([9, 9, 9], l), 'unsure');
  eq(Z.judge([9, 9, 9, -2], l), 'ai');
  eq(Z.judge([-3, -2], l), 'human');
  eq(Z.judge([1, 1, 1, 1], l), 'human');
});

test('audio survives packing', () => {
  const x = Float32Array.from({ length: 70000 }, (_, i) => Math.sin(i / 9)),
    y = Z.unpackAudio(Z.packAudio(x));
  eq(y.length, x.length);
  eq(
    x.every((v, i) => Math.abs(v - y[i]) < 1e-4),
    true
  );
});
