"""Giving back: suggesting what somebody hid to the makers of the lists (Chromium)."""

from urllib.parse import parse_qs, urlparse

from common import TEXT, chromium, extension, extension_page, finish, ok, shot
from pages import AI_ARTIST, ARTISTS, LIST, LIST_IDS, PERSON


def serve(r):
    u = r.request.url.split('://')[1].split('?')[0]
    for end, body in (
        ('_blocklist.txt', LIST),
        ('_channelids.txt', LIST_IDS),
        ('ai-artists.csv', ARTISTS),
        ('AI-Blocklist.txt', 'www.ebay.com##.madeup\n'),
    ):
        if u.endswith(end):
            return r.fulfill(body=body)
    r.fulfill(body='<!doctype html><body>GitHub', content_type='text/html; charset=utf-8')


errs = []
with chromium(extension(), serve) as (c, sw):
    get = lambda k: sw.evaluate('k=>chrome.storage.local.get(k)', k).get(k)
    put = lambda o: sw.evaluate('o=>chrome.storage.local.set(o)', o)
    for _ in range(50):
        if get('listInfo'):
            break
        c.pages[0].wait_for_timeout(200)
    c.grant_permissions(['clipboard-read', 'clipboard-write'])
    q = extension_page(c, sw, 'ui/options.html#share', 900, 1000, errs)
    rows = lambda: q.locator('#shareRows > li')
    ok('nothing hidden: says how it works', q.is_visible('#shareNone') and rows().count() == 0)
    ok('the makers are named', q.locator('#makers li').count() == 5 and 'AiSList' in q.text_content('#makers'))
    put(
        {
            'blocked': ['@slopfarm', '@newslop', '@noisy', f'spotify:{PERSON}'],
            'allowed': [f'spotify:{AI_ARTIST}', '@friend'],
            'names': {f'spotify:{PERSON}': 'Robo Band'},
        }
    )
    q.wait_for_timeout(600)
    texts = rows().all_inner_texts()
    ok('only what a list is missing, and a mistake on one', len(texts) == 4 and not any('slopfarm' in x or 'friend' in x for x in texts), texts)

    def start(name):
        q.locator('#shareRows > li', has_text=name).locator('button').first.click()
        q.wait_for_timeout(300)

    start('@newslop')
    problem = lambda: q.inner_text('.share .problem')
    pages = len(c.pages)
    q.click('.share [type=submit]')
    ok('no reason: explained, and nothing opens', problem() == TEXT['shareNoReason'] and len(c.pages) == pages, problem())
    q.check('.share [value=voice]')
    q.fill('.share [type=url]', 'https://www.youtube.com/@newslop')
    q.click('.share [type=submit]')
    ok('no video: explained', problem() == TEXT['shareNoVideo'] and len(c.pages) == pages, problem())
    q.fill('.share [type=url]', 'https://youtu.be/AAAAAAAAAA1')
    q.fill('.share textarea', 'Forty videos a day.')
    ok('the warning goes when something is corrected', not q.is_visible('.share .problem'))
    put({'blocked': [*get('blocked'), '@another']})
    q.wait_for_timeout(500)
    ok(
        'what was typed survives when the page is drawn again',
        rows().count() == 5 and q.input_value('.share textarea') == 'Forty videos a day.' and q.is_checked('.share [value=voice]'),
    )
    put({'blocked': [b for b in get('blocked') if b != '@another']})
    q.wait_for_timeout(500)
    shot(q, 'share', full_page=True)
    q.get_by_text(TEXT['shareCopy'], exact=True).click()
    q.wait_for_timeout(200)
    copied = q.evaluate('navigator.clipboard.readText()')
    ok('copying, for people without an account', copied.startswith('Add @newslop to Blocklist') and 'AI voice' in copied, copied)
    with c.expect_page() as opened:
        q.click('.share [type=submit]')
    asked = parse_qs(urlparse(opened.value.url).query)
    ok(
        'the form of the maker opens, filled in',
        asked['title'] == ['Add @newslop to Blocklist'] and 'Forty videos a day.' in asked['body'][0],
        opened.value.url,
    )
    q.bring_to_front()
    q.wait_for_timeout(400)
    ok('it moves to "already shared"', rows().count() == 3 and '@newslop' in q.text_content('#shareDoneRows'))
    q.click('#shareDone summary')
    q.click('#shareDoneRows button')
    q.wait_for_timeout(400)
    ok('and can be put back', rows().count() == 4 and not q.is_visible('#shareDone'))
    q.locator('#shareRows > li', has_text='@noisy').get_by_text(TEXT['shareNotAI']).click()
    q.wait_for_timeout(400)
    ok(
        'hidden for another reason: not offered again, still hidden',
        rows().count() == 3 and '@noisy' in get('blocked') and not q.is_visible('#shareDone'),
    )
    start('Robo Band')
    ok('an artist can also go by email', q.get_by_text(TEXT['shareEmail'], exact=True).is_visible())
    start('The Prompts')
    q.click('.share [type=submit]')
    ok('a mistake on a list needs an explanation', problem() == TEXT['shareNoWords'], problem())
    q.set_viewport_size({'width': 360, 'height': 740})
    ok('the form fits on a phone', q.evaluate('document.documentElement.scrollWidth') <= 360, q.evaluate('document.documentElement.scrollWidth'))
    ok('no script errors', not errs, errs)
finish()
