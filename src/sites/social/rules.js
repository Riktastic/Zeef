/* Zeef - where things are on social media. What the names mean is in ../sites.js. */
globalThis.Zeef.addSites(
  'social',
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
  }
);
