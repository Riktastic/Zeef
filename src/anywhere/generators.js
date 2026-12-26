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
    'oaiusercontent.com',
    // Picked by hand from the Huge AI Blocklist of laylavish and contributors (CC0), version of 2 October 2025. The list itself
    // also has ordinary websites, chatbots and shops, so Zeef doesn't use all of it.
    'aibooru.online',
    'aiartstock.com',
    'aipictors.com',
    'animegenius.ai',
    'arthub.ai',
    'artguru.ai',
    'artsmart.ai',
    'artspace.ai',
    'astria.ai',
    'bluewillow.ai',
    'cgdream.ai',
    'chichi-pui.com',
    'civarchive.com',
    'civitaiarchive.com',
    'crypko.ai',
    'dalle3.ai',
    'deepdreamgenerator.com',
    'diffusionart.co',
    'dream.ai',
    'dreamlike.art',
    'dreamup.com',
    'holara.ai',
    'imagine.art',
    'instantart.io',
    'liblib.art',
    'lumenor.ai',
    'mage.space',
    'majinai.art',
    'midlibrary.io',
    'moescape.ai',
    'neural.love',
    'nijijourney.com',
    'opendream.ai',
    'openjourney.art',
    'picfinder.ai',
    'piclumen.com',
    'pixexid.com',
    'playgroundai.com',
    'promptden.com',
    'prompthero.com',
    'prompthunt.com',
    'promptbase.com',
    'promptsideas.com',
    'shedevrum.ai',
    'stablecog.com',
    'stockcake.com',
    'stockimg.ai',
    'thisanimedoesnotexist.ai',
    'tusiart.com',
    'waifulabs.com',
    'wallpapers.ai',
    'wombo.art',
    'yodayo.com',
    'zmo.ai'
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
