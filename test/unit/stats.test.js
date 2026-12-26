// Counting what was caught, with a pretend browser.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function start(saved = {}) {
  const area = data => ({
    get: async names =>
      Object.fromEntries(
        [names]
          .flat()
          .filter(n => n in data)
          .map(n => [n, structuredClone(data[n])])
      ),
    set: async values => void Object.assign(data, structuredClone(values))
  });
  const session = {};
  const browser = { i18n: { getMessage: () => '' }, storage: { local: area(saved), session: area(session) } };
  const world = vm.createContext({ browser, structuredClone, console });
  const load = file => vm.runInContext(fs.readFileSync(path.join(__dirname, '../../src', file), 'utf8'), world);
  load('shared/settings.js');
  vm.runInContext('const Z = Zeef, api = browser;', world);
  load('background/stats.js');
  return { saved, session, tally: items => vm.runInContext('tally', world)(items) };
}
const today = new Date().toLocaleDateString('sv');

test('the same thing counts once, also when two pages report it', async () => {
  const z = start();
  await z.tally([
    ['videos', 'a'],
    ['videos', 'a'],
    ['posts', 'b']
  ]);
  await z.tally([
    ['videos', 'a'],
    ['videos', 'c']
  ]);
  assert.deepStrictEqual(z.saved.stats.total, { videos: 2, posts: 1 });
  assert.deepStrictEqual(z.saved.stats.days[today], { videos: 2, posts: 1 });
  assert.strictEqual(z.saved.stats.since, today);
});

test('only numbers are saved, and only known kinds', async () => {
  const z = start();
  await z.tally([
    ['__proto__', 'x'],
    ['secrets', 'y'],
    ['texts', 'code-of-a-text']
  ]);
  assert.ok(!JSON.stringify(z.saved).includes('code-of-a-text'));
  assert.deepStrictEqual(Object.keys(z.saved.stats.total), ['texts']);
});

test('switched off means that nothing is counted', async () => {
  const z = start({ countStats: false });
  await z.tally([['videos', 'a']]);
  assert.ok(!z.saved.stats);
});

test('old days go, the total stays', async () => {
  const days = Object.fromEntries(
    Array.from({ length: 450 }, (_, i) => [new Date(Date.UTC(2020, 0, i + 1)).toISOString().slice(0, 10), { posts: 1 }])
  );
  const z = start({ stats: { since: '2020-01-01', total: { posts: 450 }, days } });
  await z.tally([['posts', 'new']]);
  assert.strictEqual(Object.keys(z.saved.stats.days).length, 400);
  assert.strictEqual(z.saved.stats.total.posts, 451);
  assert.strictEqual(z.saved.stats.since, '2020-01-01');
});
