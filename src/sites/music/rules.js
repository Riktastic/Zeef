/* Zeef - where things are on music websites. What the names mean is in ../sites.js. */
globalThis.Zeef.addSites(
  'music',
  {
    id: 'spotify',
    name: 'Spotify',
    hosts: ['open.spotify.com'],
    // a line in a list of songs, and a card of an album or artist. Not the visitor's own library at the side.
    posts:
      'main [role="row"]:has(a[href*="/artist/"]), [data-testid="tracklist-row"], main [data-encore-id="card"], main [data-testid="top-result-card"]',
    cards: '[data-encore-id="card"], [data-testid="top-result-card"]',
    artist: 'a[href*="/artist/"]',
    playing: '[data-testid="now-playing-widget"], [data-testid="now-playing-widget-v2"]'
  },
  {
    id: 'youtubemusic',
    name: 'YouTube Music',
    hosts: ['music.youtube.com'],
    posts: 'ytmusic-responsive-list-item-renderer, ytmusic-two-row-item-renderer, ytmusic-card-shelf-renderer',
    cards: 'ytmusic-two-row-item-renderer',
    artist: 'a[href*="channel/UC"]',
    playing: 'ytmusic-player-bar'
  }
);
