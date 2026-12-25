/* Zeef - listens to the open YouTube video and asks the local model whether the voice is AI.
 *
 * It takes a few samples of about four seconds, only while a video plays with sound. Between samples nothing runs.
 * The samples go to the extension's own background page and never leave the computer.
 */
(function () {
  const Z = globalThis.Zeef;
  const WANTED = 4,
    TRIES = 10; // speech samples per video, and when to give up (music, silence)
  const GAP = 2500; // pause between samples, in milliseconds
  // captureStream() without prefix: Edge/Chrome, and Firefox 149 or newer. Older Firefox versions muted the video.
  if (Z.siteFor(location.hostname)?.id !== 'youtube' || !('captureStream' in HTMLMediaElement.prototype)) return;

  const phone = /Android/i.test(navigator.userAgent);
  const done = new Map(); // video id -> 'ai' or 'human', for this tab
  let job = null; // the video being checked: { id, scores, tries, next }
  let ctx = null,
    recording = false;
  let status = '',
    failures = 0; // twice wrong on this page: the voice check gives up, because loading it costs a lot

  Z.voiceStatus = () => status;
  const wanted = cfg => cfg.voice ?? !phone;

  const videoId = () =>
    location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : location.pathname.match(/^\/shorts\/([\w-]+)/)?.[1] || '';

  /** The video people are listening to: the largest one that plays with sound. */
  function playing() {
    let best = null,
      size = 0;
    for (const v of document.querySelectorAll('video')) {
      if (v.paused || v.ended || v.muted || v.volume === 0 || v.readyState < 3 || v.closest('.ad-showing')) continue;
      // Speeding a voice up changes its sound in the same way AI does, so only normal speed is judged.
      if (v.playbackRate !== 1) continue;
      const area = v.clientWidth * v.clientHeight;
      if (area > size) {
        best = v;
        size = area;
      }
    }
    return best;
  }

  /** Records a few seconds of the video's own sound. The video keeps playing normally. */
  function record(video, seconds) {
    return new Promise((resolve, reject) => {
      ctx ??= new AudioContext();
      const tracks = video.captureStream().getAudioTracks();
      if (!tracks.length) return reject(new Error('no sound'));
      const source = ctx.createMediaStreamSource(new MediaStream([tracks[0]]));
      // AudioWorklet would need a file that YouTube's security policy blocks. For copying samples this is fine.
      const tap = ctx.createScriptProcessor(4096, 2, 1);
      const need = Math.ceil(seconds * ctx.sampleRate),
        out = new Float32Array(need);
      let at = 0;
      const stop = () => {
        clearTimeout(limit);
        tap.onaudioprocess = null;
        source.disconnect();
        tap.disconnect();
        tracks.forEach(t => t.stop());
        ctx.suspend(); // uses no power until the next sample
      };
      const limit = setTimeout(
        () => {
          stop();
          reject(new Error('timeout'));
        },
        seconds * 1000 + 4000
      );
      tap.onaudioprocess = e => {
        const a = e.inputBuffer.getChannelData(0),
          b = e.inputBuffer.getChannelData(1);
        for (let i = 0; i < a.length && at < need; i++) out[at++] = (a[i] + b[i]) / 2;
        if (at >= need) {
          stop();
          resolve({ samples: out, rate: ctx.sampleRate });
        }
      };
      source.connect(tap);
      tap.connect(ctx.destination); // the tap itself outputs silence
      ctx.resume();
    });
  }

  /** The model was trained on 16 kHz sound. */
  async function to16k({ samples, rate }) {
    const off = new OfflineAudioContext(1, Math.floor((samples.length / rate) * 16000), 16000);
    const buf = off.createBuffer(1, samples.length, rate);
    buf.copyToChannel(samples, 0);
    const src = off.createBufferSource();
    src.buffer = buf;
    src.connect(off.destination);
    src.start();
    return (await off.startRendering()).getChannelData(0);
  }

  function finish(id, channel, verdict) {
    const { note, send, settings } = Z.page;
    done.set(id, verdict);
    status = Z.t(verdict === 'ai' ? 'voiceAI' : 'voiceHuman');
    if (channel) send({ type: 'heard', channel, video: id, ai: verdict === 'ai' });
    if (verdict !== 'ai') return;
    const video = playing();
    if (video && settings().voicePause) video.pause();
    note(channel, Z.t('noteVoice'), 'voice', [
      [Z.t('keepWatching'), () => video?.play()],
      ...(channel ? [[Z.t('hideChannel'), () => send({ type: 'block', key: channel })]] : [])
    ]);
  }

  async function tick() {
    const page = Z.page,
      cfg = page?.settings();
    if (!page || recording || (document.hidden && !document.pictureInPictureElement)) return;
    const id = videoId();
    if (!page.active() || !wanted(cfg) || !id) {
      status = '';
      job = null;
      return;
    }
    if (job?.id !== id) {
      job = { id, scores: [], tries: 0, next: Date.now() + 3000 }; // skip the first seconds: intros and ads
      status = done.has(id) ? status : Z.t('voiceWait');
    }
    if (done.has(id) || failures >= 2 || job.tries >= TRIES || Date.now() < job.next) return;
    const video = playing(),
      channel = page.pageChannel();
    if (!video) return;
    if (channel && (await page.send({ type: 'trusted', channel }))) {
      // you allowed it, or it keeps sounding human
      done.set(id, 'human');
      status = Z.t('voiceTrusted');
      return;
    }
    const mine = job;
    recording = true;
    try {
      const audio = await to16k(await record(video, 4.1));
      if (mine !== job || videoId() !== id || video.closest('.ad-showing')) return; // changed while we listened
      const answer = await page.send({ type: 'hear', audio: Z.packAudio(audio) });
      if (mine !== job) return;
      if (answer?.error) {
        status = Z.t('voiceFailed');
        console.warn('Zeef voice check:', answer.error);
        mine.tries = TRIES;
        failures++;
        return;
      }
      if (answer) failures = 0;
      mine.tries++;
      if (answer && answer.score !== null) mine.scores.push(answer.score); // null = no speech heard
      status = Z.t('voiceBusy', mine.scores.length, WANTED);
      const verdict = Z.judge(mine.scores, { ...answer?.limits, need: WANTED });
      if (answer && verdict !== 'unsure') finish(id, channel, verdict);
      else if (mine.tries >= TRIES) status = Z.t('voiceShort');
    } catch {
      mine.tries++; // no sound yet, or the browser refused
    } finally {
      mine.next = Date.now() + GAP;
      recording = false;
    }
  }
  setInterval(tick, 1000);
})();
