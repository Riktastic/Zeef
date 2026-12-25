// Labels and hashtags.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/shared/words.js');
const Z = globalThis.Zeef;

test('hashtags match whole tags only', () => {
  const s = Z.hashtagSet(['#Mine']);
  eq(Z.findHashtag('x #AIart y', s), 'AIart');
  eq(Z.findHashtag('#aiartists', s), '');
  eq(Z.findHashtag('#mine', s), 'mine');
});
