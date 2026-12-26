"""AI marks in pictures and videos, your own database, and the experimental SynthID guide (Chromium)."""

import http.server
import json
import os
import re
import ssl
import subprocess
import tempfile
import threading

from common import FIXTURES, TEXT, chromium, extension, extension_page, finish, ok, shot, until

FEED = ''.join(
    f'<article id={n} data-testid=tweet><p>{n}</p><img src="https://pbs.twimg.com/{f}" width=300></article>'
    for n, f in (('sdxl', 'hidden-mark.png'), ('star', 'star.jpg'), ('clean', 'clean.png'), ('cat', 'original.jpg'), ('copy', 'copy.jpg'))
)
LONG = 'Tien jaar geleden begon ik met niets. Vandaag leid ik een team van veertig mensen. Dit is wat ik heb geleerd over groei, fouten maken en doorzetten als niemand in je gelooft.'
FEED += ''.join(
    f'<article id={n} data-testid=tweet><p>{t}</p></article>'
    for n, t in (
        ('text1', LONG),
        ('text2', LONG.upper() + ' !!'),
        ('text3', LONG.replace('veertig', 'twintig')),
        (
            'text4',
            'Vandaag leid ik mijn hond uit in het park. Tien jaar geleden was hier nog niets, nu spelen er elke middag wel veertig kinderen uit de buurt.',
        ),
    )
)
LINES = LONG.replace('. ', '.|').replace(', ', ',|').split('|')
FEED += (
    '<article id=text5 data-testid=tweet><div data-testid=User-Name><a href="/jan">Jan</a></div><div><div>'
    + ''.join(f'<div><span>{l}</span></div>' for l in LINES)
    + '</div></div><div><button>99 likes</button></div></article>'
)
FEED += ''.join(
    f'<article id={n} data-testid=tweet><video muted loop autoplay width=300 src="/{f}.webm"></video></article>'
    for n, f in (('starvid', 'star'), ('cleanvid', 'clean'))
)
PATTERNS = ''.join(
    f'<article id={n} data-testid=tweet style="height:300px"><img src="https://pbs.twimg.com/{f}" height=250></article>'
    for n, f in (('google', 'google-pattern.png'), ('openai', 'openai-pattern.png'), ('photo', 'original.jpg'))
)
VIDEOS = ''.join(
    f'<ytd-rich-item-renderer id={n} style="display:block;height:200px"><a href="{link}">{n}</a><a href="/@{n}">x</a></ytd-rich-item-renderer>'
    for n, link in (
        ('vgoogle', '/watch?v=googlevideo'),
        ('vopenai', '/shorts/openaivideo'),
        ('vsmall', '/watch?v=smallervide'),
        ('vphoto', '/watch?v=photovideo1'),
    )
)
# The large size of the third video doesn't exist, so Zeef has to take the next one.
THUMBS = {
    '/vi/googlevideo/maxresdefault.jpg': 'google-pattern.png',
    '/vi/openaivideo/oardefault.jpg': 'openai-pattern.png',
    '/vi/smallervide/hq720.jpg': 'google-pattern.png',
    '/vi/photovideo1/maxresdefault.jpg': 'clean.png',
}
HOSTS = set()


class H(http.server.BaseHTTPRequestHandler):  # answers for every address, also inside the extension
    def do_GET(self):
        HOSTS.add(self.headers.get('Host', ''))
        if self.path.startswith('/vi/') and self.path not in THUMBS:
            return self.send_error(404)
        f = os.path.join(FIXTURES, THUMBS.get(self.path, self.path.split('/')[-1]))
        hit = re.search(r'\.(png|jpg|webm)$', f) and os.path.exists(f)
        b = open(f, 'rb').read() if hit else ('<!doctype html><body>' + {'/patterns': PATTERNS, '/thumbs': VIDEOS}.get(self.path, FEED)).encode()
        self.send_response(200)
        self.send_header('Content-Type', {'png': 'image/png', 'jpg': 'image/jpeg', 'webm': 'video/webm'}[f[-4:].strip('.')] if hit else 'text/html')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def log_message(self, *a):
        pass


T = tempfile.mkdtemp()
subprocess.run(
    ['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=test', '-keyout', T + '/k', '-out', T + '/c'],
    check=True,
    capture_output=True,
)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
x = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
x.load_cert_chain(T + '/c', T + '/k')
srv.socket = x.wrap_socket(srv.socket, server_side=True)
threading.Thread(target=srv.serve_forever, daemon=True).start()


with chromium(
    extension(all_sites=True),
    args=[
        '--autoplay-policy=no-user-gesture-required',
        '--ignore-certificate-errors',
        '--no-proxy-server',
        f'--host-resolver-rules=MAP * 127.0.0.1:{srv.server_port}',
    ],
) as (c, sw):
    pg = c.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    why = lambda: {x[0]: x[1] for x in pg.evaluate('[...document.querySelectorAll("article")].map(e=>[e.id,e.getAttribute("data-zeef-why")])')}
    pg.goto('https://x.com/')
    pg.wait_for_timeout(1500)
    ok('switched off by default', not any(why().values()), why())
    sw.evaluate('chrome.storage.local.set({images:true})')
    pg.bring_to_front()
    pg.wait_for_timeout(9500)
    w = why()
    ok('feed: hidden watermark and star found', w['sdxl'] and w['star'])
    ok('feed: star in video found', w['starvid'])
    ok('feed: the rest stays', not (w['clean'] or w['cat'] or w['cleanvid']))
    tid = sw.evaluate('chrome.tabs.query({url:"https://x.com/*"}).then(t=>t[0].id)')
    sw.evaluate('chrome.permissions.request=()=>Promise.resolve(true)')
    for f, t in (('hidden-mark.png', 'Stable Diffusion XL'), ('star.jpg', 'Google'), ('clean.png', TEXT['picNone'])):
        sw.evaluate('([u,i])=>checkImage(u,i)', ['https://a.example/' + f, tid])
        a = pg.evaluate('document.querySelector("#zeef-image")?.innerText')
        ok('right-click: ' + f, t in (a or ''), a)
    # your own database
    ok('a copy is not hidden before you mark it', not why()['copy'] and not why()['cat'])
    sw.evaluate('([u,i])=>checkImage(u,i,true)', ['https://pbs.twimg.com/original.jpg', tid])
    a = pg.evaluate('document.querySelector("#zeef-image")?.innerText')
    ok('remember a picture', (a or '').startswith(TEXT['picAdded']), a)
    pg.wait_for_timeout(3500)
    w = why()
    ok(
        'the picture and its smaller, compressed copy are hidden',
        (w['cat'] or '').startswith(TEXT['whyPictureKnown']) and (w['copy'] or '').startswith(TEXT['whyPictureKnown']) and not w['clean'],
        w,
    )
    t = pg.evaluate('document.querySelector("#text1 p").textContent')
    ok('texts are not hidden before', not w['text1'])
    fp = c.new_page()
    errs2 = []
    fp.on('pageerror', lambda e: errs2.append(str(e)))
    fp.on('dialog', lambda d: d.accept())
    fp.set_viewport_size({'width': 760, 'height': 820})
    fp.goto('chrome-extension://' + sw.url.split('/')[2] + '/ui/options.html#lists')
    fp.wait_for_timeout(500)
    print_ = fp.evaluate('t=>Zeef.textPrint(t)', t)
    sw.evaluate('t=>handlers.remember({text:t,urls:[]})', print_)
    fp.wait_for_timeout(300)
    ok(
        'settings show the database',
        fp.text_content('#knownInfo') == TEXT['knownCount'].replace('$1', '1').replace('$2', '1')
        and fp.locator('#dbRows img').evaluate('i=>i.naturalWidth') > 20,
        fp.text_content('#knownInfo'),
    )
    fp.evaluate("document.querySelector('#exportKnown').closest('details').open = true")
    fp.locator('#knownInfo').scroll_into_view_if_needed()
    shot(fp, 'known')
    pg.bring_to_front()
    pg.wait_for_timeout(600)
    w = why()
    ok('the same text elsewhere is hidden, a different one is not', w['text1'] and w['text2'] and not w['text4'], w)
    ok('also with one word changed', (w['text3'] or '').startswith(TEXT['whyNearText']), w)
    ok('also when every line has its own element', (w['text5'] or '').startswith(TEXT['whyText']), w)
    fp.bring_to_front()
    with fp.expect_download() as dl:
        fp.click('#exportKnown')
    f = tempfile.mktemp('.json')
    dl.value.save_as(f)
    d = json.load(open(f))
    ok('export holds fingerprints only', sorted(d) == ['format', 'images', 'texts'] and len(d['images']) == 1 and len(d['texts']) == 1, d)
    fp.click('#clearKnown')
    fp.wait_for_timeout(400)
    ok('delete all', not fp.is_visible('#clearKnown') and not fp.locator('#dbRows img').count())
    fp.set_input_files('#knownFile', f)
    fp.wait_for_timeout(500)
    ok('import', fp.inner_text('#fileInfo') == TEXT['imported'].replace('$1', '2').replace('$2', '2'), fp.inner_text('#fileInfo'))
    open(f, 'w').write('{"x":1}')
    fp.set_input_files('#knownFile', f)
    fp.wait_for_timeout(300)
    ok('a wrong file is refused', fp.inner_text('#fileInfo') == TEXT['notADatabase'])
    ok('no errors in the settings', not errs2, errs2)
    # experimental: patterns in a feed. A mark, and nothing is hidden
    pg.goto('https://x.com/patterns')
    sw.evaluate('chrome.storage.local.set({synthid:true, synthidFeed:true})')
    until(pg, lambda: pg.query_selector('#google[data-zeef-guess]') and pg.query_selector('#openai[data-zeef-guess]'), 60)
    pg.wait_for_timeout(4000)
    marks = pg.evaluate('Object.fromEntries([...document.querySelectorAll("[data-zeef-guess]")].map(e => [e.id, e.dataset.zeefGuess]))')
    ok('patterns in a feed: marked by themselves', marks == {n.lower(): TEXT['patternMark'].replace('$1', n) for n in ('Google', 'OpenAI')}, marks)
    ok('patterns in a feed: nothing is hidden', not pg.query_selector('#google[data-zeef], #openai[data-zeef]'))
    shot(pg, 'patterns-in-feed')
    sw.evaluate('chrome.storage.local.set({synthidFeed:false})')
    pg.wait_for_timeout(1800)
    ok('patterns in a feed: off again', not pg.query_selector('[data-zeef-guess]'))
    # experimental: the same for thumbnails
    pg.goto('https://www.youtube.com/thumbs')
    sw.evaluate('chrome.storage.local.set({thumbnails:true})')
    until(pg, lambda: len(pg.query_selector_all('[data-zeef-guess]')) >= 3, 60)
    pg.wait_for_timeout(4000)
    marks = pg.evaluate('Object.fromEntries([...document.querySelectorAll("[data-zeef-guess]")].map(e => [e.id, e.dataset.zeefGuess]))')
    says = lambda maker: TEXT['thumbMark'].replace('$1', maker)
    ok('thumbnails: marked, also in the next size', marks == {'vgoogle': says('Google'), 'vopenai': says('OpenAI'), 'vsmall': says('Google')}, marks)
    ok('thumbnails: nothing is hidden', not pg.query_selector('[data-zeef]'))
    shot(pg, 'thumbnails')
    sw.evaluate('chrome.storage.local.set({thumbnails:false})')
    pg.wait_for_timeout(1800)
    ok('thumbnails: off again', not pg.query_selector('[data-zeef-guess]'))
    # experimental: the guide for Google's SynthID website
    with c.expect_page() as opened:
        sw.evaluate('openSynthid("https://a.example/hidden-mark.png")')
    g = opened.value
    g.wait_for_selector('#save:enabled')
    g.wait_for_selector('#progress', state='hidden', timeout=120000)
    ok(
        'SynthID: a picture without a pattern is "not found", not "real"',
        g.inner_text('#answer') == TEXT['synNone'] and g.inner_text('#explain') == TEXT['synNoneText'] and not g.is_visible('#remember'),
        g.inner_text('#answer'),
    )
    ok('SynthID: shows the picture', g.evaluate('document.querySelector("#picture").naturalWidth') == 512)
    with g.expect_download() as dl:
        g.click('#save')
    saved = open(dl.value.path(), 'rb').read()
    ok(
        'SynthID: saves the original file, unchanged',
        saved == open(f'{FIXTURES}/hidden-mark.png', 'rb').read() and dl.value.suggested_filename == 'zeef-check.png',
        dl.value.suggested_filename,
    )
    ok(
        'SynthID: the button leads to Google, and nothing was sent there',
        g.get_attribute('#google', 'href') == 'https://synthid.com/' and not [h for h in HOSTS if 'synthid' in h],
        HOSTS,
    )
    g.click('#no')
    ok('SynthID: "no mark" is not called real', g.inner_text('#result') == TEXT['synNoText'])
    before = len(sw.evaluate('chrome.storage.local.get({knownImages:[]})')['knownImages'])
    g.click('#yes')
    g.wait_for_timeout(1500)
    ok(
        'SynthID: "AI mark" is remembered',
        g.inner_text('#result') == TEXT['picAdded'] and len(sw.evaluate('chrome.storage.local.get("knownImages")')['knownImages']) == before + 1,
        g.inner_text('#result'),
    )
    shot(g, 'synthid', full_page=True)
    for maker in ('Google', 'OpenAI'):
        page = extension_page(c, sw, f'ui/synthid.html#https%3A%2F%2Fa.example%2F{maker.lower()}-pattern.png', errors=errs)
        page.wait_for_selector('#progress', state='hidden', timeout=120000)
        ok(
            f'SynthID: finds the pattern of {maker} on this computer',
            page.inner_text('#answer') == TEXT['synFound'].replace('$1', maker),
            page.inner_text('#answer'),
        )
    ok('SynthID: finding a pattern hides nothing by itself', len(sw.evaluate('chrome.storage.local.get("knownImages")')['knownImages']) == before + 1)
    shot(page, 'synthid-found', full_page=True)
    page.click('#remember')
    page.wait_for_timeout(1500)
    ok('SynthID: the found picture can be remembered', page.inner_text('#remembered') == TEXT['picAdded'], page.inner_text('#remembered'))
    for address in ('not-a-picture.png', '%E0%A4%A'):
        bad = extension_page(c, sw, 'ui/synthid.html#' + ('https%3A%2F%2Fa.example%2F' + address if 'png' in address else address), errors=errs)
        bad.wait_for_timeout(600)
        ok(f'SynthID: {address} gives an explanation', bad.inner_text('#saveText') == TEXT['synFailed'] and not bad.is_visible('#save'))
    # a website for AI pictures, with its pictures at another address
    sw.evaluate('chrome.storage.local.set({everyPage:true})')
    pg.wait_for_timeout(500)
    pg.goto('https://civitai.com/images/1')
    pg.wait_for_timeout(1200)
    said = TEXT['pageGenerator'].replace('$1', 'civitai.com')
    ok('AI picture website: a message when every page is checked', said in pg.evaluate('document.querySelector("#zeef-note")?.innerText || ""'))
    tid = sw.evaluate('chrome.tabs.query({url:"https://civitai.com/*"}).then(t=>t[0].id)')
    sw.evaluate('([u, i]) => checkImage(u, i, false, "https://civitai.com/images/1")', ['https://a.example/clean.png', tid])
    told = pg.evaluate('document.querySelector("#zeef-image")?.innerText')
    ok('AI picture website: a right-click says so', told == TEXT['picMaker'].replace('$1', 'civitai.com'), told)
    site = extension_page(c, sw, 'ui/synthid.html#https%3A%2F%2Fa.example%2Fclean.png&https%3A%2F%2Fcivitai.com%2Fimages%2F1', errors=errs)
    site.wait_for_timeout(800)
    ok(
        'AI picture website: the SynthID page says so too',
        site.inner_text('#answer') == TEXT['synWebsite'] and site.is_visible('#remember'),
        site.inner_text('#answer'),
    )
    popup = c.new_page()
    popup.add_init_script('if (globalThis.chrome?.tabs) chrome.tabs.query = async () => [{ id: 1, url: "https://civitai.com/images/1" }]')
    popup.goto(f"chrome-extension://{sw.url.split('/')[2]}/ui/popup.html")
    popup.wait_for_timeout(500)
    ok('AI picture website: the popup says so', popup.inner_text('#status') == said, popup.inner_text('#status'))
    ok('no script errors', not errs, errs)
finish()
