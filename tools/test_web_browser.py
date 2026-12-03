"""Local Chromium/WebKit smoke test. Playwright is a development-only dependency."""
import argparse
import json
import shutil
import threading
from urllib.parse import urlsplit
from serve_web import Handler, MIME, PAGE_CSP, ThreadingHTTPServer

KEY = 'babunivibez.profile.v1'
BIRTH = '1990-03-15'  # Synthetic test profile.


def settled(page, expect):
    """Wait until the daily message has finished its crossfade."""
    expect(page.locator('#daily')).to_be_visible()
    expect(page.locator('#daily')).not_to_have_attribute('aria-busy', 'true')


def run(executable, engine='chromium'):
    from playwright.sync_api import sync_playwright, expect
    hits = []

    class TestHandler(Handler):
        def serve(self, head):
            hits.append((self.command, self.path, self.headers.get('Cookie')))
            super().serve(head)

    with ThreadingHTTPServer(('127.0.0.1', 0), TestHandler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        origin = f'http://127.0.0.1:{server.server_port}'
        try:
            with sync_playwright() as p:
                browser = getattr(p, engine).launch(executable_path=executable, headless=True)
                context = browser.new_context(viewport={'width': 390, 'height': 844})
                errors, external = [], []
                context.on('request', lambda r: external.append(r.url)
                           if urlsplit(r.url).netloc != urlsplit(origin).netloc else None)
                page = context.new_page()
                page.on('pageerror', lambda e: errors.append(str(e)))
                response = page.goto(origin + '/')
                assert response.headers['content-security-policy'] == PAGE_CSP
                assert response.headers['x-content-type-options'] == 'nosniff'
                expect(page.locator('#welcome')).to_be_visible()
                assert not page.evaluate("document.getElementById('update-dialog').open")  # no update on a first visit
                expect(page.locator('#offline-state')).to_have_text('Offline ready', timeout=20000)
                expect(page.locator('#settings-header')).to_be_hidden()
                expect(page.locator('#language')).to_be_hidden()
                expect(page.locator('#credits')).to_be_hidden()
                expect(page.locator('#settings-button')).to_be_visible()
                assert page.evaluate('!!navigator.serviceWorker.controller')
                assert page.evaluate('''async () => {
                    const names = await caches.keys();
                    const cache = await caches.open(names.find(n => n.startsWith('babunivibez:')));
                    return (await cache.keys()).length;
                }''') == len(MIME) - 1
                page.locator('#birthday').fill(BIRTH)
                page.locator('#birthday-form button[type=submit]').click()
                expect(page.locator('#daily')).to_be_visible()
                initial = page.locator('#message').inner_text()
                assert initial.strip()
                profile = json.loads(page.evaluate('(key) => localStorage.getItem(key)', KEY))
                assert profile['birth'] == BIRTH and len(profile['seed']) == 32
                expect(page.locator('#settings-info')).to_be_hidden()
                page.evaluate('Promise.all(document.getAnimations().map(a => a.finished.catch(() => null))).then(() => true)')  # layout after the rise-in
                assert page.locator('#today').bounding_box()['y'] < page.locator('#daily .sun').bounding_box()['y']
                assert page.locator('#copy').get_attribute('aria-label') == 'Copy'
                expect(page.locator('#source')).to_be_visible()
                page.locator('#source').click()
                expect(page.locator('#details')).to_be_visible()
                assert page.locator('#details-body article').count() > 0
                page.locator('#details .close').click()
                page.locator('#settings-button').click()
                expect(page.locator('#settings-header')).to_be_visible()
                expect(page.locator('#language')).to_be_visible()
                expect(page.locator('#project-link')).to_have_attribute('href', 'https://www.babuni.dev/')
                page.locator('#credits').click()
                expect(page.locator('#details')).to_be_visible()
                assert page.locator('#details-body article').count() > 0
                close = page.locator('#details .close')
                page.evaluate('Promise.all(document.getAnimations().map(a => a.finished.catch(() => null))).then(() => true)')  # dialog fade-in done
                before = close.bounding_box()
                page.locator('#details-body').evaluate('(el) => el.scrollTop = el.scrollHeight')
                assert page.locator('#details-body').evaluate('(el) => el.scrollTop') > 0
                after = close.bounding_box()
                assert abs(after['y'] - before['y']) < 1 and abs(after['x'] - before['x']) < 1
                close.click()
                page.locator('#settings-button').click()
                expect(page.locator('#settings-info')).to_be_hidden()
                # The normal reload must use the cached app and real Web Crypto.
                context.set_offline(True)
                page.reload(wait_until='load')
                expect(page.locator('#daily')).to_be_visible()
                expect(page.locator('#message')).to_have_text(initial)
                expect(page.locator('#offline-state')).to_have_text('Offline ready', timeout=10000)
                # Shared links often carry a query string; they must open the cached app offline too.
                page.goto(origin + '/?utm_source=test', wait_until='load')
                expect(page.locator('#daily')).to_be_visible()
                expect(page.locator('#message')).to_have_text(initial)
                # Language selection must work while disconnected and survive reload.
                page.locator('#settings-button').click()
                page.locator('#language').select_option('de')
                settled(page, expect)
                expect(page.locator('#offline-state')).to_have_text('Offline bereit')
                assert page.locator('html').get_attribute('lang') == 'de'
                german = page.locator('#message').inner_text()
                assert german.strip() and german != initial
                assert page.locator('#translation-note').count() == 0
                page.reload(wait_until='load')
                expect(page.locator('#message')).to_have_text(german)
                expect(page.locator('#offline-state')).to_have_text('Offline bereit', timeout=10000)
                expect(page.locator('#language')).to_be_hidden()
                page.locator('#settings-button').click()
                page.locator('#language').select_option('sv')
                settled(page, expect)
                assert page.locator('html').get_attribute('lang') == 'sv'
                assert page.locator('#message').inner_text() != initial
                assert page.locator('#copy').get_attribute('aria-label') == 'Kopiera'
                expect(page.locator('#offline-state')).to_have_text('Redo offline')
                page.locator('#language').select_option('fr')
                settled(page, expect)
                assert page.locator('html').get_attribute('lang') == 'fr'
                french = page.locator('#message').inner_text()
                assert french.strip() and french != initial
                assert page.locator('#copy').get_attribute('aria-label') == 'Copier'
                expect(page.locator('#offline-state')).to_have_text('Prêt hors ligne')
                page.locator('#source').click()
                expect(page.locator('#details-title')).to_have_text('Source')
                expect(page.locator('#details-body article').first).to_be_visible()
                page.locator('#details .close').click()
                page.reload(wait_until='load')
                expect(page.locator('#message')).to_have_text(french)
                expect(page.locator('#offline-state')).to_have_text('Prêt hors ligne', timeout=10000)
                assert page.locator('html').get_attribute('lang') == 'fr'
                assert json.loads(page.evaluate('(key) => localStorage.getItem(key)', KEY)) == profile
                page.locator('#settings-button').click()
                page.locator('#language').select_option('lt')
                settled(page, expect)
                assert page.locator('html').get_attribute('lang') == 'lt'
                lithuanian = page.locator('#message').inner_text()
                assert lithuanian.strip() and lithuanian != initial
                assert page.locator('#copy').get_attribute('aria-label') == 'Kopijuoti'
                expect(page.locator('#offline-state')).to_have_text('Paruošta naudoti be interneto')
                page.locator('#source').click()
                expect(page.locator('#details-title')).to_have_text('Šaltinis')
                expect(page.locator('#details-body article').first).to_be_visible()
                page.locator('#details .close').click()
                page.reload(wait_until='load')
                expect(page.locator('#message')).to_have_text(lithuanian)
                expect(page.locator('#offline-state')).to_have_text('Paruošta naudoti be interneto', timeout=10000)
                assert page.locator('html').get_attribute('lang') == 'lt'
                assert json.loads(page.evaluate('(key) => localStorage.getItem(key)', KEY)) == profile
                page.locator('#settings-button').click()
                page.locator('#language').select_option('es')
                settled(page, expect)
                assert page.locator('html').get_attribute('lang') == 'es'
                spanish = page.locator('#message').inner_text()
                assert spanish.strip() and spanish != initial
                assert page.locator('#copy').get_attribute('aria-label') == 'Copiar'
                expect(page.locator('#offline-state')).to_have_text('Listo sin conexión')
                page.locator('#source').click()
                expect(page.locator('#details-title')).to_have_text('Fuente')
                expect(page.locator('#details-body article').first).to_be_visible()
                page.locator('#details .close').click()
                page.reload(wait_until='load')
                expect(page.locator('#message')).to_have_text(spanish)
                expect(page.locator('#offline-state')).to_have_text('Listo sin conexión', timeout=10000)
                assert page.locator('html').get_attribute('lang') == 'es'
                assert json.loads(page.evaluate('(key) => localStorage.getItem(key)', KEY)) == profile
                page.locator('#settings-button').click()
                page.locator('#language').select_option('en')
                expect(page.locator('#message')).to_have_text(initial)
                expect(page.locator('#settings')).to_be_visible()
                # The arrows below the actions step through the languages in menu order and wrap around.
                page.locator('#language-next').click()
                settled(page, expect)
                expect(page.locator('#message')).to_have_text(german)
                assert page.locator('html').get_attribute('lang') == 'de'
                assert page.locator('#language').input_value() == 'de'
                assert page.locator('#language-next').get_attribute('aria-label') == 'Nächste Sprache'
                page.locator('#language-prev').click()
                page.locator('#language-prev').click()
                settled(page, expect)
                expect(page.locator('#message')).to_have_text(spanish)
                assert page.locator('html').get_attribute('lang') == 'es'
                page.locator('#language-next').click()
                settled(page, expect)
                expect(page.locator('#message')).to_have_text(initial)
                assert page.locator('html').get_attribute('lang') == 'en'
                page.locator('#edit').click()
                page.locator('#birthday').fill('2000-02-29')
                page.locator('#birthday-form button[type=submit]').click()
                expect(page.locator('#daily')).to_be_visible()
                updated = json.loads(page.evaluate('(key) => localStorage.getItem(key)', KEY))
                assert updated == {'birth': '2000-02-29', 'seed': profile['seed']}
                page.locator('#settings-button').click()
                page.locator('#erase').click()
                expect(page.locator('#welcome')).to_be_visible()
                expect(page.locator('#settings')).to_be_hidden()
                assert page.evaluate('(key) => localStorage.getItem(key)', KEY) is None
                page.reload(wait_until='load')
                expect(page.locator('#welcome')).to_be_visible()
                expect(page.locator('#offline-state')).to_have_text('Offline ready', timeout=10000)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert not errors, errors
                assert not external, external
                allowed = {'/' + name for name in MIME} | {'/'}
                assert all(method in ('GET', 'HEAD') and path in allowed and not cookie
                           for method, path, cookie in hits), hits
                assert all(BIRTH not in path and profile['seed'] not in path for _, path, _ in hits)
                print(f'PASS: {engine} {browser.version}; offline reload, stable message, language arrows, edit, erase, credits, headers, public-only requests ({len(hits)}), mobile viewport')
                context.close()
                browser.close()
        finally:
            server.shutdown()
            thread.join()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium', default=shutil.which('chromium') or shutil.which('chromium-browser'))
    parser.add_argument('--bundled', action='store_true', help='Use Playwright-installed Chromium')
    parser.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    args = parser.parse_args()
    run(None if args.bundled or args.engine == 'webkit' else args.chromium, args.engine)
