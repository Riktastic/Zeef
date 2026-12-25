import glob
import os
import random
import subprocess
import zlib

import numpy as np

SR = 16000


def load(p, a=0, d=30):
    r = subprocess.run(
        ['ffmpeg', '-v', 'quiet', '-ss', str(a), '-t', str(d), '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True
    ).stdout
    return np.frombuffer(r[: len(r) // 4 * 4], 'f').copy()


def codec(x, c, br):
    fmt = {'libopus': 'ogg', 'aac': 'adts'}[c]
    e = subprocess.run(
        ['ffmpeg', '-v', 'quiet', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', c, '-b:a', br, '-f', fmt, '-'],
        input=x.astype('f').tobytes(),
        capture_output=True,
    ).stdout
    r = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', '-', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=e, capture_output=True).stdout
    y = np.frombuffer(r[: len(r) // 4 * 4], 'f').copy()
    return y if len(y) > SR else x


NO = sorted(glob.glob('noise/*.wav'))


def loud(x, n, rng):
    """n samples starting at speech: the 4 s window with most energy among a few picks"""
    if len(x) <= n:
        return np.pad(x, (0, n - len(x)), 'wrap') if len(x) > n // 2 else None
    st = [rng.randrange(0, len(x) - n) for _ in range(4)]
    return max((x[s : s + n] for s in st), key=lambda w: np.median(np.abs(w)))


def lp(x, fc):
    f = np.fft.rfft(x)
    h = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(f / (1 + (h / fc) ** 16) ** 0.5, len(x)).astype('f')


def aug(x, k, rng):
    """k=0: just a YouTube-like codec. k>0: also background sound, tone and bandwidth changes."""
    x = x / (np.abs(x).max() + 1e-6) * rng.uniform(0.2, 0.9)
    if k:
        if rng.random() < 0.6:
            n = load(rng.choice(NO), 0, 5)
            if len(n) > SR:
                n = np.resize(n, len(x))
                snr = rng.uniform(5, 25)
                x = x + n * (x.std() / (n.std() + 1e-6)) * 10 ** (-snr / 20)
        if rng.random() < 0.5:
            x = lp(x, rng.choice([3400, 4000, 5000, 6000, 7000]))
        if rng.random() < 0.4:
            a = rng.uniform(-0.5, 0.5)
            x = x + a * np.concatenate([[0], x[:-1]])
        if rng.random() < 0.3:
            L = int(SR * rng.uniform(0.1, 0.35))
            ir = np.random.default_rng(rng.randrange(9**9)).standard_normal(L) * np.exp(-6 * np.arange(L) / L) * rng.uniform(0.02, 0.08)
            ir[0] = 1
            x = np.convolve(x, ir)[: len(x)]
    c = rng.choice([('libopus', '64k'), ('libopus', '96k'), ('libopus', '128k'), ('aac', '96k'), ('aac', '128k')])
    return codec(np.clip(x / max(1, np.abs(x).max()), -1, 1), *c)


def items():
    I = []
    for p in sorted(glob.glob('real/libri/*'))[:700]:
        I.append(('libri', 0, p, 0))
    for p in sorted(glob.glob('real/crema/*'))[:500]:
        I.append(('crema', 0, p, 0))
    for p in sorted(glob.glob('real/vctk/*')):
        I.append(('vctk', 0, p, 0))
    for p in sorted(glob.glob('real/dnsreal/*')):
        I.append(('dnsreal', 0, p, 0))
    for p in sorted(glob.glob('real/calls/*')):
        I += [('calls', 0, p, t) for t in range(20, 200, 30)]
    for p in sorted(glob.glob('fake/*')):
        I.append((os.path.basename(p).split('__')[0], 1, p, 0))
    for p in sorted(glob.glob('voc/*')):
        I.append(('vocos', 1, p, 0))
    return I


def clip(it, k, n=SR * 4):
    rng = random.Random(zlib.crc32(f'{it[2]}{it[3]}{k}'.encode()))
    x = loud(load(it[2], it[3], 25), n + 2000, rng)
    if x is None or x.std() < 1e-4:
        return None
    y = aug(x, k, rng)[1000 : 1000 + n]
    y = np.resize(y, n)
    return (y - y.mean()) / (y.std() + 1e-7)
