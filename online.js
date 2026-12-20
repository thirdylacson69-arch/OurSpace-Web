import {tracker} from './location.js?v=206b';
import {relay} from './relay.js?v=206b';
import {calls} from './rtc.js?v=206b';
import {verifyPin,createPin} from './pin.js?v=206b';
import {worker,BASE,ARCHIVE,uploadFile,downloadFile,filePacket} from './media.js?v=206b';
const sdk='https://www.gstatic.com/firebasejs/11.10.0/firebase-';
export async function connect([key,email,password,partner],notice){
 const peer=partner.trim();
 if(!key.trim()||!email.trim()||!password)throw Error('Enter your Web API key, email and password.');
 if(peer&&!/^[a-zA-Z0-9_-]{1,128}$/.test(peer))throw Error('Check your partner UID.');
 const [A,F,D]=await Promise.all(['app','auth','database'].map(name=>import(sdk+name+'.js')));
 const app=A.initializeApp({apiKey:key.trim(),projectId:'ourspace-a6007',databaseURL:'https://ourspace-a6007-default-rtdb.asia-southeast1.firebasedatabase.app'},crypto.randomUUID());
 const auth=F.initializeAuth(app,{persistence:F.inMemoryPersistence});
 let uid;
 try{uid=(await F.signInWithEmailAndPassword(auth,email.trim(),password)).user.uid}
 catch{await A.deleteApp(app);throw Error('Sign-in failed. Check your details, network and Web API key.')}
 const db=D.getDatabase(app),ref=p=>D.ref(db,p),done=async()=>{await F.signOut(auth);await A.deleteApp(app)};
 return build({D,ref,auth,uid,peer,notice,done,db});
}
export function linked({D,ref,auth,uid,peer,notice,done}){
 return build({D,ref,auth,uid,peer,notice,done});
}
function build({D,ref,auth,uid,peer,notice,done,db}){
 const off=[],request=worker(auth);
 let profile={},partnerProfile={},typingUntil=0,timeout,channelOff=[],scope='messages',renderRows,rows=[],limit=150,locked=false,attempts=0,retryAt=0;
 const watch=(path,handler,group=off)=>group.push(D.onValue(typeof path==='string'?ref(path):path,s=>handler(s.val()),()=>notice('Access denied. Check Firebase permissions.')));
 const location=tracker(auth,peer);
 const rtc=calls({D,ref,uid,peer,watch,notice,relay:check=>relay(auth,check)});
 const stamp=D.serverTimestamp, pinPath=()=>locked?'lockedPinnedMessages':'pinnedMessages',editPath=()=>locked?'lockedMessageEdits':'messageEdits';
 function subscribe(){
  channelOff.forEach(stop=>stop());channelOff=[];rows=[];
  const activeGroup=channelOff;let data={},pins={},deleted={};
  const draw=()=>{if(channelOff!==activeGroup)return;rows=Object.entries(data).filter(([id,m])=>!deleted[id]&&typeof m?.text==='string').map(([id,m])=>({...m,id,pin:!!pins[id]})).sort((a,b)=>a.timestamp-b.timestamp);renderRows(rows)};
  watch(D.query(ref(scope),D.orderByKey(),D.limitToLast(limit)),v=>{data=v||{};draw()},channelOff);
  watch(pinPath(),v=>{pins=v||{};draw()},channelOff);
  watch('messageTombstones/'+scope,v=>{deleted=v||{};draw()},channelOff);
 }
 const get=async path=>(await D.get(ref(path))).val();
 return {
  uid,peer,location,start:(video)=>{if(locked)throw Error('Calls in locked chat are not available on web yet.');return rtc.start(video)},
  profiles:()=>[profile,partnerProfile],
  edit:(nickname,motto)=>D.update(ref('coupleProfiles/'+uid),{nickname,motto,updatedAt:stamp()}),
  listen(render){renderRows=render;subscribe();
   watch('.info/connected',online=>notice(online?'':'Waiting for Firebase…'));
   watch('coupleProfiles/'+uid,v=>{profile=v||{}});
   if(peer){watch('coupleProfiles/'+peer,v=>{partnerProfile=v||{};document.getElementById('status').textContent=String(v?.nickname||'Partner').slice(0,40)});
   watch('typing/'+peer,v=>{clearTimeout(timeout);if(!locked&&v?.active&&Date.now()-Number(v.updatedAt)<6000){document.getElementById('status').textContent='Typing…';timeout=setTimeout(()=>document.getElementById('status').textContent=String(partnerProfile.nickname||'Partner').slice(0,40),6000)}})}
   rtc.listen();
  },
  get locked(){return locked},
  pinExists:async()=>!!await get('lockedChatPins/'+uid),
  async unlock(pin,confirm){
   if(Date.now()<retryAt)throw Error('Please wait before trying again.');
   const path='lockedChatPins/'+uid;
   let record=await get(path);
   if(!record){
    if(pin!==confirm)throw Error('PINs do not match.');
    const candidate=await createPin(pin);
    await D.runTransaction(ref(path),current=>current===null?candidate:undefined,{applyLocally:false});
    record=await get(path);
   }
   if(!await verifyPin(pin,record)){attempts++;if(attempts>=5){retryAt=Date.now()+60000;attempts=0}throw Error('Incorrect PIN.')}
   attempts=0;locked=true;scope='lockedMessages';subscribe();
  },
  lock(){locked=false;scope='messages';subscribe()},
  older(){limit=Math.min(1000,limit+150);subscribe()},
  async send(msg){
   const target=scope;let text=msg.text;
   if(msg.file){if(locked)throw Error('Locked media uploads are not enabled on web.');
    const packet=await uploadFile(request,msg.file);
    try{const p=JSON.parse(text);if(p.ourspace_reply_v===1)text=JSON.stringify({...p,text:packet});else text=packet}catch{text=packet}
   }
   await D.set(D.push(ref(target)),{text,sender:uid,timestamp:stamp()});
  },
  async download(m){if(locked)throw Error('Locked media downloads are not available on web.');const p=filePacket(m.text);if(!p)throw Error('Unsupported attachment.');return {blob:await downloadFile(request,p),name:p.name}},
  react:(id,value)=>D.set(ref(scope+'/'+id+'/reactions/'+uid),value),
  pin:(m,t)=>D.set(ref(pinPath()+'/'+m.id),m.pin?null:{messageId:m.id,preview:t.slice(0,100),pinnedAt:stamp(),pinnedBy:uid}),
  async editMessage(m,text){
   const target=scope,history=editPath(),current=await get(target+'/'+m.id);
   if(!current||current.sender!==uid||Date.now()-current.timestamp>=600000||current.text!==m.text)throw Error('Message changed or edit window has closed.');
   const revision=Number(current.editRevision||0)+1;
   const prefix=target+'/'+m.id;
   await D.update(ref(''),{[prefix+'/text']:text,[prefix+'/edited']:true,[prefix+'/editedAt']:stamp(),[prefix+'/editRevision']:revision,[history+'/'+m.id+'/v'+revision]:{text:current.text,versionAt:current.editedAt||current.timestamp,replacedAt:stamp()}});
  },
  async remove(m){
   if(m.sender!==uid)throw Error('Only your messages can be deleted.');
   const response=await request(ARCHIVE,'/message/delete',JSON.stringify({sourcePath:scope,messageId:m.id}),{'Content-Type':'application/json'});
   const result=await response.json();if(!result.ok||!result.deleted)throw Error('Deletion has not been confirmed.');
   if(!result.cleanupComplete)notice('Deleted. Storage cleanup is pending.');
  },
  async logout(){location.stop();clearTimeout(timeout);channelOff.forEach(stop=>stop());off.forEach(stop=>stop());rtc.stop();D.goOffline(db);await done()}
 };
}
