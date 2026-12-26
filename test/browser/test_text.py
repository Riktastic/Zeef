"""The optional check of written text (Chromium). A tiny stand-in replaces the large model, see fixtures/make.py.
The real model is measured with tools/text/in_browser.py."""

import hashlib
import os
import re

from common import FIXTURES, TEXT, chromium, extension, extension_page, finish, ok, shot

FILES = {'tokenizer.json': 'tiny-tokenizer.json', 'onnx/model.onnx': 'tiny-model.onnx'}
HUMAN = 'the cat and the dog walk to the shop with a bag for you ' * 8
ROBOT = HUMAN + 'robotword ' * 9
FEED = f"""<div id=robot data-id="urn:li:activity:1"><p>{ROBOT}</p></div><div id=human data-id="urn:li:activity:2"><p>{HUMAN}</p></div>
<div id=short data-id="urn:li:activity:3"><p>robotword robotword robotword robotword robotword robotword robotword</p></div>"""
damaged = True


def data(name):
    with open(os.path.join(FIXTURES, name), 'rb') as f:
        return f.read()


def small_model(folder):
    """Makes Zeef expect the tiny files."""
    path = f'{folder}/checks/text/model.js'
    with open(path, encoding='utf8') as f:
        code = f.read()
    for name, file in FILES.items():
        body = data(file)
        code, n = re.subn(
            rf"name: '{name}', size: \d+, sha256: '\w+'", f"name: '{name}', size: {len(body)}, sha256: '{hashlib.sha256(body).hexdigest()}'", code
        )
        assert n == 1, name
    with open(path, 'w', encoding='utf8') as f:
        f.write(code)


def serve(r):
    u = r.request.url
    if 'huggingface.co' not in u:
        return r.fulfill(body='<!doctype html><meta charset=utf-8><body>' + FEED, content_type='text/html')
    body = data(next(file for name, file in FILES.items() if u.endswith(name)))
    if damaged and u.endswith('onnx'):
        body = body[:-1] + bytes([body[-1] ^ 1])
    r.fulfill(body=body, headers={'Access-Control-Allow-Origin': '*'})


errs = []
with chromium(extension(small_model, all_sites=True), serve) as (c, sw):
    page = extension_page(c, sw, 'ui/options.html', errors=errs)
    page.click('#menu [href="#experiments"]')
    page.click('#getText')
    page.wait_for_function('t => document.querySelector("#textInfo").textContent === t', arg=TEXT['guessFailed'])
    ok('a damaged download is refused', sw.evaluate('Zeef.read("aiText")')['aiText'] is False and page.is_visible('#getText'))
    damaged = False
    page.click('#getText')
    page.wait_for_selector('#removeText', state='visible')
    ok(
        'a good download switches the check on',
        sw.evaluate('Zeef.read("aiText")')['aiText'] is True and page.inner_text('#textInfo') == TEXT['guessReady'],
    )
    page.locator('#textInfo').scroll_into_view_if_needed()
    shot(page, 'text-settings')

    guess = lambda text: sw.evaluate('text => handlers.guess({ text })', text)['answer']
    ok('AI text is recognised', guess(ROBOT) == 'ai', guess(ROBOT))
    ok('human text is not', guess(HUMAN) == 'unsure', guess(HUMAN))

    feed = c.new_page()
    feed.on('pageerror', lambda e: errs.append(str(e)))
    feed.goto('https://www.linkedin.com/feed/')
    feed.wait_for_timeout(4000)
    marks = feed.evaluate('[...document.querySelectorAll("[data-zeef-guess]")].map(e => e.id)')
    ok('only the long AI post gets a mark', marks == ['robot'], marks)
    ok('and it stays visible', feed.evaluate('!document.querySelector("[data-zeef]")'))
    feed.evaluate('document.querySelector("#robot p").textContent = document.querySelector("#human p").textContent')
    feed.wait_for_timeout(1500)
    ok('the mark goes when the post changes', not feed.query_selector('[data-zeef-guess]'))
    feed.reload()
    feed.wait_for_timeout(3000)
    shot(feed, 'text-feed')

    # The popup asks about the tab in front. A test opens the popup as a tab, so point it at the feed.
    popup = c.new_page()
    popup.on('pageerror', lambda e: errs.append(str(e)))
    popup.set_viewport_size({'width': 340, 'height': 640})
    popup.add_init_script(
        'const all = chrome.tabs.query.bind(chrome.tabs); chrome.tabs.query = async () => all({ url: "https://www.linkedin.com/*" })'
    )
    popup.goto(f'chrome-extension://{sw.url.split("/")[2]}/ui/popup.html')
    popup.click('#check')
    popup.wait_for_function('t => document.querySelector("#signs").textContent.includes(t)', arg=TEXT['guessYes'])
    ok('the popup gives the guess, without "no signs found"', TEXT['textNone'] not in popup.inner_text('#signs'), popup.inner_text('#signs'))
    shot(popup, 'text-popup')

    page.click('#removeText')
    page.wait_for_selector('#getText', state='visible')
    ok('removing deletes the files', sw.evaluate('caches.keys()') == [] and sw.evaluate('Zeef.read("aiText")')['aiText'] is False)
    feed.wait_for_timeout(1500)
    ok('and the marks', not feed.query_selector('[data-zeef-guess]'))
    ok('no script errors', not errs, errs)
finish()
