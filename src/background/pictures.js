/* Zeef - checks and remembers pictures. Runs in the background, see lists.js. The checks themselves are in marks/. */

/* ---------- the hidden page of Edge ---------- */

let opening = null;
/** Edge only: opens the hidden page that is allowed to run the voice thread. */
async function openEngine() {
  if (await chrome.offscreen.hasDocument()) return;
  opening ??= chrome.offscreen
    .createDocument({
      url: 'background/engine.html',
      reasons: ['WORKERS'],
      justification: 'Checks on this computer whether a voice or picture is AI.'
    })
    .finally(() => {
      opening = null;
    });
  await opening;
}

/* ---------- images ---------- */

/** Checks a picture in the right place for each browser. See marks/look.js. */
async function look(url, keep = false) {
  let r;
  if (Z.look)
    r = await Z.look(url, keep); // Firefox
  else {
    await openEngine();
    r = await chrome.runtime.sendMessage({ type: 'engine-look', url, keep });
  } // Edge
  if (r && !r.kind && Z.findImage(r.print, await getKnown()) >= 0) return { ...r, kind: 'known' };
  return r;
}

/* Your own database of known AI pictures. See prints.js. */
let known = null;
async function getKnown() {
  return (known ??= Z.pack((await Z.read('knownImages')).knownImages));
}

/** Remembers one picture. Returns 'new', 'known', 'empty' (nothing to recognise it by) or '' when it can't be downloaded. */
async function rememberImage(url) {
  const r = await look(url, true);
  if (!r) return '';
  if (!r.print) return 'empty';
  if (Z.findImage(r.print, await getKnown()) >= 0) return 'known';
  const s = await Z.read('knownImages', 'knownThumbs');
  await api.storage.local.set({ knownImages: [...s.knownImages, r.print], knownThumbs: { ...s.knownThumbs, [r.print]: r.thumb } });
  return 'new';
}

/** Downloads the image that was right-clicked, reads its marks and shows the answer on the page. */
async function checkImage(url, tabId, remember = false, page = '') {
  // Images can come from any address. The browser asks once, and only when somebody uses this feature.
  // This must be the very first step: browsers only allow the question directly after a click.
  const asked = /^https?:/.test(url) ? api.permissions.request({ origins: ['*://*/*'] }) : Promise.resolve(true);
  let text;
  try {
    if (!(await asked)) return;
    if (remember) {
      const done = await (saving = saving.then(
        () => rememberImage(url),
        () => rememberImage(url)
      ));
      if (!done) throw new Error();
      const { images } = await Z.read('images');
      text = done === 'empty' ? Z.t('picPlain') : Z.t(done === 'new' ? 'picAdded' : 'picAlready') + (images ? '' : ` ${Z.t('picSwitch')}`);
      return;
    }
    const maker = Z.generatorOf(url, page),
      r = await look(url);
    if (!r && !maker) throw new Error();
    const { kind = '', why = '', maker: program = '' } = r || {};
    text =
      kind === 'made'
        ? Z.t('picMade', Z.t(why, program))
        : kind === 'edited'
          ? Z.t('picEdited', Z.t(why, program))
          : kind === 'known'
            ? Z.t('picKnown')
            : maker
              ? Z.t('picMaker', maker)
              : Z.t('picNone');
  } catch {
    text = Z.t('picFailed');
  } finally {
    if (text) await api.scripting.executeScript({ target: { tabId }, func: showAnswer, args: [text] }).catch(() => {});
  }
}

/** Runs inside the page, so it cannot use anything from this file. */
function showAnswer(text) {
  document.getElementById('zeef-image')?.remove();
  const box = document.createElement('div');
  box.id = 'zeef-image';
  box.setAttribute('role', 'status');
  box.textContent = text;
  box.style.cssText =
    'all:initial;position:fixed;left:16px;bottom:16px;z-index:2147483647;max-width:min(420px,calc(100vw - 32px));' +
    'box-sizing:border-box;padding:14px 18px;border-radius:14px;background:#14233a;color:#fff;font:500 16px/1.45 system-ui,sans-serif;box-shadow:0 4px 18px #0005;cursor:pointer';
  box.onclick = () => box.remove();
  document.body.append(box);
  setTimeout(() => box.remove(), 12000);
}
