/* Zeef - downloads, keeps and removes the AI text model. It is optional and large, so it isn't part of the extension.
 *
 * The files come straight from the makers (SlopTotal, on Hugging Face), always the same version. A file that differs by
 * one byte is refused. To use a newer version: change VERSION, the sizes and the fingerprints, and measure the limits in
 * judge.js again (docs/text.md). */
(function (root) {
  const VERSION = '78d023455db804c9a6e04fccbec6a41e259f8350';
  const SOURCE = `https://huggingface.co/sloptotal/multilingual-fast-ai-detector-small/resolve/${VERSION}/`;
  const FILES = [
    { name: 'tokenizer.json', size: 34363442, sha256: 'fe9c6479253e804cde2e18519a492638d191e6f616728741a201be917f7c0aaa' },
    { name: 'onnx/model.onnx', size: 562531996, sha256: '58159e192be48f00e84608cf95ae71d74fad698fd5382ba86d55b49c46b072ac' }
  ];
  const STORE = 'zeef-text-model',
    QUIET = 60 * 1000; // give up when nothing arrives for a minute
  const total = FILES.reduce((n, f) => n + f.size, 0);

  /** Downloads one file into memory and checks it. */
  async function fetchFile(file, onBytes) {
    const control = new AbortController();
    let timer = setTimeout(() => control.abort(), QUIET);
    try {
      const r = await fetch(SOURCE + file.name, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: control.signal });
      if (!r.ok) throw new Error(`The server answered ${r.status}.`);
      const bytes = new Uint8Array(file.size),
        reader = r.body.getReader();
      let at = 0;
      for (let part; !(part = await reader.read()).done;) {
        clearTimeout(timer);
        timer = setTimeout(() => control.abort(), QUIET);
        if (at + part.value.length > file.size) throw new Error('The file is larger than expected.');
        bytes.set(part.value, at);
        at += part.value.length;
        onBytes(part.value.length);
      }
      const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
      if (hash !== file.sha256) throw new Error('The file is not the one we expected.');
      return bytes;
    } finally {
      clearTimeout(timer);
      control.abort();
    }
  }

  const textModel = {
    size: total,
    /** Downloads what is missing. "progress" hears a share from 0 to 1. Files that arrived stay when a later one fails. */
    async get(progress = () => {}) {
      const store = await caches.open(STORE);
      let done = 0;
      for (const file of FILES) {
        if (!(await store.match(SOURCE + file.name))) {
          const before = done;
          const bytes = await fetchFile(file, n => progress((done += n) / total));
          done = before;
          await store.put(SOURCE + file.name, new Response(bytes));
        }
        done += file.size;
        progress(done / total);
      }
    },
    /** Is everything here? */
    async ready() {
      const store = await caches.open(STORE);
      return (await Promise.all(FILES.map(f => store.match(SOURCE + f.name)))).every(Boolean);
    },
    /** Reads one of the files, by its number in FILES. */
    async read(i) {
      const r = await (await caches.open(STORE)).match(SOURCE + FILES[i].name);
      if (!r) throw new Error('The text model is not on this computer.');
      return r;
    },
    remove: () => caches.delete(STORE)
  };

  root.Zeef = Object.assign(root.Zeef || {}, { textModel });
})(globalThis);
