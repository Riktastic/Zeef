/* Zeef - experimental: looks for the invisible patterns of Google's and OpenAI's pictures, for a picture in a feed.
 * Firefox runs this in the background page, Edge in its hidden page (engine.html), like the other checks. */
(function (root) {
  const Z = (root.Zeef = root.Zeef || {}),
    IDLE = 60000, // then the frame closes, which gives back its memory
    MAX = 25e6; // bytes
  let frame = null,
    ready = null,
    timer = 0,
    next = 0;
  const waiting = new Map();

  function stop() {
    clearTimeout(timer);
    frame?.remove();
    frame = ready = null;
    for (const done of waiting.values()) done(null);
    waiting.clear();
  }
  function start() {
    return (ready ??= new Promise(done => {
      waiting.set('ready', done);
      frame = document.createElement('iframe');
      frame.src = '/checks/marks/patterns.html';
      (document.body || document.documentElement).append(frame);
    }));
  }
  root.addEventListener?.('message', ({ data, source, origin }) => {
    if (origin !== location.origin || !frame || source !== frame.contentWindow) return;
    waiting.get(data.pattern)?.(data);
    waiting.delete(data.pattern);
  });

  /** Returns { maker }: 'Google', 'OpenAI' or '' for no pattern. Null when the picture couldn't be checked. */
  Z.findPattern = async url => {
    try {
      const r = await Z.download(url, 15);
      if (+r.headers.get('content-length') > MAX) return null;
      const blob = await r.blob();
      clearTimeout(timer);
      timer = setTimeout(stop, IDLE); // also ends a check that hangs
      if (!(await start())) return null;
      const answer = await new Promise(done => {
        const id = ++next;
        waiting.set(id, done);
        frame.contentWindow.postMessage({ id, blob }, location.origin);
      });
      return answer?.maker === null || !answer ? null : { maker: answer.maker };
    } catch (e) {
      console.warn('Zeef: the patterns of a picture could not be checked.', e);
      return null;
    }
  };

  if (root.document?.documentElement.dataset.engine) {
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg.type !== 'engine-pattern') return;
      Z.findPattern(msg.url).then(reply);
      return true; // the answer comes later
    });
  }
})(globalThis);
