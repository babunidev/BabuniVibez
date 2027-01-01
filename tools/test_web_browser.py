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


# Simulates an installed app with a browser push service, so the reminder flow can run headless.
FAKE_PUSH = """
(() => {
  const real = window.matchMedia.bind(window);
  window.matchMedia = q => q.includes('display-mode: standalone')
    ? {matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}} : real(q);
  let permission = 'default', subscription = null;
  const N = window.Notification || function Notification() {};
  Object.defineProperty(N, 'permission', {configurable: true, get: () => permission});
  N.requestPermission = async () => (permission = 'granted');
  window.Notification = N;
  window.PushManager = window.PushManager || function PushManager() {};
  const manager = {
    getSubscription: async () => subscription,
    subscribe: async () => (subscription = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/synthetic-device',
      toJSON() { return {endpoint: this.endpoint, keys: {p256dh: 'BSyntheticKey', auth: 'SyntheticAuth'}}; },
      unsubscribe: async () => { subscription = null; return true; }}),
  };
  Object.defineProperty(ServiceWorkerRegistration.prototype, 'pushManager', {configurable: true, get: () => manager});
  navigator.canShare = data => !!data;
  navigator.share = async data => { window.__shared = {text: data.text, files: (data.files || []).map(f => [f.name, f.type, f.size])}; };
})();
"""


def stored_notes(page):
    return page.evaluate("""() => new Promise(resolve => {
        const open = indexedDB.open('babunivibez', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('notes');
        open.onsuccess = () => {
            const get = open.result.transaction('notes').objectStore('notes').get('daily');
            get.onsuccess = () => { open.result.close(); resolve(get.result || null); };
        };
    })""")


def run_reminder(browser, origin, expect, calls):
    """calls is filled by the test server's simulated reminder API, in arrival order."""
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    context.add_init_script(FAKE_PUSH)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(origin + '/')
    expect(page.locator('#offline-state')).to_have_text('Offline ready', timeout=20000)
    page.locator('#birthday').fill(BIRTH)
    page.locator('#birthday-form button[type=submit]').click()
    expect(page.locator('#reminder-step')).to_be_visible()
    expect(page.locator('#reminder-title')).to_have_text('Would you like a daily reminder?')
    page.locator('#reminder-yes').click()
    page.locator('#reminder-start-time').fill('07:45')
    page.locator('#reminder-form button[type=submit]').click()
    settled(page, expect)
    expect(page.locator('#status')).to_have_text('Reminder saved.')
    puts = [json.loads(body) for method, path, body in calls if method == 'PUT']
    assert [c[:2] for c in calls] == [('GET', 'key'), ('PUT', 'subscription')], calls
    assert set(puts[0]) == {'endpoint', 'keys', 'time', 'zone'} and puts[0]['time'] == '07:45', puts
    profile = json.loads(page.evaluate('(key) => localStorage.getItem(key)', KEY))
    assert all(BIRTH not in (b or '') and profile['seed'] not in (b or '') for _, _, b in calls), 'no profile data sent'
    notes = stored_notes(page)
    assert notes['lang'] == 'en' and len(notes['days']) == 60 and all(v.strip() for v in notes['days'].values())
    assert all('\n' not in v for v in notes['days'].values()), 'quotes: words and author only'
    # Share: message, attribution and app link as text, plus a PNG card in the app's look.
    page.locator('#share').click()
    for _ in range(50):
        shared = page.evaluate('window.__shared || null')
        if shared:
            break
        page.wait_for_timeout(100)
    assert shared['text'].startswith(page.evaluate('document.getElementById("message").textContent').split('\n')[0][:20]), shared
    assert shared['text'].endswith('Your own daily thought: https://vibez.babuni.dev/'), shared['text']
    assert shared['files'] and shared['files'][0][:2] == ['babunivibez.png', 'image/png'] and shared['files'][0][2] > 20000, shared
    page.locator('#settings-button').click()
    # The question mark explains how the message is chosen.
    page.locator('#help').click()
    expect(page.locator('#details-title')).to_have_text('How BabuniVibez works')
    assert page.locator('#details-body p').count() == 7
    page.locator('#details .close').click()
    expect(page.locator('#details')).to_be_hidden()
    expect(page.locator('#reminder-toggle')).to_be_checked()
    expect(page.locator('#reminder-time')).to_have_value('07:45')
    page.locator('#reminder-time').fill('21:10')
    page.locator('#reminder-time').dispatch_event('change')
    expect(page.locator('#status')).to_have_text('Reminder saved.')
    assert json.loads(calls[-1][2])['time'] == '21:10' and calls[-1][:2] == ('PUT', 'subscription')
    page.locator('#language-next').click()  # the stored texts follow the language
    settled(page, expect)
    expect(page.locator('#reminder-toggle')).to_be_checked()
    for _ in range(50):
        if (stored_notes(page) or {}).get('lang') == 'de':
            break
        page.wait_for_timeout(100)
    assert stored_notes(page)['lang'] == 'de'
    page.locator('#language-prev').click()
    settled(page, expect)
    page.locator('#reminder-toggle').uncheck()
    expect(page.locator('#status')).to_have_text('Reminder turned off.')
    assert calls[-1][:2] == ('DELETE', 'subscription') and json.loads(calls[-1][2]) == {'endpoint': puts[0]['endpoint']}
    assert stored_notes(page) is None
    expect(page.locator('#reminder-time-row')).to_be_hidden()
    # After erasing the profile, onboarding asks again; "No, thanks" skips without any request.
    page.locator('#erase').click()
    expect(page.locator('#welcome')).to_be_visible()
    count = len(calls)
    page.locator('#birthday').fill(BIRTH)
    page.locator('#birthday-form button[type=submit]').click()
    page.locator('#reminder-no').click()
    settled(page, expect)
    assert len(calls) == count
    assert not errors, errors
    context.close()


def run(executable, engine='chromium'):
    from playwright.sync_api import sync_playwright, expect
    hits = []

    calls = []

    class TestHandler(Handler):
        def serve(self, head):
            hits.append((self.command, self.path, self.headers.get('Cookie')))
            super().serve(head)

        # Simulated reminder API (the real one is server/push_service.py behind nginx).
        def api(self):
            length = int(self.headers.get('Content-Length') or 0)
            body = self.rfile.read(length).decode() if length else None
            calls.append((self.command, self.path.removeprefix('/api/push/'), body))
            payload = b'{"key":"BBBB"}' if self.path == '/api/push/key' else b''
            self.send_response(200 if payload else 204)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def do_GET(self):
            self.api() if self.path.startswith('/api/push/') else super().do_GET()

        def do_PUT(self):
            self.api()

        def do_DELETE(self):
            self.api()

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
                assert page.locator('#share').get_attribute('aria-label') == 'Share'
                expect(page.locator('#source')).to_be_visible()
                # Only the quotation and its author; no reflection or composed text (D017).
                assert page.locator('#reflection').count() == 0
                assert page.locator('#byline').inner_text().startswith('— ')
                page.locator('#source').click()
                expect(page.locator('#details')).to_be_visible()
                assert page.locator('#details-body article').count() == 1
                # A marked AI translation shows its model and the verified wording it was made from.
                ai = page.locator('#ai-note').is_visible()
                assert ('AI translation (' in page.locator('#details-body').inner_text()) == ai
                page.locator('#details .close').click()
                page.locator('#settings-button').click()
                expect(page.locator('#settings-header')).to_be_visible()
                # In a browser tab (not installed) the reminder asks for installation first.
                expect(page.locator('#reminder-install')).to_be_visible()
                expect(page.locator('#reminder-toggle')).to_be_disabled()
                expect(page.locator('#language')).to_be_visible()
                expect(page.locator('#project-link')).to_have_attribute('href', 'https://www.babuni.dev/')
                page.locator('#credits').click()
                expect(page.locator('#details')).to_be_visible()
                assert page.locator('#details-body article').count() > 0
                # About & sources starts with what the app is and how it works, then lists every source.
                assert page.locator('#details-body > article h3').nth(0).inner_text() == 'BabuniVibez'
                assert page.locator('#details-body > article h3').nth(1).inner_text() == 'How it works'
                expect(page.locator('#details-body .section-heading')).to_have_text('Sources')
                assert page.locator('#details-body > article').count() == 2 + page.evaluate("import('./wisdom-data.mjs').then(m => m.default.sources.length)")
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
                assert page.locator('#byline').inner_text().startswith('— ')
                if page.locator('#ai-note').is_visible():
                    expect(page.locator('#ai-note')).to_have_text('KI-Übersetzung')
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
                assert page.locator('#share').get_attribute('aria-label') == 'Dela'
                expect(page.locator('#offline-state')).to_have_text('Redo offline')
                page.locator('#language').select_option('fr')
                settled(page, expect)
                assert page.locator('html').get_attribute('lang') == 'fr'
                french = page.locator('#message').inner_text()
                assert french.strip() and french != initial
                assert page.locator('#share').get_attribute('aria-label') == 'Partager'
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
                assert page.locator('#share').get_attribute('aria-label') == 'Dalintis'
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
                assert page.locator('#share').get_attribute('aria-label') == 'Compartir'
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
                run_reminder(browser, origin, expect, calls)
                print(f'PASS: {engine} {browser.version}; reminder onboarding/settings/off with simulated push, share card and link, help, offline reload, stable message, language arrows, edit, erase, credits, headers, public-only requests ({len(hits)}), mobile viewport')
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
