// Append to existing media Worker as a narrow /pair/ handler.
// Imports and the route hook are added at deployment; existing routes remain untouched.
const pairTokens=new Map();
const pairFlights=new Map();
async function pairUserToken(env,uid){
 if(pairFlights.has(uid))return pairFlights.get(uid);
 const flight=mintPairToken(env,uid);
 pairFlights.set(uid,flight);
 try{return await flight}finally{pairFlights.delete(uid)}
}
async function mintPairToken(env,uid){
 const cached=pairTokens.get(uid);if(cached?.expires>Date.now())return cached.token;
 const sa=JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
 if(sa.project_id!==env.FIREBASE_PROJECT_ID||!env.FIREBASE_WEB_API_KEY)throw Error('Configuration unavailable');
 const now=Math.floor(Date.now()/1000);
 const unsigned=encodeJwt({alg:'RS256',typ:'JWT'})+'.'+encodeJwt({
  iss:sa.client_email,sub:sa.client_email,aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',iat:now,exp:now+300,uid
 });
 const pem=sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'');
 const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const sig=new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(unsigned)));
 const signed=unsigned+'.'+btoa(String.fromCharCode(...sig)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
 const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key='+encodeURIComponent(env.FIREBASE_WEB_API_KEY.trim()),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:signed,returnSecureToken:true}),redirect:'manual'});
 if(!response.ok){
  const reason=(await response.json().catch(()=>null))?.error?.message||'';
  const tag=['API_KEY_INVALID','INVALID_CUSTOM_TOKEN','CREDENTIAL_MISMATCH','CONFIGURATION_NOT_FOUND','OPERATION_NOT_ALLOWED','TOO_MANY_ATTEMPTS_TRY_LATER','API key not valid','Requests from','PROJECT_NUMBER_MISMATCH','INVALID_IDP_RESPONSE'].find(x=>reason.startsWith(x));
  console.warn('pair-auth '+response.status+' '+(tag||'provider rejected'));
  throw Error('Firebase authentication unavailable');
 }
 const value=await response.json();
 if(!value.idToken||(value.localId!==undefined&&value.localId!==uid))throw Error('Unexpected identity');
 const verified=await authenticate({headers:new Headers({Authorization:'Bearer '+value.idToken})},env);
 if(verified!==uid)throw Error('Unexpected identity');
 pairTokens.set(uid,{token:value.idToken,expires:Date.now()+Math.min(3300,Number(value.expiresIn)-60)*1000});
 return value.idToken;
}
const pairDispatch=pairingHandler({
 allowed:uid=>USERS.has(uid),
 peer:uid=>[...USERS].find(x=>x!==uid),
 proxy:linkedProxy,
 phone:async(request,env)=>{
  const uid=await authenticate(request,env);
  const claims=decodeJson(request.headers.get('Authorization').slice(7).split('.')[1]);
  if(claims.linkedDeviceId||claims.firebase?.sign_in_provider==='custom')throw Error('Phone authentication required');
  return uid;
 },
 admin:async(env,method,path,value,etag)=>{
  const access=await googleAccess(env);
  const response=await databaseRequest(env,access,path,{method,headers:method==='GET'?{'X-Firebase-ETag':'true'}:{'If-Match':etag},...(method==='PUT'?{body:JSON.stringify(value)}:{})});
  return {ok:response.ok,etag:response.headers.get('ETag'),value:await response.json()};
 },
 asUser:async(env,uid,method,path,value,etag,limit)=>{
  const url=new URL(databaseRoot(env)+'/'+path+'.json');
  url.searchParams.set('auth',await pairUserToken(env,uid));
  if(limit!==undefined){url.searchParams.set('orderBy','"$key"');url.searchParams.set('limitToLast',String(limit))}
  const response=await fetch(url,{method,redirect:'manual',headers:{'Content-Type':'application/json',...(method==='GET'&&limit===undefined?{'X-Firebase-ETag':'true'}:{}),...(etag?{'If-Match':etag}:{})},...(method!=='GET'?{body:JSON.stringify(value)}:{})});
  if(!response.ok&&response.status!==412)return {ok:false,status:response.status};
  return {ok:response.ok,status:response.status,etag:response.headers.get('ETag'),value:await response.json()};
 }
});

const pairBuckets=new Map();
async function linkedEntry(req,env){
 const url=new URL(req.url);
 if(url.pathname==='/pair/health')return new Response('OurSpace pairing v2',{headers:{...cors,'Content-Type':'text/plain'}});
 const ip=req.headers.get('CF-Connecting-IP')||'local',minute=Math.floor(Date.now()/60000);
 let bucket=pairBuckets.get(ip);
 if(!bucket||bucket.minute!==minute){
  if(pairBuckets.size>=2048)pairBuckets.clear();
  bucket={minute,count:0};pairBuckets.set(ip,bucket);
 }
 if(req.method!=='OPTIONS'&&++bucket.count>150)return error(429);
 return pairDispatch(req,env);
}
async function linkedProxy(env,uid,path,b,req){
 const target=path.slice('/pair'.length);
 const headers=new Headers();
 let method='POST',body,remote;
 if(['/media/file/upload','/media/file/download','/archive/message/delete','/turn'].includes(target)){
  remote='https://ourspace-web-gateway.thirdylacson69.workers.dev'+target;
  headers.set('Origin',ORIGIN);
  if(target==='/turn'){
   method='GET';if(b.check===true)remote+='?check=1';
  }else if(target==='/media/file/upload'){
   if(Number(req.headers.get('Content-Length'))>100000000)return error(413);
   for(const name of ['X-File-Name','X-File-Sha256'])headers.set(name,req.headers.get(name)||'');
   headers.set('Content-Type','application/octet-stream');body=req.body;
  }else{headers.set('Content-Type','application/json');body=JSON.stringify(b)}
 }else if(target==='/location'){
  const other=[...USERS].find(x=>x!==uid);
  const routes={
   read:['GET','user_live_status?user_id=eq.'+other+'&select=latitude,longitude,battery_pct,is_charging,updated_at,accuracy_m,resolved_address&limit=1'],
   grant:['POST','location_view_grants?on_conflict=owner_id,viewer_id'],
   stop:['DELETE','location_view_grants?owner_id=eq.'+uid+'&viewer_id=eq.'+other],
   sync:['POST','rpc/sync_tracker_points']
  };
  if(!Object.hasOwn(routes,b.action))return error();
  method=routes[b.action][0];remote='https://oqzdrbyguylsbrdglgdj.supabase.co/rest/v1/'+routes[b.action][1];
  headers.set('apikey',req.headers.get('apikey')||'');headers.set('Content-Type','application/json');
  if(b.action==='grant'){body=JSON.stringify({owner_id:uid,viewer_id:other});headers.set('Prefer','resolution=ignore-duplicates,return=minimal')}
  if(b.action==='sync')body=JSON.stringify({p_points:b.points});
  if(b.action==='stop')headers.set('Prefer','return=minimal');
 }else return error(404);
 headers.set('Authorization','Bearer '+await pairUserToken(env,uid));
 const r=await fetch(remote,{method,headers,body,redirect:'manual'});
 if(!r.ok)return error(403);
 return new Response(r.body,{status:r.status,headers:{...cors,'Content-Type':r.headers.get('Content-Type')||'application/octet-stream','X-Content-Type-Options':'nosniff'}});
}
