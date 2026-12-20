import {pairingHandler} from './pairing-worker.mjs';
import {challenge,request} from './opaque-client.mjs';
import {database} from './opaque-database.mjs';
import assert from 'node:assert/strict';
const {payload,token}=await challenge();
const [,,id,hash,expires,code]=payload.split(':');
let row=null,rev=0,reads=0;
const handle=pairingHandler({
 phone:async req=>req.headers.get('Authorization')==='Bearer handset'?'a':null,
 allowed:u=>u==='a',peer:()=> 'b',
 admin:async(env,m,p,v,e)=>{if(m==='PUT'){assert.equal(e,String(rev));rev++;row=v}return {value:row,etag:String(rev),ok:true}},
 asUser:async(env,u,m,p)=>{reads++;assert.equal(u,'a');return {ok:true,value:p}}
});
const base='https://example.test';
global.fetch=async(url,opts)=>handle(new Request(url,opts),{});
await request(base,'handset','approve',{id,hash,expires:+expires,code});
assert.equal((await request(base,token,'consume')).peer,'b');
assert.equal((await request(base,token,'status')).uid,'a');
await assert.rejects(request(base,token,'batch',{reads:[{path:'webPairSessions'}]}),{status:400});
assert.equal(reads,0);
const db=database(base,token,()=>{throw Error('unexpected logout')});
await new Promise((resolve,reject)=>{db.D.onValue(db.ref('typing/b'),s=>{assert.equal(s.val(),'typing/b');resolve()},reject)});
db.close();
const readsList=['messages','pinnedMessages','messageTombstones/messages','coupleProfiles/a','coupleProfiles/b','typing/b','calls','calls/current'];
const batch=await request(base,token,'batch',{reads:readsList.map(path=>path==='messages'?{path,limit:150}:{path})});
assert.deepEqual(batch.results.map(r=>r.value),[...readsList.slice(0,6),'calls/current','calls/current']);
for(const method of ['GET','PUT']){
 const r=await request(base,token,'db',{path:'calls',method,value:{}});
 assert.equal(r.value,'calls/current');
}
const beforeRevoke=reads;
await request(base,'handset','revoke',{id});
for(const path of ['status','batch','turn','location','media/file/download','archive/message/delete'])await assert.rejects(request(base,token,path),{status:401});
assert.equal(reads,beforeRevoke);
console.log('Mock approval, batch, restore and six revoked routes passed');
