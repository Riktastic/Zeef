"""Makes the pictures for the stores from the real extension: npm run build && python3 store/make.py"""

import base64
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../test/browser'))
from common import ROOT, chromium, extension  # noqa: E402

OUT = os.path.join(ROOT, 'store/screenshots')
FRAME = """<!doctype html><meta charset=utf-8><style>@font-face{font-family:H;src:url(/assets/fonts/atkinson.woff2);font-weight:200 800}
body{margin:0;width:1280px;height:800px;overflow:hidden;background:#dbe6f2;color:#14233a;font:24px/1.45 H,sans-serif;display:grid;grid-template-columns:460px 1fr;align-items:center}
div{padding-left:72px}h1{margin:0 0 16px;font-size:52px;line-height:1.1}p{margin:0;color:#3b4b63}iframe{border:0;border-radius:14px;justify-self:center;background:#e9eff6}</style>"""
FEED = """<!doctype html><meta charset=utf-8><style>body{margin:0;padding:24px;background:#f4f6f8;font:16px/1.5 system-ui}article{background:#fff;border-radius:12px;padding:16px;margin-bottom:14px;box-shadow:0 0 0 1px #dde3ea}
b{display:block}i{display:block;height:90px;border-radius:8px;margin-top:10px;background:linear-gradient(120deg,#9cc5a1,#dce9c9)}</style>"""
POSTS = {
    'en': [
        ('Marieke', 'The first tulips are out in our street.'),
        ('Sky Dreams', 'This castle floats above the clouds #aiart'),
        ('Tom', 'Who wants to help in the community garden on Saturday?'),
    ],
    'nl': [
        ('Marieke', 'De eerste tulpen in onze straat bloeien.'),
        ('Sky Dreams', 'Dit kasteel zweeft boven de wolken #aiart'),
        ('Tom', 'Wie helpt zaterdag mee in de buurttuin?'),
    ],
}
TITLES = {
    'en': [
        ('More people, less AI', 'Zeef folds up posts that are made with AI. One click brings them back.'),
        ('One button', 'See what was caught, and switch Zeef on or off.'),
        ('You choose', 'Fold up, blur, only mark or remove.'),
    ],
    'nl': [
        ('Meer mens, minder AI', 'Zeef klapt berichten in die met AI zijn gemaakt. Met één klik zie je ze weer.'),
        ('Eén knop', 'Zie wat er is gevonden en zet Zeef aan of uit.'),
        ('Jij kiest', 'Inklappen, vervagen, alleen markeren of weghalen.'),
    ],
}

os.makedirs(OUT, exist_ok=True)
for language in ('en', 'nl'):
    posts = ''.join(f'<article data-testid=tweet><b>{name}</b>{text}<i></i></article>' for name, text in POSTS[language])

    def serve(route):
        route.fulfill(body=FEED + posts, content_type='text/html; charset=utf-8')

    with chromium(extension(), serve, language=language) as (browser, background):
        home = f"chrome-extension://{background.url.split('/')[2]}"
        page = browser.new_page()
        page.set_viewport_size({'width': 660, 'height': 560})
        page.goto('https://x.com/')
        page.wait_for_timeout(800)
        feed = page.screenshot()

        # The popup shows what it gets from a page, so give it an example.
        page.add_init_script("""if(globalThis.chrome?.tabs){chrome.tabs.query=async()=>[{id:1}];
          chrome.tabs.sendMessage=async()=>({count:7,broken:false,posts:true,channel:'',voice:'',name:'LinkedIn',site:'linkedin'})}""")
        page.set_viewport_size({'width': 340, 'height': 508})
        page.goto(f'{home}/ui/popup.html')
        page.wait_for_timeout(700)
        popup = page.screenshot(scale='css')
        page.set_viewport_size({'width': 740, 'height': 640})
        page.goto(f'{home}/ui/options.html#find')
        page.wait_for_timeout(700)
        settings = page.screenshot()

        page.set_viewport_size({'width': 1280, 'height': 800})
        for number, (picture, width) in enumerate(((feed, 660), (popup, 408), (settings, 740)), 1):
            title, text = TITLES[language][number - 1]
            data = base64.b64encode(picture).decode()
            page.goto(f'{home}/ui/options.html')  # an own page, so that the font may load
            page.wait_for_timeout(700)  # otherwise Zeef's own script still changes the page
            page.evaluate(
                'html => { document.documentElement.innerHTML = html }',
                f'{FRAME}<div><h1>{title}</h1><p>{text}</p></div><img width={width} style="border-radius:14px;justify-self:center" src="data:image/png;base64,{data}">',
            )
            page.wait_for_timeout(400)
            page.screenshot(path=f'{OUT}/{language}-{number}.png')

# The tile, the banner and the logos. Edge and Chrome ask for these sizes.
with open(os.path.join(ROOT, 'store/logo.svg')) as f:
    LOGO = f.read()
MESH = 'background:#1b4f9c;color:#fff'


def banner(width, height, logo, title, text):
    words = f'<div><h1 style="font-size:{title}px">Zeef</h1><p style="font-size:{text}px">Hides AI-made posts,<br>videos and answers</p></div>'
    return (
        FRAME.replace('width:1280px;height:800px', f'width:{width}px;height:{height}px')
        .replace('background:#dbe6f2;color:#14233a', MESH)
        .replace('grid-template-columns:460px 1fr', f'grid-template-columns:{logo}px auto;justify-content:center;gap:{logo // 8}px')
        .replace('div{padding-left:72px}', 'div{padding:0}')
        .replace('color:#3b4b63', 'color:#dbe6f2;line-height:1.3')
        + f'<span style="width:{logo}px;height:{logo}px;display:block">{LOGO}</span>{words}'
    )


with chromium(extension(), None) as (browser, background):
    page = browser.new_page()
    for name, width, height, html in (
        ('tile', 440, 280, banner(440, 280, 150, 54, 19)),
        ('marquee', 1400, 560, banner(1400, 560, 330, 130, 46)),
        ('logo-300', 300, 300, f'<style>body{{margin:0}}svg{{display:block}}</style>{LOGO}'),
        ('logo-1024', 1024, 1024, f'<style>body{{margin:0;background:#1b4f9c}}svg{{display:block}}</style>{LOGO}'),
    ):
        page.set_viewport_size({'width': width, 'height': height})
        page.goto(f"chrome-extension://{background.url.split('/')[2]}/ui/options.html")
        page.wait_for_timeout(700)  # otherwise Zeef's own script still changes the page
        page.evaluate('html => { document.documentElement.innerHTML = html }', html)
        page.wait_for_timeout(400)
        page.screenshot(path=f'{OUT}/{name}.png')
    for number in (1, 2, 3):  # Opera wants another shape, so there is blue above and below
        with open(f'{OUT}/en-{number}.png', 'rb') as f:
            data = base64.b64encode(f.read()).decode()
        page.set_viewport_size({'width': 612, 'height': 408})
        page.goto(f"chrome-extension://{background.url.split('/')[2]}/ui/options.html")
        page.wait_for_timeout(700)  # otherwise Zeef's own script still changes the page
        page.evaluate(
            'html => { document.documentElement.innerHTML = html }',
            f'<style>body{{margin:0;background:#dbe6f2;display:grid;place-items:center;height:408px}}</style><img width=612 src="data:image/png;base64,{data}">',
        )
        page.wait_for_timeout(300)
        page.screenshot(path=f'{OUT}/opera-{number}.png')
