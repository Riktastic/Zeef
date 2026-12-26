/* Zeef - runs heavy work in a separate thread, so that no page ever stutters because of it. */
(function (root) {
  const IDLE = 3 * 60 * 1000;

  /** Gives a function that sends work to a worker file and returns its answer. The thread starts at the first question,
   *  and stops after three quiet minutes to give the memory back. A failure is an answer too: { error }. */
  function thread(file) {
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

    return (message, transfer = []) => {
      if (!worker) {
        worker = new Worker(new URL(file, location.origin + '/'));
        worker.onmessage = e => {
          waiting.get(e.data.id)?.(e.data);
          waiting.delete(e.data.id);
        };
        worker.onerror = e => stop(e.message || 'the thread did not start');
      }
      clearTimeout(timer);
      timer = setTimeout(() => stop('stopped'), IDLE);
      return new Promise(done => {
        const id = ++next;
        waiting.set(id, done);
        worker.postMessage({ id, ...message }, transfer);
      });
    };
  }

  root.Zeef = Object.assign(root.Zeef || {}, { thread });
})(globalThis);
