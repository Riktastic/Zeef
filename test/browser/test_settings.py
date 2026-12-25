"""The popup, the welcome page and the settings (Chromium)."""

from common import chromium, extension, extension_page, finish, ok, shot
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
    ok('welcome: only the first choices', q.is_visible('#done') and not q.is_visible('[data-list=blocked]'))
    q.click('#more')
    ok('welcome: more settings', q.is_visible('[data-list=blocked]') and not q.is_visible('#done'))
    q.check('input[value=blur]')
    q.wait_for_timeout(200)
    ok('settings: a look is saved at once', get('mode')['mode'] == 'blur' and q.get_attribute('#demo', 'data-look') == 'blur')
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
    box.locator('li button').last.click()
    q.wait_for_timeout(300)
    ok('settings: show again', '@three' not in get('blocked')['blocked'] and box.locator('li').count() == 2)
    q.set_viewport_size({'width': 360, 'height': 740})
    ok('settings fit on a phone', q.evaluate('document.documentElement.scrollWidth') <= 360, q.evaluate('document.documentElement.scrollWidth'))
    # texts in another language, and dark colours
    ok('no script errors', not errs, errs)
with chromium(extension(), serve, language='nl') as (c, sw):
    q = extension_page(c, sw, 'ui/popup.html', 340, 600)
    ok(
        'Dutch texts in a Dutch browser',
        q.inner_text('#state') == 'Zeef staat aan' and q.evaluate('document.documentElement.lang') == 'nl',
        q.inner_text('#state'),
    )
    q.emulate_media(color_scheme='dark')
    shot(q, 'popup-dark-dutch')
finish()
