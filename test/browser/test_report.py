"""Hiding and reporting a post, the warning when a site changed, and site rules that update themselves (Chromium)."""

import json

from common import TEXT, chromium, extension, finish, ok, shot

bundled = json.load(open('rules.json'))
remote = {'body': '{}'}
SECRET = ['Jan Jansen', 'jan-jansen', 'geheim bericht', '7123456789', 'licdn', '0612345678', 'jan@', 'Piet']


def post(i, extra=''):
    return f'''<div class="fie-impression new-post-{i}7123456789" data-id="urn:li:activity:7123456789" data-author="Jan Jansen" id="ember7123456789" style="min-height:260px">
 <a href="/in/jan-jansen/?tracking=1" aria-label="Profiel van Jan Jansen"><img src="https://media.licdn.com/jan.jpg" alt="Jan Jansen"></a><span title="jan@example.com">Jan Jansen</span>
 <p>geheim bericht 0612345678 over AI van Piet</p>{extra}</div>'''


OLD = (
    '<html lang=nl><body>'
    + ''.join(post(i) for i in range(6))
    + post(9, '<button data-test-id="cr-badge" aria-label="Gemaakt met behulp van AI"><svg></svg></button>')
)
NEW = OLD.replace('data-id=', 'data-x=')  # the site changed: Zeef no longer sees posts
page = {'www.linkedin.com/feed/': OLD}


def own_rules(folder):
    with open(f"{folder}/config.js", "a") as f:
        f.write("globalThis.Zeef.RULES_URL = 'https://raw.githubusercontent.com/Override92/test/rules.json';")  # an address the test may use


def serve(r):
    u = r.request.url.split('://')[1].split('?')[0]
    if u.endswith('rules.json'):
        return r.fulfill(body=remote['body'])
    if u.endswith('.txt'):
        return r.fulfill(body=''.join(f'@f{i}\n' for i in range(200)))
    r.fulfill(body='<!doctype html>' + page.get(u, ''), content_type='text/html; charset=utf-8')


with chromium(extension(own_rules), serve) as (c, sw):
    pg = c.new_page()
    pg.set_viewport_size({'width': 1000, 'height': 760})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    ask = lambda t: sw.evaluate('t=>chrome.tabs.query({active:true,lastFocusedWindow:true}).then(x=>chrome.tabs.sendMessage(x[0].id,{type:t}))', t)
    go = lambda: (pg.goto('https://www.linkedin.com/feed/'), pg.bring_to_front())
    # 1. the report. The panel is closed to the page, so the test reaches it with the mouse and the clipboard.
    c.grant_permissions(['clipboard-read', 'clipboard-write'], origin='https://www.linkedin.com')
    go()
    pg.wait_for_timeout(600)
    ask('report')
    pg.wait_for_timeout(200)
    url = pg.url
    pg.locator('.fie-impression').last.scroll_into_view_if_needed()
    pg.mouse.move(200, 640)
    pg.wait_for_timeout(150)
    shot(pg, 'report1')
    pg.mouse.click(30, 640)
    pg.wait_for_timeout(300)
    shot(pg, 'report2')
    ok('picking a post does not follow links', pg.url == url)
    cdp = c.new_cdp_session(pg)
    cdp.send('DOM.enable')
    cdp.send('Accessibility.enable')

    def press(name, role='button'):
        for n in cdp.send('Accessibility.getFullAXTree')['nodes']:
            if n.get('name', {}).get('value') and n['name']['value'].startswith(name) and n.get('backendDOMNodeId') and n['role']['value'] == role:
                q = cdp.send('DOM.getBoxModel', {'backendNodeId': n['backendDOMNodeId']})['model']['content']
                pg.mouse.click((q[0] + q[4]) / 2, (q[1] + q[5]) / 2)
                pg.wait_for_timeout(150)
                return True

    press(TEXT['doReport'])
    press(TEXT['repCopy'])
    r1 = pg.evaluate('navigator.clipboard.readText()')
    ok('the report contains the structure', 'data-test-id="cr-badge"' in r1 and 'urn:li:activity:"' in r1 and 'AI, but not hidden' in r1, r1[:300])
    ok('and no private text', not [s for s in SECRET if s.lower() in r1.lower()], [s for s in SECRET if s.lower() in r1.lower()])
    ok('an unknown label waits for a tick', 'Gemaakt met behulp van AI' not in r1 and press('Gemaakt met behulp van AI', 'checkbox'))
    press(TEXT['repCopy'])
    r2 = pg.evaluate('navigator.clipboard.readText()')
    ok('and is copied after it', 'aria-label: “Gemaakt met behulp van AI”' in r2)
    shot(pg, 'report3')
    press(TEXT['back'])
    shot(pg, 'report4')
    press(TEXT['doAccount'])
    pg.wait_for_timeout(700)
    a = sw.evaluate('chrome.storage.local.get("accounts")')
    ok('hide the account from the panel', a.get('accounts') == ['linkedin:/in/jan-jansen'], a)
    sw.evaluate('chrome.storage.local.remove("accounts")')
    pg.wait_for_timeout(300)
    pg.wait_for_timeout(100)
    ask('report')
    pg.wait_for_timeout(200)
    sw.evaluate('chrome.storage.local.set({accounts:["linkedin:/in/jan-jansen"]})')
    pg.wait_for_timeout(700)
    pg.mouse.click(30, 640)
    pg.wait_for_timeout(300)
    shot(pg, 'report5')
    press(TEXT['doShow'])
    pg.wait_for_timeout(600)
    a = sw.evaluate('chrome.storage.local.get("accounts")')
    ok('"Show this post" also takes the account off the list', a.get('accounts') == [] and not pg.query_selector('[data-zeef]'), a)
    ask('report')
    pg.wait_for_timeout(200)
    pg.keyboard.press('Escape')
    ok('Escape closes it', pg.evaluate('!document.querySelector("#zeef-report")&&!document.documentElement.hasAttribute("data-zeef-pick")'))
    # 2. the warning
    pg.wait_for_timeout(21500)
    ok('no warning on a working site', not pg.query_selector('#zeef-note'))
    page['www.linkedin.com/feed/'] = NEW
    go()
    pg.wait_for_timeout(15000)
    ok('no hasty warning', not pg.query_selector('#zeef-note'))
    pg.wait_for_timeout(9500)
    t = pg.evaluate('document.querySelector("#zeef-note")?.innerText||""')
    ok('warning after the site changed', t.startswith(TEXT['noteBroken'].split('$')[0]) and 'LinkedIn' in t, t)
    shot(pg, 'warn')
    ok(
        'mark on the button',
        sw.evaluate('chrome.tabs.query({active:true,lastFocusedWindow:true}).then(x=>chrome.action.getBadgeText({tabId:x[0].id}))') == '!',
    )
    ok('the popup knows it too', ask('page')['broken'])
    # 3. new rules repair it, without a new version
    fix = json.loads(json.dumps(bundled))
    fix['version'] += 1
    fix['sites']['linkedin']['posts'] = '[data-x^="urn:li:activity"]'
    fix['labels'].append('gemaakt met behulp van ai')
    bad = json.loads(json.dumps(fix))
    bad['sites']['linkedin']['css'] = ['x{}body{display:none}']
    remote['body'] = json.dumps(bad)
    r = sw.evaluate('refreshRules()')
    ok('a strange file is refused', not r['ok'] and 'refused' in r['error'], r)
    remote['body'] = json.dumps(fix)
    r = sw.evaluate('refreshRules()')
    pg.wait_for_timeout(900)
    ok('new rules work in the open page', r['ok'] and pg.evaluate('document.querySelectorAll("[data-zeef]").length') == 1, r)
    ok('the warning is gone', not pg.query_selector('#zeef-note'))
    sw.evaluate('chrome.storage.local.set({autoRules:false})')
    pg.wait_for_timeout(700)
    ok('switching updates off restores the built-in rules', pg.evaluate('document.querySelectorAll("[data-zeef]").length') == 0)
    # a login page must not warn
    page['www.linkedin.com/feed/'] = '<div style="height:4000px"><input type=password></div>'
    sw.evaluate('chrome.storage.local.remove("warned")')
    go()
    pg.wait_for_timeout(23000)
    ok('no warning on a login page', not pg.query_selector('#zeef-note'))
    ok('no script errors', not errs, errs)
finish()
