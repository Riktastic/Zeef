/* Zeef - the check of written text itself. Runs in a separate thread, so no page ever stutters because of it.
 *
 *   text -> numbers (Hugging Face tokenizers) -> AI or human? (SlopTotal) -> score
 *
 * A higher score means "more like AI". judge.js turns scores into an answer. */
/* global ort */
const RUNTIME = new URL('../vendor/onnxruntime/', location.href).href;
importScripts(`${RUNTIME}ort.wasm.min.js`, 'model.js', 'outline.js');
ort.env.wasm.numThreads = 1; // more threads need special page headers and would slow your browser
ort.env.wasm.wasmPaths = RUNTIME;
ort.env.logLevel = 'error';

const TOKENS = 512; // the length we measured with; the model may take more, but that is slower
const HIDDEN = /[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\u00ad]/g; // invisible characters, sometimes added to mislead detectors
let ready = null;

async function start() {
  const { Tokenizer } = await import('../vendor/tokenizers/tokenizers.min.mjs');
  const tokenizer = new Tokenizer(await (await Zeef.textModel.read(0)).json(), { unk_token: '<unk>' });
  const file = new Uint8Array(await (await Zeef.textModel.read(1)).arrayBuffer());
  const model = await ort.InferenceSession.create(Zeef.modelOutline(file, 'model'), {
    externalData: [{ path: 'model', data: file }], // saves half of the memory, see outline.js
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all'
  });
  return { tokenizer, model };
}

async function score({ tokenizer, model }, text) {
  const ids = tokenizer.encode(text.normalize('NFKC').replace(HIDDEN, '')).ids.slice(0, TOKENS);
  const whole = numbers => new ort.Tensor('int64', BigInt64Array.from(numbers, BigInt), [1, ids.length]);
  const feed = { input_ids: whole(ids), attention_mask: whole(ids.map(() => 1)) };
  const out = await model.run(feed);
  return out[model.outputNames[0]].data[0];
}

let work = Promise.resolve(); // one text at a time
onmessage = ({ data: { id, pieces } }) => {
  work = work.then(async () => {
    try {
      const parts = await (ready ??= start()),
        scores = [];
      for (const piece of pieces) scores.push(await score(parts, piece));
      postMessage({ id, scores });
    } catch (e) {
      ready = null; // try again from the start next time
      postMessage({ id, error: String(e?.message || e) });
    }
  });
};
