// Signs of AI in written text. The "no false alarms" part matters most.
const test = require('node:test');
const eq = require('node:assert').strictEqual;
require('../../src/checks/evidence.js');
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
