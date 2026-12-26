"""The website with the live demo (Chromium). It runs without the extension: the page brings Zeef's code with it."""

import functools
import http.server
import os
import subprocess
import threading

from common import TEXT, finish, ok, shot, until
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
subprocess.run(['node', os.path.join(ROOT, 'scripts/website.mjs')], check=True, stdout=subprocess.DEVNULL)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(ROOT, 'dist/website')))
threading.Thread(target=server.serve_forever, daemon=True).start()
errs, hosts = [], set()
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None)
    pg.on('request', lambda r: hosts.add(r.url.split('/')[2]))
    pg.goto(f'http://127.0.0.1:{server.server_port}/')
    hidden = lambda: pg.evaluate('[...document.querySelectorAll("[data-zeef]")].map(e => e.dataset.zeefWhy)')
    pg.wait_for_timeout(400)
    ok('the demo starts with everything visible', not hidden() and pg.inner_text('#state') == TEXT['isOff'])
    pg.click('#sieve')
    until(pg, lambda: len(hidden()) == 3)
    pg.wait_for_timeout(300)
    ok('feed: three AI posts, each for another reason', len({h.split(' ')[0] for h in hidden()}) == 3, hidden())
    ok('the popup counts along', pg.inner_text('#status') == TEXT['pageMany'].replace('$1', '3') and pg.locator('.grain').count() == 3)
    shot(pg, 'website')
    pg.click('#post')
    pg.wait_for_timeout(300)
    pg.locator('.post').nth(2).click(position={'x': 60, 'y': 40})
    pg.wait_for_timeout(300)
    pg.keyboard.press('Enter')  # the first answer, "hide this and its copies", already has the focus
    until(pg, lambda: len(hidden()) == 4, 5)
    ok('a visitor can hide a post', len(hidden()) == 4, hidden())
    pg.keyboard.press('Escape')
    pg.click('.tabs [value=search]')
    until(pg, lambda: len(hidden()) == 1)
    ok('search: the AI answer', hidden()[0].startswith(TEXT['whyAnswer']), hidden())
    pg.click('#aiRow')
    until(pg, lambda: not hidden())
    ok('search: somebody who uses this AI sees its answer', pg.is_visible('.answer p'))
    pg.click('.tabs [value=videos]')
    until(pg, lambda: len(hidden()) == 2)
    ok('videos: two of four', len(hidden()) == 2, hidden())
    pg.check('.choices [value=hide]')
    pg.wait_for_timeout(500)
    ok('another look works at once', pg.locator('.post:visible').count() == 2)
    for width in (360, 768, 1280):
        pg.set_viewport_size({'width': width, 'height': 800})
        pg.wait_for_timeout(150)
        wide = pg.evaluate('document.documentElement.scrollWidth')
        ok(f'fits a screen of {width} pixels', wide <= width, wide)
    ok('no errors, and nothing is loaded from elsewhere', not errs and len(hosts) == 1, (errs, hosts))
    b.close()
finish()
