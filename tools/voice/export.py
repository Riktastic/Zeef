"""Trains the final classifier and writes the browser model: python3 export.py"""

import json
import os

import onnx
import onnxruntime as ort
from onnx import TensorProto as T
from onnx import helper as h
from onnx import numpy_helper as nh
from train import *

L = 3
C = 1e-3
use = dom != 'vocos'
x = X(L, False)


def rep():
    # real recordings of a kind the model never saw
    RS = np.full(len(y), np.nan)
    for r in reals:
        RS[dom == r] = mk(C).fit(x[use & (dom != r)], y[use & (dom != r)]).decision_function(x[dom == r])
    rs = RS[y == 0]
    m = mk(C).fit(x[use & fold], y[use & fold])
    s = m.decision_function(x)
    O = {}
    for q in (0.95, 0.98, 0.99, 0.995):
        t = np.quantile(rs, q)
        tp = {e: round(100 * (s[~fold & (dom == e)] >= t).mean()) for e in fakes}
        f = (s[~fold & (y == 0)] >= t).mean()
        print(
            'thr %.2f: unseen-kind real flagged %.1f%%, known-kind real %.1f%%, caught (known engines, new files):' % (t, 100 * (1 - q), 100 * f), tp
        )
        O[q] = t
    # four samples of one recording, as in the extension
    g = dom == 'calls'
    P = collections.defaultdict(list)
    for a, b in zip(path[g], RS[g]):
        P[a].append(b)
    v = np.array([np.mean(a[:4]) for a in P.values() if len(a) >= 3])
    print('calls: whole recordings flagged', {q: round(100 * (v >= t).mean(), 1) for q, t in O.items()}, len(v))
    return O, rs


O, rs = rep()
clf = mk(C).fit(x[use], y[use])
sc, lr = clf[0], clf[1]
w = (lr.coef_[0] / sc.scale_).astype('f')
b = float(lr.intercept_[0] - (sc.mean_ / sc.scale_ * lr.coef_[0]).sum())
m = onnx.load('xlsr7.int8.onnx')
out = f'/encoder/layers.{L + 1}/Add_1_output_0'
del m.graph.output[:]
m.graph.output.append(h.make_tensor_value_info(out, T.FLOAT, None))
onnx.save(m, 't.onnx')
onnx.utils.extract_model('t.onnx', 'cut.onnx', ['input'], [out], check_model=False)
m = onnx.load('cut.onnx')
G = m.graph
G.initializer.extend([nh.from_array(w.reshape(-1, 1), 'zw'), nh.from_array(np.array([b], 'f'), 'zb')])
G.node.extend(
    [
        h.make_node('ReduceMean', [out], ['zm'], axes=[1], keepdims=0),
        h.make_node('MatMul', ['zm', 'zw'], ['zs']),
        h.make_node('Add', ['zs', 'zb'], ['score']),
    ]
)
del G.output[:]
G.output.append(h.make_tensor_value_info('score', T.FLOAT, [1, 1]))
G.input[0].type.tensor_type.shape.dim[1].dim_value = 64000
onnx.save(m, 'zeef.onnx')
data = open('zeef.onnx', 'rb').read()
s = ort.InferenceSession('zeef.onnx')
z = np.random.default_rng(0).standard_normal((1, 64000)).astype('f')
s0 = ort.InferenceSession('multi.onnx')
f = s0.run(None, {'input': z})[L][0].mean(0)
print('export check', s.run(None, {'input': z})[0][0][0], float(f @ w + b))
d = '../../src/checks/voice/'
[os.remove(d + q) for q in os.listdir(d) if q.startswith('model')]
S = 45_000_000
parts = []
for i in range(0, len(data), S):
    n = f'model.{len(parts) + 1}.bin'
    open(d + n, 'wb').write(data[i : i + S])
    parts.append(n)
json.dump(
    {
        'parts': parts,
        'sampleRate': 16000,
        'samples': 64000,
        'minSpeech': 0.5,
        'limits': {'ai': round(float(O[0.98]), 2), 'human': round(float(np.quantile(rs, 0.6)), 2)},
    },
    open(d + 'model.json', 'w'),
    indent=2,
)
print(len(data) / 1e6, 'MB', open(d + 'model.json').read())
