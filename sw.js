/* Cache only the application shell. User files and programs remain in IndexedDB. */
'use strict';
const BASE=new URL(self.registration.scope);
const CACHE_PREFIX='ourspace:'+BASE.pathname+':';
const CACHE=CACHE_PREFIX+"chat-266";
const ASSETS=["./call-mute.svg","./call-cam.svg","./call-share.svg","./call-end.svg","./call-accept.svg","./index.html","./memories.js","./capture.js","./workspace.js","./clock.js","./private.js","./send.js","./frame11.webp","./frame12.webp","./frame13.webp","./photos.js","./integration/qr-render.mjs","./integration/opaque-client.mjs","./integration/opaque-database.mjs", "./README.md", "./art/00.webp", "./art/01.webp", "./art/02.webp", "./art/03.webp", "./art/04.webp", "./art/05.webp", "./art/06.webp", "./art/07.webp", "./art/08.webp", "./art/09.webp", "./art/10.webp", "./art/100.webp", "./art/101.webp", "./art/102.webp", "./art/103.webp", "./art/104.webp", "./art/105.webp", "./art/106.webp", "./art/107.webp", "./art/108.webp", "./art/109.webp", "./art/11.webp", "./art/110.webp", "./art/111.webp", "./art/112.webp", "./art/113.webp", "./art/114.webp", "./art/115.webp", "./art/116.webp", "./art/117.webp", "./art/118.webp", "./art/119.webp", "./art/12.webp", "./art/120.webp", "./art/121.webp", "./art/122.webp", "./art/123.webp", "./art/124.webp", "./art/125.webp", "./art/126.webp", "./art/127.webp", "./art/128.webp", "./art/129.webp", "./art/13.webp", "./art/130.webp", "./art/131.webp", "./art/132.webp", "./art/133.webp", "./art/134.webp", "./art/135.webp", "./art/136.webp", "./art/137.webp", "./art/138.webp", "./art/139.webp", "./art/14.webp", "./art/140.webp", "./art/141.webp", "./art/15.webp", "./art/16.webp", "./art/17.webp", "./art/18.webp", "./art/19.webp", "./art/20.webp", "./art/21.webp", "./art/22.webp", "./art/23.webp", "./art/24.webp", "./art/25.webp", "./art/26.webp", "./art/27.webp", "./art/28.webp", "./art/29.webp", "./art/30.webp", "./art/31.webp", "./art/32.webp", "./art/33.webp", "./art/34.webp", "./art/35.webp", "./art/36.webp", "./art/37.webp", "./art/38.webp", "./art/39.webp", "./art/40.webp", "./art/41.webp", "./art/42.webp", "./art/43.webp", "./art/44.webp", "./art/45.webp", "./art/46.webp", "./art/47.webp", "./art/48.webp", "./art/49.webp", "./art/50.webp", "./art/51.webp", "./art/52.webp", "./art/53.webp", "./art/54.webp", "./art/55.webp", "./art/56.webp", "./art/57.webp", "./art/58.webp", "./art/59.webp", "./art/60.webp", "./art/61.webp", "./art/62.webp", "./art/63.webp", "./art/64.webp", "./art/65.webp", "./art/66.webp", "./art/67.webp", "./art/68.webp", "./art/69.webp", "./art/70.webp", "./art/71.webp", "./art/72.webp", "./art/73.webp", "./art/74.webp", "./art/75.webp", "./art/76.webp", "./art/77.webp", "./art/78.webp", "./art/79.webp", "./art/80.webp", "./art/81.webp", "./art/82.webp", "./art/83.webp", "./art/84.webp", "./art/85.webp", "./art/86.webp", "./art/87.webp", "./art/88.webp", "./art/89.webp", "./art/90.webp", "./art/91.webp", "./art/92.webp", "./art/93.webp", "./art/94.webp", "./art/95.webp", "./art/96.webp", "./art/97.webp", "./art/98.webp", "./art/99.webp", "./hamstah-128.png", "./hamstah-192.png", "./hamstah-512.png", "./moments.js", "./cloud.js", "./local.js", "./location.js", "./main.js", "./manifest.json", "./media.js", "./online.js", "./pin.js", "./rtc.js", "./style.css"];
const urls=ASSETS.map(path=>{
 const url=new URL(path,BASE);
 if(/\.(html|css|js|mjs)$/.test(path)||path==='./manifest.json')url.searchParams.set('v','266');
 return url.href;
});
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(urls.map(url=>new Request(url,{cache:"reload"})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==BASE.origin)return;
  if(req.mode==='navigate'&&(url.pathname===BASE.pathname||url.pathname===new URL('./index.html',BASE).pathname)){
    event.respondWith(caches.open(CACHE).then(async cache=>{
      try{
        const fresh=await fetch(req,{cache:'no-store'});
        if(fresh.ok)return fresh;
      }catch{}
      return (await cache.match(urls[ASSETS.indexOf("./index.html")]))||Response.error();
    }));return;
  }
  const asset=urls.find(x=>new URL(x).pathname===url.pathname);
  if(asset)event.respondWith(caches.open(CACHE).then(async cache=>{
    const local=await cache.match(asset);
    if(local&&(!url.search||url.search===new URL(asset).search))return local;
    try{const response=await fetch(req);if(response.ok)return response}catch{}
    return local||Response.error();
  }));
});
