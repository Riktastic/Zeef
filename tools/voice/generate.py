import glob
import os
import random
import sys
import time

import numpy as np
import sherpa_onnx as so
import soundfile as sf

T = '''Most people have no idea that this small village hides one of the strangest stories in history.
In this video, we are going to look at five simple habits that can change the way you work.
The storm arrived just after midnight, and by morning the entire harbour was gone.
Scientists were stunned when they discovered what was living at the bottom of the lake.
If you enjoy this kind of content, do not forget to subscribe and leave a comment below.
He had worked at the company for thirty years, but nobody remembered his name.
The engine was so powerful that the first test nearly destroyed the building around it.
Let me show you how this works, step by step, so you can try it at home tonight.
What happened next would surprise even the detectives who had followed the case for years.
The price of copper fell again on Tuesday, while energy stocks recovered some of their losses.
She opened the letter slowly, because she already knew what it was going to say.
There are three reasons why this method fails, and the last one is the most important.
Ancient builders moved these stones without wheels, without iron, and without written plans.
So, what does this mean for you? Well, honestly, it depends on what you are trying to do.
Before we get started, make sure that you have a clean surface and a sharp knife.
The human brain uses about twenty percent of your energy, even when you are resting.
By nineteen forty two the factory employed more than nine thousand men and women.
I really did not expect the second option to be this much better than the first one.
It was a quiet Sunday afternoon when the phone rang, and everything changed.
Our revenue grew by eleven percent in the third quarter, driven by strong demand in Europe.
Nobody knows exactly who built the tunnel, but the evidence points in a strange direction.
The first rule is simple, never spend money that you do not have on things you do not need.
Deep in the forest, far away from any road, a camera recorded something unexpected.
And that is why the bridge had to be closed, repaired, and finally replaced.'''.split('\n')
N = '''In deze video laten we je zien hoe je in vijf eenvoudige stappen geld kunt besparen.
Niemand had verwacht dat het kleine dorp ooit zo beroemd zou worden.
De storm kwam vlak na middernacht en de volgende ochtend was de hele haven verdwenen.
Vergeet niet om je te abonneren en laat hieronder een reactie achter.
Hij werkte al dertig jaar bij het bedrijf, maar niemand kende zijn naam.
Wetenschappers waren verbaasd toen ze zagen wat er op de bodem van het meer leefde.
Er zijn drie redenen waarom deze methode niet werkt, en de laatste is de belangrijkste.
Wat er daarna gebeurde, verraste zelfs de rechercheurs die de zaak jaren volgden.'''.split('\n')
D = 'tts/'
M = so.OfflineTtsModelConfig


def vits(d, m, lex=''):
    e = D + d + '/espeak-ng-data'
    return M(
        vits=so.OfflineTtsVitsModelConfig(
            model=f'{D}{d}/{m}', lexicon=lex and f'{D}{d}/{lex}', tokens=f'{D}{d}/tokens.txt', data_dir=e if os.path.isdir(e) else ''
        ),
        num_threads=1,
    )


E = {
    'libritts': (lambda: vits('vits-piper-en_US-libritts_r-medium', 'en_US-libritts_r-medium.onnx'), 320, 904, T),
    'vits_vctk': (lambda: vits('vits-vctk', 'vits-vctk.onnx', 'lexicon.txt'), 160, 109, T),
    'ryan': (lambda: vits('vits-piper-en_US-ryan-high', 'en_US-ryan-high.onnx'), 20, 1, T),
    'alan': (lambda: vits('vits-piper-en_GB-alan-medium', 'en_GB-alan-medium.onnx'), 40, 1, T),
    'nathalie': (lambda: vits('vits-piper-nl_BE-nathalie-medium', 'nl_BE-nathalie-medium.onnx'), 40, 1, N),
    'css10': (lambda: vits('vits-coqui-nl-css10', 'model.onnx'), 40, 1, N),
    'matcha': (
        lambda: M(
            matcha=so.OfflineTtsMatchaModelConfig(
                acoustic_model=D + 'matcha-icefall-en_US-ljspeech/model-steps-3.onnx',
                vocoder=D + 'vocos-22khz-univ.onnx',
                tokens=D + 'matcha-icefall-en_US-ljspeech/tokens.txt',
                data_dir=D + 'matcha-icefall-en_US-ljspeech/espeak-ng-data',
            ),
            num_threads=1,
        ),
        45,
        1,
        T,
    ),
    'kitten': (
        lambda: M(
            kitten=so.OfflineTtsKittenModelConfig(
                model=D + 'kitten-nano-en-v0_2-fp16/model.fp16.onnx',
                voices=D + 'kitten-nano-en-v0_2-fp16/voices.bin',
                tokens=D + 'kitten-nano-en-v0_2-fp16/tokens.txt',
                data_dir=D + 'kitten-nano-en-v0_2-fp16/espeak-ng-data',
            ),
            num_threads=1,
        ),
        64,
        8,
        T,
    ),
    'kokoro': (
        lambda: M(
            kokoro=so.OfflineTtsKokoroModelConfig(
                model=D + 'kokoro-int8-multi-lang-v1_0/model.int8.onnx',
                voices=D + 'kokoro-int8-multi-lang-v1_0/voices.bin',
                tokens=D + 'kokoro-int8-multi-lang-v1_0/tokens.txt',
                data_dir=D + 'kokoro-int8-multi-lang-v1_0/espeak-ng-data',
                lexicon=D + 'kokoro-int8-multi-lang-v1_0/lexicon-us-en.txt',
            ),
            num_threads=1,
        ),
        84,
        28,
        T,
    ),
}
P = D + 'sherpa-onnx-supertonic-tts-int8-2026-03-06/'
pass
Q = D + 'sherpa-onnx-pocket-tts-int8-2026-01-26/'
pass
for name in sys.argv[1:]:
    random.seed(name)
    mk, n, spk, txt = E[name]
    t0 = time.time()
    k = 0
    try:
        tts = so.OfflineTts(so.OfflineTtsConfig(model=mk()))
    except Exception as e:
        print(name, 'FAIL', e, flush=True)
        continue
    for i in range(n):
        s = random.choice(txt)
        try:
            if spk:
                a = tts.generate(s, sid=(i * 37) % spk, speed=random.uniform(0.9, 1.15))
            else:
                src = random.choice(sorted(glob.glob('real/libri/*.wav')) + sorted(glob.glob('real/crema/*.wav'))[:300])
                x, sr = sf.read(src, dtype='float32')
                g = so.GenerationConfig()
                g.reference_audio = x[: sr * 8]
                g.reference_sample_rate = sr
                g.num_steps = 4
                a = tts.generate(s, g)
            y = np.array(a.samples, dtype='f')
            if len(y) > a.sample_rate * 2:
                sf.write(f'fake/{name}__{i:04d}.wav', y, a.sample_rate)
                k += 1
        except Exception as e:
            print(name, 'err', str(e)[:150], flush=True)
            break
    print(name, k, 'clips', round(time.time() - t0), 's', flush=True)
