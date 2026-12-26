/* Zeef's website - stands in for the browser's extension functions, so that Zeef's real code can run in an ordinary page.
 * Everything is kept in memory: closing the page forgets it, and nothing is sent. "DEMO" comes from scripts/website.mjs. */
(function (root) {
  const DEMO = root.ZEEF_DEMO,
    listeners = { message: [], change: [] };
  const saved = { enabled: false, countStats: false, community: false, filterLists: [] };
  const copy = value => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));

  function get(names) {
    const wanted = names === null || names === undefined ? Object.keys(saved) : typeof names === 'string' ? [names] : names;
    const standard = Array.isArray(wanted) ? {} : wanted;
    const list = Array.isArray(wanted) ? wanted : Object.keys(wanted);
    return Object.fromEntries(list.filter(k => k in saved || k in standard).map(k => [k, copy(k in saved ? saved[k] : standard[k])]));
  }
  async function set(values) {
    const changes = {};
    for (const [k, v] of Object.entries(values)) {
      changes[k] = { oldValue: copy(saved[k]), newValue: copy(v) };
      saved[k] = copy(v);
    }
    for (const f of listeners.change) f(changes, 'local');
  }
  const add = (name, value) => set({ [name]: [...new Set([...(saved[name] || []), value])] });

  // What the background of the extension would do, as far as the demo needs it.
  const HANDLERS = {
    count: ({ count }) => root.dispatchEvent(new CustomEvent('zeef-count', { detail: count })),
    account: ({ key }) => add('accounts', key).then(() => true),
    unaccount: ({ key }) => set({ accounts: (saved.accounts || []).filter(a => a !== key) }).then(() => true),
    remember: async ({ text }) => {
      if (text) await add('knownTexts', text);
      return { text: !!text, pictures: 0 };
    }
  };

  root.close = () => {}; // the real popup closes after some buttons, this page stays
  root.browser = {
    runtime: {
      id: 'demo',
      getManifest: () => ({ version: DEMO.version }),
      getURL: path => path,
      sendMessage: async msg => HANDLERS[msg.type]?.(msg) ?? null,
      onMessage: { addListener: f => listeners.message.push(f) }
    },
    storage: { local: { get: async names => get(names), set }, onChanged: { addListener: f => listeners.change.push(f) } },
    tabs: {
      query: async () => [{ id: 1, url: root.location.href }],
      sendMessage: (_tab, msg) => new Promise(answer => listeners.message.forEach(f => f(msg, null, answer)))
    },
    i18n: {
      getUILanguage: () => 'en',
      getMessage: (name, fill = []) => (DEMO.texts[name] || '').replace(/\$(\d)/g, (_, n) => fill[n - 1] ?? '')
    }
  };
})(globalThis);
