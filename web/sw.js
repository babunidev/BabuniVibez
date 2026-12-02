// Generated asset fingerprints use Git blob SHA-1 for version consistency, not authentication.
const VERSION = "release-586ff19eb8d037c1";
const ASSETS = {
  "index.html": "21ae5b8baf7a6341391ea17affa5a15aa4f668cd",
  "style.css": "f1ea828827e8bc0c6178d8e4f1034ac581ac931f",
  "app.mjs": "fa2f7aefbfcc26f93d888bf7e1a4ee9541e2d3e1",
  "engine.mjs": "e85d3c0b66ee1268642ae2bbb953f93636751dea",
  "wisdom-data.mjs": "2b6bae45962f26220366ca10f1c372ffc7a1151b",
  "install.mjs": "aad0a5eb0ace80dc9650a37346cf8fa5061fe779",
  "manifest.webmanifest": "2d58ad304e9fb1957fffbef9063b28ad66f8da03",
  "icons/icon-180.png": "ec51e4a6d16706793a1b9cc9be13cf70144fb958",
  "icons/icon-192.png": "1d6010e66d1953590f64ab2be99ba93e3bc7ee38",
  "icons/icon-512.png": "b33abb0cc1040a508ee0dc8fb4843947752b8840"
};
const PREFIX = 'babunivibez:' + self.registration.scope + ':';
const CACHE = PREFIX + VERSION;
const scope = new URL(self.registration.scope);
const urls = new Map(Object.entries(ASSETS).map(([path,sha])=>[new URL(path,scope).href,sha]));
const index = new URL('index.html',scope).href;

async function fingerprint(response) {
  const bytes = new Uint8Array(await response.clone().arrayBuffer());
  const header = new TextEncoder().encode('blob '+bytes.length+'\0');
  const payload = new Uint8Array(header.length+bytes.length);
  payload.set(header);payload.set(bytes,header.length);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1',payload));
  return [...digest].map(n=>n.toString(16).padStart(2,'0')).join('');
}
async function verified(url, sha) {
  const request = new Request(url, {cache:'reload',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  const response = await fetch(request);
  if (!response.ok || response.type==='opaque' || response.redirected) throw new Error('Public asset unavailable');
  if(await fingerprint(response)!==sha)throw new Error('Release asset mismatch');
  return response;
}
// Navigations to the app's start page open the cached index, with any query string or fragment ignored.
function navigationTarget(request) {
  if(request.mode!=='navigate')return request.url;
  const url=new URL(request.url);
  if(url.origin!==scope.origin)return request.url;
  url.search='';url.hash='';
  return url.href===scope.href||url.href===index?index:request.url;
}
async function complete() {
  const cache=await caches.open(CACHE);
  const results=await Promise.all([...urls.keys()].map(url=>cache.match(url)));
  return results.every(Boolean);
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    // A failed install must leave the previous version intact. If this cache name already
    // exists (worker bytes changed without a new VERSION), it may be serving the active
    // worker: keep entries that still match, add only missing ones, and never delete it.
    const existed=await caches.has(CACHE);
    const cache=await caches.open(CACHE);
    try {
      for(const [url,sha] of urls){
        const cached=existed?await cache.match(url):undefined;
        if(cached&&await fingerprint(cached)===sha)continue;
        await cache.put(url,await verified(url,sha));
      }
      if(!await complete())throw new Error('Incomplete release');
    }catch(error){if(!existed)await caches.delete(CACHE);throw error;}
    // No automatic skipWaiting: the update waits until the user taps "Update now" (see message handler).
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  // Only after the user taps "Update now". All windows reload on controllerchange, so none mixes releases.
  if(event.data?.type==='SKIP_WAITING'){event.waitUntil(self.skipWaiting());return;}
  if(event.data?.type!=='OFFLINE_STATUS'||!event.ports?.[0])return;
  event.waitUntil((async()=>{
    let ready=false;
    try{ready=await complete();}catch{}
    event.ports[0].postMessage({ready,version:VERSION});
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=navigationTarget(request);
  if(!urls.has(url))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(url);
    if(cached)return cached;
    // Storage eviction: repair only a known public asset of this exact release.
    try{
      const response=await verified(url,urls.get(url));
      await cache.put(url,response.clone());
      return response;
    }catch{
      return new Response('BabuniVibez offline files are unavailable. Reconnect and reopen.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
