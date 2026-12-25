"""Plays an AI clip and a human clip on a copy of YouTube's video page and waits for the verdict (Chromium).
Needs CLIP_AI and CLIP_HUMAN: two webm videos."""

import os
import time

from common import chromium, extension, finish, ok, shot
from pages import LIST, WATCH


def serve(r):
    u = r.request.url
    if 'clip.webm' in u:
        return r.fulfill(path=os.environ['CLIP_AI' if 'kind=ai' in u else 'CLIP_HUMAN'], content_type='video/webm')
    if u.endswith('.txt'):
        return r.fulfill(body=LIST)
    r.fulfill(
        body='<!doctype html><body>'
        + WATCH.replace('clip.webm', 'clip.webm?kind=' + ('ai' if 'v=ai' in u else 'human')).replace('@Narrator', '@N' + u[-3:]),
        content_type='text/html',
    )


with chromium(extension(), serve, ['--autoplay-policy=no-user-gesture-required']) as (c, sw):
    for v in ('ai1', 'human1', 'ai2'):
        pg = c.new_page()
        pg.goto(f'https://www.youtube.com/watch?v={v}')
        pg.bring_to_front()
        pg.evaluate('document.querySelector("video").play()')
        t = time.time()
        note = heard = ''
        while time.time() - t < 75:
            pg.wait_for_timeout(1000)
            h = sw.evaluate('chrome.storage.local.get("heard")').get('heard', {})
            if any(v in x['ai'] + x['human'] for x in h.values()):
                break
        pg.wait_for_timeout(300)
        isai = any(v in x['ai'] for x in h.values())
        note = pg.evaluate('document.querySelector("#zeef-note")?.innerText||""')
        paused = pg.evaluate('document.querySelector("video").paused')
        good = isai == v.startswith('ai') and bool(note) == isai and paused == isai and any(v in x['ai'] + x['human'] for x in h.values())
        ok(f'{v}: heard as {"ai" if isai else "human"} after {time.time() - t:.0f} seconds', good, (h, note, paused))
        if isai and v == 'ai1':
            shot(pg, 'voice')
        pg.close()
finish()
