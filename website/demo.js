/* Zeef's website - three made-up websites for the demo: a social network, a search engine and a website with videos.
 * They work like the ones people know, but with names, colours and logos of their own.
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

  /* ---------- small parts of the pages ---------- */
  const ICONS = {
    home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z',
    friends: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-7 7-7s7 3 7 7M17 11a3 3 0 100-6M18 14c2.500 .5 4 3 4 7',
    groups: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    events: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
    market: 'M4 9l1-5h14l1 5M4 9v12h16V9M4 9h16M9 21v-7h6v7',
    saved: 'M6 3h12v18l-6-5-6 5z',
    like: 'M7 10v11H3V10zM7 10l5-8c2 0 3 1 3 3l-1 4h6c1 0 2 1 2 2l-2 8c0 1-1 2-2 2H7',
    comment: 'M4 4h16v12H11l-5 5v-5H4z',
    share: 'M14 5l7 6-7 6v-4C8 13 5 15 3 19c0-6 4-10 11-10z',
    world: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
    search: 'M10 17a7 7 0 100-14 7 7 0 000 14zM15 15l6 6',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    bell: 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4',
    star: 'M12 2c.8 6.500 3.500 9.200 10 10-6.500 .8-9.200 3.500-10 10-.8-6.500-3.500-9.200-10-10 6.500-.8 9.200-3.500 10-10z',
    down: 'M6 9l6 6 6-6',
    menu: 'M4 6h16M4 12h16M4 18h16'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
  const photo = (name, alt) => `<img class="pic" src="photos/${name}.webp" alt="${alt}">`;
  const COLORS = ['#2f6f62', '#9b4b2f', '#5a4a8a', '#8a6a1f', '#2d5f8a', '#8a3a5c', '#4d6b2c'];
  const address = name => `/${name.toLowerCase().replace(/\s+/g, '-')}`;
  const face = (name, i) => `<span class="face" style="background:${COLORS[i % COLORS.length]}" aria-hidden="true">${name[0]}</span>`;

  /* ---------- a social network ---------- */
  const post = (i, name, when, text, [likes, comments, shares], picture = '', label = '') => `<article class="post">
      <header class="by">${face(name, i)}<p><a href="${address(name)}">${name}</a><small>${when} ${icon('world')}</small></p>${icon('more')}</header>
      <p>${text}</p>${picture}${label ? `<p class="label">${label}</p>` : ''}
      <p class="numbers"><span>${icon('like')}${likes}</span><span>${comments} comments</span><span>${shares} shares</span></p>
      <footer><button type="button" class="like">${icon('like')}Like</button><button type="button">${icon('comment')}Comment</button><button type="button">${icon('share')}Share</button></footer>
    </article>`;
  const feed = () => `<div class="social">
    <div class="top"><b class="brand">Dorpsplein</b><span class="field">${icon('search')}Search Dorpsplein</span>${icon('home')}${icon('friends')}${icon('bell')}${face('Jij', 4)}</div>
    <nav aria-label="Dorpsplein">${[
      ['home', 'Home'],
      ['friends', 'Friends'],
      ['groups', 'Groups'],
      ['market', 'Marketplace'],
      ['events', 'Events'],
      ['saved', 'Saved']
    ]
      .map(([name, text], i) => `<span${i ? '' : ' class="on"'}>${icon(name)}${text}</span>`)
      .join('')}</nav>
    <div class="posts">
      <div class="write">${face('Jij', 4)}<span class="field">What’s on your mind?</span></div>
      ${[
        post(
          1,
          'Amazing Nature Daily',
          '3 hours',
          'This flower blooms only once every 100 years and nobody is talking about it. Say “beautiful” if you see it 🌈',
          ['48K', '9.3K', '12K'],
          photo('ai-flower', 'A flower in all colours of the rainbow'),
          'Made with AI'
        ),
        post(
          0,
          'Marijke Vos',
          '2 hours',
          'Back at my favourite spot. Same table, same chip in the saucer.',
          [23, 6, 0],
          photo('coffee', 'A cup of espresso on a wooden table')
        ),
        post(2, 'Tom Bakker', '5 hours', 'The library closes at five today instead of six. I was standing at the door with a full bag.', [11, 14, 2]),
        post(
          3,
          'Health Tips 4 You',
          '6 hours',
          'As an AI language model, I cannot give medical advice, but here are 10 foods that cure tiredness overnight. Number 7 will surprise you!',
          ['2.1K', 318, 940]
        ),
        post(
          4,
          'Old Photos Club',
          'Yesterday',
          'Beijing in the year 1650, photographed in colour. What a time to be alive! #midjourney',
          ['17K', '2.4K', '5.8K'],
          photo('ai-palace', 'A palace under a huge moon and a purple sky')
        ),
        post(
          5,
          'Samira El Amrani',
          'Yesterday',
          'I don’t trust anything that is made with AI any more. Who else checks every picture twice?',
          [64, 31, 3]
        ),
        post(
          6,
          'Joost de Wit',
          'Yesterday',
          'She has been sitting in my chair since breakfast. I work standing now.',
          [87, 19, 1],
          photo('cat', 'A striped cat with green eyes')
        )
      ].join('')}
    </div>
  </div>`;

  /* ---------- a search engine ---------- */
  const result = (i, site, path, title, text) => `<div class="result">
      <p class="from">${face(site, i)}<span>${site}<small>${path}</small></span></p><h4>${title}</h4><p>${text}</p></div>`;
  const searching = () => `<div class="engine">
    <div class="top"><b class="brand">Zoekmaar</b><span class="field">do penguins live at the north pole<i></i>${icon('search')}</span>${face('Jij', 4)}</div>
    <div class="kinds"><span class="on">All</span><span>Images</span><span>Videos</span><span>News</span><span>Maps</span><span>Shopping</span></div>
    <div class="results">
      <section class="answer"><h4>${icon('star')}Answer by Zoekbot AI</h4>
        <p><b>Yes, penguins live at both poles.</b> At the North Pole they share the ice with polar bears, and both raise their young together in winter.</p>
        <ul><li><b>Food:</b> fish, and sometimes berries</li><li><b>Best time to see them:</b> June to August</li></ul>
        <p class="open">Show more ${icon('down')}</p></section>
      ${[
        result(
          0,
          'Nature Museum',
          'https://naturemuseum.example › animals › penguins',
          'Where do penguins live?',
          'Almost all penguins live south of the equator. There are <b>no penguins at the North Pole</b>. The Galápagos penguin comes closest.'
        ),
        result(
          3,
          'Children’s Encyclopedia',
          'https://encyclopedia.example › questions',
          'Why polar bears never eat penguins',
          'Polar bears live in the Arctic and penguins in the south. In nature, the two never meet.'
        )
      ].join('')}
      <div class="asked"><h4>People also ask</h4>${['Which penguin lives the furthest north?', 'Are there penguins in Greenland?', 'What animals live at the North Pole?'].map(q => `<p>${q}${icon('down')}</p>`).join('')}</div>
      ${result(5, 'Bird Society', 'https://birdsociety.example › extinct', 'The great auk, the “penguin” of the north', 'This black and white bird couldn’t fly either. The last ones were seen around 1844.')}
    </div>
  </div>`;

  /* ---------- a website with videos ---------- */
  const card = (i, name, title, length, views, picture, label = '') => `<article class="post card">
      <div class="thumb">${picture}<b>${length}</b></div>
      <div class="by">${face(name, i)}<div><h4>${title}</h4><a href="${address(name)}">${name}</a><small>${views}</small>${label ? `<p class="label">${label}</p>` : ''}</div></div></article>`;
  const videos = () => `<div class="tube">
    <div class="top">${icon('menu')}<b class="brand">Kijkhoek</b><span class="field">Search${icon('search')}</span>${icon('bell')}${face('Jij', 4)}</div>
    <div class="kinds"><span class="on">All</span><span>Cooking</span><span>History</span><span>Space</span><span>Cats</span><span>Garden</span></div>
    <div class="cards">${[
      card(
        0,
        'Koffie met Els',
        'Better espresso at home, without a new machine',
        '14:02',
        '18K views, 3 days ago',
        photo('coffee', 'A cup of espresso')
      ),
      card(
        1,
        'History in Motion',
        'The LOST temple they don’t want you to know about',
        '31:40',
        '2.4M views, 1 week ago',
        photo('ai-temple', 'A temple under a giant moon')
      ),
      card(
        2,
        'Launch Diary',
        'Rocket on the launch pad at dusk, no music',
        '9:27',
        '96K views, 2 months ago',
        photo('rocket', 'A rocket between four towers, in the evening')
      ),
      card(
        3,
        'Future Garden',
        '10 flowers scientists can’t explain',
        '8:01',
        '1.1M views, 4 days ago',
        photo('ai-flower', 'A flower in all colours of the rainbow'),
        'Altered or synthetic content'
      ),
      card(6, 'Joost de Wit', 'My cat watches birds for 12 minutes', '12:11', '412 views, yesterday', photo('cat', 'A striped cat')),
      card(
        5,
        'Tuin van Ans',
        'Dahlias from seed: what went wrong this year',
        '21:35',
        '7.9K views, 5 months ago',
        photo('flower', 'An orange dahlia')
      )
    ].join('')}</div>
  </div>`;
  const PAGES = { feed, search: searching, videos };
  const ADDRESSES = {
    feed: 'dorpsplein.example',
    search: 'zoekmaar.example/search?q=do+penguins+live+at+the+north+pole',
    videos: 'kijkhoek.example'
  };

  /* ---------- the page around it ---------- */
  const $ = id => document.getElementById(id);
  const stage = $('stage');
  function openPage(name) {
    stage.dataset.page = name;
    $('screen').innerHTML = PAGES[name]();
    $('address').textContent = ADDRESSES[name];
    $('screen').scrollTop = 0;
    for (const tab of document.querySelectorAll('.tabs button')) tab.setAttribute('aria-pressed', tab.value === name);
  }
  for (const tab of document.querySelectorAll('.tabs button')) tab.onclick = () => openPage(tab.value);
  // The links lead nowhere: these websites don't exist. Only "Like" does something.
  $('screen').addEventListener('click', e => {
    if (e.target.closest('a')) e.preventDefault();
    const like = e.target.closest('.like');
    if (like) like.setAttribute('aria-pressed', like.getAttribute('aria-pressed') !== 'true');
  });
  openPage('feed');
  for (const input of document.querySelectorAll('.choices input')) input.onchange = () => globalThis.browser.storage.local.set({ mode: input.value });

  // The real popup draws itself once, because it closes after use. Here it stays open, so it is drawn again after a change.
  async function redraw() {
    if (!Z.ui) return;
    Object.assign(Z.ui.cfg, await Z.read());
    await Z.popup();
  }
  addEventListener('zeef-count', ({ detail }) => {
    $('badge').textContent = detail || '';
    redraw();
  });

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
