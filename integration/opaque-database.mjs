import {request} from './opaque-client.mjs';
const alphabet='-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
// Firebase REST-shaped adapter: chronological push IDs and conditional writes.
export function database(endpoint,token,onRevoked){
 let closed=false,lastTime=0,lastDigits=[],timer=null,watchers=new Set(),busy=false;
 async function call(body){
  if(closed)throw Error('Session closed.');
  try{return await request(endpoint,token,'db',body)}
  catch(e){if(e.status===401){close();onRevoked()}throw e}
 }
 const ref=path=>({path});
 const snap=value=>({val:()=>value});
 const get=async r=>snap((await call({method:'GET',...r})).value);
 const set=async(r,value)=>call({method:'PUT',path:r.path,value});
 const update=async(r,value)=>call({method:'PATCH',path:r.path,value});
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
  timer=null;if(closed||busy)return;busy=true;
  try{
   // Do not poll while a tab is hidden. Avoid unnecessary database and Worker usage.
   if(globalThis.document?.hidden)return;
   for(const w of [...watchers]){
    if(closed)break;
    try{
     const value=w.r.path==='.info/connected'?true:(await get(w.r)).val();
     const encoded=JSON.stringify(value);
     if(w.last!==encoded&&watchers.has(w)){w.last=encoded;w.fn(snap(value))}
    }catch(e){if(watchers.has(w))w.err?.(e)}
   }
  }finally{busy=false;schedule(globalThis.document?.hidden?20000:5000)}
 }
 function onValue(r,fn,err){
  if(closed)return ()=>{};
  const w={r,fn,err,last:undefined};watchers.add(w);schedule(0);
  return ()=>watchers.delete(w);
 }
 function close(){closed=true;clearTimeout(timer);timer=null;watchers.clear()}
 const D={get,set,update,runTransaction,push,onValue,serverTimestamp:()=>({'.sv':'timestamp'}),orderByKey:()=>({}),limitToLast:limit=>({limit}),query:(r,...ops)=>Object.assign({},r,...ops),goOffline:close};
 return {D,ref,close};
}
