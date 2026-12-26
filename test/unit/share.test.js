// Suggestions for the makers of the lists.
const test = require('node:test');
const { strictEqual: eq, deepStrictEqual: same, ok } = require('node:assert');
require('../../src/sites/youtube/channels.js');
require('../../src/sites/music/artists.js');
require('../../src/ui/share.js');
const Z = globalThis.Zeef;
const ID = '4PbKVheWA7ToOxOrqqzjol';

test('a channel: the form of AiSList, with everything they ask for', () => {
  const item = { key: '@slop farm&x', name: '@slop farm&x', link: 'https://www.youtube.com/@slop', remove: false };
  const s = Z.suggestion(item, {
    reasons: ['voice', 'mass', 'nonsense'],
    proof: 'https://www.youtube.com/watch?v=AAAAAAAAAA1',
    sure: 'medium',
    words: ' Many a day. '
  });
  const u = new URL(s.github);
  eq(u.origin + u.pathname, 'https://github.com/Override92/AiSList/issues/new');
  same([...u.searchParams.keys()], ['template', 'title', 'body']);
  eq(u.searchParams.get('template'), 'report-ai-channel.md');
  eq(u.searchParams.get('title'), 'Add @slop farm&x to Blocklist');
  for (const part of [
    '- Reason: AI voice, mass-produced content\n',
    '- Evidence: https://www.youtube.com/watch?v=AAAAAAAAAA1\n',
    '- Confidence level: medium\n',
    '\nMany a day.\n'
  ])
    ok(u.searchParams.get('body').includes(part), part);
  eq(s.email, '');
});

test('a mistake on a list', () => {
  const s = Z.suggestion(
    { key: '@human', name: '@human', link: 'https://www.youtube.com/@human', remove: true },
    { proof: 'p', words: 'I know him.' }
  );
  eq(new URL(s.github).searchParams.get('template'), 'removal-request.md');
  ok(!s.body.includes('Confidence') && !s.body.includes('Reason'));
});

test('an artist: with the id, and also by email', () => {
  const s = Z.suggestion(
    { key: `spotify:${ID}`, name: 'The Prompts', link: `https://open.spotify.com/artist/${ID}`, remove: false },
    { reasons: ['music'] }
  );
  ok(s.github.startsWith('https://github.com/gounetmusic/loved-music-ai-artists/issues/new?title=Suggestion'));
  ok(s.body.includes(`- Spotify artist id: ${ID}`) && !s.body.includes('Evidence'));
  ok(s.email.startsWith('mailto:contact@loved.music?subject=Suggestion%3A%20The%20Prompts&body='));
});

test('a very long explanation still fits in an address', () => {
  const s = Z.suggestion({ key: '@a', name: '@a', link: 'x', remove: true }, { words: 'é'.repeat(5000) });
  ok(s.github.length < 8000, s.github.length);
});

test('evidence', () => {
  const video = 'https://www.youtube.com/watch?v=AAAAAAAAAA1';
  for (const link of [
    video,
    'https://youtu.be/AAAAAAAAAA1?t=5',
    'https://www.youtube.com/shorts/AAAAAAAAAA1',
    'https://m.youtube.com/watch?list=x&v=AAAAAAAAAA1'
  ])
    eq(Z.evidence(link), video);
  for (const bad of ['', 'video', 'https://www.youtube.com/@name', 'https://evil.example/watch?v=AAAAAAAAAA1', 'javascript:alert(1)'])
    eq(Z.evidence(bad), '');
  eq(Z.evidence('https://news.example/a', true), 'https://news.example/a');
  eq(Z.evidence('http://news.example/a', true), '');
});

test('what can be shared: missing from a list, or wrongly on it, and not twice', () => {
  const lists = { channels: new Set(['@listed', '@wrong']), artists: new Set() };
  const found = Z.shareable(
    {
      blocked: ['@Listed', '@new', '@done', `spotify:${ID}`],
      allowed: ['@wrong', '@friend'],
      shared: { '@done': { what: 'shared' } },
      names: { [`spotify:${ID}`]: 'The Prompts' }
    },
    lists
  );
  same(
    found.map(f => [f.name, f.remove]),
    [
      ['The Prompts', false],
      ['@new', false],
      ['@wrong', true]
    ]
  );
});
