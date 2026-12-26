"""What happens when things go wrong? Breaks Zeef on purpose (Chromium).
Every case here is also described in docs/failures.md."""

import http.server
import os
import re
import threading
import time

from common import FIXTURES, TEXT, chromium, extension, extension_page, finish, ok

POST = lambda i, t: f'<article id={i} data-testid=tweet><p>{t}</p></article>'
FEED = '<!doctype html><body>' + POST('a', 'A nice picture #aiart') + POST('b', 'Hello from me') + POST('c', 'More #aiart')


class Slow(http.server.BaseHTTPRequestHandler):  # a server that accepts a connection and then never answers
    def do_GET(self):
        if 'hang' in self.path:
            time.sleep(60)
            return
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'this is not a picture')

    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Slow)
srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_port}/'
hidden = lambda pg: pg.evaluate('[...document.querySelectorAll("[data-zeef]")].map(e=>e.id)')
net = {'up': False}


def serve(r):
    u = r.request.url
    if 'AI-Blocklist' in u and net['up']:
        return r.fulfill(body='www.ebay.com##.madeup\n')
    if 'githubusercontent' in u:
        artists = u.endswith('.csv')
        return r.fulfill(body=''.join(f'x,{i:022}\n' if artists else f'@f{i}\n' for i in range(600 if artists else 200))) if net['up'] else r.abort()
    if '127.0.0.1' in u:
        return r.continue_()
    r.fulfill(body=FEED, content_type='text/html; charset=utf-8')


def damage(d):
    os.remove(d + '/checks/voice/model/model.2.bin')
    os.remove(d + '/checks/marks/worker.js')
    os.remove(d + '/vendor/pattern-detector/patterns.bin')


errs = []
with chromium(extension(all_sites=True), serve, ['--no-proxy-server']) as (c, sw):
    # 1. no internet at the first start, later there is
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('https://x.com/')
    pg.wait_for_timeout(1500)
    ok('offline: posts are still hidden', hidden(pg) == ['a', 'c'], hidden(pg))
    al = sw.evaluate('chrome.alarms.getAll()')
    ok('offline: tries again within the hour', any(a['name'] == 'retry' and a['scheduledTime'] / 1000 - time.time() < 3600 for a in al), al)
    o = c.new_page()
    o.on('pageerror', lambda e: errs.append(str(e)))
    o.goto('chrome-extension://' + sw.url.split('/')[2] + '/ui/options.html')
    o.wait_for_timeout(400)
    o.click('#menu [href="#updates"]')
    ok('offline: the settings say so', o.inner_text('#listInfo') == TEXT['neverUpdated'] + ' ' + TEXT['updateLate'], o.inner_text('#listInfo'))
    net['up'] = True
    r = sw.evaluate('refresh()')
    o.wait_for_timeout(300)
    ok('back online: the list arrives and the warning goes', r['ok'] and TEXT['updateLate'] not in o.inner_text('#listInfo'), r)
    ok('and the extra attempts stop', not any(a['name'] == 'retry' for a in sw.evaluate('chrome.alarms.getAll()')))
    # 2. a strange answer must not replace a good list
    net['up'] = False
    sw.evaluate('refresh()')
    ok('a failed update keeps the old list', sw.evaluate('chrome.storage.local.get("listInfo")')['listInfo']['channels'] == 200)
    # 3. damaged settings
    sw.evaluate(
        'chrome.storage.local.set({blocked:"oops",accounts:{a:1},extraHashtags:[5,null],knownTexts:["x"],knownImages:7,heard:[],mode:"purple",sitesOff:null,enabled:"yes"})'
    )
    pg.goto('https://x.com/')
    pg.wait_for_timeout(1000)
    ok('damaged settings: the page still works', hidden(pg) == ['a', 'c'] and pg.get_attribute('#a', 'data-zeef') == 'bar', hidden(pg))
    ok(
        'damaged settings: hiding a channel still works',
        sw.evaluate('handlers.block({key:"@new"})') is True and sw.evaluate('handlers.check({keys:["@new"]})') == {'@new': 'whyMine'},
    )
    o.reload()
    o.wait_for_timeout(500)
    ok('damaged settings: the settings page opens', o.locator('#looks input').count() == 4 and o.locator('[data-list=blocked] li').count() == 1)
    # 4. storage is full or refuses
    o.evaluate('()=>{chrome.storage.local.set=()=>Promise.reject(new Error("full"))}')
    o.click('#menu [href="#look"]')
    o.check('input[value=blur]')
    o.wait_for_timeout(300)
    ok(
        'saving fails: a clear message',
        o.locator('#trouble').count() == 1 and o.is_visible('#trouble') and o.inner_text('#trouble') == TEXT['notSaved'],
    )
    # 5. one post that breaks the check
    sw.evaluate('chrome.storage.local.clear()')
    long = 'A long text that somebody marked as AI before, so that Zeef has a reason to compare the full text of every post on this page.'
    sw.evaluate('t=>chrome.storage.local.set({knownTexts:[Zeef.textPrint(t)]})', long)
    warn = []
    pg.on('console', lambda m: warn.append(m.text))
    pg.goto('https://x.com/')
    pg.wait_for_timeout(600)
    pg.evaluate(
        """t=>{const f=document.createElement('article');f.id='odd';f.setAttribute('data-testid','tweet');f.innerHTML='<div role="link"><form><input name="closest"><input name="matches"><input name="querySelector"><input name="contains"><input name="parentElement"><input name="textContent">#aiart '+t.toUpperCase()+'</form></div>';document.body.prepend(f);
      const n=document.createElement('article');n.id='d';n.setAttribute('data-testid','tweet');n.textContent='#aiart again';document.body.append(n)}""",
        long,
    )
    pg.wait_for_timeout(600)
    ok(
        'one post breaks the check: the others are still checked',
        any('could not be checked' in w for w in warn) and 'd' in hidden(pg) and 'odd' not in hidden(pg),
        (warn, hidden(pg)),
    )
    # 6. pictures
    t = time.time()
    r = sw.evaluate('u=>Promise.race([look(u),new Promise(r=>setTimeout(()=>r("stuck"),25000))])', BASE + 'hang.png')
    ok(f'a picture that never arrives is given up ({time.time() - t:.0f} s)', r is None, r)
    r = sw.evaluate('u=>look(u)', BASE + 'broken.png')
    ok('a file that is not a picture is "could not open", not "no signs"', r is None, r)
    # 7. Zeef is updated or removed while a page is open
    errs.clear()
    sw.evaluate('setTimeout(()=>chrome.runtime.reload(),50)')
    pg.wait_for_timeout(1500)
    pg.evaluate(
        "()=>{const n=document.createElement('article');n.id='e';n.setAttribute('data-testid','tweet');n.textContent='#aiart';document.body.append(n)}"
    )
    pg.wait_for_timeout(2500)
    ok('Zeef updated: open pages keep working without errors', not errs, errs[:3])
    pg.click('#a', position={'x': 20, 'y': 20})
    pg.wait_for_timeout(200)
    ok('and a hidden post can still be opened', 'a' not in hidden(pg))
# 8. missing parts
with chromium(extension(damage, all_sites=True), serve, ['--no-proxy-server']) as (c, sw):
    pg = c.new_page()
    pg.goto('https://x.com/')
    pg.wait_for_timeout(1000)
    t = time.time()
    r = sw.evaluate('u=>look(u)', BASE + 'x.png')
    ok(f'picture check cannot start: reported at once ({time.time() - t:.0f} s)', r is None and time.time() - t < 8, r)
    r = sw.evaluate('handlers.hear({audio:Zeef.packAudio(new Float32Array(64000))})')
    ok('voice model is damaged: an error, no verdict', bool(r and r.get('error')), r)
    c.route(re.compile('picture.png'), lambda r: r.fulfill(path=f'{FIXTURES}/clean.png', content_type='image/png'))
    guide = extension_page(c, sw, 'ui/synthid.html#https%3A%2F%2Fa.example%2Fpicture.png')
    guide.wait_for_selector('#progress', state='hidden', timeout=20000)
    ok(
        'pattern check is damaged: says so, and Google can still be asked',
        guide.inner_text('#answer') == TEXT['synError'] and guide.is_enabled('#save'),
        guide.inner_text('main'),
    )
finish()
