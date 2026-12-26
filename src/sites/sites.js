/* Zeef - the websites that Zeef knows.
 *
 * Every kind of website has its own folder: youtube/, social/ and search/. In each,
 *   rules.js  says where things are. When a site changes its layout, this is almost always the only file to edit
 *   page.js   does what only that kind of website needs
 * What all of them share is in ../page/. Websites that Zeef doesn't know are the work of ../anywhere/.
 *
 * The names in rules.js:
 *   posts     one item in the feed; when matches are nested, the outermost one counts
 *   ignore    parts of a post that must not trigger a match, such as the comments below it
 *   account   the link to the account that wrote a post, for "Hide this account"
 *   author    matches posts written by an AI account
 *   css       summaries written by AI, hidden with plain CSS because that is the cheapest way
 *   pictures  servers that hold the site's pictures; the browser asks for these when you switch on the picture check
 *   feeds     pages that always show posts; Zeef warns when it finds none there. "/" means exactly the home page
 *   answers   blocks with an AI answer on a search engine
 *   heads     headings of AI answers; the block around such a heading is hidden
 *
 * Zeef removes AI-made INFORMATION. It leaves AI tools alone, so do not add buttons, menus or chat links here.
 */
(function (root) {
  const RULES_VERSION = 5; // raise this with every change in a rules.js, or browsers will ignore the new rules
  const SITES = [];

  /** Used by each rules.js. "kind" is the name of its folder. */
  const addSites = (kind, ...sites) => SITES.push(...sites.map(site => ({ ...site, kind })));

  /** Finds the settings for a hostname, including subdomains such as m.youtube.com. */
  const siteFor = host => SITES.find(s => s.hosts.some(h => (s.sub ? host === `${s.sub}.${h}` : host === h || host.endsWith('.' + h))));

  /** The addresses the picture check needs, in the form the browser's permission question wants. */
  const pictureOrigins = () => [...new Set(SITES.flatMap(s => s.pictures || []))].map(h => `*://*.${h}/*`);

  root.Zeef = Object.assign(root.Zeef || {}, { RULES_VERSION, SITES, addSites, siteFor, pictureOrigins });
})(globalThis);
