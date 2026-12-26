"""The edition without the voice check: nothing may point at files that aren't there (Chromium)."""

from common import chromium, extension, extension_page, finish, ok
from pages import LIST, P


def serve(r):
    u = r.request.url
    r.fulfill(body=LIST if 'githubusercontent' in u else '<!doctype html><body>' + P['x.com/'], content_type='text/html; charset=utf-8')


errs = []
with chromium(extension(), serve) as (c, sw):
    ok('this is the edition without voices', sw.evaluate('Zeef.HAS_VOICE') is False)
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('https://x.com/')
    pg.wait_for_timeout(1000)
    ok('posts are hidden', pg.evaluate('document.querySelectorAll("[data-zeef]").length') == 1)
    page = extension_page(c, sw, 'ui/options.html', errors=errs)
    page.click('#menu [href="#find"]')
    ok('the settings show no voice switches', page.locator('[data-voice]').count() == 3 and not page.locator('[data-voice]:visible').count())
    answer = sw.evaluate('new Promise(r => handlers.hear({ audio: "" }).then(r, e => r(e.message)))')
    ok('asking for a voice check gives an error, not a verdict', 'no voice check' in str(answer), answer)
    ok('no script errors', not errs, errs)
finish()
