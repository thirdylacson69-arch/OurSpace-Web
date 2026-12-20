// This client is intentionally not enabled on the live site until the backend and all gates are deployed.
const random=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
export async function startPairing(endpoint,{onQR,onStatus,signal}){
 const secret=random();
 async function post(path,body){
  const r=await fetch(endpoint+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',redirect:'error',signal});
  if(!r.ok)throw Error('Pairing expired or denied. Generate a new code.');
  return r.json();
 }
 const pair=await post('/pair/start',{secret});
 onQR({qr:pair.qr,code:pair.code,expires:pair.expires});
 while(Date.now()<pair.expires&&!signal?.aborted){
  const result=await post('/pair/consume',{id:pair.id,secret});
  if(result.token)return result;
  onStatus('Waiting for phone approval…');
  await new Promise(r=>setTimeout(r,2000));
 }
 throw Error('QR code expired or cancelled.');
}
