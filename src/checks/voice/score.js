/* Zeef - what voice scores mean. Pure functions: from several samples to one verdict, and from videos to a channel. */
(function (root) {
  const HEARD_LIMIT = 2; // different AI-sounding videos before a whole channel is hidden

  /** A channel is hidden for its voice only when several videos agree and no larger number sounded human. */
  const soundsAI = h => !!h && h.ai.length >= HEARD_LIMIT && h.ai.length > h.human.length;

  /** Adds one checked video to a channel's record. Returns a new object and never changes the old one. */
  function addHeard(heard, channel, video, isAI) {
    const old = heard[channel] || { ai: [], human: [] };
    const without = a => a.filter(v => v !== video);
    const next = { ai: without(old.ai), human: without(old.human) };
    next[isAI ? 'ai' : 'human'].push(video);
    next.ai = next.ai.slice(-5);
    next.human = next.human.slice(-5); // recent videos say enough
    return { ...heard, [channel]: next };
  }

  /** Combines the scores of several short samples: 'ai', 'human' or 'unsure' (keep listening). */
  function judge(scores, { ai, human, need }) {
    if (scores.length < 2) return 'unsure';
    const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
    if (mean < human) return 'human';
    if (scores.length < need) return 'unsure';
    return mean >= ai ? 'ai' : 'human';
  }

  /** Audio travels between parts of the extension as text, because Edge cannot send binary messages. */
  function packAudio(f32) {
    const i16 = Int16Array.from(f32, v => Math.max(-1, Math.min(1, v)) * 32767);
    const bytes = new Uint8Array(i16.buffer);
    let s = '';
    for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s);
  }
  function unpackAudio(b64) {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    return Float32Array.from(new Int16Array(bytes.buffer), v => v / 32767);
  }

  root.Zeef = Object.assign(root.Zeef || {}, { soundsAI, addHeard, judge, packAudio, unpackAudio });
})(globalThis);
