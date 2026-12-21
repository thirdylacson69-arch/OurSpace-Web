import {hashPin,createPin} from './pin.js?v=214';
const chunk=4194304;
const b64=data=>btoa(String.fromCharCode(...new Uint8Array(data)));
const digest=async blob=>b64(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()));
export function privateSession(auth,D,expire){
 let salt=null,exists=null,grant='',timer,controller=new AbortController();
 const api=async (route,body)=> (await auth.link('/private/'+route,JSON.stringify(body))).json();
 function close(){
  clearTimeout(timer);
  controller.abort();controller=new AbortController();
  if(grant)api('close',{}).catch(()=>{});
  grant='';D.setPrivate('');
 }
 async function info(){
  const result=await api('info',{});
  salt=result.salt;exists=result.exists;
  return exists;
 }
 async function open(pin,confirm){
  if(exists===null)throw Error('Reopen locked chat.');
  if(!exists&&pin!==confirm)throw Error('PINs do not match.');
  const candidate=exists?{salt,hash:await hashPin(pin,salt)}:await createPin(pin);
  const result=await api('open',{salt:candidate.salt,proof:candidate.hash,setup:!exists});
  if(!result.grant)throw Error('Unlock failed.');
  grant=result.grant;D.setPrivate(grant);
  timer=setTimeout(expire,1799000);
 }
 async function upload(file,kind){
  if(!grant)throw Error('Unlock again.');
  const mime=kind==='file'?'application/octet-stream':file.type.split(';')[0];
  const r=await auth.link('/private/publish?kind='+kind,file,{'Content-Type':mime},controller.signal);
  const out=await r.json();
  if(!/^enc1-[a-f0-9]{32}$/.test(out.publicId)||out.bytes!==file.size)throw Error('Private upload incomplete.');
  return out;
 }
 async function publish(f,kind,check,status){
  if(!f.size||f.size>100000000)throw Error('Pick a nonempty file up to 100 MB.');
  if(kind==='video'&&f.size>chunk){
   const parts=[];
   for(let start=0;start<f.size;start+=chunk){
    check();status('Uploading private video · '+Math.floor(100*start/f.size)+'%');
    const piece=f.slice(start,start+chunk);
    const [ref,sum]=await Promise.all([upload(piece,'file'),digest(piece)]);
    parts.push(ref.publicId+':'+sum);
   }
   return {type:'video',mediaId:parts[0].split(':')[0],mediaFormat:f.type.split('/')[1].split(';')[0],lockedBytes:f.size,lockedParts:parts.join(','),width:0,height:0,duration:0};
  }
  const a=await upload(f,kind);
  if(kind==='file')return JSON.stringify({ourspace_file_v:1,fileId:a.publicId,bytes:a.bytes,name:f.name.slice(0,180),format:a.format});
  return kind==='voice'?{type:kind,audioId:a.publicId,audioFormat:a.format,duration:0}
   :{type:kind,mediaId:a.publicId,mediaFormat:a.format,width:0,height:0,duration:0};
 }
 async function asset(m,index,preview,file=false){
  const signal=controller.signal;
  const get=async part=>{
   if(signal.aborted||!grant)throw Error('Locked chat closed.');
   const r=await auth.link('/private/asset',JSON.stringify({id:m.id,index,preview,file,part}),{},signal);
   return r.blob();
  };
  const item=m.type==='album'?m.media?.[index]:m;
  if(!preview&&item?.lockedParts&&item.type==='video'){
   const refs=item.lockedParts.split(','),size=Number(item.lockedBytes),out=[];
   if(!Number.isSafeInteger(size)||size<1||size>100000000||refs.length!==Math.ceil(size/chunk))throw Error('Video too large or incomplete.');
   for(const [i,part] of refs.entries()){
    const bytes=await get(i);
    if(bytes.size!==Math.min(chunk,size-i*chunk)||await digest(bytes)!==part.split(':')[1])throw Error('Private video incomplete.');
    out.push(bytes);
   }
   return new Blob(out,{type:'video/'+item.mediaFormat});
  }
  return get();
 }
 return {info,open,close,publish,asset};
}
