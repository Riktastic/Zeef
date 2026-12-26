/* Zeef - "Hide or report a post": somebody picks a post and says what to do with it.
 *
 * The report copies the structure of one post, so a developer can repair the rules.
 *
 * What is copied: names of elements, technical names such as class and role, and AI labels that YOU tick.
 * What is never copied: other text, names, links, pictures and numbers. The rule is "leave out unless known to be safe".
 * Nothing is sent. You see the whole report first and copy it yourself.
 */
(function () {
  const Z = globalThis.Zeef,
    t = Z.t;

  // Only these may keep their value, because sites use them for technical names.
  const KEEP = new Set([
    'class',
    'id',
    'role',
    'type',
    'slot',
    'data-testid',
    'data-test-id',
    'data-e2e',
    'data-view-name',
    'data-pressable-container',
    'data-mcomponent'
  ]);
  const URN = new Set(['data-id', 'data-urn']); // LinkedIn: "urn:li:activity:123" keeps "urn:li:activity:"
  const ROUTES = new Set([
    'watch',
    'shorts',
    'channel',
    'user',
    'in',
    'company',
    'posts',
    'feed',
    'hashtag',
    'explore',
    'r',
    'i',
    'p',
    'reel',
    'status',
    'search',
    'groups',
    'video',
    'artist',
    'album',
    'track',
    'playlist'
  ]);
  const AI = /(^|[^\p{L}])(ai|a\.i\.|ki|ia)([^\p{L}]|$)|kunstmatig|artificial|synthe|genera|gegenereerd/iu;

  /** Technical names stay, everything that could identify somebody becomes "#" or "…". */
  function tidy(value) {
    return value
      .trim()
      .split(/\s+/)
      .slice(0, 8)
      .map(t => (!/^[\w:.\-[\]/%()]{1,60}$/.test(t) || /@/.test(t) ? '…' : t.replace(/\d{3,}/g, '#')))
      .join(' ');
  }
  /** "/in/jan-jansen/?x=1" becomes "/in/…". */
  function route(href) {
    let path;
    try {
      path = new URL(href, location.href);
    } catch {
      return '…';
    }
    const first = path.pathname.split('/')[1] || '';
    return (
      (path.host === location.host ? '' : 'other-site') + (first.startsWith('@') ? '/@…' : ROUTES.has(first) ? `/${first}/…` : first ? '/…' : '/')
    );
  }

  function open(el) {
    let s = el.localName;
    for (const { name, value } of [...el.attributes].slice(0, 20)) {
      if (name === 'style' || name.startsWith('on') || name.startsWith('data-zeef')) continue;
      if (KEEP.has(name)) s += ` ${name}="${tidy(value)}"`;
      else if (URN.has(name)) s += ` ${name}="${(value.match(/^urn:li:[a-zA-Z]+:/) || ['…'])[0]}"`;
      else if (name === 'href') s += ` href="${route(value)}"`;
      else if (/^[a-z][a-z-]{0,40}$/.test(name)) s += ` ${name}`; // only the name of the attribute
    }
    return `<${s}>`;
  }

  /** Texts that could be the AI label. They are only copied after somebody ticks them. */
  function labelTexts(post) {
    const out = new Set(),
      known = Z.labelSet();
    const look = t => {
      t = (t || '').replace(/\s+/g, ' ').trim();
      if (t.length > 1 && t.length <= 60 && (known.has(Z.norm(t)) || AI.test(t))) out.add(t);
    };
    const walk = document.createTreeWalker(post, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) look(walk.currentNode.nodeValue);
    for (const el of post.querySelectorAll('[aria-label], [title], [alt]')) for (const a of ['aria-label', 'title', 'alt']) look(el.getAttribute(a));
    return [...out].slice(0, 8);
  }

  /** The report as text. "chosen" holds the label texts that were ticked. */
  function describe(post, { problem, chosen = [], site, rules, version, reason }) {
    const pick = new Set(chosen),
      lines = [];
    let nodes = 0;
    const same = t => pick.has((t || '').replace(/\s+/g, ' ').trim());
    (function walk(el, depth) {
      if (++nodes > 500 || depth > 30 || /^(script|style|svg|path|noscript)$/.test(el.localName)) {
        if (el.localName === 'svg') lines.push(`${'  '.repeat(depth)}<svg>`);
        return;
      }
      const pad = '  '.repeat(depth),
        marks = ['aria-label', 'title', 'alt']
          .filter(a => same(el.getAttribute(a)))
          .map(a => ` ← ${a}: “${el.getAttribute(a).trim()}”`)
          .join('');
      lines.push(pad + open(el) + marks);
      if (el.shadowRoot) lines.push(`${pad}  #shadow-root`);
      for (const n of el.childNodes) {
        if (n.nodeType === 1) walk(n, depth + 1);
        else if (n.nodeType === 3 && n.nodeValue.trim()) lines.push(`${pad}  ${same(n.nodeValue) ? `“${n.nodeValue.trim()}” ← AI label` : '…'}`);
      }
    })(post, 0);
    const around = [];
    for (let p = post.parentElement; p && p !== document.body && around.length < 6; p = p.parentElement) around.unshift(open(p));
    return [
      `Zeef report: ${problem}`,
      `Site: ${site.id}, page ${route(location.href)}, language ${document.documentElement.lang.slice(0, 5) || 'unknown'}`,
      `Zeef ${version}, rules ${rules}, ${/Firefox/.test(navigator.userAgent) ? 'Firefox' : 'Edge or Chrome'}${/Android/.test(navigator.userAgent) ? ' on Android' : ''}`,
      `Recognised as a post: ${site.posts && post.matches(site.posts) ? 'yes' : 'no'}. Zeef’s reason: ${reason || 'none'}`,
      `Around it: ${around.join(' > ') || 'nothing'}`,
      '',
      ...lines,
      nodes > 500 ? '(shortened)' : ''
    ]
      .join('\n')
      .trim();
  }

  /** The best guess for "the whole post" around the place that was clicked. */
  function postAround(el, site) {
    let hit = site.posts && el.closest(site.posts);
    for (let up; hit && (up = hit.parentElement?.closest(site.posts));) hit = up;
    if (hit) return hit;
    // Unknown layout: posts are tall and stand in a row of at least three.
    for (let p = el; p.parentElement && p.parentElement !== document.body; p = p.parentElement) {
      if (p.parentElement.children.length >= 3 && p.offsetHeight >= 120 && p.offsetWidth >= 200) return p;
    }
    return el;
  }

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; font: 16px/1.45 system-ui, sans-serif; }
    #box { position: fixed; z-index: 2147483646; pointer-events: none; border: 4px solid #1b4f9c; border-radius: 8px; background: #1b4f9c1f; }
    #panel { position: fixed; z-index: 2147483647; right: 16px; bottom: 16px; width: min(400px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow: auto;
      padding: 18px 20px 14px; border-radius: 16px; background: #fff; color: #14233a; box-shadow: 0 0 0 1px #cfdae7, 0 10px 40px #14233a40; }
    h2 { margin: 0 0 4px; font-size: 20px; font-weight: 700; } p { margin: 6px 0; } p, .do span, summary { color: #4d5d75; }
    button { min-height: 44px; cursor: pointer; border: 2px solid #1b4f9c; border-radius: 22px; padding: 6px 16px; background: none; color: #1b4f9c; font-weight: 600; }
    button:hover { background: #1b4f9c14; } .main { background: #1b4f9c; color: #fff; } .main:hover { background: #163f7d; }
    .do { display: block; width: 100%; margin-top: 8px; padding: 10px 16px; border-radius: 14px; text-align: left; } .do span { display: block; font-size: 14px; font-weight: 400; }
    .plain { border: 0; padding: 6px 4px; text-decoration: underline; text-underline-offset: 3px; } .row { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 10px; }
    label { display: flex; gap: 10px; padding: 7px 0; cursor: pointer; } input { width: 20px; height: 20px; margin: 2px 0 0; accent-color: #1b4f9c; flex: none; }
    summary { padding: 8px 0; cursor: pointer; } pre { margin: 0; padding: 10px; max-height: 30vh; overflow: auto; border-radius: 8px; background: #e9eff6; font: 12px/1.45 ui-monospace, Consolas, monospace; user-select: text; }
    :focus-visible { outline: 3px solid #1b4f9c; outline-offset: 2px; }
    @media (prefers-color-scheme: dark) {
      #panel { background: #1a2940; color: #edf3fb; box-shadow: 0 0 0 1px #31445f, 0 10px 40px #0008; } p, .do span, summary { color: #a9b9ce; }
      button { border-color: #8db8f5; color: #8db8f5; } .main { background: #8db8f5; color: #0f1a2b; } .main:hover { background: #a8c9f8; } pre { background: #0f1a2b; } #box { border-color: #8db8f5; }
    }`;

  let close = null;
  /** Starts the tool. "info" comes from content.js. */
  function start(info) {
    close?.();
    const host = document.createElement('div'),
      root = host.attachShadow({ mode: 'closed' });
    host.id = 'zeef-report';
    const make = (tag, props = {}, ...kids) => {
      const e = Object.assign(document.createElement(tag), props);
      e.append(...kids);
      return e;
    };
    const box = make('div', { id: 'box', hidden: true }),
      panel = make('div', { id: 'panel' });
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', t('postAction'));
    root.append(make('style', { textContent: CSS }), box, panel);
    document.documentElement.append(host);
    document.documentElement.setAttribute('data-zeef-pick', ''); // shows hidden posts, so they can be picked too

    let post = null,
      picking = true;
    const outline = el => {
      const r = el.getBoundingClientRect();
      box.hidden = false;
      Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    };
    const inside = e => e.composedPath().includes(host);
    const move = e => {
      if (picking && !inside(e) && e.target instanceof Element) outline(postAround(e.target, info.site));
      else if (post) outline(post);
    };
    // While picking, a click must not open the post.
    const stop = e => {
      if (picking && !inside(e)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    const click = e => {
      if (!picking || inside(e) || !(e.target instanceof Element)) return;
      stop(e);
      picking = false;
      choose(postAround(e.target, info.site));
    };
    const key = e => {
      if (e.key === 'Escape') close();
    };
    const events = [
      ['mousemove', move],
      ['scroll', move],
      ['click', click],
      ['keydown', key],
      ...['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchend'].map(n => [n, stop])
    ];
    for (const [n, f] of events) addEventListener(n, f, { capture: true, passive: false });
    close = () => {
      for (const [n, f] of events) removeEventListener(n, f, { capture: true });
      host.remove();
      document.documentElement.removeAttribute('data-zeef-pick');
      close = null;
    };
    const button = (name, onclick, className = 'plain') => make('button', { className, onclick }, t(name));
    const status = make('p');
    status.setAttribute('role', 'status');
    const fill = (...parts) => {
      status.textContent = '';
      panel.replaceChildren(...parts, status);
      panel.querySelector('button')?.focus({ preventScroll: true });
    };

    /* Step 1: which post? */
    function pickStep() {
      picking = true;
      post = null;
      box.hidden = true;
      fill(
        make('h2', {}, t('pickTitle')),
        make('p', {}, t('pickText')),
        make(
          'div',
          { className: 'row' },
          button('cancel', () => close?.())
        )
      );
    }

    /* Step 2: what to do with it? One large button for each answer. */
    function choose(el) {
      post = el;
      outline(el);
      const reason = info.reason(el);
      const act = (name, onclick, note = t(`${name}Text`)) => make('button', { className: 'do', onclick }, t(name), make('span', {}, note));
      const done = text => {
        status.textContent = t(text);
      };
      const actions = reason
        ? [
            act(
              'doShow',
              async () => {
                await info.show(post);
                close?.();
              },
              t('doShowText', info.reasonText(el))
            )
          ]
        : [
            act('doCopies', async () => {
              done('busy');
              const r = await info.remember(post);
              done(r?.own || r?.text || r?.pictures ? 'doneCopies' : 'failCopies');
            }),
            ...(info.canHideAccount
              ? [
                  act('doAccount', async () => {
                    done('busy');
                    done((await info.hideAccount(post)) ? 'doneAccount' : 'failAccount');
                  })
                ]
              : [])
          ];
      fill(
        make('h2', {}, t('doTitle')),
        ...actions,
        act('doReport', () => reportStep()),
        make(
          'div',
          { className: 'row' },
          button('otherPost', pickStep),
          button('close', () => close?.())
        )
      );
    }

    /* Step 3, only for a report. The report itself is in English, because developers read it. */
    function reportStep() {
      const reason = info.reason(post),
        found = labelTexts(post),
        known = Z.labelSet();
      let problem = reason ? 'hidden, but it isn’t AI' : 'AI, but not hidden';
      const chosen = new Set(found.filter(x => known.has(Z.norm(x)))); // known labels are ticked, the rest is up to you
      const pre = make('pre'),
        show = () => {
          pre.textContent = describe(post, { ...info, reason, problem, chosen: [...chosen] });
        };
      const radio = (text, name) =>
        make(
          'label',
          {},
          make('input', {
            type: 'radio',
            name: 'problem',
            checked: problem === text,
            onchange: () => {
              problem = text;
              show();
            }
          }),
          t(name)
        );
      const other = el => {
        if (el && el !== document.body) {
          post = el;
          outline(el);
          reportStep();
        }
      };
      const parts = [make('h2', {}, t('repTitle')), radio('AI, but not hidden', 'repMissed'), radio('hidden, but it isn’t AI', 'repWrong')];
      if (found.length)
        parts.push(
          make('p', {}, t('repLabels')),
          ...found.map(x =>
            make(
              'label',
              {},
              make('input', {
                type: 'checkbox',
                checked: chosen.has(x),
                onchange: e => {
                  e.target.checked ? chosen.add(x) : chosen.delete(x);
                  show();
                }
              }),
              x
            )
          )
        );
      parts.push(
        make('p', {}, t('repPrivate')),
        button(
          'repCopy',
          async () => {
            status.textContent = t((await copy(pre)) ? 'repCopied' : 'repCopyFail');
          },
          'main'
        ),
        make(
          'details',
          {},
          make('summary', {}, t('repSee')),
          pre,
          make(
            'div',
            { className: 'row' },
            button('repLarger', () => other(post.parentElement)),
            button('repSmaller', () => other([...post.children].sort((a, b) => b.offsetHeight - a.offsetHeight)[0]))
          )
        ),
        make(
          'div',
          { className: 'row' },
          button('back', () => choose(post)),
          button('close', () => close?.())
        )
      );
      show();
      fill(...parts);
    }

    async function copy(pre) {
      try {
        await navigator.clipboard.writeText(pre.textContent);
        return true;
      } catch {
        /* some sites forbid it */
      }
      const area = make('textarea', { value: pre.textContent });
      root.append(area);
      area.select();
      const done = document.execCommand('copy');
      area.remove();
      return done;
    }
    pickStep();
  }

  Object.assign(Z, { report: { start, describe, labelTexts, postAround } });
})();
