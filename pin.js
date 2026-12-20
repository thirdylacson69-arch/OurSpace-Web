const b64=bytes=>btoa(String.fromCharCode(...bytes));
const bytes=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
export async function hashPin(pin,salt){
 if(!/^\d{4,8}$/.test(pin))throw Error('Use 4–8 digits.');
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 return b64(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-1',salt:bytes(salt),iterations:120000},key,256)));
}
export async function verifyPin(pin,record){
 if(!record||typeof record.salt!=='string'||typeof record.hash!=='string'||bytes(record.salt).length!==16||bytes(record.hash).length!==32)throw Error('Invalid cloud PIN record.');
 const derived=await hashPin(pin,record.salt);let diff=0;
 for(let i=0;i<derived.length;i++)diff|=derived.charCodeAt(i)^record.hash.charCodeAt(i);
 return diff===0;
}
export async function createPin(pin){
 const salt=b64(crypto.getRandomValues(new Uint8Array(16)));
 return {salt,hash:await hashPin(pin,salt)};
}
