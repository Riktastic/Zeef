/* Zeef - settings, texts and safe reading and downloading. Loaded first, everywhere.
 *
 * Every setting has its standard value in DEFAULTS. Add a new one there and it works in all parts of Zeef. */
(function (root) {
  const DEFAULTS = {
    enabled: true,
    mode: 'bar', // what happens to a post: 'bar', 'blur', 'icon' or 'hide'. See content.css
    channels: true, // YouTube channels on your own list or the community list
    community: true, // download and use the AiSList community list
    labels: true, // posts the site itself labels as AI
    titles: false, // YouTube videos whose own title says that they are AI
    hashtags: true, // posts tagged #aiart and similar
    answers: true, // answers and summaries written by AI, such as Google's AI Overviews
    ownAi: [], // AI that somebody uses on purpose, see sites/own-ai.js. Zeef leaves it alone
    aiSites: true, // pictures from websites for AI pictures, when you search for pictures
    summaries: true, // summaries written by AI in web shops
    artists: true, // AI artists on Spotify and YouTube Music, from two lists
    voice: null, // listen for AI voices; null = automatic (on for computers, off for phones)
    voicePause: true, // pause a video that sounds like AI, instead of only showing a note
    images: false, // look for AI marks in pictures and videos of a feed; needs an extra permission
    aiText: false, // experimental: guess whether a text was written by AI; on after the model is downloaded
    synthid: false, // experimental: help with checking a picture on Google's SynthID website
    synthidFeed: false, // experimental: also look for those patterns in the pictures of a feed; needs an extra permission
    offline: false, // never use the internet by itself: no daily updates, no questions to YouTube, no pictures of a feed
    thumbnails: false, // experimental: the same for thumbnails of videos; needs a permission of its own
    everyPage: false, // check the text of every page; needs an extra permission
    trustedSites: [], // websites whose text is not checked automatically
    autoRules: true, // download newer site rules once a day
    // Extra filter lists on GitHub, in the format of uBlock Origin. These are on for everybody.
    // Stevo's AI Blocklist, by Stevoisiak, MIT. It is downloaded by each user and is not part of this project.
    filterLists: ['https://raw.githubusercontent.com/Stevoisiak/Stevos-AI-Blocklist/main/GenAI-Blocklist.txt'],
    sitesOff: [], // site ids where the extension is paused
    blocked: [], // your own YouTube channels (@handle or UC... id) and artists (spotify:id)
    accounts: [], // accounts you hide on other sites, such as "x:/name"
    knownTexts: [], // fingerprints of texts you marked as AI; those of pictures are in "knownImages"
    videos: [], // ids of YouTube videos you marked as AI
    countStats: true, // count what was caught, for the page with statistics
    aiVideos: [], // ids of videos that YouTube labelled as AI while you watched them
    allowed: [], // never hide these
    heard: {}, // what the voice check found: { channel: { ai: [video ids], human: [video ids] } }
    extraLabels: [], // extra label texts, for wording the built-in list misses
    extraHashtags: []
  };

  /** A text in the visitor's language, from _locales/<language>/messages.json. $1 and $2 are filled in. */
  const i18n = (root.browser ?? root.chrome)?.i18n;
  function t(name, ...fill) {
    try {
      return i18n?.getMessage(name, fill.map(String)) || name;
    } catch {
      return name;
    } // throws in a page that is older than an update of Zeef
  }

  /* ---------- when things go wrong (see docs/failures.md) ---------- */

  // Everything Zeef saves for you, with its standard value.
  // "names" is what somebody can read in the database: the first words of a text you marked, the title of a video, the name of an artist.
  const STORED = { ...DEFAULTS, knownImages: [], knownThumbs: {}, names: {}, stats: {}, shared: {} };
  /** The kinds that the statistics count. */
  const CAUGHT = ['videos', 'posts', 'texts', 'answers', 'summaries', 'pictures', 'music'];
  const LOOKS = ['bar', 'blur', 'icon', 'hide'];
  const isObject = o => !!o && typeof o === 'object' && !Array.isArray(o),
    strings = a => (Array.isArray(a) ? a.filter(s => typeof s === 'string') : []);

  /** Repairs saved settings. A damaged value gets its standard value back, so one bad value can't stop Zeef. */
  function clean(raw, names = Object.keys(STORED)) {
    const out = {};
    for (const k of names) {
      const v = raw?.[k],
        standard = STORED[k];
      if (k === 'mode') out[k] = LOOKS.includes(v) ? v : standard;
      else if (k === 'voice') out[k] = typeof v === 'boolean' ? v : null;
      else if (k === 'heard')
        out[k] = isObject(v)
          ? Object.fromEntries(
              Object.entries(v)
                .filter(([, h]) => isObject(h))
                .map(([c, h]) => [c, { ai: strings(h.ai), human: strings(h.human) }])
            )
          : {};
      else if (Array.isArray(standard)) out[k] = Array.isArray(v) ? strings(v) : [...standard];
      else if (isObject(standard)) out[k] = isObject(v) ? v : {};
      else out[k] = typeof v === typeof standard ? v : standard;
    }
    return out;
  }
  /** Reads saved values, already repaired: read('blocked', 'allowed'). Without names: everything. */
  async function read(...names) {
    if (!names.length) names = Object.keys(STORED);
    return clean(await (root.browser ?? root.chrome).storage.local.get(names), names);
  }

  /** Downloads something. Gives up after a while: a server that never answers must not keep other work waiting. */
  async function download(url, seconds = 30, options = {}) {
    const r = await fetch(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(seconds * 1000),
      ...options
    });
    if (!r.ok) throw new Error(`The server answered ${r.status}.`);
    return r;
  }

  root.Zeef = Object.assign(root.Zeef || {}, { DEFAULTS, STORED, CAUGHT, t, clean, read, download });
})(globalThis);
