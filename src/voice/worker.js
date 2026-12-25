/* Zeef - the voice check itself. Runs in a separate thread, so no page ever stutters because of it.
 *
 *   audio (4 s, 16 kHz) -> is anybody speaking? (Silero VAD) -> AI or human? (XLS-R + our own classifier) -> score
 *
 * A higher score means "more like AI". The limits that turn a score into a verdict are in model.json.
 */
/* global ort */
const RUNTIME = new URL('../vendor/onnxruntime/', location.href).href,
  MODEL = new URL('model/', location.href).href;
importScripts(`${RUNTIME}ort.wasm.min.js`);
ort.env.wasm.numThreads = 1; // more threads need special page headers and would slow your browser
ort.env.wasm.wasmPaths = RUNTIME;
ort.env.logLevel = 'error';

const WINDOW = 64000; // four seconds, the length used in training
let ready = null;

async function start() {
  const info = await (await fetch(`${MODEL}model.json`)).json();
  // The model is split, because GitHub refuses files over 100 MB.
  const parts = await Promise.all(info.parts.map(async p => new Uint8Array(await (await fetch(MODEL + p)).arrayBuffer())));
  const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    bytes.set(p, at);
    at += p.length;
  }
  const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  return { info, vad: await ort.InferenceSession.create(`${MODEL}vad.onnx`, opt), model: await ort.InferenceSession.create(bytes, opt) };
}

/** The share of the sample in which somebody speaks, from 0 to 1. */
async function speech(vad, x) {
  const SIZE = 512,
    CONTEXT = 64; // sizes that Silero VAD expects at 16 kHz
  let state = new ort.Tensor('float32', new Float32Array(256), [2, 1, 128]);
  const sr = new ort.Tensor('int64', BigInt64Array.from([16000n]), []);
  let hits = 0,
    total = 0;
  for (let i = CONTEXT; i + SIZE <= x.length; i += SIZE) {
    const input = new ort.Tensor('float32', x.slice(i - CONTEXT, i + SIZE), [1, SIZE + CONTEXT]);
    const r = await vad.run({ input, state, sr });
    state = r.stateN;
    if (r.output.data[0] > 0.5) hits++;
    total++;
  }
  return total ? hits / total : 0;
}

/** Same average and loudness for every sample, exactly as in training. */
function normalise(x) {
  let mean = 0,
    sq = 0;
  for (const v of x) mean += v;
  mean /= x.length;
  for (const v of x) sq += (v - mean) ** 2;
  const sd = Math.sqrt(sq / x.length) + 1e-7;
  return Float32Array.from(x, v => (v - mean) / sd);
}

onmessage = async ({ data: { id, audio } }) => {
  try {
    const { info, vad, model } = await (ready ??= start());
    const x = audio.slice(0, WINDOW),
      limits = info.limits;
    if (x.length < WINDOW || (await speech(vad, x)) < info.minSpeech) return postMessage({ id, score: null, limits });
    const r = await model.run({ input: new ort.Tensor('float32', normalise(x), [1, WINDOW]) });
    postMessage({ id, score: r.score.data[0], limits });
  } catch (e) {
    ready = null;
    postMessage({ id, error: String(e?.message || e) });
  }
};
