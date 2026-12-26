/* Zeef - where things are on YouTube. What the names mean is in ../sites.js. */
globalThis.Zeef.addSites('youtube', {
  id: 'youtube',
  name: 'YouTube',
  hosts: ['youtube.com'],
  feeds: ['/results'],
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
});
