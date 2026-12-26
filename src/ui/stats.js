/* Zeef - "Statistics" in the settings: how much was caught, of each kind. Started by options.js.
 * The counting itself is in ../background/stats.js. */
Zeef.showStats = async function () {
  const {
      t,
      ui: { store, make, $ }
    } = Zeef,
    { stats } = await Zeef.read('stats');
  const day = ago => {
    const d = new Date();
    d.setDate(d.getDate() - ago);
    return d.toLocaleDateString('sv');
  };
  const sum = (kind, days) => days.reduce((n, d) => n + (Number(stats.days?.[d]?.[kind]) || 0), 0);
  const today = [day(0)],
    week = Array.from({ length: 7 }, (_, i) => day(i));
  const rows = Zeef.CAUGHT.map(kind => [t(`caught_${kind}`), sum(kind, today), sum(kind, week), Number(stats.total?.[kind]) || 0]);
  const all = [1, 2, 3].map(i => rows.reduce((n, r) => n + r[i], 0));

  $('statsSince').textContent = all[2] ? t('statsSince', new Date(`${stats.since}T12:00`).toLocaleDateString()) : t('statsNone');
  $('statsLine').textContent = all[2] ? t('statsPopup', all[2].toLocaleString()) : '';
  $('statsTable').hidden = $('statsClear').hidden = !all[2];
  const line = (cell, [name, ...numbers]) =>
    make('tr', {}, make('th', { scope: 'row' }, name), ...numbers.map(n => make(cell, {}, typeof n === 'number' ? n.toLocaleString() : n)));
  const head = make('tr', {}, make('td'), ...['statsToday', 'statsWeek', 'statsTotal'].map(k => make('th', { scope: 'col' }, t(k))));
  $('statsTable').replaceChildren(
    make('thead', {}, head),
    make('tbody', {}, ...rows.map(r => line('td', r))),
    make('tfoot', {}, line('td', [t('statsAll'), ...all]))
  );
  $('statsClear').onclick = () => {
    if (confirm(t('statsSure'))) store.set({ stats: {} });
  };
};
