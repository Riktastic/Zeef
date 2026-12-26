/* Zeef's website - a small made-up website for the demo: a feed, a search and videos.
 * The filtering is done by Zeef's own code; this file only says where the posts are, as a rules.js does for a real website. */
(function () {
  const Z = globalThis.Zeef,
    { social, search } = Z.adapters;

  /* ---------- what Zeef has to know about this website ---------- */
  const SITE = { id: 'demo', kind: 'demo', name: 'the demo', hosts: [], posts: '.post', account: '.by a', answers: '.answer', cards: '.card' };
  const LISTED = { 'demo:/history-in-motion': 'History in Motion' }; // stands in for the list of AI channels
  Z.siteFor = () => SITE;
  Z.OWN_AI.push({ id: 'demo', name: 'Zoekbot', where: 'Demo', sites: ['demo'] });
  Z.adapters.demo = {
    ...social,
    reason: post => social.reason(post) || (LISTED[social.whose(post)] ? ['whyChannel', LISTED[social.whose(post)]] : null),
    extra: search.extra
  };

  /* ---------- pictures ---------- */
  const svg = (label, inside) =>
    `<svg class="pic" viewBox="0 0 400 210" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid slice">${inside}</svg>`;
  const PICTURES = {
    snowdrops: svg(
      'Snowdrops between dead leaves',
      `<rect width="400" height="210" fill="#8b9a78"/><path d="M0 128Q110 96 220 124T400 112V210H0Z" fill="#5d5138"/>
      <g fill="#8a6c42"><ellipse cx="60" cy="176" rx="34" ry="9" transform="rotate(-14 60 176)"/><ellipse cx="322" cy="184" rx="38" ry="9" transform="rotate(12 322 184)"/><ellipse cx="205" cy="192" rx="30" ry="8"/></g>
      ${[
        [84, 0],
        [128, 14],
        [176, -6],
        [238, 8],
        [286, -4]
      ]
        .map(
          ([x, y]) =>
            `<g transform="translate(${x} ${y})"><path d="M0 172C-3 130 2 96 14 84" stroke="#3f6b3a" stroke-width="5" fill="none"/><path d="M-4 174C-12 146-16 128-24 112" stroke="#4d7f45" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M14 82C4 92 2 112 8 120C13 116 15 116 18 120C25 112 25 92 14 82Z" fill="#fff"/><path d="M9 112l5 5 5-5" stroke="#5e9a4e" stroke-width="3" fill="none"/></g>`
        )
        .join('')}`
    ),
    horse: svg(
      'A horse of ice, taller than a house, and a very small woman',
      `<rect width="400" height="210" fill="#f3b27a"/><circle cx="318" cy="58" r="30" fill="#ffe2a8"/><path d="M0 168H400V210H0Z" fill="#eef6fb"/>
      <path d="M124 176V122C108 116 104 98 112 84L100 96L96 86C104 64 128 56 148 62L166 30L178 40L182 20L196 40C212 48 226 62 236 78L226 92L200 82C202 92 210 98 224 98H286C306 98 312 112 312 128L322 156L310 152L306 132V176H290V138H214L212 176H196V140H142L140 176Z" fill="#a9dcf4" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="198" cy="58" r="4" fill="#31536b"/><g transform="translate(66 150)"><circle cy="-8" r="7" fill="#e9c1a0"/><path d="M-9 26L-6 0H6L9 26Z" fill="#7a3f6d"/></g>`
    ),
    canal: svg(
      'Canal houses under a purple sky',
      `<rect width="400" height="210" fill="#6d5a9c"/><circle cx="200" cy="66" r="44" fill="#ffb469"/><path d="M0 150H400V210H0Z" fill="#33476f"/>
      ${[
        [6, 56, '#a34e3a'],
        [64, 44, '#d08a4c'],
        [122, 64, '#7d3b34'],
        [224, 60, '#c67a43'],
        [282, 42, '#94432f'],
        [340, 58, '#b8643f']
      ]
        .map(
          ([x, y, c]) =>
            `<path d="M${x} 152V${y}h10v-12h10v-12h14v12h10v12h10V152Z" fill="${c}"/><g fill="#ffe08a">${[0, 1, 2].map(r => `<path d="M${x + 10} ${y + 14 + r * 26}h12v15h-12zM${x + 32} ${y + 14 + r * 26}h12v15h-12z"/>`).join('')}</g>`
        )
        .join('')}<path d="M140 172Q200 186 262 172L250 188H152Z" fill="#1e2a45"/>`
    ),
    bike: svg(
      'A bicycle wheel on a workbench',
      `<rect width="400" height="210" fill="#c9b79c"/><path d="M0 160H400V210H0Z" fill="#7d5c3c"/><circle cx="190" cy="98" r="74" fill="none" stroke="#2d3034" stroke-width="12"/><circle cx="190" cy="98" r="64" fill="none" stroke="#b9c0c6" stroke-width="4"/>
      <path d="${Array.from({ length: 12 }, (_, i) => `M190 98L${(190 + 62 * Math.cos((i * Math.PI) / 6)).toFixed(1)} ${(98 + 62 * Math.sin((i * Math.PI) / 6)).toFixed(1)}`).join('')}" stroke="#8d959b" stroke-width="2"/><circle cx="190" cy="98" r="9" fill="#2d3034"/><path d="M288 156l50-60 12 10-48 58z" fill="#b23a2e"/>`
    ),
    ship: svg(
      'A sailing ship in a storm',
      `<rect width="400" height="210" fill="#24435a"/><path d="M0 60Q80 30 170 56T400 44V0H0Z" fill="#17303f"/><path d="M126 128H292L268 166H152Z" fill="#6a4228"/><path d="M206 128V30M160 128V54M252 128V50" stroke="#3c2616" stroke-width="5"/><path d="M168 50Q206 66 244 50V88Q206 104 168 88ZM136 76Q160 86 182 76V108Q160 118 136 108ZM232 72Q254 82 276 72V106Q254 116 232 106Z" fill="#f0e2c4"/><path d="M0 158Q40 138 80 158T160 158T240 158T320 158T400 158V210H0Z" fill="#3f7892"/>`
    ),
    bread: svg(
      'A loaf of bread on a board',
      `<rect width="400" height="210" fill="#e7dccb"/><rect x="60" y="138" width="280" height="34" rx="12" fill="#a87848"/><path d="M96 142C84 84 136 58 200 58S316 84 304 142Z" fill="#c07a35"/><path d="M146 78l-14 40M186 68l-10 48M228 68l-4 48M268 78v38" stroke="#f3dcb2" stroke-width="9" stroke-linecap="round"/>`
    ),
    robot: svg(
      'A city with very tall white towers',
      `<rect width="400" height="210" fill="#ffd3c2"/><g fill="#fff"><path d="M40 210V70q22-40 44 0V210ZM118 210V36q26-46 52 0V210ZM214 210V60q20-36 40 0V210ZM292 210V24q30-48 60 0V210Z"/></g><g fill="#7dc4b8"><path d="M52 90h20v8H52zM52 112h20v8H52zM132 60h24v8h-24zM132 84h24v8h-24zM132 108h24v8h-24zM224 82h20v8h-20zM224 104h20v8h-20zM308 50h28v8h-28zM308 76h28v8h-28zM308 102h28v8h-28z"/><path d="M0 188q60-24 120 0t120 0 160-4v26H0Z"/></g>`
    )
  };

  /* ---------- the three pages ---------- */
  const COLORS = ['#2f6f62', '#9b4b2f', '#5a4a8a', '#8a6a1f', '#2d5f8a', '#8a3a5c'];
  const by = (name, when, i) =>
    `<div class="by"><span style="background:${COLORS[i % COLORS.length]}" aria-hidden="true">${name[0]}</span><p><a href="/${name.toLowerCase().replace(/\s+/g, '-')}">${name}</a><small>${when}</small></p></div>`;
  const post = (i, name, when, text, picture = '', label = '') =>
    `<article class="post">${by(name, when, i)}<p>${text}</p>${PICTURES[picture] || ''}${label ? `<p class="label">${label}</p>` : ''}</article>`;
  const card = (i, name, title, length, picture, label = '') =>
    `<article class="post card">${PICTURES[picture]}<b class="length">${length}</b><h4>${title}</h4>${by(name, '', i)}${label ? `<p class="label">${label}</p>` : ''}</article>`;

  const PAGES = {
    feed: () =>
      [
        post(0, 'Marijke Vos', 'Today, 9:12', 'The first snowdrops, behind the shed. Two weeks earlier than last year.', 'snowdrops'),
        post(
          1,
          'Amazing Stories Daily',
          'Today, 8:50',
          'This grandmother carved a horse from one block of ice. Nobody congratulated her.',
          'horse',
          'Made with AI'
        ),
        post(2, 'Tom Bakker', 'Yesterday', 'The library closes at five today instead of six. I was standing at the door with a full bag.'),
        post(
          3,
          'Health Tips 4 You',
          'Yesterday',
          'As an AI language model, I cannot give medical advice, but here are 10 foods that cure tiredness overnight.'
        ),
        post(4, 'Old Photos Club', 'Yesterday', 'Amsterdam in 1650, photographed in colour. #midjourney', 'canal'),
        post(5, 'Samira El Amrani', 'Thursday', 'I don’t trust anything that is made with AI any more. Who else checks every picture twice?')
      ].join(''),
    search: () =>
      `<p class="query">do penguins live at the north pole</p>
      <section class="answer"><h4>Answer by Zoekbot AI</h4><p>Yes, penguins live at both poles. At the North Pole they share the ice with polar bears, who raise their chicks together in winter.</p></section>
      ${[
        ['Where do penguins live?', 'Nature museum', 'Almost all penguins live south of the equator. There are none at the North Pole.'],
        ['Polar bears and penguins never meet', 'Children’s encyclopedia', 'Polar bears live in the Arctic, penguins mostly around Antarctica.'],
        ['The great auk, a “penguin” of the north', 'Bird society', 'A bird that looked like a penguin lived in the north until about 1844.']
      ]
        .map(([title, site, text]) => `<div class="result"><small>${site}</small><h4>${title}</h4><p>${text}</p></div>`)
        .join('')}`,
    videos: () =>
      `<div class="cards">${[
        card(0, 'Fietsenmaker Joop', 'How to true a wheel, slowly', '14:02', 'bike'),
        card(1, 'History in Motion', 'The storm that sank 200 ships', '31:40', 'ship'),
        card(2, 'Bakkerij Noord', 'Bread without a machine', '9:27', 'bread'),
        card(4, 'Future Now', 'I visited the city of 2090', '8:01', 'robot', 'Altered or synthetic content')
      ].join('')}</div>`
  };

  /* ---------- the page around it ---------- */
  const $ = id => document.getElementById(id);
  const stage = $('stage');
  function openPage(name) {
    stage.dataset.page = name;
    $('screen').innerHTML = PAGES[name]();
    $('screen').scrollTop = 0;
    for (const tab of document.querySelectorAll('.tabs button')) tab.setAttribute('aria-pressed', tab.value === name);
  }
  for (const tab of document.querySelectorAll('.tabs button')) tab.onclick = () => openPage(tab.value);
  // The names lead nowhere: this website doesn't exist.
  $('screen').addEventListener('click', e => e.target.closest('a') && e.preventDefault());
  openPage('feed');
  for (const input of document.querySelectorAll('.choices input')) input.onchange = () => globalThis.browser.storage.local.set({ mode: input.value });

  // The real popup draws itself once, because it closes after use. Here it stays open, so it is drawn again after a change.
  async function redraw() {
    if (!Z.ui) return;
    Object.assign(Z.ui.cfg, await Z.read());
    await Z.popup();
  }
  addEventListener('zeef-count', redraw);

  // Zeef starts switched off, so that everybody sees the difference. It goes on by itself when nobody touches it.
  let touched = false;
  $('sieve').addEventListener('click', () => (touched = true), true);
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      setTimeout(() => !touched && $('sieve').click(), 2200);
    },
    { threshold: 0.35 }
  );
  seen.observe($('screen'));
})();
