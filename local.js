const database = new Promise((resolve,reject)=>{
  const req=indexedDB.open('ourspace-browser',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('messages',{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
});
export async function access(method,value){
  const db=await database;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('messages',method==='getAll'?'readonly':'readwrite');
    const request=tx.objectStore('messages')[method](value);
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error);
  });
}
