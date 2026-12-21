const base='https://oqzdrbyguylsbrdglgdj.supabase.co/rest/v1/';
export function tracker(auth,peer){
 let key='sb_publishable__O4BRFVAPUh2Y5QxN5RoTA_FIprwGyx',watchId=null,last=0;
 async function request(path,method='GET',body,prefer){
  if(!key)throw Error('Enter your Supabase publishable key first.');
  const token=auth.link?null:await auth.currentUser.getIdToken();
  const action=method==='DELETE'?'stop':method==='GET'?'read':path.startsWith('rpc/')?'sync':'grant';
  const result=auth.link?await auth.link('/location',JSON.stringify({action,points:body?.p_points}),{apikey:key}):await fetch(base+path,{method,headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{})},body:body?JSON.stringify(body):undefined,redirect:'error',cache:'no-store'});
  if(!result.ok)throw Error('Location access unavailable ('+result.status+').');
  const raw=await result.text();return raw?JSON.parse(raw):null;
 }
 const stop=()=>{if(watchId!==null)navigator.geolocation.clearWatch(watchId);watchId=null};
 return {
  setKey(v){key=v.trim()},
  async read(){if(!peer)throw Error('Partner UID required.');const r=await request('user_live_status?user_id=eq.'+peer+'&select=latitude,longitude,battery_pct,is_charging,updated_at,accuracy_m,resolved_address&limit=1');return r?.[0]||null},
  async start(status){
   if(!peer||!navigator.geolocation)throw Error('Location sharing unavailable.');
   if(watchId!==null)return;
   // Explicit user click grants GPS access. Only the current partner is granted view access.
   await request('location_view_grants?on_conflict=owner_id,viewer_id','POST',{owner_id:auth.currentUser.uid,viewer_id:peer},'resolution=ignore-duplicates,return=minimal');
   watchId=navigator.geolocation.watchPosition(async pos=>{
    if(document.hidden||Date.now()-last<30000)return;last=Date.now();
    const c=pos.coords;
    try{
     await request('rpc/sync_tracker_points','POST',{p_points:[{id:crypto.randomUUID(),latitude:c.latitude,longitude:c.longitude,recorded_ms:Math.round(pos.timestamp),battery_pct:null,is_charging:false,speed_kmh:Math.max(0,(c.speed||0)*3.6),movement_state:'unknown',place:'',accuracy_m:c.accuracy}]});
     status('Location updated');
    }catch{status('Location sync failed. Check key and permissions.')}
   },()=>status('Location permission or GPS unavailable.'),{enableHighAccuracy:true,maximumAge:15000,timeout:25000});
  },
  stop,
  async revoke(){stop();await request('location_view_grants?owner_id=eq.'+auth.currentUser.uid+'&viewer_id=eq.'+peer,'DELETE',undefined,'return=minimal')}
 };
}

