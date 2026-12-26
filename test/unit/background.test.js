// The background's own lists and downloads, with a pretend browser and a pretend internet.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { BACKGROUND_CHROMIUM } = require('../../scripts/files.mjs');

/** Starts lists.js the way a browser does. "net" answers downloads: a text, or an Error. */
function start(net, saved = {}) {
  const alarms = {};
  const browser = {
    i18n: { getMessage: () => '' },
    alarms: {
      create: (name, info) => {
        alarms[name] = info;
      },
      clear: async name => delete alarms[name]
    },
    storage: {
      local: {
        get: async names =>
          Object.fromEntries(
            [names]
              .flat()
              .filter(n => n in saved)
              .map(n => [n, structuredClone(saved[n])])
          ),
        set: async values => {
          Object.assign(saved, structuredClone(values));
        }
      }
    }
  };
  const fetch = async url => {
    const answer = net(url);
    if (answer instanceof Error) throw answer;
    return { ok: true, text: async () => answer };
  };
  const world = vm.createContext({ browser, fetch, console: { warn() {} }, AbortSignal, URL, structuredClone });
  // Everything up to lists.js, in the real order. "config.js" only exists after a build.
  const files = BACKGROUND_CHROMIUM.slice(1, BACKGROUND_CHROMIUM.indexOf('background/lists.js') + 1);
  for (const file of files) vm.runInContext(fs.readFileSync(path.join(__dirname, '../../src', file), 'utf8'), world);
  return { saved, alarms, run: script => vm.runInContext(script, world) };
}
const ARTISTS = 'artist,id\n' + Array.from({ length: 600 }, (_, i) => `"Band, The",${String(i).padStart(22, 'a')}`).join('\n');
/** Both lists are fine, unless a test says otherwise. */
const both =
  (channels, artists = ARTISTS) =>
  url =>
    url.includes('Blocklist.txt') ? 'www.ebay.com##.made-up' : url.endsWith('.csv') ? artists : channels;
const LIST = Array.from({ length: 150 }, (_, i) => `@channel${i}`).join('\n');

test('a good list is saved, and a planned retry is cancelled', async () => {
  const zeef = start(both(LIST));
  zeef.alarms.retry = {};
  assert.strictEqual((await zeef.run('refresh()')).ok, true);
  assert.strictEqual(zeef.saved.listInfo.channels, 150);
  assert.strictEqual(zeef.saved.listInfo.artists, 600);
  assert.ok(!('retry' in zeef.alarms));
});

for (const [name, answer] of [
  ['no internet', new Error('offline')],
  ['an empty list', '# nothing']
]) {
  test(`${name}: the old list stays and Zeef tries again`, async () => {
    const zeef = start(() => answer, { listText: '@old', listInfo: { channels: 1, at: 1 } });
    assert.strictEqual((await zeef.run('refresh()')).ok, false);
    assert.strictEqual(zeef.saved.listText, '@old');
    assert.strictEqual(zeef.alarms.retry.delayInMinutes, 30);
    assert.ok(zeef.saved.listFailed > 0);
  });
}

test('one list that fails does not hold up the other', async () => {
  const zeef = start(both(new Error('gone')), { listText: '@old', listInfo: { channels: 1, at: 1 } });
  assert.strictEqual((await zeef.run('refresh()')).ok, false);
  assert.strictEqual(zeef.saved.listText, '@old');
  assert.strictEqual(zeef.saved.listInfo.artists, 600);
  assert.strictEqual(zeef.alarms.retry.delayInMinutes, 30);
});

test('nothing is downloaded when the lists are off', async () => {
  let asked = 0;
  const zeef = start(
    () => {
      asked++;
      return LIST;
    },
    { community: false, artists: false, filterLists: [] }
  );
  await zeef.run('refresh()');
  assert.strictEqual(asked, 0);
});

test('a channel is on one personal list at a time', async () => {
  const zeef = start(() => LIST);
  await zeef.run("put('https://www.youtube.com/@Name', 'blocked')");
  await zeef.run("put('@name', 'allowed')");
  assert.deepStrictEqual([zeef.saved.blocked, zeef.saved.allowed], [[], ['@name']]);
  assert.strictEqual(await zeef.run("put('no channel', 'blocked')"), false);
  await zeef.run("put('https://open.spotify.com/artist/4PbKVheWA7ToOxOrqqzjol?si=1', 'blocked')");
  assert.deepStrictEqual(zeef.saved.blocked, ['spotify:4PbKVheWA7ToOxOrqqzjol']);
});

test('readable names are saved with their item, and go away again', async () => {
  const zeef = start(() => LIST);
  const id = '4PbKVheWA7ToOxOrqqzjol';
  await zeef.run(`put('spotify:${id}', 'blocked', '  The\\n Prompts ')`);
  assert.deepStrictEqual(zeef.saved.names, { [`spotify:${id}`]: 'The Prompts' });
  await zeef.run(`forgetName('spotify:${id}')`);
  assert.deepStrictEqual(zeef.saved.names, {});
  await zeef.run("saveName('x', 'a'.repeat(500))");
  assert.strictEqual(zeef.saved.names.x.length, 100);
});

test('site rules: only a newer and correct file is used', async () => {
  let file = '';
  const zeef = start(() => file);
  zeef.run("Z.RULES_URL = 'https://rules.example/rules.json'");
  const rules = JSON.parse(zeef.run('JSON.stringify(Z.bundledRules())'));

  file = JSON.stringify(rules); // the same version
  assert.strictEqual((await zeef.run('refreshRules()')).ok, true);
  assert.ok(!zeef.saved.rules);

  file = JSON.stringify({ ...rules, version: rules.version + 1, code: 'alert(1)' });
  assert.strictEqual((await zeef.run('refreshRules()')).ok, false);
  assert.ok(!zeef.saved.rules);

  file = JSON.stringify({ ...rules, version: rules.version + 1 });
  await zeef.run('refreshRules()');
  assert.strictEqual(zeef.saved.rules.version, rules.version + 1);
});
