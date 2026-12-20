import {calls} from './rtc.js';
const sdk='https://www.gstatic.com/firebasejs/11.10.0/firebase-';
export async function connect([key,email,password,partner],notice){
  const peer=partner.trim();
  if(!key.trim()||!email.trim()||!password)throw Error('Enter your Web API key, email and password.');
  if(peer&&!/^[a-zA-Z0-9_-]{1,128}$/.test(peer))throw Error('Check your partner UID.');
  let modules;
  try{modules=await Promise.all(['app','auth','database'].map(name=>import(sdk+name+'.js')))}
  catch{throw Error('Cannot load Firebase. Check internet access.')}
  const [A,F,D]=modules;
  const app=A.initializeApp({apiKey:key.trim(),projectId:'ourspace-a6007',databaseURL:'https://ourspace-a6007-default-rtdb.asia-southeast1.firebasedatabase.app'},crypto.randomUUID());
  const auth=F.initializeAuth(app,{persistence:F.inMemoryPersistence});
  let uid;
  try{uid=(await F.signInWithEmailAndPassword(auth,email.trim(),password)).user.uid}
  catch{await A.deleteApp(app);throw Error('Sign-in failed. Check your details, network and Web API key.')}
  const db=D.getDatabase(app),ref=p=>D.ref(db,p),messages=ref('messages'),off=[];
  const watch=(path,handler)=>off.push(D.onValue(typeof path==='string'?ref(path):path,s=>handler(s.val()),()=>notice('Access denied. Check Firebase permissions.')));
  let data={},pins={},deleted={},profile={},partnerProfile={},typingUntil=0,timeout;
  const status=()=>{
    const label=document.getElementById('status');
    label.textContent=typingUntil>Date.now()?'Typing…':String(partnerProfile.nickname||'Firebase · latest 150').slice(0,40);
  };
  const rtc=calls({D,ref,uid,peer,watch,notice});
  const write=async promise=>{try{await promise}catch{throw Error('Firebase did not confirm the change. Check permissions.')}};
  return {
    uid,start:rtc.start,
    profiles:()=>[profile,partnerProfile],
    edit:(nickname,motto)=>write(D.update(ref('coupleProfiles/'+uid),{nickname,motto,updatedAt:D.serverTimestamp()})),
    listen(render){
      const draw=()=>render(Object.entries(data).filter(([id,m])=>!deleted[id]&&typeof m?.text==='string').map(([id,m])=>({id,sender:m.sender,text:m.text,type:m.type,timestamp:m.timestamp,reactions:m.reactions,pin:!!pins[id]})).sort((a,b)=>a.timestamp-b.timestamp));
      watch(D.query(messages,D.orderByKey(),D.limitToLast(150)),v=>{data=v||{};draw()});
      watch('pinnedMessages',v=>{pins=v||{};draw()});
      watch('messageTombstones/messages',v=>{deleted=v||{};draw()});
      watch('.info/connected',online=>notice(online?'':'Waiting for Firebase…'));
      watch('coupleProfiles/'+uid,v=>{profile=v||{}});
      if(peer){
        watch('coupleProfiles/'+peer,v=>{partnerProfile=v||{};status()});
        watch('typing/'+peer,v=>{
          clearTimeout(timeout);
          typingUntil=v?.active?Math.min(Date.now()+6000,Number(v.updatedAt)+6000):0;
          status();timeout=setTimeout(status,6100);
        });
      }
      rtc.listen();
    },
    send:msg=>write(D.set(D.push(messages),{text:msg.text,sender:uid,timestamp:D.serverTimestamp()})),
    react:(id,value)=>write(D.set(ref('messages/'+id+'/reactions/'+uid),value)),
    pin:(m,t)=>write(D.set(ref('pinnedMessages/'+m.id),m.pin?null:{messageId:m.id,preview:t.slice(0,100),pinnedAt:D.serverTimestamp(),pinnedBy:uid})),
    async logout(){clearTimeout(timeout);off.forEach(stop=>stop());rtc.stop();D.goOffline(db);await F.signOut(auth);await A.deleteApp(app)}
  };
}
