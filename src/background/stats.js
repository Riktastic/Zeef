/* Zeef - counts what was caught, for the page "Statistics". Runs in the background, see lists.js.
 *
 * Only numbers are saved: how many of each kind on each day. Not which ones, and nothing leaves the device.
 * To count nothing twice, Zeef keeps short codes of what it counted. Those are in the memory of the browser only
 * ("storage.session"), so they are gone when it closes. */

const COUNTED = 5000, // codes to remember
  DAYS = 400;

/** The day in the visitor's own time zone, as 2026-12-31. */
const dayOf = date => date.toLocaleDateString('sv');

/** items: [[kind, code]], see "Counting" in page/content.js. */
async function tally(items) {
  const { countStats, stats } = await Z.read('countStats', 'stats');
  if (!countStats) return false;
  const { counted = [] } = await api.storage.session.get('counted');
  const seen = new Set(counted),
    fresh = items.filter(([kind, code]) => Z.CAUGHT.includes(kind) && !seen.has(code) && seen.add(code));
  if (!fresh.length) return true;
  const today = dayOf(new Date()),
    next = { since: stats.since || today, total: { ...stats.total }, days: { ...stats.days } };
  const day = { ...next.days[today] };
  for (const [kind] of fresh) {
    day[kind] = (day[kind] || 0) + 1;
    next.total[kind] = (next.total[kind] || 0) + 1;
  }
  next.days[today] = day;
  next.days = Object.fromEntries(Object.entries(next.days).sort().slice(-DAYS));
  await api.storage.local.set({ stats: next });
  await api.storage.session.set({ counted: [...seen].slice(-COUNTED) });
  return true;
}
