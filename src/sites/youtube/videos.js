/* Zeef - finds out more about YouTube videos in lists, such as search results and recommendations.
 *
 * Two problems make this file necessary:
 *   - the "Made with AI" label is only on the video's own page. So Zeef remembers the videos where it saw the label.
 *   - recommendations beside a video name the channel but don't link to it. So Zeef asks YouTube whose video it is.
 *
 * That question goes to YouTube itself, about a video that YouTube just put on the page. Nobody else hears about it. */
(function () {
  const Z = globalThis.Zeef;
  const AT_ONCE = 3, // questions at the same time
    MANY = 5000; // answers to remember in this tab

  const owners = new Map(); // video id -> channel key, or '' when it isn't known (yet)
  let running = 0;
  const waiting = [];
  let refused = false; // YouTube asked us to slow down: stop asking on this page

  const videoId = url => url?.match(/(?:[?&]v=|\/shorts\/)([\w-]{11})(?![\w-])/)?.[1] || '';

  /** The video of one item in a list. For a playlist this is the video that starts it. */
  const videoIn = post => videoId(post.querySelector('a[href*="/watch?"], a[href*="/shorts/"]')?.getAttribute('href'));

  /** The channel of a video. Returns '' at first; "found" is called when the answer arrives. */
  function ownerOf(id, found) {
    if (!id || owners.has(id)) return owners.get(id) || '';
    if (refused || Z.page.settings().offline) return '';
    owners.set(id, '');
    if (owners.size > MANY) owners.delete(owners.keys().next().value);
    waiting.push({ id, found });
    next();
    return '';
  }

  async function next() {
    if (running >= AT_ONCE || !waiting.length || refused) return;
    running++;
    const { id, found } = waiting.shift();
    try {
      const address = `${location.origin}/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
      const r = await fetch(address, { credentials: 'omit', signal: AbortSignal.timeout(10000) });
      if (r.status === 429) refused = true;
      const key = r.ok ? Z.channelKey((await r.json()).author_url) : ''; // private and removed videos have no answer
      if (key) {
        owners.set(id, key);
        found();
      }
    } catch {
      /* no answer: the video stays visible */
    } finally {
      running--;
      next();
    }
  }

  /** The written title of an item, without the length that YouTube adds for screen readers. */
  const titleOf = post => (post.querySelector('#video-title, h3') || post.querySelector('[title]'))?.textContent.trim() || '';

  Z.videos = { videoId, videoIn, ownerOf, titleOf };
})();
