import assert from 'node:assert/strict';
import {pairingHandler} from './pairing-worker.mjs';
let clock=1700000000000,seq=0,mail=null,reads=new Map();
const env={FIREBASE_WEB_API_KEY:'test',EMAIL_OTP_REQUIRED:'1',EMAIL_MAIL_KEY:'a'.repeat(64),EMAIL_MAIL_URL:'https://script.google.com/macros/s/fake/exec'};
globalThis.fetch=async(url,opt)=>{
 if(String(url).startsWith('https://identitytoolkit.googleapis.com/'))return JSON.parse(opt.body).password==='good'?Response.json({localId:'alice',email:'alice@example.test',idToken:'fake'}):new Response(null,{status:400});
 if(url===env.EMAIL_MAIL_URL){mail=JSON.parse(JSON.parse(opt.body).payload);return Response.json({sent:true})}
 throw Error('Unexpected outbound request');
};
const route=pairingHandler({now:()=>clock,allowed:u=>u==='alice',peer:()=> 'bob',admin:async(e,m,p,v,tag)=>{
 const old=reads.get(p)||{value:null,etag:'0'};
 if(m==='GET')return {...old,ok:true};
 if(tag!==old.etag)return {ok:false};
 reads.set(p,{value:v,etag:String(++seq)});return {ok:true,etag:String(seq)};
}});
const call=async(action,body,config=env,origin='https://thirdylacson69-arch.github.io')=>{
 const r=await route(new Request('https://example.test/pair/email/'+action,{method:'POST',headers:{Origin:origin,'CF-Connecting-IP':'192.0.2.3'},body:JSON.stringify(body)}),config);return {status:r.status,...await r.json()}
};
let bad=await call('login',{email:'alice@example.test',password:'wrong'});assert.equal(bad.status,401);assert.equal(mail,null);
let p=await call('login',{email:'alice@example.test',password:'good'});assert.equal(p.status,200);assert.equal(p.verificationRequired,true);assert(!p.token);assert.match(mail.code,/^\d{6}$/);
assert(![...reads.entries()].some(([k])=>k.startsWith('webPairSessions/')));
assert(!JSON.stringify([...reads.values()]).includes('"code":'));
let body={uid:p.uid,challenge:p.challenge,code:mail.code};
assert.equal((await call('verify',{...body,challenge:p.challenge.slice(0,-1)+(p.challenge.endsWith('a')?'b':'a')})).status,401);
assert.equal((await call('verify',{...body,code:mail.code==='000000'?'111111':'000000'})).status,401);
let ok=await call('verify',body);assert.equal(ok.status,200);assert.match(ok.token,/^[a-f0-9]{32}\.[a-f0-9]{64}$/);
assert.equal((await call('verify',body)).status,401);
assert.equal((await call('login',{email:'alice@example.test',password:'good'})).status,429);
clock+=61000;p=await call('login',{email:'alice@example.test',password:'good'});assert.equal(p.status,200);
body={uid:p.uid,challenge:p.challenge,code:mail.code==='000000'?'111111':'000000'};
for(let i=0;i<5;i++)assert.equal((await call('verify',body)).status,i===4?429:401);
assert.equal((await call('verify',{...body,code:mail.code})).status,429);
clock+=61000;p=await call('login',{email:'alice@example.test',password:'good'});clock+=300001;
assert.equal((await call('verify',{uid:p.uid,challenge:p.challenge,code:mail.code})).status,401);
assert.equal((await call('login',{email:'alice@example.test',password:'good'},{...env,EMAIL_MAIL_KEY:''})).status,503);
console.log('OTP password gate, rate limit, challenge binding, wrong-code limit, one-use and expiry passed.');
