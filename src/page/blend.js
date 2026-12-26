/* Zeef - makes what Zeef draws look like the website itself: its background, its text colour and its letters.
 * So a bar is dark on a dark website, also when the computer is in light mode. The colours go to content.css as --zeef-... */
(function (root) {
  const Z = (root.Zeef = root.Zeef || {});

  /** [red, green, blue] of a colour that covers what is behind it, or null. Browsers write colours as rgb(...) or rgba(...). */
  function solid(color) {
    const m = /^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+)(%?))?\)$/.exec(color || '');
    if (!m || (m[4] !== undefined && +m[4] / (m[5] ? 100 : 1) < 0.95)) return null;
    return [+m[1], +m[2], +m[3]];
  }
  const mix = (a, b, share) => a.map((v, i) => Math.round(v + (b[i] - v) * share));
  const css = c => `rgb(${c.join(', ')})`;

  /** How much light a colour gives, and the contrast between two colours, as the rules for readable text (WCAG) count it. */
  const light = c => {
    const [r, g, b] = c.map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

  /** The colours that belong to a background: a bar that is a little different from it, and quiet text that is easy to read. */
  function shades(around) {
    const white = [255, 255, 255],
      black = [0, 0, 0],
      dark = contrast(around, white) > contrast(around, black),
      ink = dark ? white : black;
    // On a strong colour the bar goes the other way, or the text on it would be hard to read.
    let page = mix(around, ink, dark ? 0.09 : 0.055);
    if (contrast(page, ink) < 7) page = mix(around, dark ? black : white, 0.12);
    const quiet = mix(page, ink, dark ? 0.7 : 0.64);
    return { page: css(page), text: css(contrast(page, quiet) >= 4.5 ? quiet : ink), ink: css(ink) };
  }

  /** The background behind an element: the first one around it that isn't see-through. */
  function behind(el) {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const found = solid(getComputedStyle(p).backgroundColor);
      if (found) return found;
    }
    // Nothing has a background, so the browser's own colour shows.
    const dark = /dark/.test(getComputedStyle(document.documentElement).colorScheme) && matchMedia('(prefers-color-scheme: dark)').matches;
    return dark ? [18, 18, 18] : [255, 255, 255];
  }

  /** The CSS for the website around this post. */
  function blend(post) {
    const { page, text, ink } = shades(behind(post));
    const letters = getComputedStyle(post.querySelector('h3, h4, a, span') || post).fontFamily.replace(/[{}<;\\]/g, '');
    return `:root{--zeef-page:${page}!important;--zeef-text:${text}!important;--zeef-ink:${ink}!important;--zeef-font:${letters || 'system-ui'}!important}`;
  }

  Object.assign(Z, { solidColor: solid, shades, blend });
})(globalThis);
