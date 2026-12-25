/* Zeef - websites for pictures made with AI. Extend the list here. */
(function (root) {
  // Websites whose main product is making pictures with AI. A picture that comes straight from them is a clear case.
  const GENERATORS = [
    'hotpot.ai',
    'midjourney.com',
    'leonardo.ai',
    'ideogram.ai',
    'nightcafe.studio',
    'starryai.com',
    'craiyon.com',
    'playground.com',
    'lexica.art',
    'openart.ai',
    'civitai.com',
    'tensor.art',
    'seaart.ai',
    'krea.ai',
    'recraft.ai',
    'dreamstudio.ai',
    'stablediffusionweb.com',
    'artbreeder.com',
    'thispersondoesnotexist.com',
    'generated.photos',
    'pixai.art',
    'dezgo.com',
    'perchance.org',
    'getimg.ai',
    'oaiusercontent.com'
  ];

  /** The first of these addresses that belongs to such a website, as its name, or ''. Give the picture and its page:
   *  a website often loads its pictures from an address with another name. */
  function generatorOf(...addresses) {
    for (const address of addresses) {
      let host;
      try {
        host = new URL(address).hostname;
      } catch {
        continue; // no address, or a strange one
      }
      const name = GENERATORS.find(g => host === g || host.endsWith('.' + g));
      if (name) return name;
    }
    return '';
  }

  root.Zeef = Object.assign(root.Zeef || {}, { generatorOf });
})(globalThis);
