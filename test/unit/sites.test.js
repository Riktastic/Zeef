// Which website is which.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/shared/sites.js');
const Z = globalThis.Zeef;

test('site lookup', () => {
  eq(Z.siteFor('www.youtube.com').id, 'youtube');
  eq(Z.siteFor('x.com').id, 'x');
  eq(Z.siteFor('netflix.com'), undefined);
  eq(Z.siteFor('mail.google.com'), undefined);
});
