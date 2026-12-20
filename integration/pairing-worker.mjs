// Opaque browser sessions: Firebase credentials never leave the Worker.
// This module is deliberately independent of the existing media Worker entry point.
const ORIGIN='https://thirdylacson69-arch.github.io';
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'Authorization, Content-Type, X-File-Name, X-File-Sha256, Apikey, Prefer','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin','Cache-Control':'no-store'};
const validId=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
const validHash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),x=>x.toString(16).padStart(2,'0')).join('');
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{...cors,'Content-Type':'application/json'}});
const error=(status=400)=>json({error:status===401?'Session unavailable. Link again.':'Request denied or unavailable.'},status);
const record=id=>'webPairSessions/'+id;
const active=(row,now)=>row?.state==='active'&&row.expires>now;
const safePath=p=>typeof p==='string'&&p.length<=600&&/^(messages|lockedMessages|messageEdits|lockedMessageEdits|messageTombstones|pinnedMessages|lockedPinnedMessages|lockedChatPins|coupleProfiles|typing|calls)(\/[A-Za-z0-9_-]{1,128})*$/.test(p);
// Clients cached before the current-call fix still request the parent.
const userPath=p=>p==='calls'?'calls/current':p;
const scopePath=(p,uid)=>safePath(p)&&(!p.startsWith('lockedChatPins')||p==='lockedChatPins/'+uid);
// The database adapter is required to use a Firebase ID token for the same UID,
// NOT the administrative OAuth token. Firebase rules remain authoritative.
function deviceInfo(req,time){
 const clean=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,72):'';
 const ua=(req.headers.get('User-Agent')||'').slice(0,1024);
 const ip=req.headers.get('CF-Connecting-IP')||'';
 const cf=req.cf||{};
 const area=[...new Set([cf.city,cf.region,cf.country].map(clean).filter(v=>v&&v!=='XX'&&v!=='T1'))].join(', ');
 let label='Web browser';
 for(const [name,rx] of [['Edge',/Edg(?:A|iOS)?\/(\d+)/],['Samsung Internet',/SamsungBrowser\/(\d+)/],['Opera',/OPR\/(\d+)/],['Firefox',/(?:Firefox|FxiOS)\/(\d+)/],['Chrome',/(?:Chrome|CriOS)\/(\d+)/],['Safari',/Version\/(\d+).*Safari/]]){
  const m=ua.match(rx);if(m){label=name+' '+m[1];break}
 }
 const type=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows PC':/CrOS/.test(ua)?'Chromebook':/Macintosh/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':'Device unknown';
 const model=clean(req.headers.get('Sec-CH-UA-Model')?.replace(/"/g,'')||ua.match(/Android [^;)]*;\s*([^;)]+?)(?: Build\/[^;)]*)?[;)]/)?.[1]);
 const device=type==='Android'&&model&&model!=='K'&&/^[\w .+-]{2,45}$/.test(model)?model+' · Android':type;
 return {label,device,area,ip:/^[\da-fA-F:.]{3,45}$/.test(ip)?ip:'',observedAt:time};
}
const mailBurst=new Map();
const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');
function sixDigits(){
 const n=new Uint32Array(1);
 do{crypto.getRandomValues(n)}while(n[0]>=4294000000);
 return String(n[0]%1000000).padStart(6,'0');
}
async function emailRoute({request,path,env,b,admin,allowed,peer,now}){
 if(request.headers.get('Origin')!==ORIGIN)return error(403);
 const addresses=String(env.VERIFIED_EMAILS||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
 if(!env.EMAIL?.send||!env.EMAIL_FROM||!env.FIREBASE_WEB_API_KEY||addresses.length<1||addresses.length>2)return error(503);
 if(path==='/pair/email/ready')return json({ready:true});
 const ip=request.headers.get('CF-Connecting-IP');
 if(!ip)return error(403);
 const clock=now();
 if(mailBurst.size>=4096)for(const [k,r] of mailBurst)if(r.until<=clock)mailBurst.delete(k);
 if(!mailBurst.has(ip)&&mailBurst.size>=4096)return error(429);
 let rate=mailBurst.get(ip);
 if(!rate||rate.until<=clock){rate={until:clock+60000,count:0};mailBurst.set(ip,rate)}
 if(++rate.count>12)return error(429);
 if(path==='/pair/email/start'){
  const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
  if(!email||email.length>254||!addresses.includes(email)||typeof b.password!=='string'||!b.password||b.password.length>4096)return error(401);
  const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(env.FIREBASE_WEB_API_KEY.trim()),{
   method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:b.password,returnSecureToken:true})
  });
  if(!res.ok)return error(res.status===429?429:401);
  const user=await res.json(),uid=user.localId;
  if(!uid||!allowed(uid)||user.email?.toLowerCase()!==email||!user.idToken||user.mfaPendingCredential)return error(401);
  const slot=(await hash('email-otp:'+uid)).slice(0,32),key=record(slot);
  const old=await admin(env,'GET',key);
  if(!old.ok||!old.etag)return error(503);
  if(old.value&&old.value.state!=='mail')return error(409);
  if(old.value?.sent>clock-60000)return error(429);
  const fresh=!old.value||clock-old.value.windowStart>=3600000;
  const sends=fresh?1:old.value.sends+1;
  if(sends>6)return error(429);
  const code=sixDigits(),nonce=randomHex(32);
  const value={uid,state:'mail',expires:clock+300000,sent:clock,windowStart:fresh?clock:old.value.windowStart,sends,tries:0,
    nonce:await hash(nonce),proof:await hash(nonce+':'+code)};
  if(!(await admin(env,'PUT',key,value,old.etag)).ok)return error(429);
  try{
   await env.EMAIL.send({from:env.EMAIL_FROM,to:email,subject:'OurSpace sign-in code',text:'Your OurSpace sign-in code is '+code+'. It expires in 5 minutes. Never share this code. If you did not request it, change your password.'});
  }catch{return error(503)}
  return json({challenge:slot+'.'+nonce});
 }
 if(path!=='/pair/email/verify'||typeof b.challenge!=='string'||!/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(b.challenge)||typeof b.code!=='string'||!/^\d{6}$/.test(b.code))return error();
 const [slot,nonce]=b.challenge.split('.'),key=record(slot);
 const old=await admin(env,'GET',key),v=old.value;
 if(!old.ok||!old.etag||v?.state!=='mail'||!allowed(v.uid)||v.expires<=clock||v.tries>=5||v.nonce!==await hash(nonce))return error(401);
 const ok=v.proof===await hash(nonce+':'+b.code);
 const updated={...v,tries:v.tries+1};
 if(ok||updated.tries>=5){delete updated.proof;delete updated.nonce}
 if(!(await admin(env,'PUT',key,updated,old.etag)).ok||!ok)return error(401);
 const id=randomHex(16),secret=randomHex(32),sessionKey=record(id);
 const empty=await admin(env,'GET',sessionKey);
 if(!empty.ok||empty.value!==null||!empty.etag)return error(503);
 const session={uid:v.uid,hash:await hash(secret),state:'active',createdAt:clock,expires:clock+30*86400000,label:'OurSpace Web',info:deviceInfo(request,clock)};
 if(!(await admin(env,'PUT',sessionKey,session,empty.etag)).ok)return error(503);
 return json({token:id+'.'+secret,uid:v.uid,peer:peer(v.uid)});
}
export function pairingHandler({admin,phone,asUser,allowed,peer=()=>null,proxy,now=Date.now}){
 return async function route(request,env){
  const origin=request.headers.get('Origin'),path=new URL(request.url).pathname;
  if(origin&&origin!==ORIGIN)return error(403);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(request.method!=='POST')return error(405);
  const bearer=request.headers.get('Authorization')||'';
  try{
   const streaming=path==='/pair/media/file/upload';
   if(!streaming&&Number(request.headers.get('Content-Length')||0)>262144)return error(413);
   const raw=streaming?'':await request.text();if(raw.length>262144)return error(413);
   const b=JSON.parse(raw||'{}');if(!b||typeof b!=='object'||Array.isArray(b))return error();
   if(path.startsWith('/pair/email/'))return await emailRoute({request,path,env,b,admin,allowed,peer,now});
   if(['/pair/approve','/pair/devices','/pair/revoke'].includes(path)){
    let uid;try{uid=await phone(request,env)}catch{return error(401)}if(!allowed(uid))return error(401);
    if(path==='/pair/approve'){
     if(!validId(b.id)||b.id==="0".repeat(32)||!validHash(b.hash)||!/^\d{6}$/.test(b.code)||!Number.isSafeInteger(b.expires)||b.expires<=now()||b.expires>now()+120000)return error();
     const old=await admin(env,'GET',record(b.id));if(typeof old.etag!=='string'||!old.etag)return error(503);if(old.value!==null)return error(409);
     const value={uid,hash:b.hash,code:b.code,expires:b.expires,state:'approved',createdAt:now(),label:'OurSpace Web'};
     if(!(await admin(env,'PUT',record(b.id),value,old.etag)).ok)return error(409);
     return json({ok:true});
    }
    if(path==='/pair/devices'){
     const rows=(await admin(env,'GET','webPairSessions')).value||{};
     const stale=Object.entries(rows).filter(([id,r])=>validId(id)&&r.uid===uid&&r.expires<now()-86400000).slice(0,3);
     for(const [id] of stale){
      const cur=await admin(env,'GET',record(id));
      if(cur.value?.uid===uid&&cur.value.expires<now()-86400000&&cur.etag)await admin(env,'PUT',record(id),null,cur.etag);
     }
     return json({devices:Object.entries(rows).filter(([,r])=>r.uid===uid&&active(r,now())).map(([id,r])=>({id,label:r.info?.label||r.label,device:r.info?.device||"",area:r.info?.area||"",ip:r.info?.ip||"",observedAt:r.info?.observedAt||0,createdAt:r.createdAt,expires:r.expires}))});
    }
    if(!validId(b.id))return error();
    const old=await admin(env,'GET',record(b.id));
    if(old.value?.uid!==uid)return error(404);
    if(typeof old.etag!=='string'||!old.etag)return error(503);
    if(!(await admin(env,'PUT',record(b.id),{...old.value,info:null,state:'revoked',revokedAt:now()},old.etag)).ok)return error(409);
    return json({ok:true});
   }
   const match=bearer.match(/^Bearer ([a-f0-9]{32})\.([a-f0-9]{64})$/);
   if(!match)return error(401);
   const [,id,secret]=match;
   const old=await admin(env,'GET',record(id)),row=old.value;
   if(path==='/pair/consume'&&!row)return json({pending:true});
   if(!row||!allowed(row.uid)||row.hash!==await hash(secret)||row.expires<=now())return error(401);
   if(path==='/pair/consume'){
    if(typeof old.etag!=='string'||!old.etag)return error(503);
    if(row.state==='approved'){
     const updated={...row,info:deviceInfo(request,now()),state:'active',expires:now()+30*86400000};
     if(!(await admin(env,'PUT',record(id),updated,old.etag)).ok)return error(409);
    }else if(!active(row,now()))return error(401);
    return json({uid:row.uid,peer:peer(row.uid),active:true});
   }
   if(!active(row,now()))return error(401);
   if(path==='/pair/status'&&!row.info&&old.etag){
    try{await admin(env,'PUT',record(id),{...row,info:deviceInfo(request,now())},old.etag)}catch{}
   }
   if(path==='/pair/status')return json({uid:row.uid,peer:peer(row.uid),active:true});
   if(path==='/pair/logout'){
    if(typeof old.etag!=='string'||!old.etag)return error(503);
    if(!(await admin(env,'PUT',record(id),{...row,info:null,state:'revoked',revokedAt:now()},old.etag)).ok)return error(409);
    return json({ok:true});
   }
   if(path==='/pair/batch'){
    if(!Array.isArray(b.reads)||!b.reads.length||b.reads.length>12)return error();
    for(const q of b.reads){
     if(!q||!scopePath(q.path,row.uid)||q.limit!==undefined&&(!Number.isInteger(q.limit)||q.limit<1||q.limit>1000))return error();
     if(['messages','lockedMessages'].includes(q.path)&&!q.limit)return error();
    }
    const results=[];
    for(let i=0;i<b.reads.length;i+=4)results.push(...await Promise.all(b.reads.slice(i,i+4).map(async q=>{
      const out=await asUser(env,row.uid,'GET',userPath(q.path),undefined,undefined,q.limit);
      if(!out.ok)console.warn('pair-read '+q.path.split('/')[0]+' '+out.status);
      return out.ok?{value:out.value}:{denied:true};
    })));
    return json({results});
   }
   if(path==='/pair/db'){
    const {method,path:p,value,etag,limit}=b;
    if(!['GET','PUT','PATCH'].includes(method)||(!scopePath(p,row.uid)&&!(p===''&&method==='PATCH')))return error();
    if(method==='PATCH'&&(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!scopePath(p?p+'/'+k:k,row.uid))))return error();
    if(limit!==undefined&&(method!=='GET'||!Number.isInteger(limit)||limit<1||limit>1000))return error();
    if(etag!==undefined&&(method!=='PUT'||typeof etag!=='string'||etag.length>200||/[\r\n]/.test(etag)))return error();
    const out=await asUser(env,row.uid,method,userPath(p),value,etag,limit);
    if(out.status===412)return json({conflict:true,value:out.value,etag:out.etag});
    if(!out.ok)return error(403);
    return json({value:out.value,etag:out.etag});
   }
   if(proxy)return await proxy(env,row.uid,path,b,request);
   return error(404);
   }catch(e){
   const tag=['Configuration unavailable','Unexpected identity','Firebase authentication unavailable'].includes(e.message)?e.message:e.name==='ReferenceError'?'reference':e.name==='SyntaxError'?'parse':e.name==='TypeError'?'type':'upstream';
   const trace=(e.stack||'').match(/worker\.js:\d+:\d+/g)||[];
   console.warn('pair-error '+tag+' '+trace.slice(0,2).join(' '));return error(503)
  }
 };
}
