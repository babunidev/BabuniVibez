// Generated asset fingerprints use Git blob SHA-1 for version consistency, not authentication.
const VERSION = "w3-2c8757ba864e";
const ASSETS = {
  "index.html": "1559a245c295468ddd5499522404290d1c82fce9",
  "style.css": "7add4eb415c0c3eabb73a23cc9fe51ab7c004be0",
  "app.mjs": "842e7213ecb27c90cd0f738408d721904ff4dda7",
  "engine.mjs": "f577d67b6248ce4746353d708b74e2ea75794e94",
  "wisdom-data.mjs": "86b0b8184f72af6c302f342d5ec9616b6bf50f1d",
  "install.mjs": "9a99ee4a81460bacf4d0840992c86620f3849061",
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

async function verified(url, sha) {
  const request = new Request(url, {cache:'reload',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  const response = await fetch(request);
  if (!response.ok || response.type==='opaque' || response.redirected) throw new Error('Public asset unavailable');
  const bytes = new Uint8Array(await response.clone().arrayBuffer());
  const header = new TextEncoder().encode('blob '+bytes.length+'\0');
  const payload = new Uint8Array(header.length+bytes.length);
  payload.set(header);payload.set(bytes,header.length);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1',payload));
  const actual = [...digest].map(n=>n.toString(16).padStart(2,'0')).join('');
  if(actual!==sha)throw new Error('Release asset mismatch');
  return response;
}
async function complete() {
  const cache=await caches.open(CACHE);
  const results=await Promise.all([...urls.keys()].map(url=>cache.match(url)));
  return results.every(Boolean);
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    // Different version => different cache. A failed install must leave the previous version intact.
    const cache=await caches.open(CACHE);
    try {
      for(const [url,sha] of urls)await cache.put(url,await verified(url,sha));
      if(!await complete())throw new Error('Incomplete release');
    }catch(error){await caches.delete(CACHE);throw error;}
    // No skipWaiting. Old controlled pages continue using their version until closed.
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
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
  let url=request.url;
  if(request.mode==='navigate'&&url===scope.href)url=index;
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
