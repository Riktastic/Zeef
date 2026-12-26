/* Zeef - starts the voice check. Firefox runs this in the background page, Edge in a hidden page (engine.html). */
(function (root) {
  const Z = root.Zeef,
    ask = Z.thread('checks/voice/worker.js');

  /** Returns { score, limits }, where score is null without speech, or { error }. */
  Z.hear = audio => ask({ audio }, [audio.buffer]);

  // Edge: the background script cannot start threads, so it sends the audio here.
  if (document.documentElement.dataset.engine) {
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg.type !== 'engine') return;
      Z.hear(Z.unpackAudio(msg.audio)).then(reply);
      return true; // the answer comes later
    });
  }
})(globalThis);
