"""Pictures from AI websites, summaries in web shops and AI artists, on copies of the pages (Chromium)."""

from common import TEXT, chromium, extension, extension_page, finish, ok, shot
from pages import AI_ARTIST, ARTISTS, LIST, LIST_IDS, PERSON, P

FILTERS = 'www.google.*###r2\nwww.google.*##:::broken\nwww.google.*##body\nwww.google.com##+js(evil)\n##h1\nother.example##h1\n'


def serve(r):
    u = r.request.url.split('://')[1].split('?')[0]
    for end, body in (('_blocklist.txt', LIST), ('_channelids.txt', LIST_IDS), ('ai-artists.csv', ARTISTS)):
        if u.endswith(end):
            return r.fulfill(body=body)
    if u.endswith('Blocklist.txt'):
        return r.fulfill(body='www.ebay.com##.madeup\n')
    if u.endswith('Test-List.txt'):
        return r.fulfill(body=FILTERS)
    if 'udm=2' in r.request.url:
        u = 'www.google.com/imagesearch'
    r.fulfill(body='<!doctype html><body>' + P.get(u, ''), content_type='text/html; charset=utf-8')


errs = []
with chromium(extension(), serve) as (c, sw):
    get = lambda k: sw.evaluate('k=>chrome.storage.local.get(k)', k)
    put = lambda o: sw.evaluate('o=>chrome.storage.local.set(o)', o)
    for _ in range(50):
        if get('listInfo'):
            break
        c.pages[0].wait_for_timeout(200)
    ok('list of artists downloaded', get('listInfo').get('listInfo', {}).get('artists') == 601, get('listInfo'))
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))

    def go(u):
        pg.goto('https://' + u)
        pg.wait_for_timeout(700)

    st = lambda s: pg.evaluate('s=>document.querySelector(s)?.closest("[data-zeef]")?.getAttribute("data-zeef-why")||""', s)
    look = lambda s: pg.evaluate('s=>document.querySelector(s).closest("[data-zeef]")?.getAttribute("data-zeef")||""', s)
    size = lambda s: pg.evaluate('s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.top,r.width,r.height]}', s)
    note = lambda: pg.evaluate('document.querySelector("#zeef-note")?.innerText || ""')
    count = lambda: len(pg.query_selector_all('[data-zeef]'))

    # pictures
    go('www.google.com/search?q=castle&udm=2')
    ok('Google Images: only the picture from an AI website', 'midjourney.com' in st('#ai') and count() == 1, (st('#ai'), count()))
    ok('a picture is blurred, not folded up', look('#ai') == 'blur' and size('#ai')[2] == 150, (look('#ai'), size('#ai')))
    pg.evaluate('document.querySelector("#ai").setAttribute("data-lpage","https://a.example"); document.body.append("x")')
    pg.wait_for_timeout(500)
    ok('the same place with another picture is shown', count() == 0)
    go('www.bing.com/images/search?q=castle')
    ok('Bing Images: by its page and by its own address', st('#ai') and st('#ai2') and count() == 2, count())
    ok('a picture with its own position keeps it', pg.evaluate('getComputedStyle(document.querySelector("#ai")).position') == 'absolute')
    pg.evaluate('document.querySelector("#ai2").click()')
    pg.wait_for_timeout(300)
    ok('a click shows the picture', not st('#ai2') and st('#ai'))
    put({'aiSites': False})
    pg.wait_for_timeout(500)
    ok('the switch for pictures works', count() == 0)
    put({'aiSites': True})

    # shops
    for name, page in (
        ('Amazon', 'www.amazon.com/dp/1'),
        ('Amazon, German', 'www.amazon.de/dp/1'),
        ('Amazon, another language', 'www.amazon.nl/dp/1'),
        ('eBay', 'www.ebay.com/itm/1'),
    ):
        go(page)
        stay = [s for s in ('h1', '#human', '#price', 'img', '.x-price-primary') if pg.query_selector(s) and st(s)]
        ok(
            f'{name}: the summary is hidden, the rest stays',
            TEXT['whySummary'] in st('#ai') and not stay and count() == 1,
            (st('#ai'), stay, count()),
        )
    go('www.amazon.com/dp/1')
    shot(pg, 'shop')
    go('www.amazon.com/dp/2')
    ok('no summary: nothing is hidden, also not a review about AI', count() == 0, count())
    P['www.amazon.com/dp/3'] = '<main><h1>Fryer</h1><div><span id=ai>AI-generated from the text of customer reviews</span></div></main>'
    go('www.amazon.com/dp/3')
    ok('the warning never disappears without its summary', count() == 0, count())
    put({'summaries': False})
    go('www.amazon.com/dp/1')
    ok('the switch for summaries works', count() == 0)

    # music
    go('open.spotify.com/playlist/1')
    ok(
        'Spotify: songs from both lists, not the others',
        st('#ai') and st('#ai2') and not st('#human') and not st('#head'),
        (st('#ai'), st('#ai2'), st('#human')),
    )
    ok('Spotify: a card is blurred, a song folded up', look('#card') == 'blur' and look('#ai') == 'bar', (look('#card'), look('#ai')))
    ok('Spotify: your own library and the headings stay', not st('#library') and not st('#title'))
    ok('Spotify: a message when an AI artist plays', TEXT['notePlaying'].replace('$1', 'The Prompts') in note(), note())
    shot(pg, 'music')
    pg.click('#zeef-note button >> nth=-1')
    pg.evaluate('document.body.append("x")')
    pg.wait_for_timeout(500)
    ok('a closed message stays away', not note(), note())
    go(f'open.spotify.com/artist/{AI_ARTIST}')
    ok('Spotify: a message on the page of the artist', TEXT['noteArtist'] in note(), note())
    pg.click(f'#zeef-note button:has-text("{TEXT["allowAlways"]}")')
    pg.wait_for_timeout(500)
    go('open.spotify.com/playlist/1')
    ok('"Always show this" works for an artist', not st('#ai') and st('#ai2'), (get('allowed'), st('#ai')))
    sw.evaluate(f'handlers.block({{key:"spotify:{PERSON}"}})')
    pg.wait_for_timeout(600)
    ok('an artist you hide yourself', TEXT['whyArtistMine'] in st('#human'), st('#human'))
    go('music.youtube.com/search?q=x')
    ok('YouTube Music: channels from both lists', st('#ai') and st('#ai2') and not st('#human'), (st('#ai'), st('#ai2'), st('#human')))
    put({'artists': False})
    go('open.spotify.com/playlist/1')
    ok('the switch for artists works', not st('#ai2') and st('#human'))
    # a filter list that somebody adds
    o = extension_page(c, sw, 'ui/options.html#filters')
    box = '[data-list=filterLists] '
    o.fill(box + 'input', 'https://example.com/list.txt')
    o.press(box + 'input', 'Enter')
    ok('filter list: another address is refused', TEXT['notAFilter'] in o.inner_text(box) and not get('filterLists').get('filterLists'))
    ok('filter list: one is on from the start', o.locator(box + 'li').count() == 1 and 'Stevos-AI-Blocklist' in o.inner_text(box), o.inner_text(box))
    o.fill(box + 'input', 'https://github.com/somebody/Lists/blob/main/Test-List.txt')
    o.press(box + 'input', 'Enter')
    o.wait_for_timeout(1500)
    ok('filter list: added and counted', TEXT['filterInfo'].replace('$1', '4') in o.inner_text(box), o.inner_text(box))
    go('www.google.com/search?q=x')
    ok('filter list: hides what it names, and never the page', not pg.is_visible('#r2') and pg.is_visible('#r1'))
    put({'ownAi': ['gemini']})
    pg.wait_for_timeout(500)
    ok('filter list: leaves an AI that somebody uses alone', pg.is_visible('#r2'))
    put({'ownAi': []})
    pg.wait_for_timeout(500)
    ok('filter list: and works again without it', not pg.is_visible('#r2'))
    o.click(box + 'li:last-child button')
    pg.wait_for_timeout(800)
    ok('filter list: removed again', pg.is_visible('#r2') and len(get('filters')['filters']) == 1, get('filters'))
    ok('no errors in the pages', not errs, errs)
finish()
