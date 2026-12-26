/* Zeef - checks one picture: first the marks in the file, then the marks in the pixels.
 * Firefox runs this in the background page, Edge in its hidden page (engine.html), like the voice check. */
(function (root) {
  const Z = (root.Zeef = root.Zeef || {}),
    MAX = 25e6; // bytes; larger files are skipped
  let worker = null,
    timer = 0,
    next = 0;
  const waiting = new Map();

  /** Stops the thread. Whoever still waits hears that it failed; the next picture starts a new thread. */
  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    for (const done of waiting.values()) done({ failed: true });
    waiting.clear();
  }
  function pixels(blob, keep) {
    if (!worker) {
      worker = new Worker(new URL('checks/marks/worker.js', location.origin + '/'));
      worker.onmessage = e => {
        waiting.get(e.data.id)?.(e.data);
        waiting.delete(e.data.id);
      };
      worker.onerror = e => {
        console.warn('Zeef: the picture check stopped.', e.message);
        stop();
      };
    }
    clearTimeout(timer);
    timer = setTimeout(stop, 40000); // much longer than one picture takes, so this also ends a check that hangs
    return new Promise(done => {
      const id = ++next;
      waiting.set(id, done);
      worker.postMessage({ id, blob, keep });
    });
  }

  /** Returns { kind: ''|'made'|'edited', why, print, thumb }, or null when the picture can't be downloaded or opened.
   *  Null is important: "we couldn't look" must never become "no signs of AI". */
  Z.look = async (url, keep = false) => {
    try {
      const r = await Z.download(url, 15);
      if (+r.headers.get('content-length') > MAX) return null;
      const blob = await r.blob();
      const file = Z.imageMarks(new Uint8Array(await blob.arrayBuffer()));
      const { failed, why = '', maker = '', print = '', thumb = '' } = await pixels(blob, keep);
      if (failed && !file.kind) return null;
      return { ...(file.kind ? file : { kind: why ? 'made' : '', why }), maker, print, thumb };
    } catch (e) {
      console.warn('Zeef: a picture could not be checked.', e);
      return null;
    }
  };

  if (root.document?.documentElement.dataset.engine) {
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg.type !== 'engine-look') return;
      Z.look(msg.url, msg.keep).then(reply);
      return true; // the answer comes later
    });
  }
})(globalThis);
