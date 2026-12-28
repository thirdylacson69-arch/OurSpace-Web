/* Cache only the application shell. User files and programs remain in IndexedDB. */
'use strict';
const BASE=new URL(self.registration.scope);
const CACHE_PREFIX='ourspace:'+BASE.pathname+':';
const CACHE=CACHE_PREFIX+"chat-289";
const ASSETS=["./studio-media.js","./studio-original.json","./studio-original.png","./studio-halloween.json","./studio-halloween.png","./studio-christmas.json","./studio-christmas.png","./studio-valentine.json","./studio-valentine.png","./studio-anniversary.json","./studio-anniversary.png","./studio-new_year.json","./studio-new_year.png","./call-mute.svg","./call-cam.svg","./call-share.svg","./call-end.svg","./call-accept.svg","./index.html","./memories.js","./capture.js","./workspace.js","./clock.js","./private.js","./send.js","./frame11.webp","./frame12.webp","./frame13.webp","./photos.js","./integration/qr-render.mjs","./integration/opaque-client.mjs","./integration/opaque-database.mjs", "./README.md", "./art/00.webp", "./art/01.webp", "./art/02.webp", "./art/03.webp", "./art/04.webp", "./art/05.webp", "./art/06.webp", "./art/07.webp", "./art/08.webp", "./art/09.webp", "./art/10.webp", "./art/100.webp", "./art/101.webp", "./art/102.webp", "./art/103.webp", "./art/104.webp", "./art/105.webp", "./art/106.webp", "./art/107.webp", "./art/108.webp", "./art/109.webp", "./art/11.webp", "./art/110.webp", "./art/111.webp", "./art/112.webp", "./art/113.webp", "./art/114.webp", "./art/115.webp", "./art/116.webp", "./art/117.webp", "./art/118.webp", "./art/119.webp", "./art/12.webp", "./art/120.webp", "./art/121.webp", "./art/122.webp", "./art/123.webp", "./art/124.webp", "./art/125.webp", "./art/126.webp", "./art/127.webp", "./art/128.webp", "./art/129.webp", "./art/13.webp", "./art/130.webp", "./art/131.webp", "./art/132.webp", "./art/133.webp", "./art/134.webp", "./art/135.webp", "./art/136.webp", "./art/137.webp", "./art/138.webp", "./art/139.webp", "./art/14.webp", "./art/140.webp", "./art/141.webp", "./art/15.webp", "./art/16.webp", "./art/17.webp", "./art/18.webp", "./art/19.webp", "./art/20.webp", "./art/21.webp", "./art/22.webp", "./art/23.webp", "./art/24.webp", "./art/25.webp", "./art/26.webp", "./art/27.webp", "./art/28.webp", "./art/29.webp", "./art/30.webp", "./art/31.webp", "./art/32.webp", "./art/33.webp", "./art/34.webp", "./art/35.webp", "./art/36.webp", "./art/37.webp", "./art/38.webp", "./art/39.webp", "./art/40.webp", "./art/41.webp", "./art/42.webp", "./art/43.webp", "./art/44.webp", "./art/45.webp", "./art/46.webp", "./art/47.webp", "./art/48.webp", "./art/49.webp", "./art/50.webp", "./art/51.webp", "./art/52.webp", "./art/53.webp", "./art/54.webp", "./art/55.webp", "./art/56.webp", "./art/57.webp", "./art/58.webp", "./art/59.webp", "./art/60.webp", "./art/61.webp", "./art/62.webp", "./art/63.webp", "./art/64.webp", "./art/65.webp", "./art/66.webp", "./art/67.webp", "./art/68.webp", "./art/69.webp", "./art/70.webp", "./art/71.webp", "./art/72.webp", "./art/73.webp", "./art/74.webp", "./art/75.webp", "./art/76.webp", "./art/77.webp", "./art/78.webp", "./art/79.webp", "./art/80.webp", "./art/81.webp", "./art/82.webp", "./art/83.webp", "./art/84.webp", "./art/85.webp", "./art/86.webp", "./art/87.webp", "./art/88.webp", "./art/89.webp", "./art/90.webp", "./art/91.webp", "./art/92.webp", "./art/93.webp", "./art/94.webp", "./art/95.webp", "./art/96.webp", "./art/97.webp", "./art/98.webp", "./art/99.webp", "./hamstah-128.png", "./hamstah-192.png", "./hamstah-512.png", "./moments.js", "./cloud.js", "./local.js", "./location.js", "./main.js", "./manifest.json", "./media.js", "./online.js", "./pin.js", "./rtc.js", "./style.css"];
const urls=ASSETS.map(path=>{
 const url=new URL(path,BASE);
 if(/\.(html|css|js|mjs)$/.test(path)||path==='./manifest.json')url.searchParams.set('v','289');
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

const K=new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
class SHA{constructor(){this.h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);this.b=new Uint8Array(64);this.n=0;this.len=0;this.w=new Uint32Array(64)}block(b){const w=this.w,r=(x,n)=>(x>>>n)|(x<<(32-n));for(let i=0;i<16;i++){let j=i*4;w[i]=(b[j]<<24|b[j+1]<<16|b[j+2]<<8|b[j+3])>>>0}for(let i=16;i<64;i++){let x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(r(x,7)^r(x,18)^(x>>>3))+w[i-7]+(r(y,17)^r(y,19)^(y>>>10)))>>>0}let[a,c,d,e,f,g,j,l]=this.h;for(let i=0;i<64;i++){let t=(l+(r(f,6)^r(f,11)^r(f,25))+((f&g)^(~f&j))+K[i]+w[i])>>>0,u=((r(a,2)^r(a,13)^r(a,22))+((a&c)^(a&d)^(c&d)))>>>0;l=j;j=g;g=f;f=(e+t)>>>0;e=d;d=c;c=a;a=(t+u)>>>0}const v=[a,c,d,e,f,g,j,l];for(let i=0;i<8;i++)this.h[i]=(this.h[i]+v[i])>>>0}update(data){this.len+=data.length;for(let p=0;p<data.length;){let n=Math.min(64-this.n,data.length-p);this.b.set(data.subarray(p,p+n),this.n);this.n+=n;p+=n;if(this.n===64){this.block(this.b);this.n=0}}}digest(){let bits=this.len*8;this.b[this.n++]=128;if(this.n>56){this.b.fill(0,this.n);this.block(this.b);this.n=0}this.b.fill(0,this.n,56);let v=new DataView(this.b.buffer);v.setUint32(56,Math.floor(bits/4294967296));v.setUint32(60,bits>>>0);this.block(this.b);return Array.from(this.h,x=>x.toString(16).padStart(8,'0')).join('')}}
// Private Cloud outbox. Credentials remain in the existing linked-device store.
const TAG='hamstah-outbox-v1',BLOCK=4194304;
let activePort=null,running=null,controller=null,currentId='',lastProgress=null,lastNotice=0;
async function storage(name,store,mode,fn){
 const db=await new Promise((ok,no)=>{
  const request=indexedDB.open(name,1);
  request.onupgradeneeded=()=>request.result.createObjectStore(store);
  request.onsuccess=()=>ok(request.result);request.onerror=()=>no(request.error)
 });
 try{return await new Promise((ok,no)=>{
  const tx=db.transaction(store,mode),r=fn(tx.objectStore(store));
  tx.oncomplete=()=>ok(r?.result);tx.onabort=tx.onerror=()=>no(tx.error);
 })}finally{db.close()}
}
const read=k=>storage(TAG,'queue','readonly',s=>s.get(k));
const write=(k,v)=>storage(TAG,'queue','readwrite',s=>s.put(v,k));
const clearQueue=()=>storage(TAG,'queue','readwrite',s=>s.clear());
const sessionToken=async()=>(await storage('ourspace-linked-device','session','readonly',s=>s.get('current')))?.token;
const encode=v=>new TextEncoder().encode(v);
async function keys(token){
 const bytes=await crypto.subtle.digest('SHA-256',encode('Hamstah outbox:'+token));
 return {key:await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']),
 id:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('-')};
}
async function seal(key,name,bytes){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 return {iv,data:await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode(name)},key,bytes)}
}
const unseal=(key,name,box)=>crypto.subtle.decrypt({name:'AES-GCM',iv:box.iv,additionalData:encode(name)},key,box.data);
async function sendState(msg){
 lastProgress=msg;
 try{activePort?.postMessage(msg)}catch{}
 const pages=await self.clients.matchAll({type:'window'});
 for(const page of pages)if(page.url.startsWith(BASE.href))page.postMessage({type:TAG,...msg});
 if(!msg.end&&!msg.ready&&!msg.waiting&&Date.now()-lastNotice<1200)return;
 lastNotice=Date.now();
 if(self.Notification?.permission!=='denied')try{
  await self.registration.showNotification('Hamstah Cloud',{tag:TAG,body:msg.text,silent:true,icon:'./hamstah-192.png',data:{cloudUpload:true}});
 }catch{}
}
let wakeUpload;
function backoff(signal,delay){
 return new Promise(resolve=>{
  const finish=()=>{clearTimeout(timer);wakeUpload=null;signal.removeEventListener('abort',finish);resolve()};
  const timer=setTimeout(finish,delay);wakeUpload=finish;
  signal.addEventListener('abort',finish,{once:true});
  if(signal.aborted)finish();
 });
}
async function transfer(job,signal){
 let info,saved=0,skipped=0,committed=false;
 const guard=()=>{if(signal.aborted)throw new DOMException('Cancelled','AbortError')};
 try{
  const token=await sessionToken();
  if(!token){await clearQueue();if(job)throw new DOMException('Session ended','AbortError');return}
  const {id,key}=await keys(token);
  const old=await read('index');guard();
  if(old&&old.session===id&&old.expiry>Date.now()){
   if(job){activePort?.postMessage({busy:true});activePort=null;job=null;}
   info=JSON.parse(new TextDecoder().decode(await unseal(key,'index',old)));
   committed=true;
  }else{
   await clearQueue();
   if(!job)return;
   if(job.session!==id)throw new DOMException('Session changed','AbortError');
   info={uid:job.uid,id:job.id,next:0,saved:0,skipped:0,files:[]};
  }
  currentId=info.id;
  const checkpoint=async()=>write('index',{session:id,expiry:Date.now()+86400000,...await seal(key,'index',encode(JSON.stringify(info)))});
  if(!committed){
   for(let i=0;i<job.files.length;i++){
    guard();
    const f=job.files[i],hash=new SHA();
    await sendState({id:info.id,text:'Preparing '+(i+1)+' / '+job.files.length+' · Keep tab open'});
    for(let n=0;n*BLOCK<f.size;n++){
     guard();
     const data=await f.slice(n*BLOCK,(n+1)*BLOCK).arrayBuffer(),name=info.id+'/'+i+'/'+n;
     hash.update(new Uint8Array(data));
     await write(name,await seal(key,name,data));
    }
    info.files.push({name:f.name,size:f.size,modified:f.lastModified||0,taken:0,hash:hash.digest()});
   }
   guard();await checkpoint();committed=true;
   try{await self.registration.sync?.register(TAG)}catch{}
  }
  saved=info.saved;skipped=info.skipped;
  async function request(method,path,body){
   guard();
   if((await sessionToken())!==token)throw new DOMException('Session ended','AbortError');
   const timeout=new AbortController(),abort=()=>timeout.abort();
   signal.addEventListener('abort',abort,{once:true});
   const timer=setTimeout(abort,90000);
   try{
   guard();
   const response=await fetch('https://hamstah-drive.thirdylacson69.workers.dev/web/files'+path,{
    method,headers:{Authorization:'Bearer '+token,'X-Account':info.uid,'Content-Type':method==='PUT'?'application/octet-stream':'application/json'},
    body,signal:timeout.signal,redirect:'error',cache:'no-store'});
   if(!response.ok&&!(path===''&&response.status===409))throw Error('Cloud '+response.status);
   return response;
   }catch(e){if(!signal.aborted&&(e.name==='AbortError'||e.name==='TypeError'))throw Error('Network interrupted');throw e}
   finally{clearTimeout(timer);signal.removeEventListener('abort',abort)}
  }
  const total=info.files.length;
  for(let i=info.next;i<total;i++){
   const meta=info.files[i];
   const progress=async bytes=>sendState({id:info.id,ready:i===info.next&&bytes===0&&i===0,text:'Uploading '+(i+1)+' / '+total+' · '+Math.min(99,Math.floor(100*(i+bytes/meta.size)/total))+'% · Background ready'});
   let failures=0;
   for(;;){
    guard();
    try{
    await progress(info.confirmed||0);
   const reservation=await request('POST','',JSON.stringify(meta));
   if(reservation.status===409){if(info.finishing)saved++;else skipped++;}
   else{
    const slot=await reservation.json(),step=Number(slot.chunk)||6000000;
    if(!Number.isSafeInteger(step)||step<1||step>8388608||!slot.id)throw Error('Invalid reservation');
    const next=Number(slot.next||0);
    if(!Number.isSafeInteger(next)||next<0||next>Math.ceil(meta.size/step))throw Error('Invalid position');
    info.confirmed=Math.min(next*step,meta.size);
    if(next)await progress(info.confirmed);
    for(let n=next;n*step<meta.size;n++){
     const start=n*step,end=Math.min(meta.size,start+step),parts=[];
     for(let j=Math.floor(start/BLOCK);j*BLOCK<end;j++){
      guard();
      const name=info.id+'/'+i+'/'+j;
      const data=await unseal(key,name,await read(name));
      parts.push(data.slice(Math.max(0,start-j*BLOCK),end-j*BLOCK));
     }
     await request('PUT','/'+slot.id+'/'+n,new Blob(parts));
     failures=0;info.confirmed=end;
     await checkpoint();await progress(end);
    }
    info.finishing=true;await checkpoint();
    await request('POST','/'+slot.id+'/finish','{}');saved++;
    activePort?.postMessage({published:i,meta,slot,step});
   }
    break;
    }catch(err){
     guard();
     if(!/^(Network interrupted|Cloud (408|409|500|502|503|504))$/.test(err.message)&&err.name!=='TypeError')throw err;
     if(err.message==='Cloud 409'&&failures>=6)throw err;
     const pc=Math.min(99,Math.floor(100*(i+(info.confirmed||0)/meta.size)/total));
     await sendState({id:info.id,waiting:true,text:'Waiting to reconnect · '+pc+'% · Auto-resume on'});
     if(failures===0)try{await self.registration.sync?.register(TAG)}catch{}
     await backoff(signal,Math.min(30000,1500*Math.pow(2,Math.min(failures++,5))));
    }
   }
   info.confirmed=0;info.finishing=false;
   info.next=i+1;info.saved=saved;info.skipped=skipped;
   await checkpoint();
   await storage(TAG,'queue','readwrite',s=>{for(let j=0;j*BLOCK<meta.size;j++)s.delete(info.id+'/'+i+'/'+j)});
  }
  await clearQueue();
  await sendState({id:info.id,end:true,saved,skipped,text:saved+' of '+total+' uploaded'+(skipped?' · '+skipped+' already stored':'')});
 }catch(e){
  const cancelled=signal.aborted||e.name==='AbortError';
  const retry=committed&&!cancelled&&(e.name==='TypeError'||/^Cloud 5(00|02|03|04)$/.test(e.message));
  if(!retry)await clearQueue().catch(()=>{});
  const text=cancelled?'Upload cancelled':retry?'Upload paused · reconnect or reopen Hamstah':!committed?'Storage unavailable · keep tab open for upload':'Upload interrupted · reselect remaining files';
  await sendState({id:info?.id||job?.id,end:true,saved,skipped,text,retry,failed:true,fallback:!committed&&!cancelled});
  if(retry){if(job)try{await self.registration.sync?.register(TAG)}catch{} throw e;}
 }
}
function start(job){
 if(running)return running;
 activePort=job?.port;controller=new AbortController();
 currentId=job?.id||'';
 running=transfer(job,controller.signal).finally(()=>{activePort=null;controller=null;running=null;currentId='';lastProgress=null});
 return running;
}
self.addEventListener('message',e=>{
 const m=e.data;
 if(!m||m.type!==TAG||!e.source?.url?.startsWith(BASE.href))return;
 if(m.action==='stop'){
  if(!m.id||m.id===currentId)controller?.abort();
  if(m.id&&!running)e.waitUntil(clearQueue().then(()=>sendState({id:m.id,end:true,text:'Upload cancelled'})));
  if(!m.id)e.waitUntil(Promise.resolve(running).catch(()=>{}).then(clearQueue));
 }else if(m.action==='stage'){
  const port=e.ports[0];
  if(running){port.postMessage({busy:true});return}
  port.postMessage({accepted:true});
  e.waitUntil(start({...m,port}).catch(()=>{}));
 }else if(m.action==='resume'){
  if(wakeUpload)wakeUpload();
  if(lastProgress)e.source.postMessage({type:TAG,...lastProgress});
  e.waitUntil(start().catch(()=>{}));
 }
});
self.addEventListener('sync',e=>{if(e.tag===TAG){if(wakeUpload)wakeUpload();e.waitUntil(start())}});
self.addEventListener('notificationclick',e=>{
 if(!e.notification.data?.cloudUpload)return;
 e.notification.close();
 e.waitUntil(self.clients.matchAll({type:'window'}).then(pages=>pages[0]?.focus()||self.clients.openWindow(BASE.href)));
});


// Browser media requests ask the owning tab for authenticated bytes.
// These URLs are ephemeral and are never stored in the offline cache.
function byteWindow(header,size){
 if(!header)return [0,size-1];
 const m=/^bytes=(\d*)-(\d*)$/i.exec(header.trim());
 if(!m||(!m[1]&&!m[2]))return null;
 const first=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
 const last=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
 return first<=last&&first>=0&&first<size?[first,last]:null;
}
async function serveMovie(e,key){
 const page=e.clientId&&await self.clients.get(e.clientId);
 if(!page||!page.url.startsWith(BASE.href))return Response.error();
 async function ask(offset,count){
  const channel=new MessageChannel();
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{channel.port1.close();reject(Error('Video timeout'))},45000);
   channel.port1.onmessage=({data})=>{
    clearTimeout(timer);channel.port1.close();
    if(data?.error)reject(Error('Video unavailable'));else resolve(data);
   };
   page.postMessage({type:'hc-video',key,offset,count},[channel.port2]);
  });
 }
 const {size,mime}=await ask(0,0);
 if(!Number.isSafeInteger(size)||size<=0||!/^video\/[a-z0-9.-]+$/i.test(mime))return Response.error();
 const range=e.request.headers.get('Range'),span=byteWindow(range,size);
 if(!span)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 const [start,end]=span;
 const headers={'Content-Type':mime,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
 if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 let pos=start,closed=false;
 const body=new ReadableStream({
  async pull(out){
   const count=Math.min(262144,end-pos+1);
   const bytes=await ask(pos,count);
   if(closed)return;
   if(!(bytes instanceof ArrayBuffer)||!bytes.byteLength||bytes.byteLength>count)throw Error('Incomplete video');
   pos+=bytes.byteLength;out.enqueue(new Uint8Array(bytes));
   if(pos>end)out.close();
  },
  cancel(){closed=true}
 });
 return new Response(body,{status:range?206:200,headers});
}
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url),prefix=BASE.pathname+'cloud-play/';
 if(e.request.method!=='GET'||url.origin!==BASE.origin||!url.pathname.startsWith(prefix))return;
 const key=url.pathname.slice(prefix.length);
 if(/^[a-f0-9-]{36}$/.test(key))e.respondWith(serveMovie(e,key).catch(()=>Response.error()));
});
