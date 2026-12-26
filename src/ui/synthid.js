/* Zeef - experimental: was this picture made with AI from Google or OpenAI? Started by ui.js.
 *
 * Two checks, from quick to certain:
 *   1. here, on this computer: compares the picture with known patterns (vendor/pattern-detector)
 *   2. at Google: the person sends the picture to synthid.com. Zeef only helps with saving the original file and
 *      remembering the answer, because Google's terms forbid programs to send pictures.
 *
 * The first check is wrong now and then. So it only informs, and never hides anything by itself.
 *
 * The addresses of the picture and its page are behind the "#", which browsers never send to a server. */
Zeef.synthid = async function () {
  const Z = Zeef,
    {
      t,
      ui: { api, make, $ }
    } = Z;
  let url = '',
    page = '';
  try {
    [url, page = ''] = location.hash.slice(1).split('&').map(decodeURIComponent);
  } catch {
    /* handled below, as a picture that can't be loaded */
  }

  /** Adds the picture to the database of known AI pictures, and says how that went. */
  async function remember(status) {
    status.textContent = t('busy');
    const answer = await api.runtime.sendMessage({ type: 'rememberPicture', url }).catch(() => '');
    status.textContent = t({ new: 'picAdded', known: 'picAlready', empty: 'picPlain' }[answer] || 'picFailed');
  }
  $('remember').onclick = () => remember($('remembered'));
  $('yes').onclick = () => remember($('result'));
  $('no').onclick = () => {
    $('result').textContent = t('synNoText');
  };

  /** Shows the outcome of the first check. */
  function answer(title, text = '', maker = '') {
    $('progress').hidden = true;
    $('answer').textContent = t(title, maker);
    $('explain').textContent = text && t(text, maker);
    $('remember').hidden = !maker;
  }

  // A website for AI pictures says more than any pattern, so there is no need to search.
  const website = Z.generatorOf(url, page);

  /* ---------- the picture ---------- */
  let blob;
  try {
    if (!/^(https?:|data:image\/)/.test(url)) throw new Error('not a picture address');
    blob = await (await Z.download(url, 20)).blob(); // the original bytes: a changed file can lose its mark
    if (!blob.type.startsWith('image/')) throw new Error(`not a picture but ${blob.type}`);
    const file = URL.createObjectURL(blob);
    $('picture').src = file;
    await $('picture').decode(); // fails when the file only pretends to be a picture
    $('picture').hidden = false;
    $('save').disabled = false;
    const type = blob.type.split(/[/+;]/)[1].replace('jpeg', 'jpg');
    $('save').onclick = () => make('a', { href: file, download: `zeef-check.${type}` }).click();
  } catch (e) {
    console.warn('Zeef: the picture could not be loaded.', e);
    $('save').hidden = true;
    $('saveText').textContent = t('synFailed');
    if (!website) return answer('picFailed');
  }
  if (website) return answer('synWebsite', 'picMaker', website);

  /* ---------- the check on this computer ---------- */
  try {
    const { Checker, browserCanRunIt } = await import('/vendor/pattern-detector/checker.js');
    if (!browserCanRunIt()) throw new Error('this browser is too old for the pattern check');
    // "wide" also looks for cut and resized pictures. That takes most of the time, so there is a progress bar.
    const report = ({ stage, progress = 0 }) => {
      if (stage !== 'wide') return;
      $('progress').value = progress;
      $('answer').textContent = t('synProgress', Math.round(progress * 100));
    };
    const found = await new Checker().check(blob, { wide: true, signal: new AbortController().signal, report });
    if (found.unreadable) answer('synError', 'synNoneText');
    else if (found.tooSmall) answer('synSmall', 'synNoneText');
    else if (found.name) answer('synFound', 'synFoundText', found.name.startsWith('openai') ? 'OpenAI' : 'Google');
    else answer('synNone', 'synNoneText');
  } catch (e) {
    console.warn('Zeef: the pattern check failed.', e);
    answer('synError', 'synNoneText');
  }
};
