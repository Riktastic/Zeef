// Upkeep of the project itself: texts, documentation, build files.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const filesIn = dir => fs.readdirSync(path.join(ROOT, dir), { recursive: true }).map(f => `${dir}/${f.replaceAll('\\', '/')}`);
const sourceFiles = filesIn('src').filter(f => /\.(js|html)$/.test(f) && !f.startsWith('src/vendor/'));

/* ---------- texts ---------- */

const code = [...sourceFiles, 'scripts/build.mjs'].map(read).join('\n');
const languages = fs
  .readdirSync(path.join(ROOT, 'src/_locales'))
  .map(name => ({ name, texts: JSON.parse(read(`src/_locales/${name}/messages.json`)) }));
const english = languages.find(l => l.name === 'en').texts;
const gaps = text => (text.match(/\$\d/g) || []).sort(); // $1 and $2, which Zeef fills in

for (const { name, texts } of languages) {
  test(`texts in "${name}" are complete`, () => {
    assert.deepStrictEqual(Object.keys(texts).sort(), Object.keys(english).sort());
    for (const key of Object.keys(english)) {
      assert.ok(texts[key].message.trim(), `${key} is empty`);
      assert.deepStrictEqual(gaps(texts[key].message), gaps(english[key].message), key);
    }
  });
  test(`store limits in "${name}"`, () => {
    assert.ok(texts.extName.message.length <= 45, 'the name is too long');
    assert.ok(texts.extDescription.message.length <= 132, 'the description is too long');
  });
}

test('no text is left over, and none is missing', () => {
  const isUsed = key =>
    new RegExp(`['"_]${key}(['"_]|$)`, 'm').test(code) ||
    code.includes(`${key.split('_')[0]}_\${`) || // t(`caught_${kind}`)
    (key.endsWith('Text') && new RegExp(`['"]${key.slice(0, -4)}['"]`).test(code)); // t(`${name}Text`)
  assert.deepStrictEqual(
    Object.keys(english).filter(key => !isUsed(key)),
    []
  );
  const asked = [...code.matchAll(/\bt\('(\w+)'|data-t="(\w+)"/g)].map(m => m[1] || m[2]);
  assert.deepStrictEqual(
    asked.filter(key => !english[key]),
    []
  );
});

/* ---------- documentation ---------- */

test('every link between documents works', () => {
  const broken = [];
  const documents = [...fs.readdirSync(ROOT), ...filesIn('docs'), ...filesIn('store')].filter(f => f.endsWith('.md'));
  for (const file of documents) {
    const text = read(file);
    const anchors = [...text.matchAll(/^#+ (.+)$/gm)].map(m =>
      m[1]
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s/g, '-')
    );
    for (const [, link] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^https?:/.test(link) || /issues\/new|\.\/releases$/.test(link)) continue;
      const found = link.startsWith('#') ? anchors.includes(link.slice(1)) : fs.existsSync(path.join(ROOT, path.dirname(file), link));
      if (!found) broken.push(`${file}: ${link}`);
    }
  }
  assert.deepStrictEqual(broken, []);
});

test('the changelog describes this version', () => {
  assert.ok(read('CHANGELOG.md').includes(`## ${JSON.parse(read('package.json')).version}`));
});

/* ---------- folders ---------- */

test('knowledge about one website stays in its own folder', () => {
  const names = /youtube|google|bing|duckduckgo|facebook|instagram|linkedin|tiktok|reddit|twitter|pinterest|spotify|amazon|ebay/i;
  const withoutComments = file => read(file).replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*/g, '');
  // report.js has a list of harmless words from addresses, and the marks are named after who made the picture
  const general = sourceFiles.filter(f => /^src\/(page|anywhere|checks)\//.test(f) && !/report\.js|checks\/marks\//.test(f));
  assert.ok(general.length > 15);
  assert.deepStrictEqual(
    general.filter(f => names.test(withoutComments(f))),
    []
  );
});

/* ---------- build ---------- */

test('every listed file exists, and every script is used somewhere', async () => {
  const lists = await import('../../scripts/files.mjs');
  const listed = [...lists.PAGE, ...lists.EVERY_PAGE, ...lists.BACKGROUND_CHROMIUM, ...lists.BACKGROUND_FIREFOX, ...lists.VOICE_ONLY];
  assert.deepStrictEqual(
    listed.filter(f => f !== 'config.js' && !fs.existsSync(path.join(ROOT, 'src', f))),
    []
  );
  const isLoaded = file => listed.includes(file.slice(4)) || code.includes(path.basename(file));
  assert.deepStrictEqual(
    sourceFiles.filter(f => f.endsWith('.js') && !isLoaded(f)),
    []
  );
});

test('rules.json belongs to this source', () => {
  const files = [
    'shared/settings',
    'checks/words',
    'sites/sites',
    'sites/youtube/rules',
    'sites/social/rules',
    'sites/search/rules',
    'sites/shops/rules',
    'sites/music/rules',
    'sites/update'
  ];
  for (const file of files) require(`../../src/${file}.js`);
  assert.deepStrictEqual(JSON.parse(read('rules.json')), JSON.parse(JSON.stringify(globalThis.Zeef.bundledRules())));
});

test('zip files can be opened again', async () => {
  const { zip } = await import('../../scripts/zip.mjs');
  const { inflateRawSync } = require('node:zlib');
  const data = zip([
    ['map/één.txt', Buffer.from('hallo '.repeat(50))],
    ['b.bin', Buffer.from([1, 2, 3])]
  ]);
  // Read it back the way unzip does: from the index at the end.
  const end = data.lastIndexOf('PK\x05\x06', undefined, 'latin1');
  let at = data.readUInt32LE(end + 16);
  const found = {};
  for (let i = 0; i < data.readUInt16LE(end + 10); i++) {
    const [packed, size, nameLength] = [data.readUInt32LE(at + 20), data.readUInt32LE(at + 24), data.readUInt16LE(at + 28)];
    const start = data.readUInt32LE(at + 42) + 30 + nameLength;
    const name = data.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    found[name] = inflateRawSync(data.subarray(start, start + packed));
    assert.strictEqual(found[name].length, size);
    at += 46 + nameLength;
  }
  assert.strictEqual(found['map/één.txt'].toString(), 'hallo '.repeat(50));
  assert.deepStrictEqual([...found['b.bin']], [1, 2, 3]);
});
