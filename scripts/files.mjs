// Which source files run where, and in which order. This is the only place with that knowledge:
// build.mjs writes it into the manifests, and into the first file of Edge's background.

const SHARED = ['shared/settings.js', 'shared/words.js', 'shared/channels.js', 'shared/sites.js', 'shared/rules.js', 'shared/prints.js'];

/** Files that only the voice check needs. An edition without voices leaves them out. */
export const VOICE_ONLY = ['voice/listen.js', 'voice/worker.js', 'voice/model'];

/** Runs in the web pages of the supported sites. */
export const PAGE = [
  ...SHARED,
  'page/page-text.js',
  'page/note.js',
  'page/videos.js',
  'page/report.js',
  'page/content.js',
  'text/judge.js',
  'page/guess.js',
  'voice/score.js',
  'voice/listen.js',
  'marks/pixels.js',
  'marks/feed.js'
];

/** Runs in every web page, after somebody switches that on. */
export const EVERY_PAGE = ['shared/settings.js', 'shared/sites.js', 'shared/generators.js', 'page/page-text.js', 'page/page-auto.js'];

/** Runs in the background of both browsers. */
const BACKGROUND = [
  'config.js',
  ...SHARED,
  'shared/generators.js',
  'voice/score.js',
  'text/judge.js',
  'marks/file-marks.js',
  'background/lists.js',
  'background/pictures.js',
  'background/background.js'
];

/** Edge does heavy work in a hidden page (background/engine.html). Firefox does it in the background itself. */
export const BACKGROUND_EDGE = BACKGROUND;
export const BACKGROUND_FIREFOX = ['shared/thread.js', 'voice/engine.js', 'text/engine.js', 'marks/look.js', ...BACKGROUND];
