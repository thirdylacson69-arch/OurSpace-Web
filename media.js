export const BASE='https://ourspace-web-gateway.thirdylacson69.workers.dev/media';
export const ARCHIVE='https://ourspace-web-gateway.thirdylacson69.workers.dev/archive';
export function worker(auth){
 return async (base,path,body,headers={})=>{
  if(auth.link)return auth.link((base===ARCHIVE?'/archive':'/media')+path,body,headers);
  const token=await auth.currentUser.getIdToken();
  const response=await fetch(base+path,{method:'POST',headers:{Authorization:'Bearer '+token,...headers},body,redirect:'error',cache:'no-store'});
  if(!response.ok)throw Error('Storage request failed ('+response.status+').');
  return response;
 };
}
export function filePacket(raw){
 try{
  let p=JSON.parse(raw);if(p.ourspace_reply_v===1)p=JSON.parse(p.text);
  if(p.ourspace_file_v===1&&typeof p.fileId==='string'&&(/^enc1-[a-f0-9]{32}$/.test(p.fileId)||/^ourspace_files\/[A-Za-z0-9]{10,128}\/[a-f0-9-]{36}\.[a-z0-9]{1,10}$/.test(p.fileId))&&typeof p.name==='string'&&p.name.length<=180&&p.bytes>0&&p.bytes<=100000000)return p;
 }catch{}
 return null;
}
export async function uploadFile(request,file){
 if(file.size<1||file.size>100000000)throw Error('Choose a file under 100 MB.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');
 const response=await request(BASE,'/file/upload',file,{'Content-Type':'application/octet-stream','X-File-Name':encodeURIComponent(file.name.slice(0,180)),'X-File-Sha256':hash});
 const packet=await response.json();if(!filePacket(JSON.stringify(packet))||packet.bytes!==file.size)throw Error('Invalid storage upload response.');
 return JSON.stringify(packet);
}
export async function downloadFile(request,packet){
 const response=await request(BASE,'/file/download',JSON.stringify(packet),{'Content-Type':'application/json'});
 const blob=await response.blob();if(blob.size!==packet.bytes)throw Error('Incomplete download.');
 return blob;
}

