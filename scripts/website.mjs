// Builds Zeef's website with the live demo: "npm run website" writes dist/website. GitHub Pages serves that folder.
// The demo runs the same files as the extension, so it can never show something that Zeef doesn't do.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITES } from './files.mjs';

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const read = file => readFileSync(file, 'utf8');
const { version } = JSON.parse(read('package.json'));
const out = 'dist/website';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

/* ---------- the page, with the popup of the extension in it ---------- */
const popup = read('src/ui/popup.html').match(/<div class="bar">[\s\S]*?(?=<script)/)[0];
writeFileSync(`${out}/index.html`, read('website/index.html').replace('<!-- popup -->', popup).replaceAll('{version}', version));
for (const [from, to] of [
  ['website/site.css', 'site.css'],
  ['website/demo.css', 'demo.css'],
  ['website/preview.png', 'preview.png'],
  ['website/photos', 'photos'],
  ['src/page/content.css', 'page/content.css'],
  ['src/ui/ui.css', 'ui/ui.css'],
  ['src/assets', 'assets'],
  ['store/logo.svg', 'logo.svg']
])
  cpSync(from, `${out}/${to}`, { recursive: true });

/* ---------- the scripts ---------- */
const texts = Object.fromEntries(Object.entries(JSON.parse(read('src/_locales/en/messages.json'))).map(([name, t]) => [name, t.message]));
const files = [
  'website/browser.js',
  ...[
    'shared/settings.js',
    'checks/words.js',
    'checks/prints.js',
    ...SITES,
    'sites/update.js',
    'checks/evidence.js',
    'anywhere/generators.js',
    'page/blend.js',
    'page/note.js',
    'page/report.js',
    'sites/social/page.js',
    'sites/search/page.js'
  ].map(f => `src/${f}`),
  'website/demo.js',
  ...['page/content.js', 'ui/popup.js', 'ui/ui.js'].map(f => `src/${f}`)
];
writeFileSync(
  `${out}/zeef.js`,
  [
    `/* Made by scripts/website.mjs: the files of the extension, one after the other. */\nglobalThis.ZEEF_DEMO = ${JSON.stringify({ version, texts })};`,
    ...files.map(f => `/* ===== ${f} ===== */\n${read(f)}`)
  ].join('\n')
);
console.log(`${out} is ready`);
