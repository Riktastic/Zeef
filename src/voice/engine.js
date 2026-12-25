/* Zeef - starts the voice thread when it is needed and stops it afterwards, to give the memory back.
 * Firefox runs this in the background page. Edge runs it in a hidden page (engine.html). */
(function (root) {
  const IDLE = 3 * 60 * 1000;
  let worker = null,
    timer = 0,
    next = 0;
  const waiting = new Map();

  function stop(error) {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    for (const done of waiting.values()) done({ error });
    waiting.clear();
  }

  /** Returns { score, limits }, where score is null without speech, or { error }. */
  root.Zeef = Object.assign(root.Zeef || {}, {
    hear(audio) {
      if (!worker) {
        worker = new Worker(new URL('voice/worker.js', location.origin + '/'));
        worker.onmessage = e => {
          waiting.get(e.data.id)?.(e.data);
          waiting.delete(e.data.id);
        };
        worker.onerror = e => stop(e.message || 'the voice model did not start');
      }
      clearTimeout(timer);
      timer = setTimeout(() => stop('stopped'), IDLE);
      return new Promise(done => {
        const id = ++next;
        waiting.set(id, done);
        worker.postMessage({ id, audio }, [audio.buffer]);
      });
    }
  });

  // Edge: the background script cannot start threads, so it sends the audio here.
  if (document.documentElement.dataset.engine) {
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg.type !== 'engine') return;
      root.Zeef.hear(root.Zeef.unpackAudio(msg.audio)).then(reply);
      return true; // the answer comes later
    });
  }
})(globalThis);
