"""Shared by all browser tests: reporting results, and starting Chromium with Zeef in it."""

import json
import os
import re
import shutil
import sys
import tempfile
from contextlib import contextmanager

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
FIXTURES = os.path.join(ROOT, 'test/fixtures')
SHOTS = os.path.join(ROOT, 'test/browser/screenshots')  # look here when a test fails
os.makedirs(SHOTS, exist_ok=True)
os.chdir(ROOT)

# The texts people see, so that rewording one doesn't break a test.
TEXT = {key: value['message'] for key, value in json.load(open('src/_locales/en/messages.json', encoding='utf8')).items()}
failed = []


def ok(name, good, details=''):
    """Reports one check. The details are only shown when it fails."""
    if not good:
        failed.append(name)
    print('PASS' if good else 'FAIL', name, details if not good else '', flush=True)


def finish():
    """The last line of every test: tells the computer whether everything went well."""
    sys.exit(1 if failed else 0)


def shot(page, name, **options):
    page.screenshot(path=f'{SHOTS}/{name}.png', **options)


def extension(change=None, all_sites=False):
    """A copy of dist/chromium. "change" may damage it. "all_sites" gives the permission that a test can't click on."""
    folder = os.path.join(tempfile.mkdtemp(), 'zeef')
    shutil.copytree('dist/chromium', folder)
    if change:
        change(folder)
    if all_sites:
        with open(f'{folder}/manifest.json', encoding='utf8') as f:
            manifest = json.load(f)
        manifest['host_permissions'] = ['*://*/*']
        with open(f'{folder}/manifest.json', 'w', encoding='utf8') as f:
            json.dump(manifest, f)
    return folder


@contextmanager
def chromium(folder, serve=None, args=(), language='en'):
    """Starts Chromium with the extension. "serve" answers every request to a website.
    Gives (browser, background): scripts in "background" run inside Zeef."""
    with sync_playwright() as p:
        browser = p.chromium.launch_persistent_context(
            tempfile.mkdtemp(),
            channel='chromium',
            headless=True,
            env={**os.environ, 'LANGUAGE': language},
            args=[f'--disable-extensions-except={folder}', f'--load-extension={folder}', '--no-sandbox', f'--lang={language}', *args],
        )
        if serve:
            browser.route(re.compile('^https?://'), serve)
        background = browser.service_workers[0] if browser.service_workers else browser.wait_for_event('serviceworker')
        # Installing opens the welcome page. Wait for it, or on a slow computer it takes the front spot in the middle of a test.
        for _ in range(100):
            if any('options.html' in page.url for page in browser.pages):
                break
            browser.pages[0].wait_for_timeout(100)
        yield browser, background
        browser.close()


def extension_page(browser, background, path, width=800, height=900, errors=None):
    """Opens a page of Zeef itself, such as ui/popup.html."""
    page = browser.new_page()
    page.set_viewport_size({'width': width, 'height': height})
    if errors is not None:
        page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f"chrome-extension://{background.url.split('/')[2]}/{path}")
    page.wait_for_timeout(500)
    return page


def until(page, check, seconds=30):
    """Waits until check() is true. Playwright's wait_for_function is no option: Zeef's own pages forbid code from a text."""
    for _ in range(seconds * 10):
        if check():
            return True
        page.wait_for_timeout(100)
    return False


def presser(browser, page):
    """Zeef's panel is closed to scripts of the page, and to tests. This finds its buttons the way a screen reader does."""
    cdp = browser.new_cdp_session(page)
    cdp.send('DOM.enable')
    cdp.send('Accessibility.enable')

    def press(name, role='button'):
        for n in cdp.send('Accessibility.getFullAXTree')['nodes']:
            if n.get('name', {}).get('value') and n['name']['value'].startswith(name) and n.get('backendDOMNodeId') and n['role']['value'] == role:
                q = cdp.send('DOM.getBoxModel', {'backendNodeId': n['backendDOMNodeId']})['model']['content']
                page.mouse.click((q[0] + q[4]) / 2, (q[1] + q[5]) / 2)
                page.wait_for_timeout(150)
                return True

    return press
