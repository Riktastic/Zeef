// Extra filter lists: only what can hide something on a known website gets in. All lines here are made up.
const test = require('node:test');
const { deepStrictEqual: same, strictEqual: eq } = require('node:assert');
for (const f of ['sites', 'youtube/rules', 'social/rules', 'search/rules', 'shops/rules', 'music/rules', 'filters'])
  require(`../../src/sites/${f}.js`);
const Z = globalThis.Zeef;

test('filter lists: the lines Zeef can use', () => {
  const list = [
    '! a comment about www.ebay.com##.x',
    'www.ebay.*##.one',
    'ebay.com,x.com##.two > div:has(> i)',
    'reddit.com##.three',
    'www.reddit.com##.three',
    'www.reddit.com#@#.three',
    'reddit.com##.four',
    'youtube.com,~music.youtube.com##.five'
  ].join('\r\n');
  same(Z.parseFilters(list), { ebay: ['.one', '.two > div:has(> i)'], x: ['.two > div:has(> i)'], reddit: ['.four'], youtube: ['.five'] });
});

test('filter lists: everything else is skipped', () => {
  for (const line of [
    '##.everywhere',
    '||www.ebay.com/ai/$xhr',
    '@@||ebay.com^',
    'www.ebay.com##+js(set, x, 1)',
    'www.ebay.com##.a:has-text(AI)',
    'www.ebay.com##.a:upward(2)',
    'www.ebay.com##.a:style(color:red)',
    'www.ebay.com##.a{} body{color:red}',
    'www.ebay.com##^script',
    'www.ebay.com#$#.a { color: red; }',
    'notebay.com##.a',
    'other.ebay.com##.a',
    'mail.google.*##.a',
    '~ebay.com##.a'
  ])
    same(Z.parseFilters(line), {}, line);
});

test('filter lists: addresses', () => {
  const raw = 'https://raw.githubusercontent.com/some-body/My.List/main/a/b-c.txt';
  eq(Z.filterAddress('https://github.com/some-body/My.List/blob/main/a/b-c.txt'), raw);
  eq(Z.filterAddress(` ${raw} `), raw);
  for (const bad of [
    '',
    'https://github.com/a/b',
    'http://github.com/a/b/blob/main/c.txt',
    'https://evil.example/c.txt',
    `${raw}?x=1`,
    'https://github.com/a/b/blob/main/../c.txt'
  ])
    eq(Z.filterAddress(bad), '');
});
