import assert from 'node:assert/strict';
import {storedSession,validSessionToken} from './opaque-client.mjs';
const token='a'.repeat(32)+'.'+'b'.repeat(64);
const other='c'.repeat(32)+'.'+'d'.repeat(64);
let record;
globalThis.indexedDB={open(){
 const req={result:{close(){},transaction(){
  const tx={};let pending=0;
  const issue=fn=>{pending++;const q={};queueMicrotask(()=>{
   q.result=fn();q.onsuccess?.();if(--pending===0)queueMicrotask(()=>{if(!pending)tx.oncomplete?.()})
  });return q};
  tx.objectStore=()=>({get:()=>issue(()=>record),put:v=>issue(()=>{record=v}),delete:()=>issue(()=>{record=undefined})});
  return tx;
 }}};queueMicrotask(()=>req.onsuccess());return req;
}};
assert.equal(validSessionToken(token),true);
assert.equal(validSessionToken('garbage'),false);
await assert.rejects(storedSession('set',{token:'invalid'}));
await storedSession('set',{token});
await storedSession('set',{token:other});
await storedSession('clearIf',token);
assert.equal((await storedSession('get')).token,other);
await storedSession('clearIf',other);
assert.equal(await storedSession('get'),undefined);
console.log('Session validation and conditional logout passed (mock IndexedDB).');
