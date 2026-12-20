import assert from 'node:assert/strict';
import {pairingHandler} from './pairing-worker.mjs';
import {webcrypto,createHash} from 'node:crypto';
globalThis.crypto??=webcrypto;
let time=1000000, reads=0, dbCalls=0;
const rows=new Map(), versions=new Map();
const handler=pairingHandler({
 now:()=>time,allowed:u=>['alice','bob'].includes(u),
 phone:async req=>req.headers.get('Authorization')==='Bearer phone-alice'?'alice':req.headers.get('Authorization')==='Bearer phone-bob'?'bob':null,
 admin:async (env,method,path,value,etag)=>{
  if(method==='GET'){reads++;return {value:path==='webPairSessions'?Object.fromEntries([...rows].map(([k,v])=>[k.split('/')[1],v])):rows.get(path)||null,etag:String(versions.get(path)||0)}}
  if(etag!==String(versions.get(path)||0))return {ok:false};
  rows.set(path,value);versions.set(path,(versions.get(path)||0)+1);return {ok:true};
 },
 asUser:async (env,uid,method,path,value,etag,limit)=>{dbCalls++;assert.equal(uid,'alice');return {ok:true,value:{method,path,value,etag,limit},etag:'test'};}
});
const post=async(path,token,body={},origin='https://thirdylacson69-arch.github.io')=>{
 const req=new Request('https://example.test/pair/'+path,{method:'POST',headers:{Authorization:'Bearer '+token,Origin:origin},body:JSON.stringify(body)});
 if(path==='consume'){
   req.headers.set('User-Agent','Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/159.0.0.0 Safari/537.36');
   req.headers.set('CF-Connecting-IP','192.0.2.3');
   req.cf={city:'Test City',region:'Test Region',country:'PH'};
 }
 const r=await handler(req,{});
 return [r.status,await r.json()];
};
const id='a'.repeat(32),secret='b'.repeat(64),hash=createHash('sha256').update(secret).digest('hex'),token=id+'.'+secret;
const approval={id,hash,code:'123456',expires:time+120000};
assert.equal((await post('consume',token))[1].pending,true);
assert.equal((await post('approve',token,approval))[0],401);
assert.equal((await post('approve','phone-alice',approval,'https://evil.example'))[0],403);
assert.equal((await post('approve','phone-alice',approval))[0],200);
assert.equal((await post('approve','phone-bob',approval))[0],409);
assert.equal((await post('consume',id+'.'+'c'.repeat(64)))[0],401);
assert.equal((await post('status',token))[0],401);
assert.equal((await post('consume',token))[1].uid,'alice');
assert.equal((await post('status',token))[0],200);
assert.equal((await post('devices','phone-bob'))[1].devices.length,0);
assert.equal((await post('devices','phone-alice'))[1].devices.length,1);
const info=(await post('devices','phone-alice'))[1].devices[0];
assert.equal(info.device,'Windows PC');
assert.equal(info.label,'Chrome 159');
assert.equal(info.ip,'192.0.2.3');
assert.equal(info.area,'Test City, Test Region, PH');
assert.equal(info.observedAt,time);
assert.equal((await post('devices',token))[0],401);
assert.equal((await post('db',token,{method:'GET',path:'messages',limit:150}))[0],200);
assert.equal((await post('db',token,{method:'GET',path:'lockedChatPins/bob'}))[0],400);
assert.equal((await post('db',token,{method:'GET',path:'webPairSessions'}))[0],400);
assert.equal((await post('db',token,{method:'PATCH',path:'',value:{'messages/a/text':'x','webPairSessions/a/state':'active'}}))[0],400);
assert.equal(dbCalls,1);
assert.equal((await post('revoke','phone-bob',{id}))[0],404);
assert.equal((await post('revoke','phone-alice',{id}))[0],200);
assert.equal((await post('db',token,{method:'GET',path:'messages'}))[0],401);
assert.equal((await post('consume',token))[0],401);
assert.equal([...rows.values()][0].info,null);
const id2='d'.repeat(32);
assert.equal((await post('approve','phone-alice',{...approval,id:'0'.repeat(32)}))[0],400);
assert.equal((await post('approve','phone-alice',{...approval,id:id2,expires:time-1}))[0],400);
assert.equal((await post('approve','phone-alice',{...approval,id:id2}))[0],200);
time+=120001;
assert.equal((await post('consume',id2+'.'+secret))[0],401);
console.log('QR protocol: 30 assertions passed (mock Firebase, no live accounts)');
