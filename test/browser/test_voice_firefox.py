"""The same voice test in Firefox. It needs a sound device (a virtual one is fine), CLIP_AI and CLIP_HUMAN."""

import json
import os
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(__file__))
import pages
import test_firefox as F


def loud():  # does the visitor still hear the video?
    if not os.environ.get('MONITOR'):
        return None
    import array

    p = subprocess.Popen(['parec', '-d', os.environ['MONITOR'], '--rate=16000', '--channels=1', '--format=s16le'], stdout=subprocess.PIPE)
    time.sleep(2)
    p.kill()
    b = p.stdout.read()
    a = array.array('h', b[: len(b) // 2 * 2])
    return max(map(abs, a), default=0)


fails = 0
d = F.start()
F.store(d, {'community': False})
ext = d.current_window_handle
for v in ('ai1', 'human1'):
    F.WATCH = pages.WATCH.replace('clip.webm', ('ai' if v[0] == 'a' else 'human') + '.webm').replace('@Narrator', '@N' + v)
    d.switch_to.new_window('tab')
    d.get('http://www.youtube.com/watch?v=' + v)
    d.execute_script('document.querySelector("video").play()')
    t = time.time()
    time.sleep(6)
    vol = loud()
    tab = d.current_window_handle
    seen = None
    while time.time() - t < 90 and seen is None:
        time.sleep(2)
        note = d.execute_script('return document.querySelector("#zeef-note")?.innerText||""')
        d.switch_to.window(ext)
        h = d.execute_async_script('const cb=arguments[0];browser.storage.local.get("heard").then(r=>cb(JSON.stringify(r.heard||{})))')
        d.switch_to.window(tab)
        for x in json.loads(h).values():
            if v in x['ai']:
                seen = 'ai'
            if v in x['human']:
                seen = 'human'
    note = d.execute_script('return document.querySelector("#zeef-note")?.innerText||""')
    paused = d.execute_script('return document.querySelector("video").paused')
    ok = seen == v[:-1] and paused == (seen == 'ai') and bool(note) == paused and vol != 0
    fails += not ok
    print('PASS' if ok else 'FAIL', v, seen, f'{time.time() - t:.0f}s', 'paused' if paused else 'playing', 'volume while listening:', vol, flush=True)
d.quit()
sys.exit(bool(fails))
