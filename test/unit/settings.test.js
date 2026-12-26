// Reading saved settings, also when they are damaged.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
const same = require('node:assert').deepStrictEqual;
require('../../src/shared/settings.js');
require('../../src/sites/own-ai.js');
const Z = globalThis.Zeef;

test('an AI that somebody uses counts for its own websites only', () => {
  const use =
    (...ownAi) =>
    site =>
      Z.usesAi({ ownAi }, site);
  same(['google', 'youtube', 'bing', 'x'].map(use('gemini')), [true, true, false, false]);
  same(['google', 'bing'].map(use('something-else')), [false, false]);
  same(['chatgpt.com', 'www.perplexity.ai', 'notchatgpt.com', 'news.example'].map(Z.isAssistant), [true, true, false, false]);
  const ids = Z.OWN_AI.flatMap(ai => ai.sites);
  eq(new Set(ids).size, ids.length); // a website belongs to one AI, or the popup would show the wrong one
});

test('damaged settings get their standard value back, good ones stay', () => {
  const c = Z.clean({
    enabled: 'yes',
    mode: 'purple',
    voice: 1,
    blocked: ['@a', 5, null],
    accounts: { a: 1 },
    heard: { '@a': { ai: ['v', 3] }, '@b': 'x' },
    knownThumbs: [],
    sitesOff: null
  });
  same(
    [c.enabled, c.mode, c.voice, c.blocked, c.accounts, c.heard, c.knownThumbs, c.sitesOff],
    [true, 'bar', null, ['@a'], [], { '@a': { ai: ['v'], human: [] } }, {}, []]
  );
  const good = {
    ...Z.DEFAULTS,
    enabled: false,
    mode: 'icon',
    voice: false,
    blocked: ['@a'],
    heard: { '@a': { ai: [], human: ['v'] } },
    knownImages: ['x'],
    knownThumbs: { x: 'y' },
    names: { x: 'y' },
    stats: { total: { videos: 1 } },
    shared: { '@a': { what: 'no', at: 1 } }
  };
  same(Z.clean(good), good);
  eq(Z.clean(undefined).mode, 'bar');
});
