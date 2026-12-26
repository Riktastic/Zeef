"""Hiding posts on copies of all supported websites (Chromium)."""

from common import TEXT, chromium, extension, finish, ok, shot
from pages import AI_LABEL, ARTISTS, LIST, LIST_IDS, WATCH, P, vid


def serve(r):
    u = r.request.url.split('://')[1].split('?')[0]
    if '/oembed?' in r.request.url:  # YouTube's answer to: whose video is this?
        owner = '@SlopFarm' if 'AAAAAAAAAA3' in r.request.url else '@Human'
        return r.fulfill(json={'author_url': f'https://www.youtube.com/{owner}'})
    if u.endswith('AI-Blocklist.txt'):
        return r.fulfill(body='www.ebay.com##.madeup\n')
    if u.endswith('_blocklist.txt'):
        return r.fulfill(body=LIST)
    if u.endswith('ai-artists.csv'):
        return r.fulfill(body=ARTISTS)
    if u.endswith('_channelids.txt'):
        return r.fulfill(body=LIST_IDS)
    r.fulfill(body='<!doctype html><body>' + P.get(u, ''), content_type='text/html; charset=utf-8')


errs = []
with chromium(extension(), serve) as (c, sw):
    get = lambda k: sw.evaluate('k=>chrome.storage.local.get(k)', k)
    put = lambda o: sw.evaluate('o=>chrome.storage.local.set(o)', o)
    for _ in range(30):
        if get('listInfo'):
            break
        c.pages[0].wait_for_timeout(200)
    ok('community list downloaded and stored', get('listInfo').get('listInfo', {}).get('channels') == 152, get('listInfo'))
    put({'blocked': ['https://www.youtube.com/@Mine']})
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))

    def go(u):
        pg.goto('https://' + u)
        pg.wait_for_timeout(700)

    st = lambda s: pg.evaluate('s=>document.querySelector(s)?.closest("[data-zeef]")?.getAttribute("data-zeef-why")||""', s)
    go('www.youtube.com/')
    vs = pg.evaluate('[...document.querySelectorAll("ytd-rich-item-renderer")].map(e=>e.getAttribute("data-zeef-why"))')
    ok('YouTube: list, ID and own channel hidden, others not', [bool(v) for v in vs] == [True, False, True, True], vs)
    ok('the bar is 44 px high', pg.evaluate('document.querySelector("[data-zeef]").offsetHeight') == 44)
    pg.evaluate('document.querySelectorAll("ytd-rich-item-renderer a[href^=\\"/@\\"]")[1].setAttribute("href","/@SlopFarm")')
    pg.wait_for_timeout(500)
    ok('recycled element is judged again', len(pg.query_selector_all('[data-zeef]')) == 4)
    pg.evaluate('document.querySelectorAll("ytd-rich-item-renderer a[href^=\\"/@\\"]")[0].setAttribute("href","/@Other")')
    pg.wait_for_timeout(500)
    ok('and shown again when it is fine', len(pg.query_selector_all('[data-zeef]')) == 3)
    pg.click('[data-zeef] >> nth=0', position={'x': 60, 'y': 20})
    pg.wait_for_timeout(400)
    ok('click opens the bar and does not navigate', len(pg.query_selector_all('[data-zeef]')) == 2 and pg.url.endswith('.com/'))
    go('m.youtube.com/')
    ok('mobile YouTube', len(pg.query_selector_all('[data-zeef]')) == 1)
    go('www.facebook.com/')
    ok('Facebook label', st('#a') and not st('#b'), st('#b'))
    go('www.instagram.com/')
    ok('Instagram label and hashtag', st('#a') and not st('#b') and st('#c'))
    go('x.com/')
    ok('X: Grok posts only', st('#a') and not st('#b'))
    go('www.reddit.com/')
    ok('Reddit (shadow DOM)', st('#a') and not st('#b'))
    go('www.linkedin.com/feed/')
    ok('LinkedIn icon label', st('#a') and not st('#b'))
    go('www.google.com/search?q=x')
    ok('Google: answer hidden, results stay', st('#aio p') and not st('#r1') and not st('#r2 h3'))
    for name, page in (
        ('Bing', 'www.bing.com/search?q=x'),
        ('DuckDuckGo', 'duckduckgo.com/?q=x'),
        ('Brave', 'search.brave.com/search?q=x'),
        ('Yahoo', 'search.yahoo.com/search?p=x'),
        ('Ecosia', 'www.ecosia.org/search?q=x'),
    ):
        go(page)
        others = [s for s in ('#r1', '#sum', '#asked') if st(s)]
        boxes = pg.evaluate('document.querySelectorAll("[data-zeef] [data-zeef]").length')
        ok(f'{name}: answer hidden, results stay', bool(st('#ai')) and not others and not boxes, (st('#ai'), others, boxes))
    ok('Yahoo: also the answers below questions', go('search.yahoo.com/search?p=x') is None and st('#ai2'))
    put({'ownAi': ['gemini']})
    go('www.google.com/search?q=x')
    ok('own AI: Gemini answers stay on Google', not st('#aio p') and pg.is_visible('#aio p'))
    go('www.bing.com/search?q=x')
    ok('own AI: the answers of Bing stay hidden', bool(st('#ai')))
    go('www.youtube.com/')
    ok('own AI: AI videos stay hidden', len(pg.query_selector_all('[data-zeef]')) == 3)
    put({'ownAi': ['gemini', 'grok']})
    go('x.com/')
    ok('own AI: replies by Grok stay on X', not st('#a'))
    put({'ownAi': []})
    go('www.google.com/search?q=x')
    ok('own AI: off again hides the answer', st('#aio p'))
    put({'mode': 'blur'})
    pg.wait_for_timeout(400)
    size = pg.evaluate('document.querySelector("#aio").closest("[data-zeef]").offsetHeight')
    ok('look "blur": keeps its size', st('#aio p') and size > 20, size)
    pg.evaluate('document.querySelector("#aio").closest("[data-zeef]").click()')
    pg.wait_for_timeout(300)
    ok('and a click shows the post', not st('#aio p'))
    # Zeef takes over the colours and letters of the website, also when the computer is in another mode.
    drawn = lambda: pg.evaluate(
        '() => { const e = document.querySelector("[data-zeef]"), a = getComputedStyle(e, "::after"); return [a.backgroundColor, a.color, a.fontFamily] }'
    )
    put({'mode': 'bar'})
    go('www.facebook.com/')
    plain = drawn()
    pg.evaluate('document.body.style.cssText = "background:rgb(15,15,15);color:#fff;font-family:Georgia"; document.body.append("x")')
    pg.wait_for_timeout(600)
    dark = drawn()
    ok(
        'colours: a dark website gets a dark bar with light text',
        plain[0] == 'rgb(241, 241, 241)' and dark[0] == 'rgb(37, 37, 37)' and dark[1] != plain[1],
        (plain, dark),
    )
    ok('colours: and its own letters', dark[2].startswith('Georgia'), dark)
    # A menu of the website, such as search suggestions, must stay on top of everything that Zeef draws.
    menu = '''() => { const at = document.querySelector('[data-zeef]').getBoundingClientRect(), m = document.createElement('div');
      m.id = 'menu'; m.style.cssText = `position:absolute;z-index:2;background:#fff;left:0;top:${at.top + scrollY}px;width:100%;height:${at.height}px`;
      document.body.prepend(m); const top = document.elementFromPoint(at.left + 40, at.top + at.height / 2)?.id; m.remove(); return top }'''
    for look in ('bar', 'blur', 'icon'):
        put({'mode': look})
        go('www.google.com/search?q=x')
        ok(f'look "{look}": a menu of the website stays on top', pg.evaluate(menu) == 'menu', pg.evaluate(menu))
    put({'mode': 'icon'})
    go('www.google.com/search?q=x')
    ok(
        'look "icon": a mark, and the post can be used',
        'AI' in pg.evaluate('getComputedStyle(document.querySelector("#aio").closest("[data-zeef]"),"::after").content') and pg.is_visible('#aio p'),
    )
    put({'mode': 'hide'})
    pg.wait_for_timeout(500)
    ok('mode "hide" works without reload', not pg.is_visible('#aio'))
    # Removed videos leave no holes on YouTube's home page
    where = lambda: pg.evaluate(
        'Object.fromEntries([...document.querySelectorAll("#contents > *")].filter(e => e.offsetHeight).map(e => { const r = e.getBoundingClientRect(); return [e.id, [r.left, r.top, r.width].map(Math.round)] }))'
    )
    put({'enabled': False})
    go('www.youtube.com/grid')
    before = where()
    put({'enabled': True})
    go('www.youtube.com/grid')
    after = where()
    ok(
        'YouTube: the next videos fill the holes',
        [after[v][:2] for v in ('v0', 'v3', 'v4')] == [before[v][:2] for v in ('v0', 'v1', 'v2')],
        (before, after),
    )
    near = lambda a, b: all(abs(x - y) <= 1 for x, y in zip(a, b))
    ok('YouTube: every video keeps its width', all(abs(after[v][2] - before['v0'][2]) <= 1 for v in after if v[0] == 'v'), after)
    ok('YouTube: Shorts stay in their place', near(after['shelf'], before['shelf']), (before['shelf'], after['shelf']))
    ok('YouTube: what loads more stays at the end', after['end'][1] > max(after[v][1] for v in after if v != 'end'), after)
    shot(pg, 'youtube-no-holes')
    go('www.youtube.com/grid2')
    ok('YouTube: an empty row of Shorts disappears', 'shelf' not in where(), where())
    go('www.google.com/search?q=x')
    put({'enabled': False})
    pg.wait_for_timeout(500)
    ok('switching off restores the page', pg.is_visible('#aio') and not pg.query_selector_all('[data-zeef]'))
    put({'enabled': True, 'mode': 'bar'})
    # accounts and leftovers
    P['x.com/'] = ''.join(
        f'<article id={i} data-testid=tweet><div data-testid=User-Name><a href="/{n}">{n}</a></div><p>{t}</p></article>'
        for i, n, t in (('a', 'Bot', 'hello'), ('b', 'Jan', 'hello'), ('c', 'Piet', 'Certainly! Here is a post about growth'), ('d', 'Bot', 'more'))
    )
    go('x.com/')
    ok('chatbot leftover in a post', st('#c') and not st('#a') and not st('#b'), st('#c'))
    sw.evaluate('handlers.account({key:"x:/bot"})')
    pg.wait_for_timeout(600)
    ok('hidden account: all its posts, nobody else', st('#a') and st('#d') and not st('#b'))
    # page text: the popup injects the same two calls
    for name, want in (('ai', 'says'), ('human', '')):
        go(f'news.example/{name}')
        pg.add_script_tag(path='src/checks/evidence.js')
        pg.add_script_tag(path='src/anywhere/read-page.js')
        r = ','.join(x['kind'] for x in pg.evaluate('Zeef.pageSigns(Zeef.readPage())'))
        ok(f'page text: {name}', r == want, r)
    # speed: a feed of 1500 posts, then one new post
    P['www.youtube.com/'] = '<div id=g>' + ''.join(vid('/@SlopFarm' if i % 3 == 0 else f'/@p{i}', f'v{i}') for i in range(1500)) + '</div>'
    s = c.new_cdp_session(pg)
    s.send('Performance.enable')
    m = lambda: {x['name']: x['value'] for x in s.send('Performance.getMetrics')['metrics']}['ScriptDuration'] * 1000
    go('www.youtube.com/')
    pg.wait_for_timeout(1500)
    a = m()
    for i in range(10):
        pg.evaluate('document.querySelector("#g").append(document.createElement("p"))')
        pg.wait_for_timeout(300)
    per = (m() - a) / 10
    ok(f'one rescan of 1500 posts takes {per:.1f} ms', per < 60)
    ok('500 of 1500 hidden', len(pg.query_selector_all('[data-zeef]')) == 500)
    # a video whose title calls it AI: a message, and nothing is hidden or paused
    note = lambda: pg.evaluate('document.querySelector("#zeef-note")?.innerText || ""')
    P['www.youtube.com/watch'] = WATCH.replace('<title>w', '<title>TOP 10 AI SONGS - YouTube')
    go('www.youtube.com/watch?v=off')
    ok('a title that mentions AI does nothing by default', not note(), note())
    put({'titles': True})
    for title, wanted in (('TOP 10 AI SONGS OF 2026', True), ('Is AI music ruining Spotify?', False)):
        P['www.youtube.com/watch'] = WATCH.replace('<title>w', f'<title>{title} - YouTube')
        go('www.youtube.com/watch?v=' + title[:3])
        ok(f'video title "{title}"', (TEXT['noteTitle'] in note()) == wanted, note())
    # the places where YouTube shows its own label since May 2026
    label = '<span>Made with AI</span>'
    P['www.youtube.com/watch'] = WATCH.replace('</video>', '</video>' + label)
    go('www.youtube.com/watch?v=player')
    ok('YouTube label in the player', TEXT['noteLabel'] in note(), note())
    P['www.youtube.com/watch'] = WATCH + AI_LABEL
    go('www.youtube.com/watch?v=real')
    ok('YouTube label, the real one', TEXT['noteLabel'] in note(), note())
    P['www.youtube.com/watch'] = WATCH.replace('</video>', f'</video><div class=caption-window>{label}</div>')
    go('www.youtube.com/watch?v=words')
    ok('the same words in subtitles are not a label', not note(), note())
    P['www.youtube.com/shorts/abc'] = (
        f'<title>w</title><ytd-reel-video-renderer is-active style="display:block"><a href="/@Someone">x</a>{label}</ytd-reel-video-renderer>'
    )
    go('www.youtube.com/shorts/abc')
    ok('YouTube label on a Short', TEXT['noteLabel'] in note(), note())
    # search results and recommendations
    tile = lambda i, v, title, by='': (
        f'<yt-lockup-view-model id={i} style="display:block;height:90px"><a href="/watch?v={v}&pp=x"><h3>{title}</h3></a><span>{by}</span></yt-lockup-view-model>'
    )
    P['www.youtube.com/results'] = (
        tile('song', 'AAAAAAAAAA1', 'TOP 10 AI SONGS OF 2026')
        + tile('talk', 'AAAAAAAAAA2', 'This AI song just went number 1')
        + tile('listed', 'AAAAAAAAAA3', 'Ten facts', 'Slop Farm')
        + tile('human', 'AAAAAAAAAA4', 'My garden', 'Real Person')
        + tile('seen', 'AAAAAAAAAA5', 'Calm evening')
        + '<ytm-shorts-lockup-view-model id=short style="display:block"><a href="/shorts/AAAAAAAAAA6"><h3>AI HITS 2026</h3></a></ytm-shorts-lockup-view-model>'
    )
    go('www.youtube.com/results?search_query=x')
    pg.wait_for_timeout(600)
    ok('list: a title that says AI, also on a Short', st('#song') and st('#short'), st('#song'))
    ok('list: a video about AI stays', not st('#talk'), st('#talk'))
    ok('list: a listed channel is found without a link to it', '@slopfarm' in st('#listed') and not st('#human'), (st('#listed'), st('#human')))
    ok('list: nothing is known about a video you never opened', not st('#seen'))
    P['www.youtube.com/watch'] = WATCH + AI_LABEL
    go('www.youtube.com/watch?v=AAAAAAAAAA5')
    pg.wait_for_timeout(1500)
    ok('a label is not remembered at once', not get('aiVideos').get('aiVideos'))
    pg.wait_for_timeout(4000)
    ok('and is after a few seconds', get('aiVideos').get('aiVideos') == ['AAAAAAAAAA5'], get('aiVideos'))
    go('www.youtube.com/results?search_query=x')
    ok('list: a video with YouTube\'s label is hidden from then on', TEXT['whyYoutube'] in st('#seen'), st('#seen'))
    put({'titles': False})
    pg.wait_for_timeout(500)
    ok('list: titles can be switched off', not st('#song') and st('#seen'))
    ok('no script errors', not errs, errs)
finish()
