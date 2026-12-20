// Deploy only after every data API enforces the linkedDeviceId claim.
import {randomBytes,randomInt,createHash,timingSafeEqual} from 'node:crypto';
import express from 'express';
import {initializeApp,applicationDefault} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getDatabase} from 'firebase-admin/database';
import QRCode from 'qrcode';

const project='ourspace-a6007';
const allowed=new Set((process.env.OURSPACE_ALLOWED_UIDS||'').split(',').filter(Boolean));
if(allowed.size!==2||process.env.REVOCATION_GATES_VERIFIED!=='yes')throw Error('Pairing disabled until the account allowlist and revocation gates have been verified.');
const app=initializeApp({credential:applicationDefault(),projectId:project,databaseURL:'https://ourspace-a6007-default-rtdb.asia-southeast1.firebasedatabase.app'});
const auth=getAuth(app),db=getDatabase(app);
const server=express();
server.disable('x-powered-by');
server.use(express.json({limit:'6kb'}));
const origin='https://thirdylacson69-arch.github.io';
server.use((req,res,next)=>{
 res.set('Cache-Control','no-store');
 if(req.get('Origin')&&req.get('Origin')!==origin)return res.sendStatus(403);
 if(req.get('Origin')===origin)res.set({'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'});
 if(req.method==='OPTIONS')return res.sendStatus(204);
 next();
});
const nonce=()=>randomBytes(32).toString('base64url');
const hash=x=>createHash('sha256').update(x).digest('hex');
const valid=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
const requestRef=id=>db.ref('webPairRequests/'+id);
const deviceRef=(uid,id)=>db.ref('linkedDevices/'+uid+'/'+id);
const handle=fn=>async(req,res)=>{try{await fn(req,res)}catch{res.status(400).json({error:'Request expired, denied, or unavailable.'})}};
async function phone(req){
 const token=req.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
 if(!token)throw Error();
 const identity=await auth.verifyIdToken(token,true);
 if(!allowed.has(identity.uid)||identity.linkedDeviceId||identity.firebase?.sign_in_provider==='custom')throw Error();
 return identity.uid;
}
async function device(req){
 const token=req.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
 if(!token)throw Error();
 const identity=await auth.verifyIdToken(token,true);
 if(!allowed.has(identity.uid)||!valid(identity.linkedDeviceId))throw Error();
 const r=(await deviceRef(identity.uid,identity.linkedDeviceId).get()).val();
 if(!r?.active)throw Error();
 return identity;
}
function matches(row,secret){return row&&valid(secret)&&typeof row.secretHash==='string'&&row.secretHash.length===64&&timingSafeEqual(Buffer.from(row.secretHash),Buffer.from(hash(secret)))}
server.post('/pair/start',handle(async(req,res)=>{
 const secret=req.body.secret;if(!valid(secret))throw Error();
 // Rate-limit this route at the edge before deployment.
 const id=nonce(),expires=Date.now()+120000,code=String(randomInt(100000,1000000));
 await requestRef(id).set({secretHash:hash(secret),expires,state:'pending',code});
 const payload='ourspace-link:v1:'+id;
 res.json({id,expires,code,qr:await QRCode.toDataURL(payload,{margin:2,width:300,errorCorrectionLevel:'M'})});
}));
server.post('/pair/inspect',handle(async(req,res)=>{
 await phone(req);if(!valid(req.body.id))throw Error();
 const r=(await requestRef(req.body.id).get()).val();
 if(!r||r.expires<=Date.now()||r.state!=='pending')throw Error();
 res.json({code:r.code,expires:r.expires});
}));
server.post('/pair/approve',handle(async(req,res)=>{
 const uid=await phone(req),{id,code}=req.body;if(!valid(id)||typeof code!=='string')throw Error();
 const result=await requestRef(id).transaction(r=>r?.state==='pending'&&r.expires>Date.now()&&r.code===code?{...r,state:'approved',uid}:undefined);
 if(!result.committed)throw Error();
 res.json({ok:true});
}));
server.post('/pair/consume',handle(async(req,res)=>{
 const {id,secret}=req.body;if(!valid(id)||!valid(secret))throw Error();
 let row=(await requestRef(id).get()).val();
 if(!matches(row,secret)||row.expires<=Date.now())throw Error();
 if(row.state==='pending'){res.json({pending:true});return}
 const result=await requestRef(id).transaction(r=>matches(r,secret)&&r.expires>Date.now()&&r.state==='approved'?{...r,state:'consumed'}:undefined);
 if(!result.committed)throw Error();
 row=result.snapshot.val();if(!allowed.has(row.uid))throw Error();
 const deviceId=nonce();
 await deviceRef(row.uid,deviceId).set({active:true,createdAt:Date.now(),label:'OurSpace Web'});
 const token=await auth.createCustomToken(row.uid,{linkedDeviceId:deviceId});
 res.json({token,deviceId});
}));
server.post('/pair/devices',handle(async(req,res)=>{
 const uid=await phone(req),rows=(await db.ref('linkedDevices/'+uid).get()).val()||{};
 res.json({devices:Object.entries(rows).filter(([,v])=>v.active===true).map(([id,v])=>({id,label:v.label,createdAt:v.createdAt}))});
}));
server.post('/pair/revoke',handle(async(req,res)=>{
 const uid=await phone(req),id=req.body.id;if(!valid(id))throw Error();
 const result=await deviceRef(uid,id).transaction(r=>r?.active?{...r,active:false,revokedAt:Date.now()}:undefined);
 if(!result.committed)throw Error();res.json({ok:true});
}));
server.post('/pair/status',handle(async(req,res)=>{await device(req);res.json({active:true})}));
server.post('/pair/logout',handle(async(req,res)=>{const d=await device(req);await deviceRef(d.uid,d.linkedDeviceId).update({active:false,revokedAt:Date.now()});res.json({ok:true})}));
server.listen(Number(process.env.PORT||8080));
