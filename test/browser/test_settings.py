"""The popup, the welcome page and the settings (Chromium)."""

from common import TEXT, chromium, extension, extension_page, finish, ok, shot, until
from pages import LIST


def serve(r):
    r.fulfill(body=LIST)


errs = []
with chromium(extension(), serve) as (c, sw):
    get = lambda k: sw.evaluate('k=>chrome.storage.local.get(k)', k)
    page = lambda path, w=800, h=900: extension_page(c, sw, path, w, h, errs)
    sw.evaluate('chrome.storage.local.set({blocked:["https://www.youtube.com/@Mine"]})')
    q = page('ui/popup.html', 340, 560)
    q.click('#sieve')
    q.wait_for_timeout(200)
    ok('popup: the sieve switches Zeef off', get('enabled')['enabled'] is False and q.get_attribute('#sieve', 'aria-checked') == 'false')
    q.keyboard.press('Space')
    q.wait_for_timeout(200)
    ok('popup: and on again with the keyboard', get('enabled')['enabled'] is True)
    # the welcome page opened by itself after installing
    ok('welcome page after installing', any(x.url.endswith('options.html#welcome') for x in c.pages), [x.url for x in c.pages])
    q = page('ui/options.html#welcome')
    ok('welcome: only two questions', q.is_visible('#level') and q.is_visible('#looks') and q.is_visible('#done') and not q.is_visible('#menu'))
    shot(q, 'welcome', full_page=True)
    q.evaluate('chrome.permissions.request = async () => window.answer')  # a test can't click on the browser's own question
    on = lambda: sorted(
        k
        for k, v in get(['labels', 'aiSites', 'artists', 'summaries', 'community', 'hashtags', 'titles', 'voice', 'images', 'everyPage']).items()
        if v
    )

    def slide(key):
        q.focus('#level')
        q.keyboard.press(key)
        q.wait_for_timeout(250)

    ok('slider: starts in the middle', q.input_value('#level') == '2' and q.inner_text('#levelText') == TEXT['levelBalancedText'])
    slide('ArrowLeft')
    ok('slider: only when certain', on() == ['labels', 'summaries'], on())
    slide('End')
    usual = ['aiSites', 'artists', 'community', 'hashtags', 'labels', 'summaries', 'voice']
    ok('slider: the last step waits for permission', on() == usual and q.is_visible('#levelAllow'), on())
    q.click('#levelAllow')
    q.wait_for_timeout(200)
    ok('slider: no permission is explained', q.inner_text('#levelText') == TEXT['levelRefused'] and on() == usual, on())
    q.evaluate('() => { window.answer = true; chrome.permissions.contains = async () => true }')
    q.click('#levelAllow')
    q.wait_for_timeout(300)
    ok('slider: with permission everything is on', on() == sorted([*usual, 'images', 'everyPage']) and not q.is_visible('#levelAllow'), on())
    q.click('#levelNames button:nth-child(2)')
    q.wait_for_timeout(250)
    ok('slider: back to the middle by its name', on() == usual and q.input_value('#level') == '2', on())
    q.click('#more')
    ok('welcome: more settings', q.is_visible('#menu') and not q.is_visible('#done'))
    q.check('input[value=blur]')
    q.wait_for_timeout(200)
    ok('settings: a look is saved at once', get('mode')['mode'] == 'blur' and q.locator('.example').count() == 4)
    ok('menu: four pages', q.locator('#menu a').count() == 4)
    ok('everything rare is folded up', q.locator('details[open]').count() == 0)
    for name in ('find', 'database', 'share', 'more'):
        q.click(f'#menu [href="#{name}"]')
        q.wait_for_timeout(150)
        seen = set(q.evaluate('[...document.querySelectorAll("[data-page]")].filter(s => s.offsetHeight).map(s => s.dataset.page)'))
        current = q.evaluate('[...document.querySelectorAll("#menu [aria-current]")].map(a => a.hash)')
        ok(f'menu: {name}', seen == {name} and current == [f'#{name}'], (seen, current))
        height = q.evaluate('document.documentElement.scrollHeight')
        ok(f'a short page: {name}', height < 1110, height)
        shot(q, f'settings-{name}', full_page=True)
    q.go_back()
    q.wait_for_timeout(100)
    ok('menu: the Back button works', q.is_visible('[data-page=share]'))
    links = q.evaluate('["idea", "problem", "github"].map(id => document.getElementById(id).href)')
    ok('links to GitHub', all(l.startswith('https://github.com/Riktastic/Zeef') for l in links) and 'template=idea.md' in links[0], links)
    q.click('#menu [href="#find"]')
    q.click('[data-part=own] summary')
    ok('own AI: none chosen at first', q.inner_text('#ownAiCount') == TEXT['ownAiNone'])
    shot(q, 'settings-own-ai', full_page=True)
    q.check('#ownAi [value=gemini]')
    q.check('#ownAi [value=copilot]')
    q.wait_for_timeout(300)
    ok('own AI: chosen and named', get('ownAi')['ownAi'] == ['gemini', 'copilot'] and q.inner_text('#ownAiCount') == 'Gemini, Copilot')
    r = extension_page(c, sw, 'ui/options.html', errors=errs)  # any page of Zeef, to pretend that a tab with Google is open
    r.add_init_script(
        "chrome.tabs.query=async()=>[{id:1}];chrome.tabs.sendMessage=async()=>({count:1,posts:false,name:'Google Search',site:'google'})"
    )
    r.set_viewport_size({'width': 340, 'height': 585})
    r.goto(r.url.split('/ui/')[0] + '/ui/popup.html')
    r.wait_for_timeout(400)
    ok('popup: names the AI of this website', r.is_checked('#aiOn') and 'Gemini' in r.inner_text('#aiName'))
    shot(r, 'popup-own-ai')
    r.uncheck('#aiOn')
    r.wait_for_timeout(300)
    ok('popup: switches one off, the other stays', get('ownAi')['ownAi'] == ['copilot'] and q.inner_text('#ownAiCount') == 'Copilot')
    r.close()
    q.click('[data-part=own] summary')
    for part, page_ in (('stats', 'database'), ('experiments', 'more'), ('updates', 'more')):
        q.goto(q.url.split('#')[0] + '#' + part)
        q.wait_for_timeout(200)
        ok(f'an address opens its folded part: {part}', q.locator(f'[data-page={page_}] [data-part={part}][open]').count() == 1)
    q.click('#menu [href="#find"]')
    youtube = q.locator('details', has=q.locator('[data-key=channels]'))
    ok(
        'a folded part says how much is on',
        youtube.locator('.count').inner_text() == TEXT['foldOn'].replace('$1', '2').replace('$2', '3'),
        youtube.locator('.count').inner_text(),
    )
    youtube.locator('summary').click()
    q.uncheck('[data-key=channels]')
    ok('settings: a detail goes with its switch', not q.is_visible('[data-key=community]') and q.is_visible('[data-key=voicePause]'))
    ok('settings: an own choice is recognised', q.inner_text('#levelText') == TEXT['levelOwn'])
    ok('and the number changes with it', youtube.locator('.count').inner_text().startswith('1'), youtube.locator('.count').inner_text())
    q.check('[data-key=channels]')
    q.goto(q.url.split('#')[0] + '#lists')
    box = q.locator('[data-list=blocked]')

    def add(t):
        box.locator('input').fill(t)
        box.locator('input').press('Enter')
        q.wait_for_timeout(300)

    add('https://www.youtube.com/@Two')
    add('three')
    ok('settings: add a channel by address or name', get('blocked')['blocked'][-2:] == ['@two', '@three'], get('blocked'))
    add('not a channel!')
    ok('settings: a wrong name is explained', box.locator('.problem').is_visible() and len(get('blocked')['blocked']) == 3, get('blocked'))
    q.locator('#dbRows li', has_text='@three').locator('button').click()
    q.wait_for_timeout(300)
    ok('settings: show again', '@three' not in get('blocked')['blocked'] and q.locator('#dbRows li').count() == 2)
    q.set_viewport_size({'width': 360, 'height': 740})
    ok('settings fit on a phone', q.evaluate('document.documentElement.scrollWidth') <= 360, q.evaluate('document.documentElement.scrollWidth'))
    shot(q, 'settings-phone', full_page=True)
    ok('no script errors', not errs, errs)
for language, state in (('nl', 'Zeef staat aan'), ('de', 'Zeef ist an'), ('fr', 'Zeef est activé'), ('es', 'Zeef está activado')):
    with chromium(extension(), serve, language=language) as (c, sw):
        q = extension_page(c, sw, 'ui/popup.html', 340, 600)
        until(q, lambda: q.inner_text('#state'))  # slow computers need a moment
        right = q.inner_text('#state') == state and q.evaluate('document.documentElement.lang') == language
        ok(f'the language of the browser: {language}', right, q.inner_text('#state'))
        # dark and light follow the browser, also while the window is open
        paper = lambda: q.evaluate('getComputedStyle(document.body).backgroundColor')
        q.emulate_media(color_scheme='light')
        light = paper()
        q.emulate_media(color_scheme='dark')
        ok(f'dark and light by itself: {language}', paper() != light, (light, paper()))
        shot(q, f'popup-dark-{language}')
        q = extension_page(c, sw, 'ui/options.html#welcome', 360, 740)
        wide = []
        for page in ('welcome', 'find', 'database', 'stats', 'lists', 'share', 'experiments', 'updates', 'filters'):
            q.goto(q.url.split('#')[0] + '#' + page)
            q.reload()
            q.wait_for_timeout(300)
            if q.evaluate('document.documentElement.scrollWidth') > 360:
                wide.append(page)
            if page in ('welcome', 'find'):
                shot(q, f'{page}-{language}', full_page=True)
        ok(f'long words fit on a phone: {language}', not wide, wide)
finish()
