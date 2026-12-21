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
const loginBurst=new Map();
const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');

// Email verification: no browser session exists until the code is consumed.
const emailOtpEnabled=env=>env.EMAIL_OTP_REQUIRED==='1';
const emailOtpReady=env=>typeof env.EMAIL_MAIL_KEY==='string'&&env.EMAIL_MAIL_KEY.length>=32&&typeof env.EMAIL_MAIL_URL==='string'&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(env.EMAIL_MAIL_URL);
const otpMac=async(key,text)=>{
 const enc=new TextEncoder(),k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
};
const otpCode=()=>{
 let n;do{n=crypto.getRandomValues(new Uint32Array(1))[0]}while(n>=4294000000);
 return String(n%1000000).padStart(6,'0');
};
const sameHash=(a,b)=>{
 if(!validHash(a)||!validHash(b))return false;
 let d=0;for(let i=0;i<64;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;
};
async function issueEmailSession({request,env,admin,uid,peer,now}){
 const id=randomHex(16),secret=randomHex(32),sessionKey=record(id),clock=now();
 const empty=await admin(env,'GET',sessionKey);
 if(!empty.ok||empty.value!==null||!empty.etag)return error(503);
 const session={uid,hash:await hash(secret),state:'active',createdAt:clock,expires:clock+30*86400000,label:'OurSpace Web',info:deviceInfo(request,clock)};
 if(!(await admin(env,'PUT',sessionKey,session,empty.etag)).ok)return error(503);
 return json({token:id+'.'+secret,uid,peer:peer(uid),anniversary:'2025-03-21'});
}
async function sendEmailCode(env,to,id,code,clock){
 const payload=JSON.stringify({to,id,code,time:clock}),sig=await otpMac(env.EMAIL_MAIL_KEY,payload);
 let r=await fetch(env.EMAIL_MAIL_URL,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(18000),headers:{'Content-Type':'application/json'},body:JSON.stringify({payload,sig})});
 if(r.status===302||r.status===303){
  const link=r.headers.get('Location');await r.body?.cancel();
  let url;try{url=new URL(link)}catch{return false}
  if(url.protocol!=='https:'||url.hostname!=='script.googleusercontent.com'||url.username||url.password||url.port)return false;
  r=await fetch(url.href,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(12000)});
 }
 if(!r.ok){await r.body?.cancel();return false}
 const value=await r.json();return value?.sent===true;
}
async function beginEmailOtp({request,env,admin,uid,email,now}){
 if(!emailOtpReady(env))return error(503);
 const clock=now(),ratePath='webEmailRate/'+uid,rate=await admin(env,'GET',ratePath);
 if(!rate.ok||!rate.etag)return error(503);
 const row=rate.value||{},start=Number(row.start)||0,ongoing=clock-start<3600000;
 if(clock-(row.last||0)<60000||(ongoing&&row.count>=6))return error(429);
 const id=randomHex(16),secret=randomHex(32),code=otpCode(),expires=clock+300000;
 if(!(await admin(env,'PUT',ratePath,{start:ongoing?start:clock,last:clock,count:ongoing?(row.count||0)+1:1,id},rate.etag)).ok)return error(429);
 // One live challenge per UID. Never retain the plain code or Firebase password/token.
 const path='webEmailChallenges/'+uid;
 const old=await admin(env,'GET',path);
 if(!old.ok||!old.etag)return error(503);
 if(!(await admin(env,'PUT',path,{id,secretHash:await hash(secret),codeHash:await otpMac(env.EMAIL_MAIL_KEY,'code:'+id+':'+code),expires,attempts:0,state:'pending'},old.etag)).ok)return error(409);
 let sent=false;try{sent=await sendEmailCode(env,email,id,code,clock)}catch{}
 if(!sent)return error(503);
 return json({verificationRequired:true,challenge:id+'.'+secret,uid,expires});
}
async function verifyEmailOtp({request,env,b,admin,allowed,peer,now}){
 if(!emailOtpEnabled(env)||!emailOtpReady(env))return error(503);
 const m=typeof b.challenge==='string'&&b.challenge.match(/^([a-f0-9]{32})\.([a-f0-9]{64})$/);
 if(!m||typeof b.uid!=='string'||!allowed(b.uid)||typeof b.code!=='string'||!/^\d{6}$/.test(b.code))return error(400);
 const path='webEmailChallenges/'+b.uid,old=await admin(env,'GET',path),row=old.value;
 if(!old.ok||!old.etag)return error(503);
 if(!row||row.id!==m[1]||!sameHash(row.secretHash,await hash(m[2]))||row.expires<=now()||row.state!=='pending')return error(401);
 if(row.attempts>=5)return error(429);
 const correct=sameHash(row.codeHash,await otpMac(env.EMAIL_MAIL_KEY,'code:'+row.id+':'+b.code));
 const next=correct?{id:row.id,state:'consumed',expires:row.expires}:{...row,attempts:row.attempts+1};
 if(!(await admin(env,'PUT',path,next,old.etag)).ok)return error(409);
 if(!correct)return error(next.attempts>=5?429:401);
 return issueEmailSession({request,env,admin,uid:b.uid,peer,now});
}
async function emailRoute({request,path,env,b,admin,allowed,peer,now}){
 if(request.headers.get('Origin')!==ORIGIN)return error(403);
 if(path==='/pair/email/verify')return verifyEmailOtp({request,env,b,admin,allowed,peer,now});
 if(path!=='/pair/email/login')return error(404);
 if(!env.FIREBASE_WEB_API_KEY)return error(503);
 const ip=request.headers.get('CF-Connecting-IP');
 if(!ip)return error(403);
 const clock=now();
 if(loginBurst.size>=4096)for(const [k,r] of loginBurst)if(r.until<=clock)loginBurst.delete(k);
 if(!loginBurst.has(ip)&&loginBurst.size>=4096)return error(429);
 let rate=loginBurst.get(ip);
 if(!rate||rate.until<=clock){rate={until:clock+60000,count:0};loginBurst.set(ip,rate)}
 if(++rate.count>12)return error(429);
  const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
  if(!email||email.length>254||!email.includes("@")||typeof b.password!=='string'||!b.password||b.password.length>4096)return error(401);
  const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(env.FIREBASE_WEB_API_KEY.trim()),{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(12000),headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:b.password,returnSecureToken:true})
  });
  if(!res.ok){
   const status=res.status;
   if(status!==400&&status!==401&&status!==429)console.warn('pair-email provider status '+status);
   await res.body?.cancel();
   return error(status===429?429:status===400||status===401?401:503);
  }
  const user=await res.json(),uid=user.localId;
  if(!uid||!allowed(uid)||user.email?.toLowerCase()!==email||!user.idToken||user.mfaPendingCredential)return error(401);
 if(emailOtpEnabled(env))return beginEmailOtp({request,env,admin,uid,email:user.email,now});
 return issueEmailSession({request,env,admin,uid,peer,now});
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
