"""The page with everything Zeef saved: reading, searching and removing (Chromium)."""

import time

from common import TEXT, chromium, extension, extension_page, finish, ok, presser, shot
from pages import AI_ARTIST, ARTISTS, LIST, LIST_IDS

POST = '<article data-testid=tweet id=a><div data-testid=User-Name><a href="/jan">Jan</a></div><p>Ten surprising facts about lighthouses that every sailor should know before the winter storms arrive on the northern coast this year.</p></article>'
PICTURE = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="teal"/></svg>'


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
    r.fulfill(body='<!doctype html><body>' + POST, content_type='text/html; charset=utf-8')


errs = []
with chromium(extension(), serve) as (c, sw):
    get = lambda k: sw.evaluate('k=>chrome.storage.local.get(k)', k).get(k)
    put = lambda o: sw.evaluate('o=>chrome.storage.local.set(o)', o)
    for _ in range(50):
        if get('listInfo'):
            break
        c.pages[0].wait_for_timeout(200)
    q = extension_page(c, sw, 'ui/options.html#database', 900, 1000, errs)
    rows = lambda: q.locator('#dbRows li').all_inner_texts()
    info = lambda: q.inner_text('#dbInfo')

    def search(text, kind=''):
        q.select_option('#dbKind', kind)
        q.fill('#dbSearch', text)
        q.wait_for_timeout(500)

    ok('empty: says how to start', info() == TEXT['dbEmpty'] and not rows(), info())
    # a real post, so that the whole route is tested
    x = c.new_page()
    x.goto('https://x.com/')
    x.wait_for_timeout(800)
    sw.evaluate(
        """async () => { const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); await chrome.tabs.sendMessage(tab.id, { type: 'report' }) }"""
    )
    x.wait_for_timeout(300)
    x.click('#a p')
    x.wait_for_timeout(300)
    presser(c, x)(TEXT['doCopies'])
    x.wait_for_timeout(1000)
    q.bring_to_front()
    ok('a text you mark can be recognised', len(rows()) == 1 and rows()[0].startswith('Ten surprising facts about lighthouses'), rows())
    text = get('knownTexts')[0]

    put(
        {
            'blocked': ['@slopfarm', f'spotify:{AI_ARTIST}'],
            'allowed': ['@goodone'],
            'accounts': ['x:/botaccount'],
            'knownImages': ['p1'],
            'knownThumbs': {'p1': PICTURE},
            'aiVideos': ['AAAAAAAAAA1', 'AAAAAAAAAA2'],
            'heard': {'@narrator': {'ai': ['a', 'b'], 'human': []}, '@reader': {'ai': [], 'human': ['c']}},
            'names': {text: 'Ten surprising facts about lighthouses', 'video:AAAAAAAAAA1': 'Dreamy castles <b>compilation</b>'},
        }
    )
    q.wait_for_timeout(600)
    all_rows = '\n'.join(rows())
    ok('only a few rows at first', len(rows()) == 8 and q.is_visible('#dbMore'), len(rows()))
    q.click('#dbMore')
    q.wait_for_timeout(300)
    all_rows = '\n'.join(rows())
    ok('every kind is shown', len(rows()) == 10 and not q.is_visible('#dbMore'), all_rows)
    ok('names are shown, and never become HTML', 'Dreamy castles <b>compilation</b>' in all_rows and 'The Prompts' in all_rows, all_rows)
    ok(
        'a voice says what was heard',
        TEXT['dbVoiceHidden'] in all_rows and TEXT['dbVoice'].replace('$1', '2').replace('$2', '0') in all_rows,
        all_rows,
    )
    ok('hidden or always shown: it says which', '@slopfarm\n' + TEXT['dbMine'] in all_rows and '@goodone\n' + TEXT['dbAlways'] in all_rows, all_rows)
    ok('and a picture is a picture', q.locator('#dbRows img').count() == 1)
    shot(q, 'database', full_page=True)
    search('castles')
    ok('search: a word from a title', len(rows()) == 1 and info() == TEXT['dbFound'].replace('$1', '1'), rows())
    search(f'https://open.spotify.com/artist/{AI_ARTIST}?si=1')
    ok('search: a link', len(rows()) == 1 and 'The Prompts' in rows()[0], rows())
    search('zzzz')
    ok('search: nothing found', not rows() and info() == TEXT['dbNone'], info())
    search('', 'videos')
    ok('one kind only', len(rows()) == 2, rows())

    # removing also removes the readable name
    search('castles')
    q.click('#dbRows button')
    q.wait_for_timeout(500)
    ok('remove a video, with its title', get('aiVideos') == ['AAAAAAAAAA2'] and 'video:AAAAAAAAAA1' not in get('names'), get('names'))
    search('', 'pictures')
    q.click('#dbRows button')
    q.wait_for_timeout(500)
    ok('remove a picture, with its preview', get('knownImages') == [] and get('knownThumbs') == {}, get('knownThumbs'))
    search('', 'texts')
    q.click('#dbRows button')
    q.wait_for_timeout(500)
    ok('remove a text, with its words', get('knownTexts') == [] and text not in get('names'), get('names'))
    search('', 'voices')
    q.click('#dbRows button')
    q.wait_for_timeout(500)
    ok('remove one voice result', len(get('heard')) == 1, get('heard'))
    search('', 'accounts')
    q.click('#dbRows button')
    q.wait_for_timeout(500)
    ok('show an account again', get('accounts') == [])

    # the downloaded lists
    others = lambda: q.locator('#dbOthers li').all_inner_texts()
    search('fi')
    ok('lists: two letters are too few', not others() and not q.is_visible('#dbListed'))
    search('filler12')
    ok('lists: channels', len(others()) >= 1 and TEXT['dbChannelList'] in others()[0], others()[:2])
    search('the prompts')
    ok('lists: an artist by name', any('The Prompts' in o and TEXT['dbArtistList'] in o for o in others()), others())
    q.click('#dbOthers button')
    q.wait_for_timeout(600)
    ok(
        'lists: "always show" somebody who is on them',
        f'spotify:{AI_ARTIST}' in get('allowed') and f'spotify:{AI_ARTIST}' not in get('blocked'),
        get('allowed'),
    )

    # a large database stays quick
    put({'aiVideos': [f'V{i:010}' for i in range(3000)]})
    q.fill('#dbSearch', '')
    q.select_option('#dbKind', 'videos')
    q.wait_for_timeout(800)
    ok(
        '3000 videos: the first few, and more when asked',
        len(rows()) == 8 and info() == TEXT['dbFound'].replace('$1', '3,000'),
        (len(rows()), info()),
    )
    q.click('#dbMore')
    q.wait_for_timeout(400)
    ok('show more', len(rows()) == 58, len(rows()))
    start = time.time()
    q.fill('#dbSearch', 'V0000002999')
    while q.locator('#dbRows li').count() != 1 and time.time() - start < 5:
        q.wait_for_timeout(20)
    ok(f'and a search in {time.time() - start:.2f} s', time.time() - start < 1.5)
    q.set_viewport_size({'width': 360, 'height': 740})
    ok('fits on a phone', q.evaluate('document.documentElement.scrollWidth') <= 360, q.evaluate('document.documentElement.scrollWidth'))
    ok('no script errors', not errs, errs)
finish()
