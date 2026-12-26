/* Zeef - starts the check of written text. Firefox runs this in the background page, Edge in a hidden page (engine.html). */
(function (root) {
  const Z = root.Zeef,
    ask = Z.thread('checks/text/worker.js');

  /** Returns { scores }, one for every piece of text, or { error }. */
  Z.scoreText = pieces => ask({ pieces });

  // Edge: the background script cannot start threads, so it sends the text here.
  if (document.documentElement.dataset.engine) {
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (msg.type !== 'engine-text') return;
      Z.scoreText(msg.pieces).then(reply);
      return true; // the answer comes later
    });
  }
})(globalThis);
