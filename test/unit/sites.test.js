// Which website is which.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/sites/sites.js');
require('../../src/sites/youtube/rules.js');
require('../../src/sites/social/rules.js');
require('../../src/sites/search/rules.js');
const Z = globalThis.Zeef;

test('site lookup', () => {
  eq(Z.siteFor('www.youtube.com').id, 'youtube');
  eq(Z.siteFor('x.com').id, 'x');
  eq(Z.siteFor('netflix.com'), undefined);
  eq(Z.siteFor('mail.google.com'), undefined);
  eq(Z.siteFor('www.bing.com').kind, 'search');
  eq(Z.siteFor('nl.search.yahoo.com').id, 'yahoo');
  eq(Z.siteFor('mail.yahoo.com'), undefined);
  eq(Z.siteFor('brave.com'), undefined);
});
