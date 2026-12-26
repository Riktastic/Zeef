/* Zeef - checks every page you open. Only active after somebody switches it on in the settings.
 * It stays silent unless the evidence is strong, so weak hints never interrupt reading. */
(async () => {
  const Z = globalThis.Zeef,
    api = globalThis.browser ?? globalThis.chrome;
  if (window.top !== window || Z.siteFor?.(location.hostname)) return; // supported sites have their own, better checks
  if (Z.isAssistant(location.hostname)) return;
  const { enabled, trustedSites } = await Z.read('enabled', 'trustedSites');
  if (!enabled || trustedSites.includes(location.hostname)) return;
  const website = Z.generatorOf(location.href);
  const found = website || Z.pageSigns(Z.readPage()).find(s => s.kind !== 'hint');
  if (!found) return;
  const box = document.createElement('div'),
    text = document.createElement('span');
  box.id = 'zeef-note';
  box.setAttribute('role', 'status');
  text.textContent = website ? Z.t('pageGenerator', website) : `${Z.t('noteText')} ${Z.t(found.text, found.quote)}`;
  const button = (label, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = () => {
      box.remove();
      fn?.();
    };
    return b;
  };
  box.append(
    text,
    button(Z.t('goBack'), () => history.back()),
    button(Z.t('trustSite'), () => api.storage.local.set({ trustedSites: [...trustedSites, location.hostname] })),
    button(Z.t('close'))
  );
  document.body.append(box);
})();
