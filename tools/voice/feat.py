import os
import sys

import numpy as np
import onnx
import onnxruntime as ort
from data import *
from onnx import TensorProto, helper

part = int(sys.argv[1])
kind = int(sys.argv[2])
L = [1, 2, 3, 4, 5, 6]
if not os.path.exists('multi.onnx'):
    m = onnx.load('xlsr7.int8.onnx')
    del m.graph.output[:]
    for l in L:
        m.graph.output.append(helper.make_tensor_value_info(f'/encoder/layers.{l}/Add_1_output_0', TensorProto.FLOAT, None))
    onnx.save(m, 'multi.tmp')
    os.rename('multi.tmp', 'multi.onnx')
so = ort.SessionOptions()
so.intra_op_num_threads = 1
s = ort.InferenceSession('multi.onnx', so)
I = [i for i in items() if i[1] == kind]
F = []
Y = []
for i, it in enumerate(I):
    if i % 2 != part:
        continue
    for k in (0, 1) if kind else ((i // 2) % 2,):
        x = clip(it, k)
        if x is None:
            continue
        o = s.run(None, {'input': x[None].astype('f')})
        F.append(np.stack([np.concatenate([a[0].mean(0), a[0].std(0)]) for a in o]).astype('f2'))
        Y.append((it[0], it[1], k, it[2]))
    if i % 200 == part:
        print(i, len(I), flush=True)
np.save(f'F{kind}{part}.npy', np.stack(F))
np.save(f'Y{kind}{part}.npy', np.array(Y, dtype=object), allow_pickle=True)
print('ok')
