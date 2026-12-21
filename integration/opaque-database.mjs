import {request} from './opaque-client.mjs?v=242';
const alphabet='-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
// Firebase REST-shaped adapter: chronological push IDs and conditional writes.
export function database(endpoint,token,onRevoked){
 let grant='';
 let closed=false,lastTime=0,lastDigits=[],timer=null,watchers=new Set(),busy=false,refresh=false;
 async function call(body){
  if(closed)throw Error('Session closed.');
  try{return await request(endpoint,token,'db',body,undefined,grant)}
  catch(e){if(e.status===401){close();onRevoked()}throw e}
 }
 const ref=path=>({path});
 const snap=value=>({val:()=>value});
 const get=async r=>snap((await call({method:'GET',...r})).value);
 const set=async(r,value)=>{const out=await call({method:'PUT',path:r.path,value});if(!r.path.startsWith('typing/'))wake();return out};
 const update=async(r,value)=>{const out=await call({method:'PATCH',path:r.path,value});wake();return out};
 const runTransaction=async(r,fn)=>{
  for(let i=0;i<6;i++){
   const old=await call({method:'GET',path:r.path});
   const value=fn(old.value);if(value===undefined)return {committed:false,snapshot:snap(old.value)};
   if(typeof old.etag!=='string'||!old.etag)throw Error('Missing transaction revision.');
   const result=await call({method:'PUT',path:r.path,value,etag:old.etag});
   if(!result.conflict)return {committed:true,snapshot:snap(result.value)};
  }
  throw Error('Concurrent update. Try again.');
 };
 function push(r){
  let t=Date.now(),key='';const duplicate=t===lastTime;lastTime=t;
  for(let i=0;i<8;i++){key=alphabet[t%64]+key;t=Math.floor(t/64)}
  if(!duplicate)lastDigits=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x%64);
  else{let i=11;while(i>=0&&lastDigits[i]===63){lastDigits[i]=0;i--}if(i<0)throw Error('Too many messages.');lastDigits[i]++}
  key+=lastDigits.map(x=>alphabet[x]).join('');
  return {key,path:r.path+'/'+key};
 }
 function schedule(ms=5000){if(!closed&&watchers.size&&!timer)timer=setTimeout(poll,ms)}
 async function poll(){
  timer=null;if(closed||busy)return;busy=true;const during=grant;
  try{
   if(globalThis.document?.hidden)return;
   const currentGrant=grant,current=[...watchers], remote=current.filter(w=>w.r.path!=='.info/connected');
   if(!remote.length)return;
   const data=await request(endpoint,token,'batch',{reads:remote.map(w=>w.r)},AbortSignal.timeout(20000),currentGrant);
   if(closed)return;
   let i=0;
   for(const w of current){
    const result=w.r.path==='.info/connected'?{value:true}:data.results[i++];
    if(!watchers.has(w))continue;
    if(result.denied){w.err?.();continue}
    const encoded=JSON.stringify(result.value);
    if(w.last!==encoded){w.last=encoded;w.fn(snap(result.value))}
   }
  }catch(e){
   if(e.status===401){close();onRevoked();return}
   if(e.status===423&&grant&&grant===during){D.expired?.();return}
   for(const w of watchers)if(w.r.path==='.info/connected'){w.last='false';w.fn(snap(false))}
  }finally{busy=false;schedule(refresh?0:5000);refresh=false}
 }
 function wake(){if(!globalThis.document?.hidden&&!closed){if(busy){refresh=true;return}clearTimeout(timer);timer=null;schedule(0)}}
 globalThis.document?.addEventListener('visibilitychange',wake);
 function onValue(r,fn,err){
  if(closed)return ()=>{};
  const w={r,fn,err,last:undefined};watchers.add(w);wake();
  return ()=>watchers.delete(w);
 }
 function close(){closed=true;globalThis.document?.removeEventListener("visibilitychange",wake);clearTimeout(timer);timer=null;watchers.clear()}
 const D={setPrivate(value){grant=value},privateHeaders:()=>grant?{'X-Private-Session':grant}:{},get,set,update,runTransaction,push,onValue,serverTimestamp:()=>({'.sv':'timestamp'}),orderByKey:()=>({}),limitToLast:limit=>({limit}),query:(r,...ops)=>Object.assign({},r,...ops),goOffline:close};
 return {D,ref,close};
}

