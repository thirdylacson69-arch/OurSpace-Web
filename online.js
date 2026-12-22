import {tracker} from './location.js?v=213';
import {calls} from './rtc.js?v=249';
import {privateSession} from './private.js?v=214';
import {prepareMessage} from './send.js?v=218';
import {worker,BASE,ARCHIVE,uploadFile,downloadFile,filePacket} from './media.js?v=214';
export function linked({D,ref,auth,uid,peer,notice,done}){
 return build({D,ref,auth,uid,peer,notice,done});
}
function build({D,ref,auth,uid,peer,notice,done,db}){
 const off=[],request=worker(auth);
 let profile={},partnerProfile={},typingUntil=0,timeout,channelOff=[],scope='messages',renderRows,rows=[],limit=150,locked=false;
 const watch=(path,handler,group=off)=>group.push(D.onValue(typeof path==='string'?ref(path):path,s=>handler(s.val()),()=>notice('Access denied. Check Firebase permissions.')));
 const location=tracker(auth,peer);
 let rtc,callOff=[],serial=0,onProfile,style={},wallpaper={},presence={};
 const browserSession=crypto.randomUUID();
 function connectPresence(){
  const root=ref('couplePresence/'+uid);
  let timer,closed=false;
  function pulse(){
   clearTimeout(timer);
   if(closed)return;
   const visible=!document.hidden;
   const values={[browserSession]:visible?{updatedAt:stamp()}:null,'lastSeen/updatedAt':stamp()};
   D.update(root,values).catch(()=>{if(!closed&&visible)console.warn('OurSpace presence sync failed')});
   if(visible)timer=setTimeout(pulse,25000);
  }
  document.addEventListener('visibilitychange',pulse);
  pulse();
  off.push(()=>{
   closed=true;clearTimeout(timer);document.removeEventListener('visibilitychange',pulse);
   D.update(root,{[browserSession]:null,'lastSeen/updatedAt':stamp()}).catch(()=>{});
  });
 }
 const vault=privateSession(auth,D,()=>D.expired?.());
 function channels(){
  serial++;
  callOff.forEach(stop=>stop());callOff=[];rtc?.stop();
  clearTimeout(timeout);typingUntil=0;
  const channel=locked?'lockedCalls':'calls';
  rtc=calls({D,ref,uid,peer,channel,watch:(p,h)=>watch(p,h,callOff),notice,turn:async(id,bytes)=>{
    const result=await auth.link(channel==='lockedCalls'?'/private/call-fallback':'/call-fallback',JSON.stringify({id,...(bytes>=0?{usage:bytes}:{})}),{},AbortSignal.timeout(14000));
    return result.json();
  },alertPhone:(id,action)=>auth.link(locked?'/private/call-alert':'/call-alert',JSON.stringify({id,action}),{},AbortSignal.timeout(12000))});
  rtc.listen();
  watch((locked?'lockedTyping/':'typing/')+peer,v=>{
   clearTimeout(timeout);onProfile();
   if(v?.active&&Date.now()-Number(v.updatedAt)<6000){
    document.getElementById('presence').hidden=false;document.getElementById('presence').textContent='Typing…';
    timeout=setTimeout(onProfile,6000);
   }
  },callOff);
  subscribe();
 }
 const stamp=D.serverTimestamp, pinPath=()=>locked?'lockedPinnedMessages':'pinnedMessages',editPath=()=>locked?'lockedMessageEdits':'messageEdits';
 let loadEarlier=async()=>false,isMessageDeleted=()=>false;
 function subscribe(){
  channelOff.forEach(stop=>stop());channelOff=[];rows=[];
  const activeGroup=channelOff,start=serial;
  let data={},pins={},deleted={},more=false,pending=false,ready=false;
  const live=()=>channelOff===activeGroup&&start===serial;
   isMessageDeleted=id=>live()&&(!!deleted[id]||data[id]?.deleted===true);
  const draw=()=>{if(channelOff!==activeGroup)return;rows=Object.entries(data).filter(([id,m])=>!deleted[id]&&!m?.deleted&&(typeof m?.text==='string'||m?.mediaId||m?.audioId||m?.media)).map(([id,m])=>({...m,text:typeof m.text==='string'?m.text:'',id,pin:!!pins[id]})).sort((a,b)=>a.timestamp-b.timestamp);renderRows(rows)};
  watch(D.query(ref(scope),D.orderByKey(),D.limitToLast(limit)),v=>{
   if(!live())return;
   const latest=v||{},ids=Object.keys(latest).sort();
   if(!ready||ids.length<limit)more=ids.length===limit;
   ready=true;
   for(const key of Object.keys(data))if(ids.length<limit||key>=ids[0])delete data[key];
   data={...data,...latest};draw();
  },channelOff);
  loadEarlier=async()=>{
   if(pending||!more||!live())return false;
   const before=Object.keys(data).sort()[0];
   if(!before)return false;
   pending=true;
   try{
    const result=await D.get({...ref(scope),before,limit:limit+1});
    if(!live())return false;
    const page=result.val()||{},ids=Object.keys(page).filter(key=>key<before);
    more=ids.length>=limit;
    if(!ids.length)return false;
    for(const id of ids)data[id]=page[id];
    draw();return true;
   }catch{
    if(live())notice('Could not load older messages. Scroll up to retry.');
    return false;
   }finally{pending=false}
  };
  watch(pinPath(),v=>{pins=v||{};draw()},channelOff);
  watch('messageTombstones/'+scope,v=>{deleted=v||{};draw()},channelOff);
 }
 const get=async path=>(await D.get(ref(path))).val();
 return {
  uid,peer,location,start:video=>rtc.start(video),get serial(){return serial},appearance:()=>({style,wallpaper,presence}),
  skin:n=>D.set(ref('senderBubbleStyles/'+uid),n),
  background:image=>D.set(ref('coupleChatBackground/current'),{mode:image?'custom':'default',image,updatedBy:uid,updatedAt:stamp(),revision:crypto.randomUUID()}),
  profiles:()=>[profile,partnerProfile],
  edit:(nickname,motto,photos={})=>D.update(ref('coupleProfiles/'+uid),{nickname,motto,...photos,updatedAt:stamp()}),
  listen(render,profileChanged=()=>{},expired){
   renderRows=render;onProfile=profileChanged;D.expired=expired;
   watch('.info/connected',online=>notice(online?'':'Waiting for connection…'));
   watch('coupleProfiles/'+uid,v=>{profile=v||{};onProfile()});
   watch('coupleProfiles/'+peer,v=>{partnerProfile=v||{};onProfile()});
   watch('couplePresence/'+peer,v=>{presence=v||{};onProfile()});
   for(const id of [peer,uid])watch('senderBubbleStyles/'+id,v=>{style[id]=Number(v)||0;onProfile()});
   watch('coupleChatBackground/current',v=>{wallpaper=v||{};onProfile()});
   channels();connectPresence();
  },
  seen(ids){
   const changes={};
   for(const id of ids)changes[scope+'/'+id+'/seen']=true;
   return D.update(ref(''),changes);
  },
  typing(active){
   if(active&&Date.now()<typingUntil||!active&&!typingUntil)return;
   typingUntil=active?Date.now()+3000:0;
   D.set(ref((locked?'lockedTyping/':'typing/')+uid),active?{active:true,updatedAt:stamp()}:null).catch(()=>{typingUntil=0});
  },
  get locked(){return locked},
  async storyCatalog(){
   const profile=[uid,peer].sort().join('/');
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('OurSpace/story/v1/'+profile));
   const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
   const id=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20,32)].join('-');
   return JSON.parse(await (await this.memory(id+'.bin',2048)).text());
  },
  memory(id,bytes){
   if(!/^[a-f0-9-]{36}\.bin$/.test(id)||bytes<1||bytes>600000)throw Error('Invalid story file');
   const owner=[uid,peer].sort().at(-1);
   if(!owner)throw Error('Story unavailable');
   return downloadFile(request,{ourspace_file_v:1,fileId:'ourspace_files/'+owner+'/'+id,name:'memory.bin',bytes});
  },
  pinExists:vault.info,
  async unlock(pin,confirm){const start=serial;await vault.open(pin,confirm);if(start!==serial){vault.close();throw Error("Session changed.")}locked=true;scope='lockedMessages';limit=150;channels()},
  lock(){vault.close();locked=false;scope='messages';limit=150;channels()},
  older(){return loadEarlier()},
   isMessageDeleted(id){return isMessageDeleted(id)},
  async asset(m,index,preview){
   if(locked)return vault.asset(m,index,preview);
   const r=await auth.link('/media/asset',JSON.stringify({id:m.id,index,preview}));
   return r.blob();
  },
  async send(msg){
   const target=scope,original=serial;
   const check=()=>{if(original!==serial)throw Error('Chat changed. Nothing was sent.')};
   const data=await prepareMessage({msg,locked,auth,request,vault,check,notice});
   check();
   const skin=style[uid];
   if(skin>=1&&skin<=13&&!data.type)data.bubbleStyle=skin;
   await D.set(D.push(ref(target)),{...data,sender:uid,timestamp:stamp()});
  },
  async download(m){
   const p=filePacket(m.text);if(!p)throw Error('Unsupported attachment.');
   const blob=p.fileId.startsWith('enc1-')?await vault.asset(m,0,false,true):await downloadFile(request,p);
   if(blob.size!==p.bytes)throw Error('Incomplete download.');
   return {blob,name:p.name};
  },
  react:(id,value)=>D.set(ref(scope+'/'+id+'/reactions/'+uid),value),
  pin:(m,t)=>D.set(ref(pinPath()+'/'+m.id),m.pin?null:{messageId:m.id,preview:t.slice(0,100),pinnedAt:stamp(),pinnedBy:uid}),
  history:m=>get(editPath()+'/'+m.id),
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
  async logout(){serial++;callOff.forEach(stop=>stop());vault.close();location.stop();clearTimeout(timeout);channelOff.forEach(stop=>stop());off.forEach(stop=>stop());rtc.stop();D.goOffline(db);await done()}
 };
}
