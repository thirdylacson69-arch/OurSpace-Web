function cloudIcon(type,size=40){
 if(type==='cloud'){
  const logo=document.querySelector?.('#cloudDrive img')?.cloneNode(false);
  if(logo){logo.width=size;logo.height=Math.round(size*0.87);return logo}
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

const photoSessions=new WeakMap();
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

export function showCloud({session,request,isCurrent=()=>true}){
 if(!session||!request)throw Error('Sign in to open Hamstah Cloud.');
 const elx=el,dialog=elx('dialog','cloudDialog'),shell=elx('section','cloudShell'),head=elx('header','cloudHead'),title=elx('div','cloudTitle'),close=btn('×',()=>dialog.close(),'cloudClose'),body=elx('div','cloudBody'),status=elx('p','cloudStatus','Connecting…'),hero=elx('section','cloudHero'),used=elx('strong','cloudUsed','—'),quota=elx('small','cloudQuota','One shared pool · private files'),meter=elx('div','cloudMeter'),fill=elx('i'),toolbar=elx('div','cloudToolbar'),search=elx('input','cloudSearch'),filters=elx('nav','cloudFilters'),grid=elx('div','cloudGrid'),upload=elx('input');
 let files=[],trashed=[],available=0,capacity=18000000000,active=false,busy=false,aborter=null,previewURL='',filter='all';
 upload.type='file';upload.multiple=true;upload.hidden=true;
 const live=()=>active&&dialog.open&&isCurrent()&&!!session.uid;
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
 function attachHold(card,f){
  let timer,start,suppress=false;
  const clear=()=>{clearTimeout(timer);start=null};
  card.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||busy)return;suppress=false;start=[e.clientX,e.clientY];timer=setTimeout(()=>{suppress=true;toggleItem(f)},480)});
  card.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>10)clear()});
  for(const ev of ['pointerup','pointercancel','pointerleave'])card.addEventListener(ev,clear);
  card.addEventListener('contextmenu',e=>{e.preventDefault();clear();if(!suppress){suppress=true;toggleItem(f)}});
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
  if(action==='restore'){await api('POST','/'+f.id+'/restore','{}',signal);return}
  if(permanent||Number(f.ready??1)!==1){let more=true;while(more){const v=await (await api('DELETE','/'+f.id+(Number(f.ready??1)!==1?'/cancel':''),undefined,signal)).json();more=!!v.more}}
  else await api('POST','/'+f.id+'/trash','{}',signal);
  const key=thumbKey(f);thumbs.delete(key);cacheReady.then(cache=>cache?.remove(key));
  if(originals.has(key)){originalBytes-=originals.get(key).size;originals.delete(key)}
 }

 status.setAttribute('role','status');
 const actions=elx('footer','cloudActions'),add=btn('＋  Upload files',()=>upload.click(),'cloudPrimary'),refresh=btn('↻',load,'cloudRefresh');refresh.setAttribute('aria-label','Refresh files');add.textContent='Upload';add.prepend(cloudIcon('upload'));const bin=btn('Deleted',()=>{filters.children[filter==='trash'?0:5].click();body.scrollTop=0;pane.scrollTop=0},'hcBin');
 bin.title='Recently Deleted';actions.append(bin,add,refresh,upload);shell.append(head,body,selectionBar,actions);dialog.append(shell);
 function usage(){used.textContent=fmt(Math.max(0,capacity-available))+" of "+fmt(capacity);quota.textContent=fmt(available)+' available';fill.style.width=(capacity?Math.min(100,Math.max(0,1-available/capacity)*100):0)+'%'}
 const thumbs=photoSessions.get(session)||new Map();
 photoSessions.set(session,thumbs);
 const queue=new Map(),tasks=new Map(),stopPhotos=new AbortController();
 let working=0,limited=false,backgroundBytes=0,backgroundCount=0,loadingGallery=0;
 const cacheReady=Promise.resolve(session.photoCache).catch(()=>null),background=new Map(),originals=new Map(),reads=new Map();
 let originalBytes=0;
 const thumbKey=f=>f.id+":"+(f.hash||f.size);
 async function resizePhoto(blob,key,video=blob.type.startsWith("video/")){
  const url=URL.createObjectURL(blob),source=video?document.createElement('video'):new Image();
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
  }finally{URL.revokeObjectURL(url)}
 }
 async function lookupThumb(f){
  const key=thumbKey(f),small=thumbs.get(key)||await (await cacheReady)?.get(key);
  if(small&&live()){thumbs.set(key,small);if(thumbs.size>240)thumbs.delete(thumbs.keys().next().value)}
  return small;
 }
 function getThumb(f){
  const key=thumbKey(f);
  if(!tasks.has(key))tasks.set(key,(async()=>{
   const cached=await lookupThumb(f);
   if(cached)return cached;
   if(limited||!live())return;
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
 function draw(){cards.clear();paintedMode=selecting;observer?.disconnect();queue.clear();background.clear();grid.replaceChildren();heading.textContent=filter==='all'?'All files':filters.querySelector('[data-filter="'+filter+'"]').textContent;for(const b of filters.children)b.setAttribute('aria-pressed',String(b.dataset.filter===filter));const q=search.value.trim().toLowerCase(),items=(filter==='trash'?trashed:files).filter(f=>(filter==='trash'||filter==='all'||kind(f.name)===filter)&&String(f.name||'').toLowerCase().includes(q)).sort((a,b)=>(b.taken||b.modified||b.stamp||0)-(a.taken||a.modified||a.stamp||0));visibleItems=items;selectionState();if(!items.length){const empty=elx('div','cloudEmpty');empty.append(cloudIcon('cloud',92),elx('b','',filter==='trash'?'Recently Deleted is empty':files.length?'No matching files':'Your cloud is ready'),elx('small','',filter==='trash'?'Deleted files appear here.':files.length?'Try another filter or search.':'Upload an original photo, video or document to get started.'));grid.append(empty);return}let group='';for(const f of items){const d=f.taken||f.modified||f.stamp||0,label=d?new Date(d).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}):'Date unavailable';if(label!==group){group=label;grid.append(elx('h3','cloudDay',label))}const k=kind(f.name),card=btn('',()=>{if(selecting||filter==='trash')toggleItem(f);else if(isPicture(f))gallery(f,items);else details(f)},'cloudCard'),tile=elx('span','cloudTile cloud-'+k,({photo:'▧',video:'▷',audio:'♫',file:'▤'})[k]),meta=elx('span','cloudMeta');meta.append(elx('b','',f.name||'Untitled file'),elx('small','',fmt(f.size)+' · '+(f.taken?'Taken':f.modified?'Modified':'Uploaded')));tile.replaceChildren(cloudIcon(k));card.append(tile,meta,elx('span','cloudMore','···'));attachHold(card,f);cards.set(f,card);if(selecting)paintCard(f,card);grid.append(card);if((k==='photo'||k==='video')&&f.id&&Number(f.ready??1)===1)watchPhoto(tile,f)}setTimeout(pump,350)}
 async function load(){if(busy||!live())return;busy=true;refresh.disabled=true;status.textContent='Syncing your private files…';try{const data=await (await api('GET','')).json();files=[...(data.files||[]),...(data.pending||[])];trashed=data.trash||[];available=Number(data.available)||0;capacity=Number(data.cap)||18000000000;usage();cacheReady.then(cache=>cache?.prune([...files,...trashed].filter(isPicture).map(thumbKey)));draw();status.textContent=files.length+' '+(files.length===1?'item':'items')+' · Private to you'}catch(e){status.textContent=e.message||'Could not load cloud files.'}finally{busy=false;refresh.disabled=false}}
 function isPicture(f){return ['photo','video'].includes(kind(f.name))&&f.id&&Number(f.ready??1)===1}
 function gallery(first,items){
  const pics=items.filter(isPicture),view=elx('dialog','hcViewer'),bar=elx('div','hcTop'),stage=elx('div','hcStage'),foot=elx('div','hcBottom'),name=elx('span'),pos=elx('span'),menu=elx('div','hcMenu'),msg=elx('span','hcMsg');
  let index=pics.indexOf(first),request=null,original=null,start=null,deleting=false;
  function control(label,icon,fn){
   const b=btn(icon,fn);b.setAttribute('aria-label',label);b.title=label;return b
  }
  const back=control('Close photo','×',()=>view.close()),more=control('Photo options','•••',()=>toggle(menu.hidden)),prev=control('Previous photo','‹',()=>move(-1)),next=control('Next photo','›',()=>move(1));
  function toggle(open){if(open){pending=null;msg.textContent=""}menu.hidden=!open;more.setAttribute('aria-expanded',String(open))}
  const slides=new Map();
  let pending=null,trimTimer;
  function place(slide,offset,animate){
   const x=pics.indexOf(slide.file)-index;
   slide.node.style.transition=animate?'transform 230ms cubic-bezier(.2,.7,.25,1)':'none';
   slide.node.style.transform='translate3d(calc('+(100*x)+'% + '+offset+'px),0,0)';
  }
  function track(offset=0,animate=true){
   for(const slide of slides.values())place(slide,offset,animate);
  }
  function discard(slide){
   if(slide.player){slide.player.pause();slide.player.removeAttribute('src');slide.player.load();URL.revokeObjectURL(slide.src)}
   slide.ctrl.abort();slide.node.remove();slides.delete(slide.file);
  }
  function reset(){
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
    v.src=slide.src=URL.createObjectURL(blob);
    slide.node.replaceChildren(v);slide.ready=slide.full=true;
    if(pending===slide.file){pending=null;move(pics.indexOf(slide.file)-index)}
    else playSlide(slide);
    return
   }
   const img=elx('img'),src=URL.createObjectURL(blob);
   img.alt=slide.file.name;img.draggable=false;img.src=src;
   try{
    await img.decode();
    if(slide.ctrl.signal.aborted||(!full&&slide.full))return;
    slide.node.replaceChildren(img);slide.ready=true;slide.full=full;
    if(pics[index]===slide.file&&!pending)msg.textContent='';
    if(pending===slide.file){pending=null;move(pics.indexOf(slide.file)-index)}
   }finally{URL.revokeObjectURL(src)}
  }
  function fetchOriginal(slide){
   if(slide.loading)return slide.loading;
   const f=slide.file;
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
   (thumbs.get(key)?Promise.resolve(thumbs.get(key)):lookupThumb(f)).then(async small=>{
    if(slide.ctrl.signal.aborted)return;
    if(small)await display(slide,small,false);
    else if(tasks.has(key)){const thumb=await tasks.get(key);if(thumb)await display(slide,thumb,false)}
    if(!slide.ctrl.signal.aborted&&!slide.ready&&(f===pics[index]||f.size<=12000000))fetchOriginal(slide);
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
   pending=null;index+=delta;show(true);
  }
  function show(animate=false){
   toggle(false);start=null;pending=null;
   const f=pics[index],slide=prepare(f);
   request=slide.ctrl;original=slide.blob;
   name.textContent=f.name;pos.textContent=(index+1)+' / '+pics.length;
   prev.disabled=index===0;next.disabled=index===pics.length-1;
   msg.textContent=slide.error||(slide.ready?'':'Loading…');
   for(const other of slides.values())if(other!==slide&&other.player)other.player.pause();
   track(0,animate);if(slide.player)playSlide(slide);else fetchOriginal(slide);
   prepare(pics[index-1]);prepare(pics[index+1]);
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
    discard(slides.get(f));thumbs.delete(thumbKey(f));pics.splice(index,1);
    if(!pics.length){view.close();return}
    index=Math.min(index,pics.length-1);show();
   }finally{deleting=false;more.disabled=false}
  },'hcDelete'));
  bar.append(back,name,more);foot.append(prev,pos,next);view.append(bar,stage,msg,foot,menu);
  view.setAttribute('aria-label','Cloud photos');msg.setAttribute('role','status');
  view.addEventListener('click',e=>{if(!menu.contains(e.target)&&e.target!==more)toggle(false)});
  view.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();if(menu.hidden)view.close();else toggle(false)}
   if(e.key==='ArrowLeft')move(-1);
   if(e.key==='ArrowRight')move(1);
  });
  stage.addEventListener('touchstart',e=>{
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
  function cleanup(){if(cleaned)return;cleaned=true;loadingGallery--;reset();pump();view.remove();dialog.removeEventListener('close',dismiss)}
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
 async function preview(f){try{const blob=await getBlob(f),url=URL.createObjectURL(blob),viewer=elx('div','cloudPreview'),k=kind(f.name),media=document.createElement(k==='photo'?'img':k==='video'?'video':'audio');previewURL=url;media.src=url;if(k!=='photo')media.controls=true;viewer.append(btn('Close preview',()=>{media.pause?.();URL.revokeObjectURL(url);previewURL='';viewer.remove()}),media);shell.append(viewer)}catch(e){status.textContent=e.message}}
 async function remove(f){if(!confirm(Number(f.ready??1)===1?'Move '+f.name+' to Recently Deleted?':'Cancel this unfinished upload?'))return;try{await changeItem(f,'delete');if(Number(f.ready??1)===1)trashed.push({...f,deletedAt:Date.now()});files=files.filter(x=>x.id!==f.id);const key=thumbKey(f);thumbs.delete(key);if(originals.has(key)){originalBytes-=originals.get(key).size;originals.delete(key)}cacheReady.then(cache=>cache?.remove(key));usage();draw();status.textContent='Moved to Recently Deleted.';return true}catch(e){status.textContent=e.message;return false}}
 async function hashFile(file,signal){const hash=new SHA(),step=4*1024*1024;for(let p=0;p<file.size;p+=step){if(signal.aborted)throw new DOMException('Cancelled','AbortError');hash.update(new Uint8Array(await file.slice(p,p+step).arrayBuffer()));status.textContent='Preparing '+file.name+' · '+Math.min(100,Math.round((p+step)/file.size*100))+'%'}return hash.digest()}
 upload.addEventListener('change',async()=>{const chosen=[...(upload.files||[])];upload.value='';if(!chosen.length||busy||!live())return;busy=true;aborter=new AbortController();const signal=aborter.signal;add.disabled=true;try{for(const file of chosen){if(!file.size)continue;const hash=await hashFile(file,signal),meta={name:file.name,size:file.size,hash,taken:0,modified:file.lastModified||0},res=await call('POST','',JSON.stringify(meta),signal);if(res.status===409){status.textContent=file.name+' is already stored.';continue}if(!res.ok)throw Error(res.status===507?'Shared cloud is full.':res.status===503?'Storage safety check unavailable.':'Upload reservation failed ('+res.status+').');const slot=await res.json(),step=Number(slot.chunk)||STEP;for(let n=Number(slot.next)||0;n<Math.ceil(file.size/step);n++){if(signal.aborted)throw new DOMException('Cancelled','AbortError');const part=file.slice(n*step,Math.min(file.size,(n+1)*step)),r=await call('PUT','/'+slot.id+'/'+n,part,signal);if(!r.ok)throw Error(r.status===429?'Daily upload allowance reached. Retry later.':'Upload stopped ('+r.status+').');status.textContent='Uploading '+file.name+' · '+Math.round(Math.min(file.size,(n+1)*step)/file.size*100)+'%'}const done=await call('POST','/'+slot.id+'/finish','{}',signal);if(!done.ok)throw Error('Upload could not be finalized.');if(['photo','video'].includes(kind(file.name)))await resizePhoto(file,slot.id+':'+hash).catch(()=>{});status.textContent='Uploaded '+file.name}}catch(e){status.textContent=e.name==='AbortError'?'Upload cancelled. Select the same file to resume.':e.message||'Upload interrupted. Select the same file to resume.'}finally{aborter=null;busy=false;add.disabled=false;await load()}});
 search.addEventListener('input',()=>{selected.clear();draw()});close.onclick=()=>{aborter?.abort();dialog.close()};dialog.addEventListener('close',()=>{active=false;observer?.disconnect();queue.clear();background.clear();originals.clear();stopPhotos.abort();aborter?.abort();if(previewURL)URL.revokeObjectURL(previewURL);dialog.remove()});document.body.append(dialog);dialog.showModal();active=true;load();return dialog;
}
