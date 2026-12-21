import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {pairingHandler} from './pairing-worker.mjs';
globalThis.crypto??=webcrypto;
let now=10000000,ip=0;
const rows=new Map();
const env={FIREBASE_WEB_API_KEY:"fake"};
globalThis.fetch=async(u,o)=>{assert.equal(o.redirect,'manual');return Response.json({localId:'a',email:'a@example.test',idToken:'test'},{status:JSON.parse(o.body).password==='pw'?200:400})};
const route=pairingHandler({now:()=>now,allowed:u=>u==='a',peer:()=> 'b',admin:async(e,m,k,v,tag)=>{
const row=rows.get(k)||{value:null,etag:'0'};if(m==='GET')return {...row,ok:true};
if(row.etag!==tag)return {ok:false};rows.set(k,{value:v,etag:String(+tag+1)});return {ok:true}
}});
async function call(p,b={},config=env){
 const req=new Request('https://example.test/pair/email/'+p,{method:'POST',headers:{Origin:'https://thirdylacson69-arch.github.io','CF-Connecting-IP':'192.0.2.'+(++ip)},body:JSON.stringify(b)});
 const r=await route(req,config);return {status:r.status,...await r.json()}
}
const input={email:'a@example.test',password:'pw'};
assert.equal((await call('login',input,{})).status,503);
assert.equal((await call('login',{...input,password:'bad'})).status,401);
const session=await call('login',input);
assert.equal(session.status,200);
assert.equal(session.peer,'b');
assert.match(session.token,/^[0-9a-f]{32}\.[0-9a-f]{64}$/);
assert.equal(JSON.stringify([...rows.values()]).includes(session.token.split('.')[1]),false);
assert.equal((await call('start',input)).status,404);
const check=path=>route(new Request('https://example.test/pair/'+path,{method:'POST',headers:{Authorization:'Bearer '+session.token},body:'{}'}),env);
assert.equal((await check('status')).status,200);
assert.equal((await check('logout')).status,200);
assert.equal((await check('status')).status,401);

// Upstream redirects and provider outages must never become ordinary password failures.
const provider=globalThis.fetch;
for(const status of [302,403,503]){
 globalThis.fetch=async(u,o)=>{assert.equal(o.redirect,'manual');return new Response(null,{status})};
 assert.equal((await call('login',input)).status,503);
}
globalThis.fetch=provider;
console.log('Email login and upstream failure handling passed.');
