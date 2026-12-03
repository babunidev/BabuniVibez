// Service worker lifecycle checks with in-memory CacheStorage and fetch (no browser needed).
// Run from the repository root: node tools/test_web_worker.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const root = new URL('../web/', import.meta.url);
const source = await readFile(new URL('sw.js', root), 'utf8');
const scope = 'https://vibez.example/';

class MemoryCache {
  constructor() { this.entries = new Map(); }
  async match(url) { return this.entries.get(String(url))?.clone(); }
  async put(url, response) { this.entries.set(String(url), response.clone()); }
  async keys() { return [...this.entries.keys()]; }
}
class MemoryCaches {
  constructor() { this.store = new Map(); }
  async has(name) { return this.store.has(name); }
  async open(name) { if (!this.store.has(name)) this.store.set(name, new MemoryCache()); return this.store.get(name); }
  async delete(name) { return this.store.delete(name); }
  async keys() { return [...this.store.keys()]; }
}

async function publicFile(url) {
  const path = new URL(url).pathname.slice(1);
  return new Uint8Array(await readFile(new URL(path, root)));
}

function worker({caches = new MemoryCaches(), fail = () => false, extra = {}, registration = {}} = {}) {
  const listeners = {};
  const network = [];
  const context = {
    self: {
      registration: {scope, ...registration},
      clients: {claim: async () => {}},
      skipWaiting: async () => { context.skipped = (context.skipped || 0) + 1; },
      addEventListener: (type, fn) => { listeners[type] = fn; },
    },
    caches, crypto, URL, Request, Response, TextEncoder, Uint8Array, Promise, Map, Object, Error, Date, String, ...extra,
    fetch: async request => {
      network.push(request.url);
      if (fail(request.url)) throw new TypeError('offline');
      return new Response(await publicFile(request.url), {status: 200});
    },
  };
  vm.runInNewContext(source, context);
  const run = async (type, extra = {}) => {
    let done;
    const event = {...extra, waitUntil: p => { done = p; }, respondWith: p => { done = p; }};
    listeners[type](event);
    return done;
  };
  return {caches, network, run, context, cacheName: () => [...caches.store.keys()].find(n => n.startsWith('babunivibez:'))};
}

// 1. A normal install caches every listed asset.
const first = worker();
await first.run('install');
const name = first.cacheName();
assert.ok(name, 'release cache created');
const assetCount = (await (await first.caches.open(name)).keys()).length;
assert.equal(assetCount, 10, 'all public assets cached');

// 2. Reinstalling the same VERSION (worker bytes changed, VERSION unchanged) while offline must not
//    delete the cache the active worker is serving from. Valid entries are reused without network.
const same = worker({caches: first.caches, fail: () => true});
await same.run('install');
assert.equal(same.network.length, 0, 'matching cached assets are reused');
assert.ok(await first.caches.has(name), 'existing cache kept');

// 3. If an entry is missing and the network fails, install fails but the existing cache survives.
(await first.caches.open(name)).entries.delete(scope + 'style.css');
const broken = worker({caches: first.caches, fail: () => true});
await assert.rejects(broken.run('install'));
assert.ok(await first.caches.has(name), 'failed reinstall does not delete the active cache');
assert.equal((await (await first.caches.open(name)).keys()).length, assetCount - 1, 'other entries untouched');

// 4. A failed install of a brand-new cache still cleans up after itself.
const fresh = worker({fail: url => url.endsWith('/style.css')});
await assert.rejects(fresh.run('install'));
assert.equal((await fresh.caches.keys()).length, 0, 'partial new cache removed');

// 5. Offline navigations with a query string or to index.html open the cached app shell.
const ready = worker();
await ready.run('install');
const offline = worker({caches: ready.caches, fail: () => true});
const index = await (await ready.caches.open(ready.cacheName())).match(scope + 'index.html');
const indexText = await index.text();
for (const url of [scope, scope + '?utm_source=test', scope + 'index.html?ref=home', scope + '#top']) {
  const response = await offline.run('fetch', {request: {method: 'GET', mode: 'navigate', url}});
  assert.ok(response, 'answered from cache: ' + url);
  assert.equal(await response.text(), indexText, 'index served for ' + url);
}
// Unlisted URLs and subresources with query strings are not intercepted.
assert.equal(await offline.run('fetch', {request: {method: 'GET', mode: 'navigate', url: scope + 'other'}}), undefined);
assert.equal(await offline.run('fetch', {request: {method: 'GET', mode: 'no-cors', url: scope + 'style.css?x'}}), undefined);
assert.equal(offline.network.length, 0, 'no network used offline');

// 6. "Update now" activates the waiting worker only on an explicit SKIP_WAITING message.
const waiting = worker();
await waiting.run('message', {data: {type: 'OFFLINE_STATUS'}, ports: []});
assert.equal(waiting.context.skipped, undefined, 'no activation without the user');
await waiting.run('message', {data: {type: 'SKIP_WAITING'}});
assert.equal(waiting.context.skipped, 1, 'SKIP_WAITING activates the update');

// 7. A push shows today's locally stored message; without stored texts, the fallback. No network.
function fakeIndexedDB(value) {
  return {open: () => {
    const request = {};
    setTimeout(() => {
      request.result = {close() {}, transaction: () => ({objectStore: () => ({get: () => {
        const get = {}; setTimeout(() => { get.result = value; get.onsuccess(); }); return get;
      }})})};
      request.onsuccess();
    });
    return request;
  }};
}
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-');
for (const [stored, expected] of [
  [{title: 'BabuniVibez', fallback: 'Dein Gedanke wartet.', lang: 'de', days: {[today]: 'Heute ein ruhiger Gedanke.'}}, 'Heute ein ruhiger Gedanke.'],
  [{title: 'BabuniVibez', fallback: 'Dein Gedanke wartet.', lang: 'de', days: {'1999-01-01': 'alt'}}, 'Dein Gedanke wartet.'],
  [undefined, '✳']]) {
  const shown = [];
  const w = worker({extra: {indexedDB: fakeIndexedDB(stored)}, registration: {showNotification: async (title, options) => shown.push({title, options})}});
  await w.run('push', {data: null});
  assert.equal(shown.length, 1, 'a push always shows exactly one notification');
  assert.equal(shown[0].title, 'BabuniVibez');
  assert.equal(shown[0].options.body, expected);
  assert.equal(shown[0].options.tag, 'babunivibez-daily');
  assert.equal(w.network.length, 0, 'no network for a reminder');
}
// 8. Tapping the notification focuses an open app window or opens a new one.
for (const open of [true, false]) {
  const calls = [];
  const w = worker();
  w.context.self.clients.matchAll = async () => open ? [{url: scope + '?x', focus: async () => calls.push('focus')}] : [];
  w.context.self.clients.openWindow = async url => calls.push('open ' + url);
  await w.run('notificationclick', {notification: {close: () => calls.push('close')}});
  assert.deepEqual(calls, open ? ['close', 'focus'] : ['close', 'open ' + scope]);
}

console.log('PASS: content-free push shows the locally stored daily text or fallback, notification tap opens the app; user-initiated update activation; worker install, same-version reinstall keeps active cache, failed new install cleanup, offline navigation with query/fragment');
