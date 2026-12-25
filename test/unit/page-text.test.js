// Signs of AI in written text. The "no false alarms" part matters most.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/page/page-text.js');
const Z = globalThis.Zeef;

test('page text: evidence', () => {
  const k = (text, more) =>
    Z.pageSigns({ text, ...more })
      .map(s => s.kind)
      .join();
  eq(k('This article was written with the help of ChatGPT and checked by an editor.'), 'says');
  eq(k('This summary is AI-generated and may contain errors.'), 'says');
  eq(k('Dit artikel is met AI geschreven.'), 'says');
  eq(k('Deze tekst is gegenereerd door ChatGPT.'), 'says');
  eq(k('As an AI language model, I cannot give advice.'), 'left');
  eq(k('Growth was 3% :contentReference[oaicite:2]{index=2}.'), 'left');
  eq(k('', { authors: ['ChatGPT'] }), 'says');
  eq(k('', { meta: '"digitalSourceType":"https://schema.org/TrainedAlgorithmicMedia"' }), 'says');
  eq(k('', { links: ['https://a.example/?utm_source=chatgpt.com'] }), 'hint');
});

test('page text: no false alarms', () => {
  const k = (text, more) => Z.pageSigns({ text, ...more }).length;
  for (const t of [
    'This article was not written by AI.',
    'This post was written without ChatGPT.',
    'Dit artikel is niet met AI geschreven.',
    'The article was written by AI, the paper admitted.',
    'This website was built with Lovable, an AI website builder.',
    'This site was made with AI tools.',
    'This article explains how AI works.',
    'AI is changing the way we work.',
    'This story was written by Claire Copiloten in Paris.',
    'This article was written by Claude Dupont.',
    'This post was written by our AI team in Delft.',
    'This report was created for AI researchers.',
    'Certainly, here is where it gets interesting.'
  ])
    eq(k(t), 0, t);
  eq(k('', { authors: ['Aida Jansen', 'Claude Monet', 'Gemini Smith'] }), 0);
});

test('chatbot leftovers in posts', () => {
  eq(Z.leftover('As an AI language model, I cannot'), true);
  eq(Z.leftover('Sales grew :contentReference[oaicite:3]{index=3}'), true);
  eq(Z.leftover('Certainly! Here is a LinkedIn post about growth'), true);
  for (const t of ['LOL he wrote "As an AI language model, I cannot"', 'I used AI to write this', 'Certainly! See you there', 'Sure, here we go'])
    eq(Z.leftover(t), false, t);
});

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
