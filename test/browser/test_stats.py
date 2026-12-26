"""Statistics, and adding videos, posts and selected text with a right-click (Chromium)."""

from common import TEXT, chromium, extension, extension_page, finish, ok, shot
from pages import ARTISTS, LIST, LIST_IDS, WATCH, P

LONG = 'Ten surprising facts about lighthouses that every sailor should know before the winter storms arrive on the northern coast this year.'
tweet = lambda i, name, text: (
    f'<article id={i} data-testid=tweet><div data-testid=User-Name><a href="/{name}">{name}</a></div><p>{text}</p></article>'
)
video = lambda i, ch, v, title: (
    f'<ytd-video-renderer id={i} style="display:block;height:100px"><a href="/watch?v={v}"><h3>{title}</h3></a><a href="/{ch}">c</a></ytd-video-renderer>'
)
P['x.com/'] = (
    tweet('a', 'jan', LONG) + tweet('b', 'piet', 'My cat #aiart') + tweet('c', 'kim', LONG.replace('Ten', 'Twelve')) + tweet('d', 'lee', 'Hi')
)
P['www.youtube.com/results'] = (
    video('listed', '@SlopFarm', 'AAAAAAAAAA1', 'Listed')
    + video('mine', '@Human', 'AAAAAAAAAA2', 'Dreamy castles')
    + video('good', '@Human', 'AAAAAAAAAA3', 'A real video')
)
P['www.youtube.com/watch'] = WATCH.replace('<title>w', '<title>(3) The open video - YouTube')
P['blog.example/'] = f'<p id=t>{LONG}</p>'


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
    r.fulfill(body='<!doctype html><body>' + P.get(u, ''), content_type='text/html; charset=utf-8')


errs = []
with chromium(extension(all_sites=True), serve) as (c, sw):
    get = lambda k: sw.evaluate('k=>chrome.storage.local.get(k)', k).get(k)
    total = lambda: (get('stats') or {}).get('total', {})
    for _ in range(50):
        if get('listInfo'):
            break
        c.pages[0].wait_for_timeout(200)
    pg = c.new_page()
    pg.set_viewport_size({'width': 900, 'height': 700})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    st = lambda s: pg.evaluate('s=>document.querySelector(s)?.closest("[data-zeef]")?.getAttribute("data-zeef-why")||""', s)
    said = lambda: pg.evaluate('document.querySelector("#zeef-image")?.textContent || ""')

    def go(u):
        pg.goto('https://' + u)
        pg.bring_to_front()
        pg.wait_for_timeout(800)

    def choose(where, what, text=''):
        """A test can't click in the browser's own menu. So it right-clicks for the page, and then does what the menu does."""
        pg.dispatch_event(where, 'contextmenu')
        sw.evaluate(
            '([what, text]) => chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([tab]) => markFromMenu({ menuItemId: what, selectionText: text }, tab.id))',
            [what, text],
        )
        pg.wait_for_timeout(700)

    # counting
    go('x.com/')
    ok('a post is counted', total() == {'posts': 1}, total())
    go('x.com/')
    ok('and not again after reloading', total() == {'posts': 1}, total())
    go('www.google.com/search?q=lamp')
    go('www.google.com/search?q=lamp&sei=other')
    ok('one answer for one question', total() == {'posts': 1, 'answers': 1}, total())
    go('www.google.com/search?q=chair')
    ok('and another for the next question', total().get('answers') == 2, total())
    go('www.youtube.com/results?search_query=x')
    ok('a video is counted', total().get('videos') == 1 and st('#listed'), total())

    # videos
    choose('#mine h3', 'video')
    ok('right-click on a video hides it', TEXT['whyVideoMine'] in st('#mine') and not st('#good'), (st('#mine'), st('#good')))
    ok('and the page says so', said() == TEXT['videoAdded'], said())
    ok('with its title in the database', get('names').get('video:AAAAAAAAAA2') == 'Dreamy castles', get('names'))
    choose('body', 'video')
    ok('next to a video: says what to do', said() == TEXT['videoNone'], said())
    go('www.youtube.com/watch?v=AAAAAAAAAA9')
    choose('body', 'video')
    ok('the open video', get('videos') == ['AAAAAAAAAA2', 'AAAAAAAAAA9'] and get('names')['video:AAAAAAAAAA9'] == 'The open video', get('names'))

    # posts and text
    go('x.com/')
    choose('#d p', 'post')
    ok('a post with too little text is explained', said() == TEXT['failCopies'] and not st('#d'), said())
    choose('#a p', 'post')
    ok(
        'right-click on a post hides it and its near copy',
        st('#a') and st('#c') and not st('#d') and said() == TEXT['doneCopies'],
        (st('#a'), st('#c'), said()),
    )
    ok('these count as texts', total().get('texts') == 2, total())
    sw.evaluate('chrome.storage.local.set({ knownTexts: [] })')
    go('x.com/')
    choose('#a p', 'text', 'surprising facts')
    ok(
        'a few selected words of a post: the whole post',
        st('#a') and get('names').get(get('knownTexts')[0], '').startswith('Ten surprising'),
        get('names'),
    )
    sw.evaluate('chrome.storage.local.set({ knownTexts: [] })')
    go('blog.example/')
    choose('#t', 'text', 'too short')
    ok('another website: too short', said() == TEXT['textShort'] and not get('knownTexts'), said())
    choose('#t', 'text', LONG)
    ok('another website: the selected text', said() == TEXT['textAdded'] and len(get('knownTexts')) == 1, said())
    go('x.com/')
    ok('and it is recognised on social media', st('#a') and st('#c'))

    # the pages of Zeef
    q = extension_page(c, sw, 'ui/options.html#stats', 900, 900, errs)
    table = q.inner_text('#statsTable')
    ok(
        'statistics: every kind, and the sum',
        TEXT['caught_videos'] in table
        and TEXT['caught_music'] in table
        and q.inner_text('#statsTable tfoot td:last-child') == str(sum(total().values())),
        table,
    )
    sw.evaluate(
        "chrome.storage.local.get('stats').then(({ stats }) => { stats.days['2020-01-01'] = { posts: 1000 }; stats.total.posts += 1000; return chrome.storage.local.set({ stats }) })"
    )
    q.wait_for_timeout(500)
    cells = q.locator('#statsTable tbody tr').nth(1).locator('td').all_inner_texts()
    ok('statistics: old days are only in the total', cells == ['1', '1', '1,001'], cells)
    shot(q, 'stats', full_page=True)
    q.goto(q.url.split('#')[0] + '#database')
    q.wait_for_timeout(500)
    q.select_option('#dbKind', 'videos')
    q.wait_for_timeout(400)
    ok(
        'database: videos you marked',
        q.locator('#dbRows li').count() == 2 and 'Dreamy castles\n' + TEXT['dbMine'] in q.inner_text('#dbRows'),
        q.inner_text('#dbRows'),
    )
    q.goto(q.url.split('#')[0] + '#stats')
    q.wait_for_timeout(200)
    q.click('[data-key=countStats]')
    before = total()
    go('www.google.com/search?q=table')
    ok('switched off: nothing is counted', total() == before, total())
    q.once('dialog', lambda d: d.accept())
    q.click('#statsClear')
    q.wait_for_timeout(400)
    ok('start again from zero', get('stats') == {} and q.inner_text('#statsSince') == TEXT['statsNone'] and not q.is_visible('#statsTable'))
    ok('no script errors', not errs, errs)
finish()
