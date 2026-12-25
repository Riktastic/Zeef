import glob
import warnings

import numpy as np

warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

fs = sorted(glob.glob('F*.npy'))
F = np.concatenate([np.load(f) for f in fs]).astype('f')
Y = np.concatenate([np.load(f.replace('F', 'Y', 1), allow_pickle=True) for f in fs])
dom, y, k, path = Y[:, 0], Y[:, 1].astype(int), Y[:, 2].astype(int), Y[:, 3]
import collections

print(F.shape, dict(collections.Counter(dom)))
import zlib

half = np.array([zlib.crc32(p.encode()) % 10 for p in path])
fold = half < 7  # 70% of files for training


def eer(s, y):
    t = np.sort(s)
    fpr = np.array([(s[y == 0] >= x).mean() for x in t])
    fnr = np.array([(s[y == 1] < x).mean() for x in t])
    i = np.argmin(abs(fpr - fnr))
    return (fpr[i] + fnr[i]) / 2


def mk(C):
    return make_pipeline(StandardScaler(), LogisticRegression(C=C, max_iter=2000, class_weight='balanced'))


def X(l, std):
    return F[:, l, : 2048 if std else 1024]


fakes = [d for d in np.unique(dom[y == 1])]
reals = [d for d in np.unique(dom[y == 0])]
if __name__ == '__main__':
    print('layer std C | mean EER over unseen engines | worst engine | mean FPR on unseen real domains (thr = 1% FPR on held-out known)')
    for l in range(6):
        for std, C in ((0, 1e-3), (0, 1e-2), (1, 1e-3)):
            x = X(l, std)
            E = {}
            for e in fakes:
                if (dom == e).sum() < 20:
                    continue
                tr = fold & (dom != e)
                if e in ('vits_vctk', 'libritts', 'ryan', 'alan', 'nathalie', 'css10'):
                    tr &= ~np.isin(dom, ['vits_vctk', 'libritts', 'ryan', 'alan', 'nathalie', 'css10'])  # same technique: leave all VITS out
                m = mk(C).fit(x[tr], y[tr])
                te = (~fold & (y == 0)) | (dom == e)
                E[e] = eer(m.decision_function(x[te]), y[te])
            R = {}
            for r in reals:
                tr = fold & (dom != r)
                m = mk(C).fit(x[tr], y[tr])
                s = m.decision_function(x)
                thr = np.quantile(s[~fold & (y == 0) & (dom != r)], 0.99)
                R[r] = (s[dom == r] >= thr).mean()
            w = max(E, key=E.get)
            print(
                l + 2,
                std,
                C,
                '| %.1f%% | %s %.1f%% | %.1f%%' % (100 * np.mean(list(E.values())), w, 100 * E[w], 100 * np.mean(list(R.values()))),
                {a: round(100 * b, 1) for a, b in {**E, **R}.items()},
                flush=True,
            )
