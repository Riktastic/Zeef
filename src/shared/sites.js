/* Zeef - everything that depends on how a website is built.
 *
 * When a site changes its layout and something stops working, this is almost always the only file to edit.
 *
 *   posts    one item in the feed; when matches are nested, the outermost one counts
 *   ignore   parts of a post that must not trigger a match, such as the comments below it
 *   account  the link to the account that wrote a post, for "Hide this account"
 *   author   matches posts written by an AI account
 *   css      summaries written by AI, hidden with plain CSS because that is the cheapest way
 *   pictures  servers that hold the site's pictures; the browser asks for these when you switch on the picture check
 *   feeds     pages that always show posts; Zeef warns when it finds none there. "/" means exactly the home page
 *   heads    headings of AI answers; the block around such a heading is hidden
 *
 * Zeef removes AI-made INFORMATION. It leaves AI tools alone, so do not add buttons, menus or chat links here.
 */
(function (root) {
  const RULES_VERSION = 4; // raise this with every change below, or browsers will ignore the new rules
  const SITES = [
    {
      id: 'youtube',
      name: 'YouTube',
      hosts: ['youtube.com'],
      feeds: ['/results'],
      channels: true,
      posts: [
        // computer
        'ytd-rich-item-renderer',
        'ytd-video-renderer',
        'ytd-compact-video-renderer',
        'ytd-grid-video-renderer',
        'ytd-channel-renderer',
        'ytd-playlist-renderer',
        'yt-lockup-view-model',
        'ytm-shorts-lockup-view-model',
        // phone (m.youtube.com)
        'ytm-rich-item-renderer',
        'ytm-video-with-context-renderer',
        'ytm-compact-video-renderer',
        'ytm-compact-channel-renderer'
      ].join(', '),
      owner: 'ytd-watch-metadata #owner, ytm-slim-owner-renderer', // channel below the open video
      shortsOwner: 'ytd-reel-video-renderer[is-active], ytm-reel-player-overlay-renderer',
      // where YouTube shows its AI label: below the video, in the player (music), and on top of Shorts
      description:
        'ytd-watch-metadata, ytm-slim-video-metadata-section-renderer, #movie_player, .ytListItemViewModelTrailingLabel, ytd-reel-video-renderer[is-active], ytm-reel-player-overlay-renderer',
      css: ['ytd-expandable-metadata-renderer[has-video-summary]']
    },
    {
      id: 'facebook',
      name: 'Facebook',
      hosts: ['facebook.com'],
      account: 'h2 a[href], h3 a[href], h4 a[href]',
      feeds: ['/', '/home.php'],
      pictures: ['fbcdn.net'],
      posts: '[role="feed"] [aria-posinset], [role="article"]',
      ignore: '[role="article"] [role="article"], [aria-label^="Comment by"], [aria-label^="Reactie van"]'
    },
    {
      id: 'instagram',
      name: 'Instagram',
      hosts: ['instagram.com'],
      account: 'header a[href^="/"]',
      feeds: ['/'],
      pictures: ['cdninstagram.com', 'fbcdn.net'],
      posts: 'article'
    },
    {
      id: 'threads',
      name: 'Threads',
      hosts: ['threads.com', 'threads.net'],
      account: 'a[href^="/@"]',
      feeds: ['/', '/for_you', '/following'],
      pictures: ['cdninstagram.com', 'fbcdn.net'],
      posts: '[data-pressable-container="true"]'
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      hosts: ['tiktok.com'],
      account: 'a[href^="/@"]',
      feeds: ['/', '/foryou', '/en', '/nl'],
      pictures: ['tiktokcdn.com', 'tiktokcdn-eu.com', 'tiktokcdn-us.com'],
      posts: '[data-e2e="recommend-list-item-container"], [data-e2e="search_top-item"]'
    },
    {
      id: 'x',
      name: 'X',
      hosts: ['x.com', 'twitter.com'],
      account: '[data-testid="User-Name"] a[href^="/"]',
      feeds: ['/home'],
      pictures: ['twimg.com'],
      posts: 'article[data-testid="tweet"]',
      author: '[data-testid="User-Name"] a[href="/grok" i]'
    },
    {
      id: 'reddit',
      name: 'Reddit',
      hosts: ['reddit.com'],
      account: 'a[href^="/user/"], a[href*="reddit.com/user/"]',
      feeds: ['/', '/r/'],
      pictures: ['redd.it', 'redditmedia.com'],
      posts: 'shreddit-post, #siteTable > .thing.link'
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      hosts: ['linkedin.com'],
      account: 'a[href*="/in/"], a[href*="/company/"]',
      feeds: ['/feed'],
      pictures: ['licdn.com'],
      posts: '.feed-shared-update-v2, [data-id^="urn:li:activity"], [data-urn^="urn:li:activity"]',
      ignore: '.comments-comments-list, [class*="comments-comment"]'
    },
    {
      id: 'pinterest',
      name: 'Pinterest',
      hosts: ['pinterest.com', 'pinterest.nl'],
      feeds: ['/'],
      pictures: ['pinimg.com'],
      posts: '[data-grid-item], [data-test-id="pin"]'
    },
    {
      id: 'google',
      name: 'Google Search',
      hosts: ['google.com', 'google.nl', 'google.be'],
      sub: 'www', // not Gmail, Docs, ...
      heads: ['ai overview', 'ai overviews', 'ai-overzicht', 'ai-overzichten', 'overzicht met ai'],
      headStop: '#rcnt, #center_col, #search, #rso, #botstuff, #main, #cnt, body', // never hide these or anything around them
      headResult: 'a h3' // an ordinary search result
    }
  ];

  /** Finds the settings for a hostname, including subdomains such as m.youtube.com. */
  const siteFor = host => SITES.find(s => s.hosts.some(h => (s.sub ? host === `${s.sub}.${h}` : host === h || host.endsWith('.' + h))));

  /** The addresses the picture check needs, in the form the browser's permission question wants. */
  const pictureOrigins = () => [...new Set(SITES.flatMap(s => s.pictures || []))].map(h => `*://*.${h}/*`);

  root.Zeef = Object.assign(root.Zeef || {}, { RULES_VERSION, SITES, siteFor, pictureOrigins });
})(globalThis);
