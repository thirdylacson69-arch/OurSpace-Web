let owner=null,ring=null;
const hashOK=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
export const stickerHash=t=>/^\[\[ourspace_sticker:v2:([a-f0-9]{64})\]\]$/.exec(t)?.[1];
export const mediaState=()=>owner;
export function connectMedia(auth,changed){
 const ctrl=new AbortController(),{signal}=ctrl,cache=new Map(),urls=new Set(),queue=[];
 let busy=false,last=0,active=0;
 const state=owner={packs:[],stickers:[],emoji:[],slots:{},lookup:new Map()};
 async function get(key){
  if(signal.aborted)throw Error('Session ended');
  const requestSignal=typeof AbortSignal.any==='function'?AbortSignal.any([signal,AbortSignal.timeout(20000)]):signal;
  const response=await auth.link('/studio/media',JSON.stringify({key}),{},requestSignal);
  if(signal.aborted||!response.ok)throw Error('Studio unavailable');
  return response;
 }
 function pump(){
  while(active<3&&queue.length){
   const {run,resolve,reject}=queue.shift();
   active++;run().then(resolve,reject).finally(()=>{active--;pump()});
  }
 }
 state.asset=(type,item)=>{
  const key=type+'/'+item.hash;
  if(cache.has(key))return cache.get(key);
  const run=async()=>{
   const parts=[];
   for(let i=0;i<(type==='audio'?item.chunks:1);i++){
    const r=await get(type==='audio'?key+'/'+i:key);
    const blob=await r.blob();
    if(blob.size!==(type==='audio'?Math.min(700000,item.bytes-i*700000):item.bytes))throw Error('Size mismatch');
    parts.push(blob);
   }
   const blob=new Blob(parts,{type:type==='audio'?'audio/mpeg':'image/webp'});
   const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
   if(signal.aborted||Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==item.hash)throw Error('Invalid Studio asset');
   const url=URL.createObjectURL(blob);urls.add(url);return url;
  };
  const task=new Promise((resolve,reject)=>{queue[type==='audio'?'unshift':'push']({run,resolve,reject});pump()}).catch(e=>{cache.delete(key);throw e});
  cache.set(key,task);return task;
 };
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(rows=>{
  for(const row of rows)if(row.isIntersecting){observer.unobserve(row.target);row.target.loadStudio?.()}
 },{rootMargin:'120px'}):null;
 state.image=(img,type,item)=>{
  const load=()=>state.asset(type,item).then(url=>{if(!signal.aborted)img.src=url}).catch(()=>{img.title='Studio image unavailable'});
  if(observer){img.loadStudio=load;observer.observe(img)}else load();
 };
 state.prune=(root=document)=>{if(observer)for(const img of root.querySelectorAll(root===document?'#feed img':'img'))observer.unobserve(img)};
 const versions={};
 async function sync(key){
  const data=await (await get(key)).json();
  if(signal.aborted||data.schema!==1||!Number.isSafeInteger(data.version)||data.version<0||data.version<=versions[key])return;
  const valid=(v,max)=>hashOK(v?.hash)&&Number.isInteger(v.bytes)&&v.bytes>0&&v.bytes<=max;
  if(key==='audio'){
   const slots={};
   for(const role of ['incoming','ringback','theme','story']){
    const v=data.slots[role];
    if(valid(v,role==='incoming'||role==='ringback'?1048576:8388608)&&v.chunks===Math.ceil(v.bytes/700000)&&typeof v.name==='string')slots[role]=v;
   }
   state.slots=slots;
   for(const role of ['incoming','ringback'])if(slots[role])state.asset('audio',slots[role]).catch(()=>{});
  }else if(key==='emoji'){
   const entries=data.entries.slice(0,128).filter(e=>valid(e,65536)&&typeof e.key==='string'&&e.key.length>0&&e.key.length<=48&&(e.custom?/^:hs_[a-z0-9_]{1,24}:$/.test(e.key):!e.hidden));
   state.emoji=entries.filter(e=>!e.hidden);
   state.lookup=new Map(entries.map(e=>[e.key,e]));
   state.pattern=entries.length?new RegExp(entries.map(e=>e.key).sort((a,b)=>b.length-a.length).map(k=>Array.from(k,x=>'\\u{'+x.codePointAt(0).toString(16)+'}').join('')).join('|'),'gu'):null;
  }else{
   state.packs=data.packs.slice(0,12).filter(p=>typeof p.name==='string'&&typeof p.id==='string');
   state.stickers=data.stickers.slice(0,128).filter(e=>valid(e,262144)&&state.packs.some(p=>p.id===e.pack));
  }
  versions[key]=data.version;return true;
 }
 async function refresh(){
  if(document.hidden||busy||signal.aborted||Date.now()-last<15000)return;
  busy=true;last=Date.now();
  try{
   const results=await Promise.allSettled(['audio','emoji','stickers'].map(sync));
   if(!signal.aborted&&results.some(r=>r.value)){state.redraw?.();changed()}
  }finally{busy=false}
 }
 state.ready=refresh();
 const timer=setInterval(refresh,60000);
 document.addEventListener('visibilitychange',refresh,{signal});window.addEventListener('online',refresh,{signal});
 state.cleanup=()=>{ctrl.abort();clearInterval(timer);observer?.disconnect();for(const url of urls)URL.revokeObjectURL(url);cache.clear();if(owner===state){stopTone();owner=null}};
 return state.cleanup;
}
export function stickerImage(hash,img){
 const item=owner?.stickers.find(x=>x.hash===hash);
 img.alt='Studio sticker';
 if(item)owner.image(img,'stickers',item);
 return img;
}
export function rich(node,value){
 const s=owner;
 if(!s?.pattern||typeof value!=='string')return node;
 let start=0;
 for(const match of value.matchAll(s.pattern)){
  if(!start)node.replaceChildren();
  const item=s.lookup.get(match[0]),img=document.createElement('img');
  img.alt=item.key;img.title=item.name;img.style.cssText='height:1.55em;width:1.55em;vertical-align:middle;object-fit:contain;display:inline-block;border-radius:0';
  node.append(value.slice(start,match.index),img);s.image(img,'emoji/image',item);start=match.index+match[0].length;
 }
 if(start)node.append(value.slice(start));return node;
}
export function stopTone(){if(ring){ring.pause();ring=null}}
export async function tone(role){
 stopTone();const s=owner;if(!s)return;
 const audio=ring=new Audio();
 try{
  await s.ready;
  if(ring!==audio||!s.slots[role])return;
  const src=await s.asset('audio',s.slots[role]);
  if(ring!==audio)return;
  audio.src=src;audio.loop=true;audio.volume=.65;await audio.play();
 }catch{}
}
