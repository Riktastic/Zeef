/* Zeef - shared by the popup and the settings: texts, switches and small helpers.
 *
 * In the HTML:  data-t="…"       shows the text with that name from _locales/<language>/messages.json
 *               data-key="name"  a switch that saves the setting with that name (see DEFAULTS in settings.js) */
(async function () {
  const Z = globalThis.Zeef;
  /** A message at the bottom, for when something didn't work. Without text it disappears. */
  function trouble(text = '') {
    document.getElementById('trouble')?.remove();
    if (text) document.body.append(make('p', { id: 'trouble', role: 'alert' }, text));
  }
  /** Makes an element: make('p', { className: 'soft' }, 'text', otherElement). Text can never become HTML. */
  const make = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };

  try {
    const api = globalThis.browser ?? globalThis.chrome;
    const store = {
      get: names => api.storage.local.get(names),
      /** Saves, and says so when that fails, for example because the disk is full. */
      async set(values) {
        try {
          await api.storage.local.set(values);
          trouble();
          return true;
        } catch (e) {
          console.warn('Zeef: not saved.', e);
          trouble(Z.t('notSaved'));
          return false;
        }
      }
    };
    /** Somebody uses this AI on purpose, or doesn't any more. Read again first: another tab may have changed it. */
    const useAi = async (id, yes) => {
      const rest = (await Z.read('ownAi')).ownAi.filter(other => other !== id);
      return store.set({ ownAi: yes ? [...rest, id] : rest });
    };
    document.documentElement.lang = api.i18n.getUILanguage();
    for (const el of document.querySelectorAll('[data-t]')) el.textContent = Z.t(el.dataset.t);

    const cfg = await Z.read();
    const phone = /Android/i.test(navigator.userAgent);
    cfg.voice ??= !phone; // "automatic" until somebody chooses
    document.body.classList.toggle('phone', phone);

    for (const el of document.querySelectorAll('[data-key]')) {
      el.checked = cfg[el.dataset.key];
      el.onchange = () => store.set({ [el.dataset.key]: el.checked });
    }

    Object.assign(Z, { ui: { api, store, cfg, phone, make, useAi, $: id => document.getElementById(id) } });
    await (Z.popup || Z.settings || Z.synthid)();
  } catch (e) {
    console.error('Zeef:', e);
    trouble(Z.t('uiFailed')); // never an empty window without explanation
  }
})();
