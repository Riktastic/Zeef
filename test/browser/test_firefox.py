"""End-to-end test in a real Firefox. Run after "npm run build": python3 test/browser/test_firefox.py
Needs: pip install selenium. Set FIREFOX and GECKODRIVER when they are not in their usual place."""

import base64
import http.server
import json
import os
import sys
import tempfile
import threading
import time
import zipfile
from urllib.parse import quote

from selenium import webdriver

sys.path.insert(0, os.path.dirname(__file__))
from pages import ID, WATCH, P

UUID = '6a5f9a53-1111-4222-8333-444455556666'
fails = 0


def ok(name, cond, extra=''):
    global fails
    fails += not cond
    print('PASS' if cond else 'FAIL', name, extra if not cond else '', flush=True)


class H(http.server.BaseHTTPRequestHandler):  # a tiny proxy that serves the test pages for every address
    def do_GET(self):
        u = self.path.split('://')[-1].split('?')[0]
        clip = os.environ.get('CLIP_' + u.rsplit('/', 1)[-1].split('.')[0].upper())
        if clip:
            body, t = open(clip, 'rb').read(), 'video/webm'
        else:
            body, t = ('<!doctype html><body>' + (WATCH if '/watch' in u else P.get(u, ''))).encode(), 'text/html; charset=utf-8'
        self.send_response(200)
        self.send_header('Content-Type', t)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()


def start(phone=False):
    o = webdriver.FirefoxOptions()
    o.add_argument('-headless')
    if os.environ.get('FIREFOX'):
        o.binary_location = os.environ['FIREFOX']
    for k, v in {
        'network.proxy.type': 1,
        'network.proxy.http': '127.0.0.1',
        'network.proxy.http_port': srv.server_port,
        'network.stricttransportsecurity.preloadlist': False,
        'dom.security.https_first': False,
        'dom.security.https_first_schemeless': False,
        'media.autoplay.default': 0,
        'media.autoplay.blocking_policy': 0,
        'extensions.webextensions.uuids': json.dumps({'zeef@rik.blue': UUID}),
    }.items():
        o.set_preference(k, v)
    if phone:
        o.set_preference('general.useragent.override', 'Mozilla/5.0 (Android 15; Mobile; rv:150.0) Gecko/150.0 Firefox/150.0')
    d = webdriver.Firefox(options=o, service=webdriver.FirefoxService(os.environ.get('GECKODRIVER'), service_args=['--allow-system-access']))
    x = tempfile.mktemp('.xpi')
    with zipfile.ZipFile(x, 'w') as z:
        for r, _, fs in os.walk('dist/firefox'):
            for f in fs:
                z.write(os.path.join(r, f), os.path.relpath(os.path.join(r, f), 'dist/firefox'))
    d.install_addon(x, temporary=True)
    time.sleep(1.5)
    # Installing opens the welcome page in front. Firefox slows down timers in background tabs, so close it.
    me = d.current_window_handle
    others = [h for h in d.window_handles if h != me]
    for h in others:
        d.switch_to.window(h)
        d.close()
    d.switch_to.window(me)
    d.welcome = len(others)
    d.set_script_timeout(30)
    return d


def store(d, o):
    d.get(f'moz-extension://{UUID}/ui/options.html')
    time.sleep(0.4)
    return d.execute_async_script(
        'const cb=arguments[1];browser.storage.local.set(arguments[0]).then(()=>browser.storage.local.get()).then(r=>cb(JSON.stringify(r)))', o
    )


if __name__ == '__main__':
    d = start()
    ok('welcome page after installing', d.welcome == 1, d.welcome)
    # The text check, with the tiny stand-in for its model. The files go straight into the place where downloads are kept.
    d.get(f'moz-extension://{UUID}/ui/options.html')
    time.sleep(0.5)
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../fixtures')
    files = [base64.b64encode(open(f'{here}/{name}', 'rb').read()).decode() for name in ('tiny-tokenizer.json', 'tiny-model.onnx')]
    answers = d.execute_async_script(
        """const [files, done] = arguments, bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
        (async () => {
          const store = await caches.open('zeef-text-model'), code = await (await fetch('/checks/text/model.js')).text();
          const source = 'https://huggingface.co/sloptotal/multilingual-fast-ai-detector-small/resolve/' + code.match(/VERSION = '(\\w+)'/)[1] + '/';
          await store.put(source + 'tokenizer.json', new Response(bytes(files[0])));
          await store.put(source + 'onnx/model.onnx', new Response(bytes(files[1])));
          const text = 'the cat and the dog walk to the shop with a bag for you '.repeat(8), out = [await Zeef.textModel.ready()];
          for (const t of [text, text + 'robotword '.repeat(9)]) out.push((await browser.runtime.sendMessage({ type: 'guess', text: t }))?.answer);
          await Zeef.textModel.remove();
          return out;
        })().then(done, e => done(String(e)))""",
        files,
    )
    ok('text check: tells AI and human text apart', answers == [True, 'unsure', 'ai'], answers)
    store(d, {'blocked': ['@SlopFarm', ID, '@Mine']})
    hidden = lambda: d.execute_script('return [...document.querySelectorAll("[data-zeef]")].map(e=>e.getAttribute("data-zeef-why"))')
    st = lambda s: d.execute_script('return document.querySelector(arguments[0])?.closest("[data-zeef]")?.getAttribute("data-zeef-why")||""', s)

    def go(u):
        d.get('http://' + u)
        time.sleep(1)

    go('www.youtube.com/')
    ok('YouTube', len(hidden()) == 3, hidden())
    go('m.youtube.com/')
    ok('mobile YouTube', len(hidden()) == 1, hidden())
    go('www.facebook.com/')
    ok('Facebook', st('#a') and not st('#b'))
    go('www.instagram.com/')
    ok('Instagram', st('#a') and not st('#b') and st('#c'))
    go('x.com/')
    ok('X', st('#a') and not st('#b'))
    go('www.reddit.com/')
    ok('Reddit', st('#a') and not st('#b'))
    go('www.linkedin.com/feed/')
    ok('LinkedIn', st('#a') and not st('#b'))
    go('www.google.com/search?q=x')
    ok('Google', st('#aio p') and not st('#r1') and not st('#r2 h3'))
    # The offline pattern check. The picture is inside the address, because a test can't give permission to download one.
    with open(os.path.join(os.path.dirname(__file__), '../fixtures/google-pattern.png'), 'rb') as f:
        picture = 'data:image/png;base64,' + base64.b64encode(f.read()).decode()
    d.get(f'moz-extension://{UUID}/ui/synthid.html#' + quote(picture, safe=''))
    for _ in range(60):
        time.sleep(1)
        if d.execute_script('return document.querySelector("#progress").hidden'):
            break
    ok(
        'SynthID: finds the pattern on this computer',
        'Google' in d.execute_script('return document.querySelector("#answer").textContent'),
        d.execute_script('return document.querySelector("main").innerText'),
    )
    found = d.execute_async_script(
        "const [picture, done] = arguments; browser.runtime.getBackgroundPage().then(w => w.Zeef.findPattern(picture)).then(r => done(r?.maker), e => done(String(e)))",
        picture,
    )
    ok('patterns in a feed: the quick search works in the background', found == 'Google', found)
    d.quit()
    d = start(phone=True)
    d.set_window_size(500, 800)
    d.get(f'moz-extension://{UUID}/ui/popup.html')
    time.sleep(0.6)
    ok(
        'phone: popup works',
        d.execute_script('return document.body.classList.contains("phone") && document.querySelector("#sieve").getAttribute("aria-checked")=="true"'),
    )
    d.save_screenshot('test/browser/screenshots/phone.png')
    d.get(f'moz-extension://{UUID}/ui/options.html')
    time.sleep(0.6)
    d.save_screenshot('test/browser/screenshots/phone2.png')
    ok('phone: voice check starts off', not d.execute_script('return document.querySelector("[data-key=voice]").checked'))
    d.quit()
    sys.exit(bool(fails))
