/* Zeef - experimental: helps somebody check one picture on Google's SynthID website. Started by ui.js.
 *
 * Why not automatically? Only Google can read SynthID reliably, and the terms of synthid.com forbid programs to send
 * pictures. So the person sends the picture, and Zeef does the work around it: saving the original file, and
 * remembering the picture when the answer is "AI".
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

  const website = Z.generatorOf(url, page);
  if (website) {
    $('explain').textContent = t('picMaker', website);
    $('known').hidden = false;
  }

  try {
    if (!/^(https?:|data:image\/)/.test(url)) throw new Error('not a picture address');
    const blob = await (await Z.download(url, 20)).blob(); // the original bytes: a changed file can lose its mark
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
  }
};
