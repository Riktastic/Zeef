"""Measures the text check as people use it: the extension itself, in Chromium, with the real model from Hugging Face.

Usage, after "npm run build":  python3 tools/text/in_browser.py <folder with the SlopTotal source> <output.json> [part] [parts]
"score" is the plain score of the first 512 tokens, to compare with compare.py. "answer" is what a visitor would see.
"""

import json
import os
import subprocess
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../test/browser'))
sys.path.insert(0, os.path.dirname(__file__))
SOURCE, OUT = map(os.path.abspath, sys.argv[1:3])
PART, PARTS = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 1)

from common import TEXT, chromium, extension, extension_page  # noqa: E402
from compare import texts  # noqa: E402


def memory():
    """The largest browser process, in MB."""
    lines = subprocess.run(['ps', '-eo', 'rss,args'], capture_output=True, text=True).stdout.splitlines()
    return max([int(line.split()[0]) for line in lines if 'chrom' in line.lower()] or [0]) // 1000


rows = []
with chromium(extension()) as (browser, background):
    page = extension_page(browser, background, 'ui/options.html')
    page.click('#menu [href="#experiments"]')
    start = time.time()
    page.click('#getText')
    done = [TEXT['guessReady'], TEXT['guessFailed']]
    page.wait_for_function('t => t.includes(document.querySelector("#textInfo").textContent)', arg=done, timeout=1200_000)
    print('download:', page.inner_text('#textInfo'), round(time.time() - start), 's', flush=True)
    page.close()
    background.evaluate('openEngine()')
    raw = lambda text: background.evaluate('text => chrome.runtime.sendMessage({ type: "engine-text", pieces: [text] })', text)
    start = time.time()
    first = raw('Hello there, this is a first text to start the model with.')
    info = {'first': first, 'seconds_to_start': time.time() - start, 'memory_mb_start': memory()}
    print(info, flush=True)
    for i, (group, source, ai, text) in enumerate(texts(SOURCE)):
        if i % PARTS != PART:
            continue
        row = {'i': i, 'group': group, 'source': source, 'ai': ai, 'words': len(text.split())}
        if i // PARTS % 4 == 0:
            begin = time.time()
            row['score'] = raw(text).get('scores', [None])[0]
            row['seconds'] = time.time() - begin
        row['answer'] = background.evaluate('text => handlers.guess({ text }).catch(e => ({ answer: String(e) }))', text)['answer']
        rows.append(row)
        if len(rows) % 50 == 1:
            print(len(rows), row, flush=True)
    info['memory_mb_end'] = memory()
    time.sleep(200)  # the thread stops after three quiet minutes
    info['memory_mb_later'] = memory()
with open(OUT, 'w') as f:
    json.dump({**info, 'rows': rows}, f)
