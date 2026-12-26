// The promise "everything stays on your device", and the limits of the stores. Run "npm run build" first.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '../..');
execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: ROOT, stdio: 'ignore' });
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const sources = fs
  .readdirSync(path.join(ROOT, 'src'), { recursive: true })
  .map(f => f.replaceAll('\\', '/'))
  .filter(f => /\.(js|html)$/.test(f) && !f.startsWith('vendor/'));
const code = f => read(`src/${f}`).replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*/g, '');
const BUILDS = ['chromium', 'firefox', 'safari'];
const manifest = b => JSON.parse(read(`dist/${b}/manifest.json`));

test('nothing in the code can send data', () => {
  for (const f of sources)
    assert.doesNotMatch(code(f), /XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|\bmethod:|navigator\.connection|cookies\b/, f);
});

test('the internet is only used in the places that PRIVACY.md describes', () => {
  assert.deepStrictEqual(
    sources.filter(f => /\bfetch\(/.test(code(f))).sort(),
    ['checks/text/model.js', 'checks/voice/worker.js', 'shared/settings.js', 'sites/youtube/videos.js'] // the voice check only reads its own files
  );
  assert.deepStrictEqual(sources.filter(f => /\bdownload\(/.test(code(f)) && f !== 'shared/settings.js').sort(), [
    'background/lists.js',
    'checks/marks/look.js',
    'checks/marks/patterns.js',
    'ui/synthid.js'
  ]);
  for (const f of ['checks/text/model.js', 'shared/settings.js', 'sites/youtube/videos.js']) assert.match(code(f), /credentials: 'omit'/, f);
});

test('no code from elsewhere, and other websites and extensions can’t look inside', () => {
  for (const f of sources) {
    assert.doesNotMatch(code(f), /\beval\(|new Function|importScripts\(['"`]https?:|<script[^>]+src="https?:/, f);
    assert.doesNotMatch(code(f), /onMessageExternal|onConnectExternal/, f);
  }
  for (const b of BUILDS) {
    const m = manifest(b);
    assert.ok(!m.web_accessible_resources && !m.externally_connectable, b);
    assert.doesNotMatch(m.content_security_policy.extension_pages, /script-src[^;]*(https?:|\*|unsafe-inline|'unsafe-eval')/, b);
  }
});

test('only the permissions that PRIVACY.md explains', () => {
  const allowed = ['storage', 'unlimitedStorage', 'alarms', 'contextMenus', 'activeTab', 'scripting'];
  assert.deepStrictEqual(manifest('chromium').permissions, [...allowed, 'offscreen']);
  assert.deepStrictEqual(manifest('firefox').permissions, allowed);
  assert.deepStrictEqual(manifest('firefox').browser_specific_settings.gecko.data_collection_permissions, { required: ['none'] });
  for (const b of BUILDS) {
    assert.deepStrictEqual(manifest(b).optional_host_permissions, ['*://*/*']);
    for (const host of manifest(b).host_permissions) assert.match(host, /^https:\/\/raw\.githubusercontent\.com\/[\w.-]+\/([\w.-]+\/)?\*$/);
  }
});

test('the files fit the rules of the stores', () => {
  for (const language of fs.readdirSync(path.join(ROOT, 'src/_locales'))) {
    const texts = JSON.parse(read(`src/_locales/${language}/messages.json`));
    assert.ok(texts.extName.message.length <= 45, `${language}: the name fits every store`);
    assert.ok(texts.extDescription.message.length <= 132, `${language}: the description fits every store`);
    // Edge doesn't allow the names of other browsers
    assert.doesNotMatch(JSON.stringify(texts), /firefox|chrome|safari|microsoft edge|\bopera\b/i, language);
  }
  for (const b of BUILDS) {
    const m = manifest(b);
    assert.strictEqual(m.manifest_version, 3);
    assert.match(m.version, /^\d+\.\d+\.\d+$/);
    for (const size of [16, 32, 48, 128]) assert.ok(fs.existsSync(path.join(ROOT, `dist/${b}`, m.icons[size])), `${b}: icon of ${size}`);
    const files = fs.readdirSync(path.join(ROOT, `dist/${b}`), { recursive: true });
    assert.ok(!files.some(f => /(^|[\\/])(\.|_(?!locales))/.test(f)), `${b}: no hidden files, and no names that start with "_"`);
  }
  assert.ok(!fs.existsSync(path.join(ROOT, 'dist/safari/checks/voice/model')), 'Safari has no voice check');
});
