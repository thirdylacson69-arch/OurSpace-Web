import {tracker} from './location.js?v=213';
import {relay} from './relay.js?v=206b';
import {calls} from './rtc.js?v=206b';
import {verifyPin,createPin} from './pin.js?v=206b';
import {worker,BASE,ARCHIVE,uploadFile,downloadFile,filePacket} from './media.js?v=206b';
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
  const draw=()=>{if(channelOff!==activeGroup)return;rows=Object.entries(data).filter(([id,m])=>!deleted[id]&&!m?.deleted&&(typeof m?.text==='string'||m?.mediaId||m?.audioId||m?.media)).map(([id,m])=>({...m,text:typeof m.text==='string'?m.text:'',id,pin:!!pins[id]})).sort((a,b)=>a.timestamp-b.timestamp);renderRows(rows)};
  watch(D.query(ref(scope),D.orderByKey(),D.limitToLast(limit)),v=>{data=v||{};draw()},channelOff);
  watch(pinPath(),v=>{pins=v||{};draw()},channelOff);
  watch('messageTombstones/'+scope,v=>{deleted=v||{};draw()},channelOff);
 }
 const get=async path=>(await D.get(ref(path))).val();
 return {
  uid,peer,location,start:(video)=>{if(locked)throw Error('Calls in locked chat are not available on web yet.');return rtc.start(video)},
  profiles:()=>[profile,partnerProfile],
  edit:(nickname,motto,photos={})=>D.update(ref('coupleProfiles/'+uid),{nickname,motto,...photos,updatedAt:stamp()}),
  listen(render,onProfile){renderRows=render;subscribe();
   watch('.info/connected',online=>notice(online?'':'Waiting for Firebase…'));
   watch('coupleProfiles/'+uid,v=>{profile=v||{};onProfile()});
   if(peer){watch('coupleProfiles/'+peer,v=>{partnerProfile=v||{};onProfile();document.getElementById('status').textContent=String(v?.nickname||'Partner').slice(0,40)});
   watch('typing/'+peer,v=>{clearTimeout(timeout);if(!locked&&v?.active&&Date.now()-Number(v.updatedAt)<6000){document.getElementById('status').textContent='Typing…';timeout=setTimeout(()=>document.getElementById('status').textContent=String(partnerProfile.nickname||'Partner').slice(0,40),6000)}})}
   rtc.listen();
  },
  seen(ids){
   const changes={};
   for(const id of ids)changes[scope+'/'+id+'/seen']=true;
   return D.update(ref(''),changes);
  },
  typing(active){
   if(locked||active&&Date.now()<typingUntil||!active&&!typingUntil)return;
   typingUntil=active?Date.now()+3000:0;
   D.set(ref('typing/'+uid),active?{active:true,updatedAt:stamp()}:null).catch(()=>{typingUntil=0});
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
  async asset(id,index,preview){
   if(locked)throw Error('Exit locked chat first.');
   const r=await auth.link('/media/asset',JSON.stringify({id,index,preview}));
   return r.blob();
  },
  async send(msg){
   const target=scope;let text=msg.text;
   if(msg.file){if(locked)throw Error('Locked media uploads are not enabled on web.');
    const f=msg.file,voice=/^audio\/(mp4|ogg|mpeg|aac|wav)/.test(f.type)&&f.size<=2000000;
    const image=/^image\/(jpeg|png|webp|gif|avif)$/.test(f.type),video=/^video\/(mp4|webm|quicktime)$/.test(f.type);
    if(voice||image&&f.size<=10485760||video&&f.size<=20971520){
     const form=new FormData();
     const ext=f.type.includes('ogg')?'ogg':f.type.includes('mpeg')?'mp3':f.type.includes('wav')?'wav':f.type.includes('aac')?'aac':'m4a';
     form.append('file',f,voice?'Voice.'+ext:f.name);
     const r=await auth.link('/media/publish'+(voice?'?voice=1':''),form);
     const asset=await r.json();
     if(!asset.publicId||!asset.format||target!==scope)throw Error('Media was not sent.');
     const item=voice?{type:'voice',audioId:asset.publicId,audioFormat:asset.format,duration:asset.duration||0}
      :{type:image?'image':'video',mediaId:asset.publicId,mediaFormat:asset.format,width:asset.width||0,height:asset.height||0,...(video?{duration:asset.duration||0}:{})};
     const label=voice?'▶ Voice message':image?'📷 Photo':'▶ Video';
     try{const v=JSON.parse(text);text=v.ourspace_reply_v===1?JSON.stringify({...v,text:label}):label}catch{text=label}
     return D.set(D.push(ref(target)),{...item,text,sender:uid,timestamp:stamp()});
    }
    const packet=await uploadFile(request,msg.file);
    try{const p=JSON.parse(text);if(p.ourspace_reply_v===1)text=JSON.stringify({...p,text:packet});else text=packet}catch{text=packet}
   }
   if(target!==scope)throw Error('Chat changed before sending.');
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

