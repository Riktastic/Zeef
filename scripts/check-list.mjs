// Checks that the real community list still has the format Zeef expects: npm run check:list
import '../src/sites/youtube/channels.js';
let n = 0;
for (const f of ['aislist_blocklist.txt', 'aislist_blocklist_channelids.txt']) {
  const r = await fetch(`https://raw.githubusercontent.com/Override92/AiSList/HEAD/AiSList/${f}`);
  const text = await r.text(),
    lines = text.split('\n').filter(l => l.trim() && !/^\s*[#!]/.test(l)).length,
    t = performance.now(),
    set = globalThis.Zeef.parseList(text);
  console.log(f, r.status, `${set.size} channels from ${lines} lines in ${Math.round(performance.now() - t)} ms`);
  n += set.size;
  if (!r.ok || set.size < lines * 0.9) process.exitCode = 1;
}
console.log(n, 'in total');
