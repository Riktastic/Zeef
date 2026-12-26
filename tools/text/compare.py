"""Compares detectors of AI text on the same texts. See docs/text.md for the results.

The texts come from the SlopTotal project (public, each with its source and licence). Nothing of them is kept here.
Usage: python3 tools/text/compare.py <folder with the SlopTotal source> <detector> <output.json>
"""

import glob
import json
import os
import random
import sys
import time

import numpy as np

PER_FILE = 45  # texts from every source, so that no source counts more than another


def texts(source):
    """(group, source, is it AI?, text). English from many sources, and Dutch."""
    random.seed(1)
    out = []
    for file in sorted(glob.glob(f'{source}/tests/eval/slopbench/corpus/*.jsonl')):
        name = os.path.basename(file)[:-6]
        rows = [json.loads(line) for line in open(file, encoding='utf8')]
        for row in random.sample(rows, min(PER_FILE, len(rows))):
            out.append(('hard' if name.startswith('hard') else 'en', name, row['label'] == 'ai', row['text']))
    for file in sorted(glob.glob(f'{source}/tests/eval/multilingual/corpus/*-nl.json')):
        name = os.path.basename(file)[:-5]
        for row in json.load(open(file, encoding='utf8')):
            out.append(('nl', name, row['label'] == 'ai', row['text']))
    return out


def desklib():
    import torch
    from transformers import AutoConfig, AutoModel, AutoTokenizer, PreTrainedModel

    name = 'desklib/ai-text-detector-v1.01'

    class Model(PreTrainedModel):  # as in the model's own description
        config_class = AutoConfig

        def __init__(self, config):
            super().__init__(config)
            self.model = AutoModel.from_config(config)
            self.classifier = torch.nn.Linear(config.hidden_size, 1)
            self.post_init()

        def forward(self, input_ids, attention_mask=None, **_):
            hidden = self.model(input_ids=input_ids, attention_mask=attention_mask).last_hidden_state
            mask = attention_mask.unsqueeze(-1).to(hidden.dtype)
            return self.classifier((hidden * mask).sum(1) / mask.sum(1).clamp(min=1e-9))

    tokens = AutoTokenizer.from_pretrained(name)
    model = Model.from_pretrained(name, config=AutoConfig.from_pretrained(name), torch_dtype=torch.float32).eval()

    def score(text):
        x = tokens(text, return_tensors='pt', truncation=True, max_length=512)
        with torch.no_grad():
            return model(input_ids=x['input_ids'], attention_mask=x['attention_mask']).item()

    return score


def fakespot():
    import torch
    from transformers import AutoModelForSequenceClassification, AutoTokenizer

    name = 'fakespot-ai/roberta-base-ai-text-detection-v1'
    tokens = AutoTokenizer.from_pretrained(name)
    model = AutoModelForSequenceClassification.from_pretrained(name).eval()
    print('labels', model.config.id2label)
    ai = next(i for i, label in model.config.id2label.items() if 'ai' in label.lower())

    def score(text):
        x = tokens(' '.join(text.split()), return_tensors='pt', truncation=True, max_length=512)
        with torch.no_grad():
            out = model(**x).logits[0]
        return (out[ai] - out[1 - ai]).item()

    return score


def sloptotal():
    import re
    import unicodedata

    import onnxruntime as ort
    from huggingface_hub import snapshot_download
    from tokenizers import Tokenizer

    folder = snapshot_download('sloptotal/multilingual-fast-ai-detector-small', allow_patterns=['*.json', 'onnx/*'])
    print({f: round(os.path.getsize(f) / 1e6) for f in glob.glob(folder + '/**/*', recursive=True) if os.path.isfile(f)})
    print(open(folder + '/calibration.json').read())
    tokens = Tokenizer.from_file(folder + '/tokenizer.json')
    tokens.no_truncation()
    session = ort.InferenceSession(folder + '/onnx/model.onnx')
    names = {i.name for i in session.get_inputs()}

    def score(text):
        text = re.sub('[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\u00ad]', '', unicodedata.normalize('NFKC', text))
        x = tokens.encode(text)
        feed = {'input_ids': np.array([x.ids[:512]], np.int64), 'attention_mask': np.array([x.attention_mask[:512]], np.int64)}
        return float(np.ravel(session.run(None, {k: v for k, v in feed.items() if k in names})[0])[0])

    return score


if __name__ == '__main__':
    SOURCE, DETECTOR, OUT = sys.argv[1:4]
    score = {'desklib': desklib, 'fakespot': fakespot, 'sloptotal': sloptotal}[DETECTOR]()
    rows, start = [], time.time()
    for i, (group, source, ai, text) in enumerate(texts(SOURCE)):
        rows.append({'group': group, 'source': source, 'ai': ai, 'words': len(text.split()), 'score': round(score(text), 4)})
        if i % 200 == 0:
            print(i, round(time.time() - start), 's', flush=True)
    json.dump({'detector': DETECTOR, 'seconds_per_text': (time.time() - start) / len(rows), 'rows': rows}, open(OUT, 'w'))
    print('done', len(rows))
