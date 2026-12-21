// Browser-side pairing. No Firebase token or password is received by the browser.
export const validSessionToken=v=>typeof v==='string'&&/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(v);
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
const sha=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),x=>x.toString(16).padStart(2,'0')).join('');
export async function challenge(){
 const id=random(16),secret=random(32),expires=Date.now()+120000;
 const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
 const payload=['ourspace-link','v2',id,await sha(secret),expires,code].join(':');
 return {payload,code,expires,token:id+'.'+secret};
}
export async function request(endpoint,token,path,body={},signal,grant){
 const response=await fetch(endpoint+'/pair/'+path,{method:'POST',headers:{...(grant?{'X-Private-Session':grant}:{}),Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',cache:'no-store',signal});
 if(!response.ok){const err=Error(response.status===401?'Device session expired or revoked.':'Link service unavailable.');err.status=response.status;throw err}
 return response.json();
}
export async function waitForApproval(endpoint,pair,signal){
 while(Date.now()<pair.expires&&!signal?.aborted){
  const result=await request(endpoint,pair.token,'consume',{},signal);
  if(result.active)return {token:pair.token,uid:result.uid,peer:result.peer,anniversary:result.anniversary};
  await new Promise((resolve,reject)=>{
   const stop=()=>{clearTimeout(timer);reject(new DOMException('Cancelled','AbortError'))};
   const timer=setTimeout(()=>{signal?.removeEventListener('abort',stop);resolve()},4000);
   signal?.addEventListener('abort',stop,{once:true});if(signal?.aborted)stop();
  });
 }
 throw Error('QR code expired or cancelled.');
}
// Persistent browser session in a dedicated IndexedDB store (never localStorage).
export async function storedSession(mode,value){
 if(mode==='set'&&!validSessionToken(value?.token))throw Error('Invalid device session.');
 const db=await new Promise((res,rej)=>{const r=indexedDB.open('ourspace-linked-device',1);r.onupgradeneeded=()=>r.result.createObjectStore('session');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
 try{return await new Promise((res,rej)=>{const tx=db.transaction('session',mode==='get'?'readonly':'readwrite'),o=tx.objectStore('session');let r;
  if(mode==='get')r=o.get('current');else if(mode==='set')r=o.put(value,'current');else if(mode==='clear')r=o.delete('current');else if(mode==='clearIf'){r=o.get('current');r.onsuccess=()=>{if(r.result?.token===value)o.delete('current')}}else throw Error('Invalid mode');
  tx.oncomplete=()=>res(r.result);tx.onerror=tx.onabort=()=>rej(tx.error);
 })}finally{db.close()}
}

