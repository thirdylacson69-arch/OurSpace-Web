// One page-lifetime URL for the menu, header and empty state.
let cloudLogoURL;
function setCloudLogo(img){
 if(!cloudLogoURL){
  const bytes=Uint8Array.from(atob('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'),c=>c.charCodeAt(0));
  cloudLogoURL=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
 }
 img.src=cloudLogoURL;
 return img;
}
if(typeof document!=='undefined'){
 const menuLogo=document.querySelector?.('#cloudDrive img');
 if(menuLogo)setCloudLogo(menuLogo);
}
function cloudIcon(type,size=40){
 if(type==='cloud'){
  const logo=document.createElement('img');
  logo.alt='';logo.width=size;logo.height=Math.round(size*0.87);
  return setCloudLogo(logo);
 }
 const paths={
 cloud:'M6 19a5 5 0 0 1-1-9.9A7 7 0 0 1 18.6 9 5 5 0 1 1 19 19Z',
 photo:'M3 5Q3 3 5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19ZM3 17L9 11 14 16 17 13 21 17M16 7a1.5 1.5 0 1 0 .01 0',
 video:'M3 7Q3 5 5 5H14Q16 5 16 7V17Q16 19 14 19H5Q3 19 3 17ZM16 10L22 6V18L16 14',
 audio:'M9 17V6L20 3V15M9 10L20 7M9 17a3 2.5 0 1 0 0 .1M20 15a3 2.5 0 1 0 0 .1',
 file:'M5 2H14L20 8V22H5ZM14 2V8H20M9 13H16M9 17H14',
 all:'M2 6Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18ZM2 10H22',
 grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 list:'M4 6H5M9 6H21M4 12H5M9 12H21M4 18H5M9 18H21',
 search:'M17 10A7 7 0 1 1 3 10A7 7 0 0 1 17 10M15 15L21 21',
 upload:'M12 16V3M7 8L12 3 17 8M3 15V20H21V15'
 };
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',paths[type]);svg.append(p);return svg
}
const STEP=6000000,ENDPOINT='https://hamstah-drive.thirdylacson69.workers.dev/web/files';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const btn=(label,fn,cls)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
const fmt=n=>{if(!Number.isFinite(n))return '—';if(n<1000)return n+' B';const u=['KB','MB','GB','TB'];let i=-1;do{n/=1000;i++}while(n>=1000&&i<3);return n.toFixed(n>=10?1:2)+' '+u[i]};
const kind=name=>{const e=(name.split('.').pop()||'').toLowerCase();if(/^(jpg|jpeg|png|heic|heif|webp|gif|dng|raw|avif)$/.test(e))return 'photo';if(/^(mp4|mov|m4v|webm|mkv|avi)$/.test(e))return 'video';if(/^(mp3|m4a|aac|wav|ogg|flac)$/.test(e))return 'audio';return 'file'};
const MIME={webm:'video/webm',m4v:'video/mp4',mkv:'video/x-matroska',avi:'video/x-msvideo',avif:'image/avif',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',heic:'image/heic',heif:'image/heif',webp:'image/webp',gif:'image/gif',mp4:'video/mp4',mov:'video/quicktime',mp3:'audio/mpeg',m4a:'audio/mp4',pdf:'application/pdf'};
const K=new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
class SHA{constructor(){this.h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);this.b=new Uint8Array(64);this.n=0;this.len=0;this.w=new Uint32Array(64)}block(b){const w=this.w,r=(x,n)=>(x>>>n)|(x<<(32-n));for(let i=0;i<16;i++){let j=i*4;w[i]=(b[j]<<24|b[j+1]<<16|b[j+2]<<8|b[j+3])>>>0}for(let i=16;i<64;i++){let x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(r(x,7)^r(x,18)^(x>>>3))+w[i-7]+(r(y,17)^r(y,19)^(y>>>10)))>>>0}let[a,c,d,e,f,g,j,l]=this.h;for(let i=0;i<64;i++){let t=(l+(r(f,6)^r(f,11)^r(f,25))+((f&g)^(~f&j))+K[i]+w[i])>>>0,u=((r(a,2)^r(a,13)^r(a,22))+((a&c)^(a&d)^(c&d)))>>>0;l=j;j=g;g=f;f=(e+t)>>>0;e=d;d=c;c=a;a=(t+u)>>>0}const v=[a,c,d,e,f,g,j,l];for(let i=0;i<8;i++)this.h[i]=(this.h[i]+v[i])>>>0}update(data){this.len+=data.length;for(let p=0;p<data.length;){let n=Math.min(64-this.n,data.length-p);this.b.set(data.subarray(p,p+n),this.n);this.n+=n;p+=n;if(this.n===64){this.block(this.b);this.n=0}}}digest(){let bits=this.len*8;this.b[this.n++]=128;if(this.n>56){this.b.fill(0,this.n);this.block(this.b);this.n=0}this.b.fill(0,this.n,56);let v=new DataView(this.b.buffer);v.setUint32(56,Math.floor(bits/4294967296));v.setUint32(60,bits>>>0);this.block(this.b);return Array.from(this.h,x=>x.toString(16).padStart(8,'0')).join('')}}
async function hashFile(file,signal,progress){const h=new SHA(),step=4*1024*1024;for(let p=0;p<file.size;p+=step){if(signal.aborted)throw new DOMException('Cancelled','AbortError');h.update(new Uint8Array(await file.slice(p,p+step).arrayBuffer()));progress(Math.min(100,Math.round((p+step)/file.size*100)))}return h.digest()}
// Local thumbnails are encrypted using a key derived from the linked browser session.
// No credentials or original photos are written to this cache.
export async function cloudPhotoCache(token){
 if(!token||!globalThis.caches||!globalThis.crypto?.subtle)return null;
 const seed=new TextEncoder().encode('Hamstah photo cache v1:'+token);
 const digest=await crypto.subtle.digest('SHA-256',seed);
 const key=await crypto.subtle.importKey('raw',digest,'AES-GCM',false,['encrypt','decrypt']);
 const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',digest)),n=>n.toString(16).padStart(2,'0')).join('');
 const name='hamstah-photo-v1:'+location.pathname.replace(/[^/]*$/,'')+':'+id;
 const path=k=>new URL('private-thumb/'+encodeURIComponent(k),location.href).href;
 let revoked=false,chain=Promise.resolve();
 const serial=fn=>{chain=chain.then(async()=>{if(!revoked)await fn(await caches.open(name))}).catch(()=>{});return chain};
 return {
 async get(k){
  if(revoked)return;
  try{
   const cache=await caches.open(name),r=await cache.match(path(k));
   if(!r)return;
   if(Date.now()-Number(r.headers.get('x-thumb-date'))>30*86400000){await cache.delete(path(k));return}
   const data=new Uint8Array(await r.arrayBuffer());
   const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:new TextEncoder().encode(k)},key,data.slice(12));
   if(!revoked)return new Blob([plain],{type:'image/jpeg'});
  }catch{}
 },
 put(k,blob){if(blob.size>180000)return Promise.resolve();return serial(async cache=>{
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(k)},key,await blob.arrayBuffer());
  if(revoked)return;
  const body=new Blob([iv,encrypted]);
  await cache.delete(path(k));await cache.put(path(k),new Response(body,{headers:{'x-thumb-date':String(Date.now())}}));
  const keys=await cache.keys();for(const old of keys.slice(0,Math.max(0,keys.length-240)))await cache.delete(old);
 })},
 remove(k){return serial(cache=>cache.delete(path(k)))},
 prune(keys){const valid=new Set(keys.map(path));return serial(async cache=>{for(const req of await cache.keys())if(!valid.has(req.url))await cache.delete(req)})},
 async clear(){revoked=true;await chain;await caches.delete(name)}
 };
}

const photoSessions=new WeakMap(),gallerySnapshots=new WeakMap();
// Store-only ZIP (original bytes unchanged). Bounded by the caller.
function zipFiles(entries){
 let offset=0,centralSize=0;const local=[],central=[],enc=new TextEncoder(),names=new Set();
 const table=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n>>>0});
 const header=(len)=>{const b=new Uint8Array(len),v=new DataView(b.buffer);return {b,u:(p,n)=>v.setUint16(p,n,true),l:(p,n)=>v.setUint32(p,n,true)}};
 for(const {name,data} of entries){
  const clean=name.replace(/[\\/\x00-\x1f]/g,'_')||'File';let label=clean,i=1;while(names.has(label))label=(i++)+'-'+clean;names.add(label);
  const n=enc.encode(label);let crc=0xffffffff;for(const byte of data)crc=(crc>>>8)^table[(crc^byte)&255];crc=(crc^0xffffffff)>>>0;
  const a=header(30),c=header(46);a.l(0,0x04034b50);a.u(4,20);a.u(6,0x800);a.l(14,crc);a.l(18,data.length);a.l(22,data.length);a.u(26,n.length);
  c.l(0,0x02014b50);c.u(4,20);c.u(6,20);c.u(8,0x800);c.l(16,crc);c.l(20,data.length);c.l(24,data.length);c.u(28,n.length);c.l(42,offset);
  local.push(a.b,n,data);central.push(c.b,n);offset+=30+n.length+data.length;centralSize+=46+n.length;
 }
 const end=header(22);end.l(0,0x06054b50);end.u(8,entries.length);end.u(10,entries.length);end.l(12,centralSize);end.l(16,offset);
 return new Blob([...local,...central,end.b],{type:'application/zip'});
}

const transfers=new WeakMap();
const OUTBOX='hamstah-outbox-v1';
function uploader(){
 const worker=globalThis.navigator?.serviceWorker?.controller;
 return worker?.scriptURL?.endsWith('/sw.js?v=277')?worker:null;
}
export function connectUploads(session,token,uid,notice){
 if(!globalThis.navigator?.serviceWorker||!globalThis.crypto?.subtle)return;
 const key=crypto.subtle.digest('SHA-256',new TextEncoder().encode('Hamstah outbox:'+token))
  .then(bytes=>crypto.subtle.digest('SHA-256',bytes)).then(bytes=>Array.from(new Uint8Array(bytes)).join('-'));
 session.queueKey=key;session.queueUid=uid;
 const resume=()=>uploader()?.postMessage({type:OUTBOX,action:'resume'});
 let timer;
 const updates=e=>{
  if(e.data?.type!==OUTBOX)return;
  session.uploadState=e.data.end?null:e.data;
  clearTimeout(timer);
  if(session.uploadState)timer=setTimeout(resume,45000);
  if(!transfers.has(session)){
   if(session.cloudUpdate)session.cloudUpdate(e.data);
   else if(e.data.end)notice(e.data.text);
  }
 };
 navigator.serviceWorker.addEventListener('message',updates);
 navigator.serviceWorker.addEventListener('controllerchange',resume);
 window.addEventListener('online',resume);
 session.disconnectUploads=()=>{
  clearTimeout(timer);
  navigator.serviceWorker.removeEventListener('message',updates);
  navigator.serviceWorker.removeEventListener('controllerchange',resume);
  window.removeEventListener('online',resume);
  uploader()?.postMessage({type:OUTBOX,action:'stop'});
 };
 resume();
}
async function workerUpload(session,files,signal,progress,publish){
 const worker=uploader();
 if(!worker||!session.queueKey)return null;
 const fingerprint=await session.queueKey;
 if(signal.aborted)throw new DOMException('Cancelled','AbortError');
 const id=crypto.randomUUID(),channel=new MessageChannel();
 return new Promise((resolve,reject)=>{
  let done=false,timer;
  function finish(result){
   if(done)return;
   done=true;clearTimeout(timer);channel.port1.close();
   signal.removeEventListener('abort',cancel);
   resolve(result);
  }
  function cancel(){
   worker.postMessage({type:OUTBOX,action:'stop',id});
   finish({error:'Upload cancelled.'});
  }
  function arm(){
   clearTimeout(timer);
   timer=setTimeout(()=>{worker.postMessage({type:OUTBOX,action:'resume'});finish({error:'Check background upload progress in Cloud.'})},150000);
  }
  signal.addEventListener('abort',cancel,{once:true});
  channel.port1.onmessage=({data})=>{
   arm();
   if(data.busy){finish({error:'Another upload is running. Wait for it to finish.'});return}
   if(data.published!==undefined){publish(files[data.published],data.meta,data.slot,data.step);return}
   if(data.text)progress(data.text);
   if(data.end)finish(data.fallback?null:{saved:data.saved,skipped:data.skipped,error:data.retry||data.failed?data.text:''});
  };
  arm();
  try{worker.postMessage({type:OUTBOX,action:'stage',session:fingerprint,uid:session.queueUid,id,files},[channel.port2])}
  catch{finish(null)}
 });
}

export function stopCloudUpload(session){transfers.get(session)?.stop();session?.disconnectUploads?.()}
export function showCloud({session,request,isCurrent=()=>true,onBackgroundFinish=()=>{}}){
 if(!session||!request)throw Error('Sign in to open Hamstah Cloud.');
 const ongoing=transfers.get(session);
 if(ongoing&&isCurrent())return ongoing.reopen();
 const elx=el,dialog=elx('dialog','cloudDialog'),shell=elx('section','cloudShell'),head=elx('header','cloudHead'),title=elx('div','cloudTitle'),close=btn('×',()=>dialog.close(),'cloudClose'),body=elx('div','cloudBody'),status=elx('p','cloudStatus','Connecting…'),hero=elx('section','cloudHero'),used=elx('strong','cloudUsed','—'),quota=elx('small','cloudQuota','One shared pool · private files'),meter=elx('div','cloudMeter'),fill=elx('i'),toolbar=elx('div','cloudToolbar'),search=elx('input','cloudSearch'),filters=elx('nav','cloudFilters'),grid=elx('div','cloudGrid'),upload=elx('input');
 let files=[],trashed=[],available=0,capacity=18000000000,active=false,busy=false,aborter=null,previewURL='',filter='all';
 upload.type='file';upload.multiple=true;upload.hidden=true;
 let uploading=false;
 const live=()=>active&&(dialog.open||uploading)&&isCurrent()&&!!session.uid;
 const call=async(method,path='',payload,signal)=>{if(!live())throw Error('Your linked session ended.');return request(method,path,payload,signal)};
 const api=async(method,path='',payload,signal)=>{const r=await call(method,path,payload,signal);if(!r.ok)throw Error(r.status===401?'Session expired. Reconnect Hamstah.':r.status===403?'This account cannot access that file.':r.status===429?'Daily free download allowance reached. Retry later.':r.status===507?'Shared cloud is full.':r.status===503?'Storage safety check unavailable. Uploads are paused.':'Cloud request failed ('+r.status+').');return r};
 title.append(elx('small','cloudEyebrow','PRIVATE · ACCOUNT-SCOPED'),elx('h2','','Hamstah Cloud'));head.append(cloudIcon('cloud'),title,close);close.setAttribute('aria-label','Close Cloud');
 hero.append(elx('span','cloudHeroLabel','Shared storage'),used,quota,meter);meter.append(fill);
 search.type='search';search.placeholder='Search Cloud';search.setAttribute('aria-label','Search cloud files');toolbar.append(search);
 for(const [key,label] of [['all','All'],['photo','Photos'],['video','Videos'],['audio','Audio'],['file','Files'],['trash','Recently Deleted']]){const b=btn(label,()=>{filter=key;selected.clear();selecting=false;draw()},'cloudFilter');b.prepend(cloudIcon(key==='trash'?'file':key));b.dataset.filter=key;filters.append(b)}
  const setup=elx('details'),summary=elx('summary','','iPhone Backup · Shortcuts');
 setup.style.cssText='padding:10px;line-height:1.5;font-size:14px;overflow-wrap:anywhere';
 summary.style.cursor='pointer';
 const keyField=elx('textarea'),note=elx('p');
 keyField.readOnly=true;keyField.hidden=true;keyField.rows=3;keyField.style.width='100%';
 keyField.setAttribute('aria-label','Private Authorization header');
 keyField.onclick=()=>keyField.select();
 const manage=async method=>{
  if(!confirm(method==='POST'?'Create a private upload key? This replaces the previous key for this account.':'Stop all Shortcut uploads for this account?'))return;
  create.disabled=revoke.disabled=true;keyField.hidden=true;keyField.value='';
  try{
   const r=await call(method,'/shortcut-key');
   if(!r.ok)throw Error();
   const data=await r.json();
   if(!live())return;
   if(method==='POST'){
    keyField.value='Bearer '+data.key;keyField.hidden=false;
    note.textContent='Copy this entire value into Authorization. It is shown only here. Anyone with it can upload until revoked. Never share the configured Shortcut.';
   }else note.textContent='Key revoked. Existing files are unchanged.';
  }catch{note.textContent='Could not update key. Check your connection and sign in again.'}
  finally{create.disabled=revoke.disabled=false}
 };
 const create=btn('Create key',()=>manage('POST'),'cloudPrimary'),revoke=btn('Revoke key',()=>manage('DELETE'),'cloudDanger');
 setup.ontoggle=()=>{if(!setup.open){keyField.hidden=true;keyField.value='';note.textContent=''}};
 setup.append(summary,elx('p','','Upload only · 24 MB per file. Use Upload files for larger videos. One key per account, valid until replaced or revoked.'),create,revoke,note,keyField);
 for(const line of [
 '1. In Shortcuts, create Hamstah Backup. Add Find Photos. Filter Date Taken in the last 3 days and File Size below 24 MB. Start with a limit of 1 for testing.',
 '2. Add Repeat with Each. Inside it, use Get Name on Repeat Item. Include the file extension (e.g. IMG_0001.MOV).',
 '3. Add Get Contents of URL inside Repeat. Method POST, Request Body File → Repeat Item. Use this URL:',
 'https://hamstah-drive.thirdylacson69.workers.dev/shortcut',
 '4. Headers: Authorization = entire private value above, X-Filename = Name. Check the response for uploaded or duplicate. Other results need a retry.',
 '5. Run unlocked, allow Photos and network access, verify the file in Cloud, then remove the test limit. Automation → Charger → Is Connected → Run Immediately → Hamstah Backup.',
 'Only recent captures are selected. Runs can use mobile data or stop early. Check Cloud before deleting originals.'
 ])setup.append(elx('p','',line));
 const side=elx('aside','hcSide'),pane=elx('section','hcPane'),heading=elx('h3','hcHeading','All files'),views=elx('div','hcViews');
 for(const type of ['grid','list']){
 const choice=btn('',()=>{grid.classList.toggle('hcList',type==='list');for(const b of views.children)b.setAttribute('aria-pressed',String(b===choice))});
 choice.append(cloudIcon(type));choice.setAttribute('aria-label',type+' view');choice.setAttribute('aria-pressed',String(type==='grid'));views.append(choice)}
 const box=elx('div','hcBox');box.append(cloudIcon('search'),search);toolbar.append(heading,box,views);
 side.append(filters,hero);pane.append(toolbar,status,grid,setup);body.append(side,pane);
 const selected=new Set();let selecting=false,visibleItems=[];
 const select=btn('Select',()=>{selecting=!selecting;selected.clear();syncSelection()});
 const all=btn('Select all',()=>{for(const f of visibleItems)if(f.id&&Number(f.ready??1)===1)selected.add(f.id);syncSelection()});
 const cancel=btn('Cancel',()=>{selecting=false;selected.clear();syncSelection()});
 const downloadSelected=btn('Download',()=>bulk('download')),deleteSelected=btn('Delete',()=>bulk('delete'),'cloudDanger'),restoreSelected=btn('Restore',()=>bulk('restore'));
 const selectionBar=elx('div','hcSelection'),selectionCount=elx('span');
 selectionBar.append(selectionCount,all,cancel,downloadSelected,restoreSelected,deleteSelected);
 select.className='hcSelect';head.insertBefore(select,close);
 function selectionState(){
  select.hidden=selecting;actions.hidden=selecting;bin.textContent=filter==='trash'?'‹ Library':'Deleted';bin.setAttribute('aria-pressed',String(filter==='trash'));selectionBar.hidden=!selecting;
  selectionCount.textContent=selected.size+' selected';
  downloadSelected.hidden=filter==='trash';
  restoreSelected.hidden=filter!=='trash';deleteSelected.textContent=filter==='trash'?'Delete forever':'Delete';
  for(const b of [downloadSelected,deleteSelected,restoreSelected])b.disabled=busy||!selected.size;
 }
 const cards=new Map();
 let paintedMode=false;
 function paintCard(f,card){
  const checked=selected.has(f.id);
  card.classList.toggle('hcSelectable',selecting);
  let mark=card.querySelector('.hcCheck');
  if(!selecting){card.removeAttribute('aria-pressed');mark?.remove();return}
  card.setAttribute('aria-pressed',String(checked));
  if(!mark){mark=elx('span','hcCheck');mark.setAttribute('aria-hidden','true');card.append(mark)}
  mark.textContent=checked?'✓':'○';
 }
 function syncSelection(changed){
  selectionState();
  if(changed&&paintedMode===selecting&&cards.has(changed))paintCard(changed,cards.get(changed));
  else for(const [f,card] of cards)paintCard(f,card);
  paintedMode=selecting;
 }
 function toggleItem(f){
  if(busy||Number(f.ready??1)!==1)return;
  selecting=true;if(selected.has(f.id))selected.delete(f.id);else selected.add(f.id);syncSelection(f)
 }
 let pressedUntil=0;
 function attachHold(card,f){
  let timer,start,suppress=false;
  const clear=()=>{clearTimeout(timer);start=null};
  card.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;suppress=false;
   if(busy){if(isPicture(f))pressedUntil=Date.now()+450;return}
   start=[e.clientX,e.clientY];timer=setTimeout(()=>{suppress=true;toggleItem(f)},480)});
  card.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>10)clear()});
  for(const ev of ['pointerup','pointercancel','pointerleave'])card.addEventListener(ev,clear);
  card.addEventListener('contextmenu',e=>{e.preventDefault();clear();if(!busy&&!suppress){suppress=true;toggleItem(f)}});
  card.addEventListener('click',e=>{if(suppress){e.stopImmediatePropagation();e.preventDefault();suppress=false}},true)
 }
 async function bulk(action){
  if(busy)return;
  const items=visibleItems.filter(f=>selected.has(f.id));
  if(!items.length)return;
  if(action==='delete'&&!confirm(filter==='trash'?'Permanently delete '+items.length+' items?':'Move '+items.length+' items to Recently Deleted?'))return;
  if(action==='download'&&items.reduce((n,f)=>n+f.size,0)>160000000){status.textContent='Choose up to 160 MB per ZIP, or download large files individually.';return}
  busy=true;selectionState();let done=0,failed=0;const entries=[];
  const ctrl=new AbortController();aborter=ctrl;
  try{
   for(const f of items){
    if(!live()||ctrl.signal.aborted)break;
    status.textContent=(done+failed+1)+' / '+items.length;
    try{
     if(action==='download'){const blob=await getBlob(f,ctrl.signal);entries.push({name:f.name,data:new Uint8Array(await blob.arrayBuffer())})}
     else await changeItem(f,action,filter==='trash',ctrl.signal);
     done++;selected.delete(f.id);
    }catch(e){failed++;if(ctrl.signal.aborted||String(e.message).includes('allowance'))break}
   }
   if(action==='download'&&entries.length&&live())saveBlob({name:'Hamstah-Cloud.zip'},zipFiles(entries));
  }finally{
   aborter=null;busy=false;selecting=selected.size>0;
   if(live()){if(action!=='download')await load();else syncSelection();status.textContent=done+' of '+items.length+' '+(action==='download'?'included in ZIP':action==='restore'?'restored':'removed')+(done<items.length?' · Some items were skipped':'')}
  }
 }
 async function changeItem(f,action,permanent=false,signal){
  gallerySnapshots.delete(session);cacheReady.then(cache=>cache?.remove?.(indexKey));
  if(action==='restore'){await api('POST','/'+f.id+'/restore','{}',signal);return}
  if(permanent||Number(f.ready??1)!==1){let more=true;while(more){const v=await (await api('DELETE','/'+f.id+(Number(f.ready??1)!==1?'/cancel':''),undefined,signal)).json();more=!!v.more}}
  else await api('POST','/'+f.id+'/trash','{}',signal);
  const key=thumbKey(f);thumbs.delete(key);cacheReady.then(cache=>cache?.remove(key));
  if(originals.has(key)){originalBytes-=originals.get(key).size;originals.delete(key)}
 }

 status.setAttribute('role','status');
 if(globalThis.Notification&&Notification.permission==='default'&&session.queueKey){
  const alerts=btn('Enable upload notifications',async()=>{
   try{const result=await Notification.requestPermission();alerts.textContent=result==='granted'?'Notifications enabled':'Notifications off';alerts.disabled=true}
   catch{alerts.textContent='Notifications unavailable'}
  },'hcSelect');
  pane.insertBefore(alerts,setup);
 }
 const actions=elx('footer','cloudActions'),add=btn('＋  Upload files', ()=>{if(session.uploadState&&!uploading){uploader()?.postMessage({type:OUTBOX,action:'stop',id:session.uploadState.id});return}if(uploading){aborter?.abort();add.disabled=true;status.textContent='Cancelling upload…'}else upload.click()},'cloudPrimary'),refresh=btn('↻',load,'cloudRefresh');refresh.setAttribute('aria-label','Refresh files');add.textContent='Upload';add.prepend(cloudIcon('upload'));const bin=btn('Deleted',()=>{filters.children[filter==='trash'?0:5].click();body.scrollTop=0;pane.scrollTop=0},'hcBin');
 bin.title='Recently Deleted';actions.append(bin,add,refresh,upload);shell.append(head,body,selectionBar,actions);dialog.append(shell);selectionState();
 // Use the Cloud scroll surface, never the page or the media viewer.
 const hint=elx('div','hcPull');
 hint.setAttribute('role','status');hint.hidden=true;
 shell.insertBefore(hint,body);
 let pull=null,refreshing=false;
 const canPull=()=>dialog.open&&live()&&!busy&&!selecting&&!uploading&&!session.uploadState&&!refreshing;
 function resetPull(){
  pull=null;
  if(!refreshing)hint.hidden=true;
 }
 body.addEventListener('touchstart',e=>{
  resetPull();
  if(!canPull()||e.touches.length!==1||window.visualViewport?.scale>1.01||
     e.target.closest('input,textarea,select,summary,details,[contenteditable]'))return;
  const scroller=e.target.closest('.hcPane,.hcSide');
  if(body.scrollTop>0||(scroller&&scroller.scrollTop>0))return;
  const t=e.touches[0];
  pull={x:t.clientX,y:t.clientY,id:t.identifier,scroller,started:false,armed:false};
 },{passive:true});
 body.addEventListener('touchmove',e=>{
  if(!pull)return;
  const t=e.touches[0];
  if(!canPull()||e.touches.length!==1||t.identifier!==pull.id||body.scrollTop>0||
     pull.scroller?.scrollTop>0||!e.cancelable)return resetPull();
  const dx=Math.abs(t.clientX-pull.x),dy=t.clientY-pull.y;
  if(!pull.started&&Math.max(dx,Math.abs(dy))<6)return;
  if(!pull.started&&(dy<=0||dx>dy*.8))return resetPull();
  e.preventDefault();
  pull.started=true;
  const armed=dy>=72;
  if(hint.hidden||armed!==pull.armed)hint.textContent=armed?'Release to refresh':'↓  Pull to refresh';
  pull.armed=armed;hint.hidden=false;
 },{passive:false});
 body.addEventListener('touchcancel',resetPull,{passive:true});
 dialog.addEventListener('close',resetPull);
 body.addEventListener('touchend',async e=>{
  const run=pull?.armed&&!e.touches.length&&canPull();
  if(pull?.started&&e.cancelable)e.preventDefault();
  resetPull();
  if(!run)return;
  refreshing=true;hint.classList.add('spinning');hint.textContent='Refreshing…';hint.hidden=false;
  try{await load()}finally{refreshing=false;hint.classList.remove("spinning");hint.hidden=true}
 },{passive:false});
 function usage(){used.textContent=fmt(Math.max(0,capacity-available))+" of "+fmt(capacity);quota.textContent=fmt(available)+' available';fill.style.width=(capacity?Math.min(100,Math.max(0,1-available/capacity)*100):0)+'%'}
 const thumbs=photoSessions.get(session)||new Map();
 photoSessions.set(session,thumbs);
 const queue=new Map(),tasks=new Map(),stopPhotos=new AbortController();
 let working=0,limited=false,backgroundBytes=0,backgroundCount=0,loadingGallery=0;
 const cacheReady=Promise.resolve(session.photoCache).catch(()=>null),background=new Map(),originals=new Map(),reads=new Map();
 let originalBytes=0;
 const thumbKey=f=>f.id+":"+(f.hash||f.size);
 async function resizePhoto(blob,key,video=blob.type.startsWith("video/"),stream=null){
  const url=stream?stream.url:URL.createObjectURL(blob),source=video?document.createElement('video'):new Image();
  try{
   if(video){
    source.muted=true;source.playsInline=true;source.preload='auto';
    await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('Preview timed out')),12000);
     source.onerror=()=>{clearTimeout(timer);reject(Error('Unsupported video'))};
     source.onloadeddata=()=>{source.currentTime=Math.min(.35,(source.duration||1)/3)};
     source.onseeked=()=>{clearTimeout(timer);resolve()};source.src=url;
    });
   }else{source.src=url;await source.decode()}
   if(!live())return;
   const canvas=document.createElement('canvas'),scale=Math.min(1,440/Math.max((source.videoWidth||source.naturalWidth),(source.videoHeight||source.naturalHeight)));
   canvas.width=Math.max(1,Math.round((source.videoWidth||source.naturalWidth)*scale));
   canvas.height=Math.max(1,Math.round((source.videoHeight||source.naturalHeight)*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(source,0,0,canvas.width,canvas.height);
   const small=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.82));
   if(!small)throw Error('Preview unavailable');
   if(live()){
    thumbs.set(key,small);cacheReady.then(cache=>{if(live())cache?.put(key,small)});
    if(thumbs.size>160)thumbs.delete(thumbs.keys().next().value);
   }
   return small;
  }finally{if(stream){source.removeAttribute("src");source.load();stream.release()}else URL.revokeObjectURL(url)}
 }
 async function lookupThumb(f){
  const key=thumbKey(f),small=thumbs.get(key)||await (await cacheReady)?.get(key);
  if(small&&live()){thumbs.set(key,small);if(thumbs.size>240)thumbs.delete(thumbs.keys().next().value)}
  return small;
 }
 const streams=new Map();
 function streamSource(f){
  const worker=globalThis.navigator?.serviceWorker;
  if(!worker?.controller?.scriptURL.endsWith('/sw.js?v=277')||!globalThis.ReadableStream||!crypto.randomUUID)return null;
  const key=crypto.randomUUID(),step=Number(f.chunk)||(f.provider?STEP:250000);
  const size=Number(f.size),mime=MIME[f.name.split('.').pop().toLowerCase()]||'video/mp4';
  if(!Number.isSafeInteger(step)||step<1||step>8388608||!Number.isSafeInteger(size)||size<1)return null;
  const parts=new Map(),ctrl=new AbortController();
  let users=1;
  const existing=streams.get(thumbKey(f));
  if(existing)return existing.retain();
  function part(n){
   let p=parts.get(n);
   if(p){parts.delete(n);parts.set(n,p);return p}
   p={bytes:new Uint8Array(Math.min(step,size-n*step)),length:0,users:0};
   p.chain=api('GET','/'+f.id+'/'+n,undefined,ctrl.signal).then(r=>{p.reader=r.body.getReader()});
   parts.set(n,p);
   return p;
  }
  function trim(){
   for(const [n,p] of parts){
    if(parts.size<=2)break;
    if(!p.users){parts.delete(n);p.reader?.cancel().catch(()=>{})}
   }
  }
  async function read(offset,count){
   const n=Math.floor(offset/step),start=offset%step,p=part(n);
   p.users++;
   try{
    p.chain=p.chain.then(async()=>{
     while(p.length<=start){
      const {value,done}=await p.reader.read();
      if(done||p.length+value.byteLength>p.bytes.length)throw Error('Invalid video length');
      p.bytes.set(value,p.length);p.length+=value.length;
     }
    });
    await p.chain;
    return p.bytes.slice(start,Math.min(p.length,start+count)).buffer;
   }finally{p.users--;trim()}
  }
  async function respond(e){
   const m=e.data,port=e.ports?.[0];
   if(m?.type!=='hc-video'||m.key!==key||!port||e.source!==worker.controller)return;
   try{
    if(!live()||ctrl.signal.aborted)throw Error();
    if(!m.count){port.postMessage({size,mime});return}
    if(!Number.isSafeInteger(m.offset)||m.offset<0||m.offset>=size||!Number.isSafeInteger(m.count)||m.count<1||m.count>262144)throw Error();
    const data=await read(m.offset,m.count);
    if(!live()||ctrl.signal.aborted)throw Error();
    port.postMessage(data,[data]);
   }catch{port.postMessage({error:true})}
  }
  const source={url:new URL('./cloud-play/'+key,location.href).href,
   async warm(){
    const end=Math.min(size,step,262144);
    for(let pos=0;pos<end&&live()&&!ctrl.signal.aborted&&source.warming;){
     const data=await read(pos,end-pos);pos+=data.byteLength;
    }
   },
   retain(){users++;return source},
   release(){if(--users===0)source.close()},
   close(){ctrl.abort();worker.removeEventListener('message',respond);streams.delete(thumbKey(f));parts.clear()}
  };
  worker.addEventListener('message',respond);streams.set(thumbKey(f),source);
  return source;
 }

 function getThumb(f){
  const key=thumbKey(f);
  if(!tasks.has(key))tasks.set(key,(async()=>{
   const cached=await lookupThumb(f);
   if(cached)return cached;
   if(limited||!live())return;
   if(kind(f.name)==='video'){
    const stream=streamSource(f);
    if(stream)try{return await resizePhoto(null,key,true,stream)}catch{}
   }
   if(f.size>32000000){
    if(kind(f.name)!=='video')return;
    const chunk=await api('GET','/'+f.id+'/0',undefined,stopPhotos.signal);
    return resizePhoto(await chunk.blob(),key,true)
   }
   return resizePhoto(await getBlob(f,stopPhotos.signal),key);
  })().finally(()=>tasks.delete(key)));
  return tasks.get(key)
 }
 function setTile(tile,small){
  if(!live()||!tile.isConnected||!small)return;
  const img=document.createElement('img'),url=URL.createObjectURL(small);
  img.alt='';img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url;tile.replaceChildren(img)
 }
 async function paintPhoto(tile,f){
  const key=thumbKey(f);
  try{
   const small=await getThumb(f);
   setTile(tile,small);
  }catch(e){
   if(e.message.includes('allowance'))limited=true;
   if(live()&&tile.isConnected){tile.title=e.message;tile.replaceChildren(cloudIcon('photo'),el('small','','Open file'))}
  }
 }
 function pump(){
  if(!dialog.open||loadingGallery)return;
  while(working<2&&live()){
   const visible=queue.size>0;
   if(!visible&&(loadingGallery||limited||document.hidden||globalThis.navigator?.connection?.saveData||backgroundCount>=24||backgroundBytes>=32000000))return;
   const source=visible?queue:background;
   if(!source.size)return;
   const [tile,f]=source.entries().next().value;source.delete(tile);background.delete(tile);
   if(!tile.isConnected)continue;
   if(!visible){
    if(f.size>8000000||backgroundBytes+f.size>32000000)continue;
    backgroundCount++;backgroundBytes+=f.size;
   }
   working++;paintPhoto(tile,f).finally(()=>{working--;pump()});
  }
 }
 const targets=new WeakMap();
 const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
  for(const entry of entries){
   const tile=entry.target;
   if(!entry.isIntersecting)queue.delete(tile);
   else if(tile.isConnected){queue.set(tile,targets.get(tile));background.delete(tile)}
  }
  pump();
 },{rootMargin:'420px 0px'});
 function watchPhoto(tile,f){
  tile.classList.add('hcPhoto');targets.set(tile,f);background.set(tile,f);
  lookupThumb(f).then(small=>{if(small){setTile(tile,small);background.delete(tile)}});
  if(observer)observer.observe(tile);else{queue.set(tile,f);queueMicrotask(pump)}
 }
 function appendCard(f,front){const k=kind(f.name),card=btn('',()=>{if(selecting||filter==='trash')toggleItem(f);else if(isPicture(f))gallery(f,visibleItems);else details(f)},'cloudCard'),tile=elx('span','cloudTile cloud-'+k,({photo:'▧',video:'▷',audio:'♫',file:'▤'})[k]),meta=elx('span','cloudMeta');meta.append(elx('b','',f.name||'Untitled file'),elx('small','',fmt(f.size)+' · '+(f.taken?'Taken':f.modified?'Modified':'Uploaded')));tile.replaceChildren(cloudIcon(k));card.append(tile,meta,elx('span','cloudMore','···'));attachHold(card,f);cards.set(f,card);if(selecting)paintCard(f,card);if(front)grid.prepend(card);else grid.append(card);if((k==='photo'||k==='video')&&f.id&&Number(f.ready??1)===1)watchPhoto(tile,f)}
 function publishUpload(file,meta,slot,step){
  const f={...meta,id:slot.id,chunk:step,ready:1,stamp:Date.now()};
  const stale=files.some(x=>x.id===f.id);
  files=[f,...files.filter(x=>x.id!==f.id)];
  if(!stale)available=Math.max(0,available-file.size);
  usage();rememberGallery();
  if(isPicture(f)){
   const key=thumbKey(f);
   if(!tasks.has(key)){
    localPreview=localPreview.then(()=>live()?resizePhoto(file,key,kind(f.name)==='video'):null).catch(()=>null).finally(()=>tasks.delete(key));
    tasks.set(key,localPreview);
   }
  }
  if(stale){draw();return}
  if((filter!=='all'&&filter!==kind(f.name))||!file.name.toLowerCase().includes(search.value.trim().toLowerCase()))return;
  if(!visibleItems.length)grid.replaceChildren();
  visibleItems.unshift(f);
  let label=grid.querySelector('.hcUploaded');
  if(label)label.remove();
  appendCard(f,true);
  grid.prepend(elx('h3','cloudDay hcUploaded','Just uploaded'));
 }
 function draw(){cards.clear();paintedMode=selecting;observer?.disconnect();queue.clear();background.clear();grid.replaceChildren();heading.textContent=filter==='all'?'All files':filters.querySelector('[data-filter="'+filter+'"]').textContent;for(const b of filters.children)b.setAttribute('aria-pressed',String(b.dataset.filter===filter));const q=search.value.trim().toLowerCase(),items=(filter==='trash'?trashed:files).filter(f=>(filter==='trash'||filter==='all'||kind(f.name)===filter)&&String(f.name||'').toLowerCase().includes(q)).sort((a,b)=>(b.taken||b.modified||b.stamp||0)-(a.taken||a.modified||a.stamp||0));visibleItems=items;selectionState();if(initialLoading&&!items.length){for(let i=0;i<9;i++){const cell=elx('span','hcLoadingCell');cell.setAttribute('aria-hidden','true');grid.append(cell)}return}if(!items.length){const empty=elx('div','cloudEmpty');empty.append(cloudIcon('cloud',92),elx('b','',filter==='trash'?'Recently Deleted is empty':files.length?'No matching files':'Your cloud is ready'),elx('small','',filter==='trash'?'Deleted files appear here.':files.length?'Try another filter or search.':'Upload an original photo, video or document to get started.'));grid.append(empty);return}let group='';for(const f of items){const d=f.taken||f.modified||f.stamp||0,label=d?new Date(d).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}):'Date unavailable';if(label!==group){group=label;grid.append(elx('h3','cloudDay',label))}appendCard(f,false)}setTimeout(pump,350)}
 const indexKey='gallery-index-v1';
 let initialLoading=true;
 function rememberGallery(){
  const snapshot={files:files.slice(),trash:trashed.slice(),available,cap:capacity};
  gallerySnapshots.set(session,snapshot);
  cacheReady.then(cache=>{
   if(!cache||!live())return;
   const recent=files.filter(f=>Number(f.ready??1)===1).sort((a,b)=>(b.taken||b.modified||b.stamp||0)-(a.taken||a.modified||a.stamp||0)).slice(0,120);
   const json=JSON.stringify({files:recent,available,cap:capacity});
   cache.put?.(indexKey,new Blob([json]));
  }).catch(()=>{});
 }
 function applyGallery(data){
  files=[...(data.files||[]),...(data.pending||[])];trashed=[...(data.trash||[])];
  available=Number(data.available)||0;capacity=Number(data.cap)||18000000000;
  usage();draw();
 }
 function firstView(){
  const recent=gallerySnapshots.get(session);
  if(recent){applyGallery(recent);return}
  draw();
  cacheReady.then(async cache=>{
   const blob=await cache?.get?.(indexKey);
   if(!blob||!initialLoading||!live())return;
   const data=JSON.parse(await blob.text());
   if(initialLoading&&live()&&Array.isArray(data.files)&&data.files.length)applyGallery(data);
  }).catch(()=>{});
 }
 async function load(){
  if(busy||!live())return;
  busy=true;refresh.classList.add('spinning');refresh.disabled=true;status.setAttribute('aria-busy','true');
  if(initialLoading)firstView();
  status.textContent='Syncing…';
  try{
   const response=await call('GET','');
   if(response.status===401||response.status===403){initialLoading=false;files=[];trashed=[];gallerySnapshots.delete(session);grid.replaceChildren();cacheReady.then(cache=>cache?.remove?.(indexKey));throw Error('Reconnect Hamstah to open Cloud.')}
   if(!response.ok)throw Error('Could not sync. Try again.');
   const data=await response.json();
   if(pressedUntil>Date.now())await new Promise(resolve=>setTimeout(resolve,pressedUntil-Date.now()));
   if(!live())return;
   const unchanged=initialLoading&&files.length&&JSON.stringify(files)===JSON.stringify([...(data.files||[]),...(data.pending||[])])&&JSON.stringify(trashed)===JSON.stringify(data.trash||[]);
   initialLoading=false;
   if(unchanged){available=Number(data.available)||0;capacity=Number(data.cap)||18000000000;usage()}
   else applyGallery(data);
   cacheReady.then(cache=>cache?.prune?.([indexKey,...[...files,...trashed].filter(isPicture).map(thumbKey)]));
   rememberGallery();
   status.textContent=files.length+' '+(files.length===1?'item':'items')+' · Private to you';
  }catch(e){
   if(!live())return false;
   if(initialLoading&&!files.length)grid.replaceChildren();
   initialLoading=false;
   status.textContent=(files.length?'Last synced copy · ':'')+(e.message||'Could not load cloud files.');
   return false
  }finally{busy=false;refresh.classList.remove('spinning');refresh.disabled=false;status.setAttribute('aria-busy','false');selectionState()}
 }
 function isPicture(f){return ['photo','video'].includes(kind(f.name))&&f.id&&Number(f.ready??1)===1}
 function gallery(first,items){
  const pics=items.filter(isPicture),view=elx('dialog','hcViewer'),bar=elx('div','hcTop'),stage=elx('div','hcStage'),foot=elx('div','hcBottom'),name=elx('span'),pos=elx('span'),menu=elx('div','hcMenu'),msg=elx('span','hcMsg');
  let index=pics.indexOf(first),request=null,original=null,start=null,deleting=false;
  function control(label,icon,fn){
   const paths={'×':'M6 6l12 12M6 18L18 6','‹':'M15 5l-7 7 7 7','›':'M9 5l7 7-7 7','•••':'M5 12h.1M12 12h.1M19 12h.1','▶Ⅱ':'M5 5v14l9-7zM17 6v12M21 6v12'};
   const b=btn('',fn),svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
   path.setAttribute('d',paths[icon]);path.setAttribute('stroke-width',icon==='•••'?'3.6':'2');
   svg.append(path);b.append(svg);b.setAttribute('aria-label',label);b.title=label;return b
  }
  const back=control('Close photo','×',()=>view.close()),more=control('Photo options','•••',()=>toggle(menu.hidden)),prev=control('Previous photo','‹',()=>move(-1)),next=control('Next photo','›',()=>move(1));
  function toggle(open){if(open){pending=null;msg.textContent=""}menu.hidden=!open;more.setAttribute('aria-expanded',String(open))}
  const slides=new Map();
  let pending=null,trimTimer;
  let lastTouch=-Infinity,scale=1,tx=0,ty=0,pinch=null,pan=null,lastTap=null,mouse=null;
  const current=()=>slides.get(pics[index])?.node.querySelector('img,video');
  const playback=control('Play or pause video','▶Ⅱ',()=>{
   const m=current();if(m?.tagName==='VIDEO'){if(m.paused)m.play().catch(()=>{});else m.pause()}
  });
  playback.hidden=true;
  function clamp(v,n){return Math.max(-n,Math.min(n,v))}
  function paintZoom(){
   const m=current(),w=stage.clientWidth,h=stage.clientHeight;
   const iw=m?.naturalWidth||m?.videoWidth||w,ih=m?.naturalHeight||m?.videoHeight||h;
   const fit=Math.min(w/iw,h/ih);
   tx=clamp(tx,Math.max(0,(iw*fit*scale-w)/2)||0);
   ty=clamp(ty,Math.max(0,(ih*fit*scale-h)/2)||0);
   if(m){
    m.style.transform=scale>1?'translate3d('+tx+'px,'+ty+'px,0) scale('+scale+')':'';
    if(m.tagName==='VIDEO')m.controls=scale===1;
   }
   stage.classList.toggle('zoomed',scale>1);
   playback.hidden=scale===1||m?.tagName!=='VIDEO';
  }
  function magnify(z,x=0,y=0,dx=0,dy=0){
   if(!current())return;
   const next=Math.min(5,Math.max(1,z)),ratio=next/scale;
   tx=x-(x-tx)*ratio+dx;ty=y-(y-ty)*ratio+dy;
   scale=next;paintZoom();
  }
  function point(t){
   const r=stage.getBoundingClientRect();
   return {x:t.clientX-r.left-r.width/2,y:t.clientY-r.top-r.height/2};
  }
  function pair(t){
   const a=point(t[0]),b=point(t[1]);
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function clearZoom(){
   const m=current();if(m){m.style.transform='';if(m.tagName==='VIDEO')m.controls=true}
   scale=1;tx=ty=0;pinch=pan=lastTap=mouse=start=null;
  }
  function beginPan(t){
   const p=point(t);pan={...p,first:p,time:performance.now(),moved:false};
  }
  function touchBegin(e){
   lastTouch=performance.now();
   if(deleting||!current())return;
   if(e.touches.length===2){
    e.preventDefault();pending=start=lastTap=pan=null;toggle(false);track(0,false);
    pinch=pair(e.touches);return;
   }
   if(e.touches.length!==1){pinch=pan=start=lastTap=null;return}
   const t=e.touches[0];
   if(scale===1&&e.target.tagName==='VIDEO'&&t.clientY>stage.getBoundingClientRect().bottom-64)return;
   beginPan(t);
   if(scale>1){start=null;pending=null;toggle(false)}
  }
  function touchDrag(e){
   if(pinch&&e.touches.length===2){
    e.preventDefault();
    const p=pair(e.touches);
    magnify(scale*p.d/pinch.d,pinch.x,pinch.y,p.x-pinch.x,p.y-pinch.y);
    pinch=p;return;
   }
   if(!pan||e.touches.length!==1)return;
   const p=point(e.touches[0]);
   if(Math.hypot(p.x-pan.first.x,p.y-pan.first.y)>7)pan.moved=true;
   if(scale>1){e.preventDefault();magnify(scale,0,0,p.x-pan.x,p.y-pan.y)}
   pan.x=p.x;pan.y=p.y;
  }
  function touchFinish(e){
   if(pinch){
    pinch=pan=start=lastTap=null;
    if(e.touches.length===1){beginPan(e.touches[0]);pan.moved=true}
    return;
   }
   const t=pan;pan=null;
   if(!t||t.moved||e.touches.length||performance.now()-t.time>300){lastTap=null;return}
   if(lastTap&&t.time-lastTap.time<330&&Math.hypot(t.x-lastTap.x,t.y-lastTap.y)<32){
    e.preventDefault();start=lastTap=null;magnify(scale>1?1:2.5,t.x,t.y);
   }else lastTap=t;
  }
  stage.addEventListener('touchstart',touchBegin,{passive:false});
  stage.addEventListener('touchmove',touchDrag,{passive:false});
  stage.addEventListener('touchend',touchFinish,{passive:false});
  stage.addEventListener('touchcancel',()=>{pinch=pan=lastTap=null});
  stage.addEventListener('wheel',e=>{
   if(!e.deltaY)return;e.preventDefault();const p=point(e);
   magnify(scale*Math.exp(-clamp(e.deltaY,140)*.0025),p.x,p.y);
  },{passive:false});
  stage.addEventListener('dblclick',e=>{
   if(performance.now()-lastTouch<650||e.sourceCapabilities?.firesTouchEvents||(e.target.tagName==='VIDEO'&&e.clientY>stage.getBoundingClientRect().bottom-64))return;
   e.preventDefault();
   const p=point(e);magnify(scale>1?1:2.5,p.x,p.y);
  });
  stage.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='mouse'||scale<=1||e.button!==0)return;
   stage.setPointerCapture(e.pointerId);mouse=point(e);
  });
  stage.addEventListener('pointermove',e=>{
   if(!mouse||e.pointerType!=='mouse')return;
   const p=point(e);magnify(scale,0,0,p.x-mouse.x,p.y-mouse.y);mouse=p;
  });
  stage.addEventListener('lostpointercapture',()=>{mouse=null});
  const resizeZoom=new ResizeObserver(paintZoom);resizeZoom.observe(stage);

  function place(slide,offset,animate){
   const x=pics.indexOf(slide.file)-index;
   slide.node.style.transition=animate?'transform 230ms cubic-bezier(.2,.7,.25,1)':'none';
   slide.node.style.transform='translate3d(calc('+(100*x)+'% + '+offset+'px),0,0)';
  }
  function track(offset=0,animate=true){
   for(const slide of slides.values())place(slide,offset,animate);
  }
  function discard(slide){
   if(slide.player){slide.player.onerror=null;slide.player.pause();slide.player.removeAttribute('src');slide.player.load();if(slide.stream)slide.stream.release();else URL.revokeObjectURL(slide.src);if(slide.poster)URL.revokeObjectURL(slide.poster)}
   slide.ctrl.abort();slide.node.remove();slides.delete(slide.file);
  }
  let ahead,heatTimer;
  function releaseNext(){
   clearTimeout(heatTimer);
   if(ahead){ahead.warming=false;ahead.release();ahead=null}
  }
  function warmNext(){
   releaseNext();
   const f=pics[index+1];
   if(!f||kind(f.name)!=='video'||slides.get(f)?.player||originals.has(thumbKey(f)))return;
   heatTimer=setTimeout(()=>{
    if(!view.open||!live()||pics[index+1]!==f)return;
    const stream=streamSource(f);
    if(!stream)return;
    ahead=stream;stream.warming=true;
    stream.warm().catch(()=>{if(ahead===stream)releaseNext()});
   },180);
  }
  function reset(){
   releaseNext();
   clearTimeout(trimTimer);pending=null;start=null;
   for(const slide of slides.values())discard(slide);
  }
  function trim(){
   for(const slide of slides.values()){
    const n=pics.indexOf(slide.file);
    if(n<0||Math.abs(n-index)>1)discard(slide);
   }
  }
  function playSlide(slide){
   const v=slide.player;
   if(!v||!view.open||pics[index]!==slide.file)return;
   v.play().catch(()=>{if(pics[index]===slide.file&&view.open&&!v.error)msg.textContent='Tap ▶ to play'});
  }
  async function display(slide,blob,full){
   if(full&&kind(slide.file.name)==='video'){
    const v=slide.player=elx('video');v.controls=true;v.playsInline=true;v.preload='auto';
    v.onplaying=()=>{if(pics[index]===slide.file)msg.textContent=''};
    v.onerror=()=>{if(pics[index]===slide.file)msg.textContent='Unsupported video. Use ••• to download.'};
    if(slide.stream){
     const poster=thumbs.get(thumbKey(slide.file));
     if(poster)v.poster=slide.poster=URL.createObjectURL(poster);
     v.onwaiting=()=>{if(view.open&&pics[index]===slide.file)msg.textContent='Buffering…'};
     v.onerror=()=>{
      if(slide.ctrl.signal.aborted||slide.player!==v)return;
      v.onerror=null;slide.stream.release();slide.stream=null;slide.player=null;
      slide.fallback=true;slide.loading=null;
      if(pics[index]===slide.file){msg.textContent='Loading original…';fetchOriginal(slide)}
     };
    }
    v.src=slide.src=slide.stream?slide.stream.url:URL.createObjectURL(blob);
    slide.node.replaceChildren(v);if(pics[index]===slide.file)paintZoom();v.onloadedmetadata=()=>{if(pics[index]===slide.file)paintZoom()};slide.ready=slide.full=true;
    if(pending===slide.file){pending=null;move(pics.indexOf(slide.file)-index)}
    else playSlide(slide);
    return
   }
   const img=elx('img'),src=URL.createObjectURL(blob);
   img.alt=slide.file.name;img.draggable=false;img.src=src;
   try{
    await img.decode();
    if(slide.ctrl.signal.aborted||(!full&&slide.full))return;
    slide.node.replaceChildren(img);if(pics[index]===slide.file)paintZoom();slide.ready=true;slide.full=full;
    if(pics[index]===slide.file&&!pending)msg.textContent='';
    if(pending===slide.file){pending=null;move(pics.indexOf(slide.file)-index)}
   }finally{URL.revokeObjectURL(src)}
  }
  function fetchOriginal(slide){
   if(slide.loading)return slide.loading;
   const f=slide.file;
   if(kind(f.name)==='video'&&!slide.fallback&&!originals.has(thumbKey(f))){
    const stream=streamSource(f);
    if(stream){slide.stream=stream;slide.loading=display(slide,null,true);return slide.loading}
   }
   slide.loading=getBlob(f,slide.ctrl.signal).then(async blob=>{
    if(slide.ctrl.signal.aborted)return;
    slide.blob=blob;
    if(pics[index]===f)original=blob;
    await display(slide,blob,true);
    if(!thumbs.has(thumbKey(f))&&(blob.size<=32000000||kind(f.name)==='video')&&!slide.ctrl.signal.aborted)
     resizePhoto(blob,thumbKey(f)).catch(()=>{});
   }).catch(e=>{
    if(slide.ctrl.signal.aborted)return;
    slide.error=slide.blob?'Cannot display this format. Use ••• to download.':e.message;
    if(!slide.ready){
     slide.node.replaceChildren(elx('span','hcFailed',slide.error));slide.ready=true;
     if(pending===f){pending=null;move(pics.indexOf(f)-index)}
    }
    if(pics[index]===f)msg.textContent=slide.error;
   });
   return slide.loading;
  }
  function prepare(f){
   if(!f)return;
   if(slides.has(f))return slides.get(f);
   const slide={file:f,node:elx('div','hcSlide'),ctrl:new AbortController()};
   slides.set(f,slide);place(slide,0,false);stage.append(slide.node);
   const key=thumbKey(f);
   const cached=thumbs.get(key);
   if(cached){
    display(slide,cached,false).catch(()=>{if(!slide.ctrl.signal.aborted)fetchOriginal(slide)});
    return slide;
   }
   lookupThumb(f).then(async small=>{
    if(slide.ctrl.signal.aborted)return;
    if(small)await display(slide,small,false);
    else if(tasks.has(key)){const thumb=await tasks.get(key);if(thumb)await display(slide,thumb,false)}
    if(!slide.ctrl.signal.aborted&&!slide.ready&&(f===pics[index]||(kind(f.name)!=="video"&&f.size<=12000000)))fetchOriginal(slide);
   }).catch(()=>{if(!slide.ctrl.signal.aborted)fetchOriginal(slide)});
   return slide;
  }
  function move(delta){
   if(deleting||!delta)return;
   const target=pics[index+delta];
   if(!target){track();return}
   const slide=prepare(target);
   if(!slide.ready){
    pending=target;msg.textContent='Loading…';track();fetchOriginal(slide);return;
   }
   clearZoom();pending=null;index+=delta;show(true);
  }
  function show(animate=false){
   toggle(false);start=null;pending=null;
   const f=pics[index],slide=prepare(f);
   paintZoom();request=slide.ctrl;original=slide.blob;
   name.textContent=f.name;pos.textContent=(index+1)+' / '+pics.length;
   prev.disabled=index===0;next.disabled=index===pics.length-1;
   msg.textContent=slide.error||(slide.ready?'':'Loading…');
   for(const other of slides.values())if(other!==slide&&other.player)other.player.pause();
   track(0,animate);if(slide.player)playSlide(slide);else fetchOriginal(slide);
   prepare(pics[index-1]);prepare(pics[index+1]);warmNext();
   clearTimeout(trimTimer);trimTimer=setTimeout(trim,280);
  }
  menu.append(btn('Download original',async()=>{
   const f=pics[index],owner=request;toggle(false);
   try{
    if(!original)msg.textContent='Downloading…';
    const blob=original||await getBlob(f,owner.signal);
    if(owner.signal.aborted||owner!==request||!live())return;
    saveBlob(f,blob);msg.textContent='Download started';
   }catch(e){if(!owner.signal.aborted&&owner===request)msg.textContent=e.message}
  }),btn('Delete',async()=>{
   if(deleting)return;
   const f=pics[index];toggle(false);deleting=true;more.disabled=true;
   try{
    const deleted=await remove(f);
    if(!view.open)return;
    if(deleted===false){msg.textContent=status.textContent;return}
    if(!deleted)return;
    clearZoom();discard(slides.get(f));thumbs.delete(thumbKey(f));pics.splice(index,1);
    if(!pics.length){view.close();return}
    index=Math.min(index,pics.length-1);show();
   }finally{deleting=false;more.disabled=false}
  },'hcDelete'));
  bar.append(back,name,more);foot.append(prev,pos,playback,next);view.append(bar,stage,msg,foot,menu);
  view.setAttribute('aria-label','Cloud photos');msg.setAttribute('role','status');
  view.addEventListener('click',e=>{if(!menu.contains(e.target)&&!more.contains(e.target))toggle(false)});
  view.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();if(menu.hidden)view.close();else toggle(false)}
   if(!e.ctrlKey&&!e.metaKey&&menu.hidden&&['+','=','-','0'].includes(e.key)){e.preventDefault();magnify(e.key==='0'?1:e.key==='-'?scale/1.5:scale*1.5)}
   if(e.key==='ArrowLeft')move(-1);
   if(e.key==='ArrowRight')move(1);
  });
  stage.addEventListener('touchstart',e=>{
   if(scale>1||pinch){start=null;return}
   if(e.target?.tagName==='VIDEO'&&e.touches[0]?.clientY>stage.getBoundingClientRect().bottom-64){start=null;return}
   if(deleting||e.touches.length!==1||window.visualViewport?.scale>1.01){start=null;track();return}
   pending=null;toggle(false);
   const t=e.touches[0];start={x:t.clientX,y:t.clientY,time:e.timeStamp};
  },{passive:true});
  stage.addEventListener('touchmove',e=>{
   if(!start)return;
   if(e.touches.length!==1){start=null;track();return}
   const t=e.touches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
   if(!start.horizontal){
    if(Math.max(Math.abs(dx),Math.abs(dy))<5)return;
    if(Math.abs(dy)>Math.abs(dx)){start=null;return}
    start.horizontal=true;
   }
   const to=prepare(pics[index+(dx<0?1:-1)]);
   if(to&&!to.ready)fetchOriginal(to);
   track(to?.ready?dx:Math.sign(dx)*Math.min(36,Math.abs(dx)*.22),false);
  },{passive:true});
  stage.addEventListener('touchcancel',()=>{start=null;track()});
  stage.addEventListener('touchend',e=>{
   if(!start)return;
   const end=e.changedTouches[0],dx=end.clientX-start.x,dy=end.clientY-start.y;
   const speed=Math.abs(dx)/Math.max(1,e.timeStamp-start.time);
   start=null;
   if(Math.abs(dx)>1.25*Math.abs(dy)&&(Math.abs(dx)>Math.min(80,stage.clientWidth*.2)||(Math.abs(dx)>24&&speed>.45)))move(dx<0?1:-1);
   else track();
  },{passive:true});
  let cleaned=false;
  function cleanup(){if(cleaned)return;cleaned=true;resizeZoom.disconnect();loadingGallery--;reset();pump();view.remove();dialog.removeEventListener('close',dismiss)}
  function dismiss(){view.close();cleanup()}
  dialog.addEventListener('close',dismiss);view.addEventListener('close',cleanup,{once:true});
  loadingGallery++;dialog.append(view);view.showModal();show();
 }
 function saveBlob(f,blob){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=f.name||'Hamstah-file';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
 }
 function details(f){const sheet=elx('section','cloudDetail'),top=elx('header','cloudDetailHead'),k=kind(f.name);top.append(elx('span','cloudTile cloud-'+k,({photo:'▧',video:'▷',audio:'♫',file:'▤'})[k]),elx('b','',f.name||'File'),btn('‹ Back',()=>sheet.remove()));const info=elx('div','cloudFileInfo');info.append(elx('span','',fmt(f.size)+' · Original file'),elx('span','',f.taken?'Date taken · '+new Date(f.taken).toLocaleString():f.modified?'Modified · '+new Date(f.modified).toLocaleString():'Original date unavailable'),elx('span','',f.stamp?'Uploaded · '+new Date(f.stamp).toLocaleString():'Upload date unavailable'));const actions=elx('div','cloudDetailActions'),save=btn('Download original',()=>download(f),'cloudPrimary'),del=btn('Delete',()=>remove(f),'cloudDanger');actions.append(save,del);if(k!=='file'){const p=btn('Preview',()=>preview(f));if(f.size>350000000)p.disabled=true;actions.prepend(p)}sheet.append(top,info,actions);shell.append(sheet)}
 async function getBlob(f,signal){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  if(!isPicture(f)||f.size>12000000)return readOriginal(f,signal);
  const key=thumbKey(f);
  if(originals.has(key)){const blob=originals.get(key);originals.delete(key);originals.set(key,blob);return blob}
  if(!reads.has(key))reads.set(key,readOriginal(f,stopPhotos.signal).then(blob=>{
   if(live()&&files.some(x=>thumbKey(x)===key)){
    originals.set(key,blob);originalBytes+=blob.size;
    while(originalBytes>36000000&&originals.size){const oldest=originals.keys().next().value;originalBytes-=originals.get(oldest).size;originals.delete(oldest)}
   }
   return blob
  }).finally(()=>reads.delete(key)));
  const blob=await reads.get(key);
  if(signal?.aborted||!live())throw new DOMException('Cancelled','AbortError');
  return blob
 }
 async function readOriginal(f,signal){const step=Number(f.chunk)||(f.provider?STEP:250000),total=Math.ceil(f.size/step),parts=[],hash=new SHA();if(!signal)status.textContent='Downloading original…';for(let n=0;n<total;n++){const r=await api('GET','/'+f.id+'/'+n,undefined,signal),part=new Uint8Array(await r.arrayBuffer());if(part.length!==Math.min(step,f.size-n*step))throw Error('Incomplete file. Retry later.');hash.update(part);parts.push(part);if(!signal)status.textContent='Downloading '+Math.round((n+1)/total*100)+'%'}if(f.hash&&hash.digest()!==f.hash)throw Error('Original file verification failed.');const ext=(f.name.split('.').pop()||'').toLowerCase();return new Blob(parts,{type:MIME[ext]||'application/octet-stream'})}
 async function download(f){try{saveBlob(f,await getBlob(f));status.textContent='Original file verified and downloaded.'}catch(e){status.textContent=e.message}}
 async function preview(f){if(isPicture(f))return gallery(f,[f]);try{const blob=await getBlob(f),url=URL.createObjectURL(blob),viewer=elx('div','cloudPreview'),k=kind(f.name),media=document.createElement(k==='photo'?'img':k==='video'?'video':'audio');previewURL=url;media.src=url;if(k!=='photo')media.controls=true;viewer.append(btn('Close preview',()=>{media.pause?.();URL.revokeObjectURL(url);previewURL='';viewer.remove()}),media);shell.append(viewer)}catch(e){status.textContent=e.message}}
 async function remove(f){if(!confirm(Number(f.ready??1)===1?'Move '+f.name+' to Recently Deleted?':'Cancel this unfinished upload?'))return;try{await changeItem(f,'delete');if(Number(f.ready??1)===1)trashed.push({...f,deletedAt:Date.now()});files=files.filter(x=>x.id!==f.id);const key=thumbKey(f);thumbs.delete(key);if(originals.has(key)){originalBytes-=originals.get(key).size;originals.delete(key)}cacheReady.then(cache=>cache?.remove(key));usage();draw();status.textContent='Moved to Recently Deleted.';return true}catch(e){status.textContent=e.message;return false}}
 async function hashFile(file,signal){const hash=new SHA(),step=4*1024*1024;for(let p=0;p<file.size;p+=step){if(signal.aborted)throw new DOMException('Cancelled','AbortError');hash.update(new Uint8Array(await file.slice(p,p+step).arrayBuffer()));status.textContent='Preparing '+file.name+' · '+Math.min(100,Math.round((p+step)/file.size*100))+'%'}return hash.digest()}
 let localPreview=Promise.resolve();
 async function fastHash(file,signal){
  if(file.size<=16777216&&globalThis.crypto?.subtle){
   const bytes=await file.arrayBuffer();
   if(signal.aborted)throw new DOMException('Cancelled','AbortError');
   const sum=await crypto.subtle.digest('SHA-256',bytes);
   return Array.from(new Uint8Array(sum),x=>x.toString(16).padStart(2,'0')).join('');
  }
  return hashFile(file,signal);
 }
 upload.addEventListener('change',async()=>{
  const chosen=[...(upload.files||[])].filter(f=>f.size);
  upload.value='';
  if(!chosen.length||busy||!live())return;
  busy=true;aborter=new AbortController();const signal=aborter.signal;
  uploading=true;
  transfers.set(session,{dialog,
   reopen(){if(!dialog.open)dialog.showModal();pump();return dialog},
   stop(){uploading=false;dispose();if(dialog.open)dialog.close()}
  });
  add.textContent='Cancel upload';refresh.disabled=true;
  let prepared=null,saved=0,skipped=0,error='';
  try{
   status.textContent='Preparing upload · Keep this tab open';
   const result=await workerUpload(session,chosen,signal,text=>{status.textContent=text},publishUpload);
   if(result){saved=result.saved||0;skipped=result.skipped||0;error=result.error||'';return}
   if(session.queueKey)onBackgroundFinish('Background storage unavailable. Keep this tab open.');
   for(let i=0;i<chosen.length;i++){
    if(!live()||signal.aborted)break;
    const file=chosen[i],prefix=(i+1)+' / '+chosen.length+' · ';
    status.textContent=prefix+'Preparing '+file.name;
    const hash=(await prepared)||await fastHash(file,signal);
    const next=chosen[i+1];
    prepared=next&&next.size<=16777216&&globalThis.crypto?.subtle?fastHash(next,signal).catch(()=>null):null;
    status.textContent=prefix+'Uploading '+file.name;
    const meta={name:file.name,size:file.size,hash,taken:0,modified:file.lastModified||0};
    let failures=0,confirmed=0,finishing=false;
    for(;;){
    try{
    const res=await call('POST','',JSON.stringify(meta),signal);if(res.status===409){if(finishing)saved++;else skipped++;break}if([408,500,502,503,504].includes(res.status))throw new TypeError('Connection interrupted');if(!res.ok)throw Error(res.status===507?'Shared cloud is full.':res.status===503?'Storage safety check unavailable.':'Upload reservation failed ('+res.status+').');const slot=await res.json(),step=Number(slot.chunk)||STEP;for(let n=Number(slot.next)||0;n<Math.ceil(file.size/step);n++){if(signal.aborted)throw new DOMException('Cancelled','AbortError');const part=file.slice(n*step,Math.min(file.size,(n+1)*step)),r=await call('PUT','/'+slot.id+'/'+n,part,signal);if([408,409,500,502,503,504].includes(r.status))throw new TypeError('Connection interrupted');if(!r.ok)throw Error(r.status===429?'Daily upload allowance reached. Retry later.':'Upload stopped ('+r.status+').');failures=0;confirmed=Math.min(file.size,(n+1)*step);status.textContent=prefix+'Uploading '+file.name+' · '+Math.round(Math.min(file.size,(n+1)*step)/file.size*100)+'%'}finishing=true;const done=await call('POST','/'+slot.id+'/finish','{}',signal);if([408,409,500,502,503,504].includes(done.status))throw new TypeError('Connection interrupted');if(!done.ok)throw Error('Upload could not be finalized.');
    if(!live())break;
    saved++;
    publishUpload(file,meta,slot,step);
    status.textContent=saved+' uploaded · '+file.name;
    break;
    }catch(err){
     if(signal.aborted||!live()||err.name!=='TypeError')throw err;
     status.textContent=prefix+'Waiting to reconnect · '+Math.floor(100*confirmed/file.size)+'%';
     await new Promise(resolve=>{
      const wake=()=>{clearTimeout(timer);globalThis.removeEventListener?.('online',wake);signal.removeEventListener('abort',wake);resolve()};
      const timer=setTimeout(wake,Math.min(30000,1500*Math.pow(2,Math.min(failures++,5))));
      globalThis.addEventListener?.('online',wake,{once:true});signal.addEventListener('abort',wake,{once:true});
     });
     if(signal.aborted)throw new DOMException('Cancelled','AbortError');
    }
    }
   }
  }catch(e){error=e.name==='AbortError'?'Upload cancelled. Select the same file to resume.':e.message||'Upload interrupted.'}
  finally{
   uploading=false;if(transfers.get(session)?.dialog===dialog)transfers.delete(session);
   aborter=null;busy=false;add.disabled=false;refresh.disabled=false;
   add.textContent='Upload';add.prepend(cloudIcon('upload'));
   if(!dialog.open){const notify=active&&isCurrent();dispose();if(notify)onBackgroundFinish('Cloud · '+saved+' of '+chosen.length+' uploaded'+(skipped?' · '+skipped+' already stored':'')+(error?' · '+error:''));return}
   if(live()){
    const synced=await load();
    if(live())status.textContent=saved+' of '+chosen.length+' uploaded'+(skipped?' · '+skipped+' already stored':'')+(error?' · '+error:'')+(synced===false?' · Refresh to sync':'');
   }
  }
 });
 search.addEventListener('input',()=>{selected.clear();draw()});dialog.addEventListener('close',()=>{if(!dialog.open&&!uploading)dispose()});
 function dispose(){
  if(!active)return;
  if(transfers.get(session)?.dialog===dialog)transfers.delete(session);
  if(session.cloudUpdate===updateRemote)session.cloudUpdate=null;
  active=false;for(const source of streams.values())source.close();observer?.disconnect();queue.clear();background.clear();originals.clear();stopPhotos.abort();aborter?.abort();if(previewURL)URL.revokeObjectURL(previewURL);dialog.remove()}
 function updateRemote(msg){
  if(!live()||uploading)return;
  status.textContent=msg.text;
  if(!msg.end)add.textContent='Cancel upload';
  else{add.textContent='Upload';load().then(()=>{if(live()&&!uploading)status.textContent=msg.text})}
 }
 session.cloudUpdate=updateRemote;
 document.body.append(dialog);dialog.showModal();active=true;load().then(()=>{if(session.uploadState)updateRemote(session.uploadState)});return dialog;
}

