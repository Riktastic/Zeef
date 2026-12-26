"""Builds the voice model again from Meta's original XLS-R. Runs on GitHub, see .github/workflows/models.yml.

Zeef's voice check is the first five layers of XLS-R with a small classifier of our own. This takes the layers from
Meta (Apache 2.0) and the classifier from the current model, and compares the two on real speech.
Usage: python3 tools/voice/from_meta.py <output folder>
"""

import json
import os
import sys

import numpy as np
import onnx
import onnxruntime as ort
import soundfile as sf
import torch
from huggingface_hub import hf_hub_download, model_info
from onnx import numpy_helper
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import Wav2Vec2Model

NAME, LAYERS, SAMPLES = 'facebook/wav2vec2-xls-r-300m', 5, 64000
OUT = sys.argv[1]
MODEL = 'src/checks/voice/model'
os.makedirs(OUT, exist_ok=True)

info = json.load(open(f'{MODEL}/model.json'))
now = b''.join(open(f'{MODEL}/{part}', 'rb').read() for part in info['parts'])
own = {i.name: numpy_helper.to_array(i) for i in onnx.load_from_string(now).graph.initializer if i.name in ('zw', 'zb')}


class Voice(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.speech = Wav2Vec2Model.from_pretrained(NAME, attn_implementation='eager').eval()
        self.speech.encoder.layers = self.speech.encoder.layers[:LAYERS]
        self.speech.encoder.layer_norm = torch.nn.Identity()  # belongs after the last of all 24 layers
        self.weight = torch.nn.Parameter(torch.tensor(own['zw'].copy()))
        self.offset = torch.nn.Parameter(torch.tensor(own['zb'].copy()))

    def forward(self, input):
        return self.speech(input).last_hidden_state.mean(1) @ self.weight + self.offset


model = Voice().eval()
torch.onnx.export(model, (torch.zeros(1, SAMPLES),), 'full.onnx', input_names=['input'], output_names=['score'], opset_version=17, dynamo=False)
quantize_dynamic('full.onnx', 'small.onnx', op_types_to_quantize=['MatMul'], weight_type=QuantType.QInt8)

# Speech to compare with: well-known test recordings, cut in pieces of four seconds, and some noise.
clips = [np.random.default_rng(i).standard_normal(SAMPLES) for i in range(3)]
for n in ('1.flac', '2.flac', '3.flac', '4.flac', 'mlk.flac', 'i-know-kung-fu.mp3', 'hindi.ogg'):
    try:
        x, rate = sf.read(hf_hub_download('Narsil/asr_dummy', n, repo_type='dataset'), dtype='float32')
        x = x if x.ndim == 1 else x.mean(1)
        clips += [x[i : i + SAMPLES] for i in range(0, len(x) - SAMPLES, SAMPLES)] if rate == 16000 else []
    except Exception as e:
        print(n, repr(e)[:200])
clips = [((c - c.mean()) / (c.std() + 1e-7)).astype(np.float32)[None] for c in clips]

old, new = ort.InferenceSession(now), ort.InferenceSession('small.onnx')
rows = []
for clip in clips:
    with torch.no_grad():
        original = model(torch.tensor(clip)).item()
    rows.append([float(np.ravel(s.run(None, {s.get_inputs()[0].name: clip})[0])[0]) for s in (old, new)] + [original])
    print('current %.3f   from Meta, 8 bits %.3f   from Meta, full %.3f' % tuple(rows[-1]), flush=True)
rows = np.array(rows)
result = {
    'source': NAME,
    'revision': model_info(NAME).sha,
    'clips': len(rows),
    'largest_difference_8bit': float(np.abs(rows[:, 0] - rows[:, 1]).max()),
    'largest_difference_full': float(np.abs(rows[:, 0] - rows[:, 2]).max()),
    'megabytes': os.path.getsize('small.onnx') / 1e6,
    'scores': rows.round(3).tolist(),
}
json.dump(result, open(f'{OUT}/voice.json', 'w'), indent=1)
print(json.dumps({k: v for k, v in result.items() if k != 'scores'}, indent=1))

data, size = open('small.onnx', 'rb').read(), 45_000_000  # GitHub refuses files over 100 MB
for i in range(0, len(data), size):
    open(f'{OUT}/model.{i // size + 1}.bin', 'wb').write(data[i : i + size])
