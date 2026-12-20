import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {pairingHandler} from './pairing-worker.mjs';
globalThis.crypto??=webcrypto;
let now=10000000,otp,ip=0;
const rows=new Map();
const env={VERIFIED_EMAILS:'a@example.test',EMAIL_FROM:'sender@example.test',FIREBASE_WEB_API_KEY:'fake',EMAIL:{send:async m=>{assert.equal(m.to,'a@example.test');otp=m.text.match(/\d{6}/)[0]}}};
globalThis.fetch=async(u,o)=>Response.json({localId:'a',email:'a@example.test',idToken:'test'},{status:JSON.parse(o.body).password==='pw'?200:400});
const route=pairingHandler({now:()=>now,allowed:u=>u==='a',peer:()=> 'b',admin:async(e,m,k,v,tag)=>{
const row=rows.get(k)||{value:null,etag:'0'};if(m==='GET')return {...row,ok:true};
if(row.etag!==tag)return {ok:false};rows.set(k,{value:v,etag:String(+tag+1)});return {ok:true}
}});
async function call(p,b={},config=env){
 const req=new Request('https://example.test/pair/email/'+p,{method:'POST',headers:{Origin:'https://thirdylacson69-arch.github.io','CF-Connecting-IP':'192.0.2.'+(++ip)},body:JSON.stringify(b)});
 const r=await route(req,config);return {status:r.status,...await r.json()}
}
const input={email:'a@example.test',password:'pw'};
assert.equal((await call('ready',{},{})).status,503);
assert.equal((await call('ready')).ready,true);
assert.equal((await call('start',{...input,password:'bad'})).status,401);
assert.equal((await call('start',{...input,email:'other@example.test'})).status,401);
let {challenge}=await call('start',input);
assert.ok(challenge);
assert.equal((await call('start',input)).status,429);
const verify=code=>call('verify',{challenge,code});
assert.equal((await verify('abc')).status,400);
assert.equal((await verify(otp==='000000'?'111111':'000000')).status,401);
const results=await Promise.all([verify(otp),verify(otp)]);
assert.deepEqual(results.map(x=>x.status).sort(),[200,401]);
assert.equal(results.find(x=>x.status===200).peer,'b');
assert.equal((await verify(otp)).status,401);
now+=61000;challenge=(await call('start',input)).challenge;
now+=300001;assert.equal((await verify(otp)).status,401);
challenge=(await call('start',input)).challenge;
for(let i=0;i<5;i++)assert.equal((await verify(otp==='000000'?'111111':'000000')).status,401);
assert.equal((await verify(otp)).status,401);
assert.ok(!JSON.stringify([...rows.values()]).includes('"password"'));
console.log('Email OTP simulations passed');
