/* Zeef - the message at the bottom of a page. There is never more than one. */
(function () {
  const Z = globalThis.Zeef;
  let dismissed = ''; // the message that was closed; it stays away on this page

  /** Shows a small message at the bottom of the page. "kind" keeps different messages apart. */
  function note(channel, text, kind = 'channel', buttons = []) {
    const old = document.getElementById('zeef-note'),
      id = `${kind}|${channel}|${location.href}`;
    if (dismissed === id || old?.dataset.id === id || (old?.dataset.kind === 'voice' && kind !== 'voice')) return;
    old?.remove();
    const el = document.createElement('div'),
      span = document.createElement('span');
    el.id = 'zeef-note';
    el.dataset.id = id;
    el.dataset.kind = kind;
    el.setAttribute('role', 'status');
    span.textContent = text; // textContent: page text can never become code
    el.append(span);
    const add = (label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.onclick = () => {
        dismissed = id;
        el.remove();
        fn?.();
      };
      el.append(b);
    };
    buttons.forEach(([label, fn]) => add(label, fn));
    if (channel) add(Z.t('allowAlways'), () => Z.page.send({ type: 'allow', key: channel }));
    add(Z.t('close'));
    (document.fullscreenElement || document.body).append(el);
  }

  Z.note = note;
})();
