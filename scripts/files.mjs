// Which source files run where, and in which order. This is the only place with that knowledge:
// build.mjs writes it into the manifests, and into the first file of Edge's background.

/** What Zeef knows about websites: no actions, only where things are. */
export const SITES = [
  'sites/sites.js',
  'sites/own-ai.js',
  'sites/youtube/rules.js',
  'sites/youtube/channels.js',
  'sites/social/rules.js',
  'sites/social/accounts.js',
  'sites/search/rules.js',
  'sites/shops/rules.js',
  'sites/music/rules.js',
  'sites/music/artists.js'
];
const SHARED = ['shared/settings.js', 'checks/words.js', 'checks/prints.js', ...SITES, 'sites/update.js'];

/** Files that only the voice check needs. An edition without voices leaves them out. */
export const VOICE_ONLY = ['sites/youtube/listen.js', 'checks/voice/worker.js', 'checks/voice/model'];

/** Runs in the web pages of the websites that Zeef knows. */
export const PAGE = [
  ...SHARED,
  'checks/evidence.js',
  'anywhere/generators.js', // also names the websites in a search for pictures
  'checks/text/judge.js',
  'checks/voice/score.js',
  'checks/marks/pixels.js',
  'page/blend.js',
  'page/note.js',
  'page/report.js',
  // what only one kind of website needs
  'sites/youtube/titles.js',
  'sites/youtube/videos.js',
  'sites/youtube/page.js',
  'sites/social/page.js',
  'sites/search/page.js',
  'sites/shops/page.js',
  'sites/music/page.js',
  // what they all share
  'page/content.js',
  'page/guess.js',
  'page/pictures.js',
  'sites/youtube/listen.js'
];

/** Runs in every other web page, after somebody switches that on. */
export const EVERY_PAGE = [
  'shared/settings.js',
  ...SITES,
  'checks/evidence.js',
  'anywhere/generators.js',
  'anywhere/read-page.js',
  'anywhere/every-page.js'
];

/** Runs in the background of both browsers. */
const BACKGROUND = [
  'config.js',
  ...SHARED,
  'anywhere/generators.js',
  'checks/voice/score.js',
  'checks/text/judge.js',
  'checks/marks/file-marks.js',
  'sites/music/known-artists.js',
  'sites/filters.js',
  'background/lists.js',
  'background/pictures.js',
  'background/stats.js',
  'background/background.js'
];

/** Edge does heavy work in a hidden page (background/engine.html). Firefox does it in the background itself. */
export const BACKGROUND_CHROMIUM = BACKGROUND;
export const BACKGROUND_FIREFOX = [
  'shared/thread.js',
  'checks/voice/engine.js',
  'checks/text/engine.js',
  'checks/marks/look.js',
  'checks/marks/patterns.js',
  ...BACKGROUND
];
