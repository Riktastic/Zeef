/* Zeef - runs the pattern detector in a hidden frame (patterns.html), for pictures in a feed.
 * Only its quick search: the slow one also finds cut pictures, but takes many seconds for each. */
import { Checker, browserCanRunIt } from '/vendor/pattern-detector/checker.js';

const checker = browserCanRunIt() ? new Checker() : null;
addEventListener('message', async ({ data, source, origin }) => {
  if (origin !== location.origin || !data?.blob) return;
  let maker = null; // null: we couldn't look
  try {
    const found = await checker.check(data.blob, { wide: false, signal: new AbortController().signal, report() {} });
    if (!found.unreadable && !found.tooSmall) maker = !found.name ? '' : found.name.startsWith('openai') ? 'OpenAI' : 'Google';
  } catch (e) {
    console.warn('Zeef: the pattern check failed.', e);
  }
  source.postMessage({ pattern: data.id, maker }, origin);
});
parent.postMessage({ pattern: 'ready' }, location.origin);
