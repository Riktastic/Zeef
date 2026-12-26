// Downloaded site rules: only what we expect gets in.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/checks/words.js');
require('../../src/sites/sites.js');
require('../../src/sites/youtube/rules.js');
require('../../src/sites/social/rules.js');
require('../../src/sites/search/rules.js');
require('../../src/sites/update.js');
const Z = globalThis.Zeef;

test('site rules: only what we expect gets in', () => {
  const good = () => JSON.parse(JSON.stringify(Z.bundledRules())),
    bad = change => {
      const r = good();
      change(r);
      try {
        Z.checkRules(r);
        return false;
      } catch {
        return true;
      }
    };
  eq(Z.checkRules(good()).version, Z.RULES_VERSION);
  eq(
    bad(r => {
      r.code = 'alert(1)';
    }),
    true
  );
  eq(
    bad(r => {
      r.sites.x.hosts = ['bank.example'];
    }),
    true
  );
  eq(
    bad(r => {
      r.sites.x.css = ['a{} body{background:url(https://a.example)}'];
    }),
    true
  );
  eq(
    bad(r => {
      r.sites.x.posts = 5;
    }),
    true
  );
  eq(
    bad(r => {
      r.labels = ['x'];
    }),
    true
  );
  eq(
    bad(r => {
      r.format = 99;
    }),
    true
  );
  eq(
    bad(r => {
      r.version = '9';
    }),
    true
  );
  const r = good();
  r.sites.newsite = { posts: 'x' };
  eq('newsite' in Z.checkRules(r).sites, false);
});

test('site rules: newer ones replace, older ones and off restore', () => {
  const site = Z.siteFor('x.com'),
    old = site.posts,
    r = Z.bundledRules();
  const next = { ...r, version: r.version + 1, labels: ['nieuw label'], sites: { ...r.sites, x: { posts: 'div.new' } } };
  eq(Z.applyRules(next), r.version + 1);
  eq(site.posts, 'div.new');
  eq(Z.labelSet().has('nieuw label'), true);
  eq(Z.labelSet().has('ai info'), false);
  Z.applyRules(next, () => false);
  eq(site.posts, old); // the browser says the selector is not usable
  eq(Z.applyRules({ ...next, version: r.version }), r.version);
  eq(site.posts, old);
  Z.applyRules(null);
  eq(site.posts, old);
  eq(Z.labelSet().has('ai info'), true);
});
