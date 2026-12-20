/* Cache only the application shell. User files and programs remain in IndexedDB. */
'use strict';
const BASE=new URL(self.registration.scope);
const CACHE_PREFIX='study-studio:'+BASE.pathname+':';
const CACHE=CACHE_PREFIX+"967084e1267a6faa";
const ASSETS=['./index.html','./manifest.json','./icon-192.png','./icon-512.png'];
const urls=ASSETS.map(path=>new URL(path,BASE).href);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(urls)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==BASE.origin)return;
  if(req.mode==='navigate'&&(url.pathname===BASE.pathname||url.pathname===new URL('./index.html',BASE).pathname)){
    event.respondWith(caches.open(CACHE).then(async cache=>{
      const cached=await cache.match(urls[0]);
      return cached||fetch(new Request(urls[0],{cache:'reload'}));
    }));return;
  }
  const asset=urls.find(x=>new URL(x).pathname===url.pathname);
  if(asset)event.respondWith(caches.open(CACHE).then(async cache=>await cache.match(asset)||fetch(req)));
});
