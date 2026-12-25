/* Zeef - opens a picture and looks for marks in its pixels. A separate thread, so pages stay smooth. */
importScripts('../shared/prints.js', 'pixels.js');
const LIMIT = 24e6; // larger pictures would need too much memory on a phone

onmessage = async ({ data: { id, blob, keep } }) => {
  let why = '',
    maker = '',
    print = '',
    thumb = '',
    failed = true;
  try {
    // "none": leave colours exactly as they are in the file, otherwise the hidden mark is lost.
    const pic = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    if (pic.width * pic.height <= LIMIT) {
      const g = new OffscreenCanvas(pic.width, pic.height).getContext('2d', { willReadFrequently: true });
      g.drawImage(pic, 0, 0);
      const img = g.getImageData(0, 0, pic.width, pic.height),
        name = Zeef.hiddenMark(img);
      why = name ? 'markHidden' : Zeef.starLogo(img) ? 'markStar' : '';
      maker = name;
      print = Zeef.imagePrint(img);
      failed = false;
      if (keep) {
        // a tiny copy, so you can recognise it in the settings
        const k = 72 / Math.max(pic.width, pic.height),
          c = new OffscreenCanvas(Math.max(1, pic.width * k), Math.max(1, pic.height * k));
        c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height);
        const bytes = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.6 })).arrayBuffer());
        thumb = `data:image/webp;base64,${btoa(String.fromCharCode(...bytes))}`;
      }
    }
    pic.close();
  } catch {
    /* not a picture this browser can open, or too little memory */
  }
  postMessage({ id, why, maker, print, thumb, failed });
};
