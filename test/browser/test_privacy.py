"""Watches everything that Zeef sends while somebody uses it (Chromium): only a few plain downloads, with nothing in them."""

import re

from common import chromium, extension, extension_page, finish, ok, until
from pages import LIST, LIST_IDS, P

SECRET = 'Geheimzinnige tekst over tante Truus, haar rode fiets en de sleutel onder de derde bloempot naast de achterdeur.'
FILES = re.compile(
    r'^https://raw\.githubusercontent\.com/(Override92/AiSList/HEAD/AiSList/aislist_blocklist(_channelids)?\.txt'
    r'|gounetmusic/loved-music-ai-artists/HEAD/ai-artists\.csv'
    r'|Stevoisiak/Stevos-AI-Blocklist/main/GenAI-Blocklist\.txt'
    r'|Riktastic/Zeef/main/rules\.json)$'
)
asked = []


def serve(r):
    q = r.request
    asked.append((q.url, q.method, q.post_data or '', q.headers, q.is_navigation_request()))
    u = q.url.split('://')[1].split('?')[0]
    if u.endswith('_blocklist.txt'):
        return r.fulfill(body=LIST)
    if u.endswith('_channelids.txt'):
        return r.fulfill(body=LIST_IDS)
    if 'githubusercontent' in u or '/oembed' in u:
        return r.fulfill(status=404, body='')
    body = f'<article id=mine data-testid=tweet><p>{SECRET}</p></article>' if u == 'x.com/' else P.get(u, '')
    r.fulfill(body='<!doctype html><body>' + body, content_type='text/html; charset=utf-8')


errs = []
with chromium(extension(), serve) as (c, sw):
    pg = c.new_page()
    until(pg, lambda: len([a for a in asked if 'githubusercontent' in a[0]]) >= 5)
    pg.wait_for_timeout(500)
    for u in ('x.com/', 'www.google.com/search?q=mijn+geheime+vraag', 'www.youtube.com/', 'www.facebook.com/', 'www.reddit.com/'):
        pg.goto('https://' + u)
        pg.wait_for_timeout(900)
    # hide things, mark a text, and open the pages of Zeef
    sw.evaluate('handlers.block({key:"@geheim", name:"Geheim"})')
    sw.evaluate('text => handlers.remember({ text: Zeef.textPrint(text), words: text, urls: [] })', SECRET)
    for part in ('find', 'database', 'share', 'more', 'privacy'):
        extension_page(c, sw, f'ui/options.html#{part}', errors=errs).close()
    extension_page(c, sw, 'ui/popup.html', errors=errs).close()
    own = [a for a in asked if not a[4]]
    others = [a[0] for a in own if not FILES.match(a[0]) and '/oembed?' not in a[0] and not a[0].endswith('/favicon.ico')]
    ok('only the lists and rules are downloaded', not others, others)
    ok('every question is a plain download, without anything in it', all(a[1] == 'GET' and not a[2] for a in own))
    ok('no cookies and no address of the page', not [a for a in own if 'cookie' in a[3] or a[3].get('referer', '').startswith('https://x.com')])
    everything = ' '.join(a[0] + a[2] + str(a[3]) for a in own).lower()
    ok('nothing somebody read, searched or hid is in it', not [w for w in ('truus', 'bloempot', 'geheim') if w in everything])

    # "Don't use the internet by itself"
    sw.evaluate('chrome.storage.local.set({offline:true})')
    pg.wait_for_timeout(300)
    asked.clear()
    sw.evaluate('update()')
    sw.evaluate('chrome.storage.local.set({community:false})')
    sw.evaluate('chrome.storage.local.set({community:true})')
    for u in ('www.youtube.com/', 'x.com/'):
        pg.goto('https://' + u)
        pg.wait_for_timeout(1200)
    own = [a[0] for a in asked if not a[4] and not a[0].endswith('/favicon.ico')]
    ok('offline: no connection at all', not own, own)
    ok('offline: known AI channels stay hidden', len(pg.query_selector_all('[data-zeef]')) >= 1)

    # Private windows. A test can't allow Zeef there, so this gives the background the same messages.
    saved = lambda: sw.evaluate('chrome.storage.local.get(["stats","aiVideos","heard"])')
    visit = lambda private: sw.evaluate(
        """incognito => { for (const m of [{type:'tally',items:[['posts','code1']]},{type:'aiVideo',id:'abcdefghijk',title:'x'},
          {type:'heard',channel:'@x',video:'abcdefghijk',ai:true}]) onMessage(m, {tab:{incognito}}, () => {}) }""",
        private,
    )
    before = saved()
    visit(True)
    pg.wait_for_timeout(500)
    ok('private window: nothing is saved', saved() == before, saved())
    visit(False)
    pg.wait_for_timeout(500)
    ok('an ordinary window: the same things are saved', 'abcdefghijk' in saved().get('aiVideos', []) and '@x' in saved().get('heard', {}), saved())

    # Delete everything
    o = extension_page(c, sw, 'ui/options.html#privacy', errors=errs)
    ok('the page about privacy opens', o.is_visible('#deleteAll'))
    o.on('dialog', lambda d: d.accept())
    o.click('#deleteAll')
    o.wait_for_timeout(1500)
    left = sw.evaluate('chrome.storage.local.get(null)')
    ok(
        'everything can be deleted',
        not left.get('blocked') and not left.get('knownTexts') and not left.get('names') and not left.get('listText'),
        list(left),
    )
    ok('no errors', not errs, errs)
finish()
