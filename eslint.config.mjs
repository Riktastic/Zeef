// Finds mistakes in the JavaScript: npm run lint. The look of the code is Prettier's job.
import js from '@eslint/js';
import globals from 'globals';

// The background files are ordinary scripts that share their names. This lists what they use from each other.
const background = [
  'Z',
  'api',
  'sets',
  'known',
  'saving',
  'getSets',
  'refresh',
  'refreshRules',
  'put',
  'saveName',
  'tally',
  'showAnswer',
  'forgetName',
  'openEngine',
  'look',
  'rememberImage',
  'checkImage',
  'handlers'
];
const names = (list, access) => Object.fromEntries(list.map(name => [name, access]));

export default [
  { ignores: ['dist/', 'release/', 'src/vendor/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, ...globals.webextensions, ...globals.worker, Zeef: 'writable' } },
    rules: { eqeqeq: 'error', 'no-var': 'error', 'prefer-const': 'error', 'no-implied-eval': 'error', 'no-eval': 'error' }
  },
  { files: ['website/*.js'], languageOptions: { sourceType: 'script', globals: globals.browser } },
  { files: ['src/checks/marks/patterns-frame.js'], languageOptions: { sourceType: 'module' } },
  {
    files: ['src/background/*.js'],
    languageOptions: { globals: names(background, 'writable') },
    rules: { 'no-redeclare': ['error', { builtinGlobals: false }], 'no-unused-vars': ['error', { varsIgnorePattern: `^(${background.join('|')})$` }] }
  },
  { files: ['test/**/*.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  { files: ['**/*.mjs'], languageOptions: { globals: globals.node } }
];
