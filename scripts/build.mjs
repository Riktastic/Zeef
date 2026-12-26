// Builds the extension: "npm run build" writes dist/chromium, dist/firefox and dist/safari.
//
//   --without-voice   leaves out the voice check and its large model (see docs/publishing.md)
//
//   dist/chromium   Chrome, Edge, Brave, Opera and Vivaldi
//   dist/firefox    Firefox, also on Android
//   dist/safari     Safari on Mac, iPhone and iPad; without the voice check, and not tested yet
//
// The browsers need slightly different manifests. All other files are the same, and nothing is minified.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BACKGROUND_CHROMIUM, BACKGROUND_FIREFOX, EVERY_PAGE, PAGE, VOICE_ONLY } from './files.mjs';
import '../src/shared/settings.js';
import '../src/checks/words.js';
import '../src/sites/sites.js';
import '../src/sites/youtube/rules.js';
import '../src/sites/social/rules.js';
import '../src/sites/search/rules.js';
import '../src/sites/shops/rules.js';
import '../src/sites/music/rules.js';
import '../src/sites/update.js';

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const voice = !process.argv.includes('--without-voice');
const { version, zeef } = JSON.parse(readFileSync('package.json', 'utf8'));
const Z = globalThis.Zeef;
const json = data => JSON.stringify(data, null, 2) + '\n';

/* ---------- site rules ---------- */

// The rules that installed copies download. Commit this file: pushing it to GitHub is how a repair reaches everyone.
writeFileSync('rules.json', json(Z.checkRules(JSON.parse(JSON.stringify(Z.bundledRules())))));

// "github" in package.json is "owner/project". Without it Zeef works, but the rules don't update themselves.
if (zeef.github && !/^[\w.-]+\/[\w.-]+$/.test(zeef.github)) throw new Error('package.json: write zeef.github as "owner/project"');
const rulesUrl = zeef.github ? `https://raw.githubusercontent.com/${zeef.github}/${zeef.branch}/rules.json` : '';

/* ---------- manifests ---------- */

// Which addresses Zeef may read follows from the site list, so there is one place to edit.
const matches = Z.SITES.flatMap(s => s.hosts.map(h => `*://${s.sub ?? '*'}.${h}/*`));
const pageFiles = PAGE.filter(f => voice || !VOICE_ONLY.includes(f));

const base = {
  manifest_version: 3,
  name: '__MSG_extName__',
  short_name: 'Zeef',
  description: '__MSG_extDescription__',
  version,
  default_locale: 'en',
  icons: Object.fromEntries([16, 32, 48, 128].map(size => [size, `assets/icon${size}.png`])),
  // What each permission is for: see PRIVACY.md.
  permissions: ['storage', 'unlimitedStorage', 'alarms', 'contextMenus', 'activeTab', 'scripting'],
  host_permissions: [
    'https://raw.githubusercontent.com/Override92/*',
    'https://raw.githubusercontent.com/gounetmusic/*',
    'https://raw.githubusercontent.com/Stevoisiak/*',
    ...(rulesUrl ? [`https://raw.githubusercontent.com/${zeef.github}/*`] : [])
  ],
  optional_host_permissions: ['*://*/*'], // asked on first use of the picture check
  action: { default_popup: 'ui/popup.html', default_title: 'Zeef' },
  options_ui: { page: 'ui/options.html', open_in_tab: true },
  content_scripts: [{ matches, js: pageFiles, css: ['page/content.css', 'sites/youtube/grid.css'], run_at: 'document_start' }],
  // The voice check, the text check and the pattern check are WebAssembly, which the browser only runs with this permission.
  content_security_policy: {
    extension_pages:
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' https: blob: data:; object-src 'none'; form-action 'none'"
  }
};

const targets = {
  chromium: {
    ...base,
    permissions: [...base.permissions, 'offscreen'],
    minimum_chrome_version: '116',
    background: { service_worker: 'background/chromium.js' }
  },
  firefox: {
    ...base,
    background: { scripts: BACKGROUND_FIREFOX },
    browser_specific_settings: {
      gecko: { id: 'zeef@rik.blue', strict_min_version: '149.0', data_collection_permissions: { required: ['none'] } },
      gecko_android: { strict_min_version: '149.0' }
    }
  },
  safari: {
    ...base,
    content_scripts: [{ ...base.content_scripts[0], js: PAGE.filter(f => !VOICE_ONLY.includes(f)) }],
    background: { scripts: BACKGROUND_FIREFOX, persistent: false },
    browser_specific_settings: { safari: { strict_min_version: '17.0' } }
  }
};

/* ---------- writing ---------- */

for (const [name, manifest] of Object.entries(targets)) {
  const hasVoice = voice && name !== 'safari';
  const out = `dist/${name}`;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync('src', out, { recursive: true });
  if (!hasVoice) for (const file of VOICE_ONLY) rmSync(`${out}/${file}`, { recursive: true });

  // The licences of the libraries ask that their texts travel with every copy.
  for (const file of ['LICENSE', 'THIRD_PARTY.md', 'licenses']) cpSync(file, `${out}/${file}`, { recursive: true });

  const config = { GITHUB: zeef.github || '', RULES_URL: rulesUrl, HAS_VOICE: hasVoice, EVERY_PAGE };
  writeFileSync(
    `${out}/config.js`,
    `/* Made by scripts/build.mjs. */\nglobalThis.Zeef = Object.assign(globalThis.Zeef || {}, ${JSON.stringify(config, null, 2)});\n`
  );
  if (name === 'chromium')
    writeFileSync(
      `${out}/background/chromium.js`,
      `/* Made by scripts/build.mjs. */\nimportScripts(${BACKGROUND_CHROMIUM.map(f => `'/${f}'`).join(', ')});\n`
    );
  writeFileSync(`${out}/manifest.json`, json(manifest));
  console.log(`${out} is ready${hasVoice ? '' : ' (without the voice check)'}`);
}
