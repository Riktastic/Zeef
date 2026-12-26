# engines the model never heard + kinds of recordings it never heard, at the limit used in the extension
import json

from train import *

t = json.load(open('../../src/checks/voice/model.json'))['limits']['ai']
use = dom != 'vocos'
x = X(3, False)
VITS = ['libritts', 'ryan', 'alan', 'nathalie', 'vits_vctk', 'css10']
r = {}
for e in fakes:
    if e == 'vocos':
        continue
    drop = VITS if e in VITS else [e]
    tr = use & ~np.isin(dom, drop)
    s = mk(1e-3).fit(x[tr], y[tr]).decision_function(x[dom == e])
    r[e] = round(100 * (s >= t).mean())
print('limit', t, 'caught when the engine is new to the model:', r)
