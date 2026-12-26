// Checks that the real lists still have the format Zeef expects: npm run check:list
import '../src/sites/youtube/channels.js';
import '../src/sites/music/artists.js';
const Z = globalThis.Zeef;
const LISTS = [
  ['Override92/AiSList/HEAD/AiSList/aislist_blocklist.txt', Z.parseList],
  ['Override92/AiSList/HEAD/AiSList/aislist_blocklist_channelids.txt', Z.parseList],
  ['gounetmusic/loved-music-ai-artists/HEAD/ai-artists.csv', Z.parseArtists]
];
for (const [file, read] of LISTS) {
  const r = await fetch(`https://raw.githubusercontent.com/${file}`);
  const text = await r.text(),
    lines = text.split('\n').filter(l => l.trim() && !/^\s*[#!]/.test(l)).length,
    start = performance.now(),
    found = read(text);
  console.log(file, r.status, `${found.size} from ${lines} lines in ${Math.round(performance.now() - start)} ms`);
  if (!r.ok || found.size < 100 || found.size < lines * 0.9) process.exitCode = 1;
}
