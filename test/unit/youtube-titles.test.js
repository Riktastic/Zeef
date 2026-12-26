// Titles of videos. The titles of people talking ABOUT AI matter most.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/sites/youtube/titles.js');
const Z = globalThis.Zeef;

// Real titles from YouTube's search results of 25 December 2026, and some made up.
test('video titles that call their own content AI', () => {
  const yes = [
    'TOP 10 AI SONGS OF 2026 🤖🔥 | Most Viral AI Music Right Now',
    'Ai Music Playlist- Best AI Songs 2027 - Ai Music Playlist 2027',
    '🔥 AI HITS 2026 | Viral AI Music',
    'Top 10 AI Songs on Suno Right Now (December 2026)',
    '10 BEST AI SONGS OF 2026 🎵 | Emotional & Romantic AI Music Mix',
    'Best Pashto AI Songs 2026 🎵 (New AI Covers & Remixes)',
    'Bohemian Rhapsody (AI cover)',
    'Star Wars 1950s [AI]',
    'Zomerhit gemaakt met Suno',
    'De mooiste AI-muziek'
  ];
  const no = [
    'This AI Song Just Went Number 1...FOR REAL',
    'AI Music Is Better Than "Real" Music',
    'Ai songs are getting Crazy! 😱',
    'Music AI Is Actually Insane',
    'Top 10 FREE AI Song Generator Tools 2026 | Best AI Music Generator Websites | Create Songs with AI',
    'TOP 10 MOST VIRAL PHONK/FUNK SONGS 2026 ⚡',
    'Top 100 Most Streamed Songs of 2026',
    'Is AI music ruining Spotify?',
    'How I made an AI song',
    'I react to AI songs',
    'AI music and the future of artists',
    'Hoe AI-muziek werkt',
    'AI news of the week',
    'Ai Otsuka - Sakuranbo'
  ];
  for (const title of yes) eq(Z.titleSaysAI(title), true, title);
  for (const title of no) eq(Z.titleSaysAI(title), false, title);
});
