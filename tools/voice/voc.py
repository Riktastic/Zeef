import glob
import os
import random

import numpy as np
import onnxruntime as ort
import soundfile as sf
from data import load
from scipy.signal import resample_poly

os.makedirs('voc', exist_ok=True)
s = ort.InferenceSession('tts/vocos_24khz.onnx')
N = 1024
H = 256
SR = 24000
hz = np.linspace(0, SR / 2, N // 2 + 1)
mel = lambda f: 2595 * np.log10(1 + f / 700)
inv = lambda m: 700 * (10 ** (m / 2595) - 1)
pt = inv(np.linspace(0, mel(SR / 2), 102))
fb = np.maximum(0, np.minimum((hz[None] - pt[:-2, None]) / (pt[1:-1] - pt[:-2])[:, None], (pt[2:, None] - hz[None]) / (pt[2:] - pt[1:-1])[:, None]))
w = np.hanning(N + 1)[:-1]
rng = random.Random(5)
P = (
    rng.sample(sorted(glob.glob('real/libri/*'))[:700], 130)
    + rng.sample(sorted(glob.glob('real/crema/*'))[:500], 80)
    + [p for p in sorted(glob.glob('real/calls/*'))]
)
for i, p in enumerate(P):
    x = load(p, 25 if 'calls' in p else 0, 7)
    if len(x) < 16000:
        continue
    x = resample_poly(x, 3, 2)
    x = x / np.abs(x).max() * 0.8
    y = np.pad(x, N // 2, 'reflect')
    fr = np.stack([y[a : a + N] * w for a in range(0, len(y) - N + 1, H)], 1)
    S = np.abs(np.fft.rfft(fr, axis=0))
    m = np.log(np.maximum(fb @ S, 1e-7))[None].astype('f')
    mag, a, b = s.run(None, {'mels': m})
    Z = (mag * (a + 1j * b))[0]
    t = np.fft.irfft(Z, axis=0) * w[:, None]
    out = np.zeros(H * (t.shape[1] - 1) + N)
    nm = out.copy()
    for j in range(t.shape[1]):
        out[j * H : j * H + N] += t[:, j]
        nm[j * H : j * H + N] += w**2
    out = (out / np.maximum(nm, 1e-6))[N // 2 : -N // 2]
    sf.write(f'voc/{i:03d}.wav', out.astype('f'), SR)
    if i == 0:
        k = min(len(out), len(x))
        print('envelope correlation', np.corrcoef(np.abs(out[:k]), np.abs(x[:k]))[0, 1])
