// Append to existing media Worker as a narrow /pair/ handler.
// Imports and the route hook are added at deployment; existing routes remain untouched.
const pairTokens=new Map();
async function pairUserToken(env,uid){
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
 const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key='+encodeURIComponent(env.FIREBASE_WEB_API_KEY),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:signed,returnSecureToken:true}),redirect:'error'});
 if(!response.ok)throw Error('Firebase authentication unavailable');
 const value=await response.json();
 if(!value.idToken||value.localId!==uid)throw Error('Unexpected identity');
 pairTokens.set(uid,{token:value.idToken,expires:Date.now()+Math.min(3300,Number(value.expiresIn)-60)*1000});
 return value.idToken;
}
const pairDispatch=pairingHandler({
 allowed:uid=>USERS.has(uid),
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
  const response=await fetch(url,{method,redirect:'error',headers:{'Content-Type':'application/json',...(method==='GET'&&limit===undefined?{'X-Firebase-ETag':'true'}:{}),...(etag?{'If-Match':etag}:{})},...(method!=='GET'?{body:JSON.stringify(value)}:{})});
  if(!response.ok&&response.status!==412)return {ok:false,status:response.status};
  return {ok:response.ok,status:response.status,etag:response.headers.get('ETag'),value:await response.json()};
 }
});
