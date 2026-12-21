const callNodes=new Map(Array.from(document.querySelectorAll('#call,#call [id]'),el=>[el.id,el]));
const $=id=>callNodes.get(id)||document.getElementById(id);
const callPanel=$('call'),home=callPanel.parentNode;
const back=document.createElement('button'),mini=document.createElement('button');
back.type=mini.type='button';back.id='returnCall';mini.id='minCall';
back.textContent='Return to call';mini.textContent='Back to chat';back.hidden=mini.hidden=true;
document.body.append(back);callPanel.append(mini);
let popup=null;
function restore(){
 const child=popup;popup=null;
 back.hidden=mini.hidden=true;
 callPanel.classList.remove('parked');
 callPanel.close();
 if(callPanel.ownerDocument!==document)home.append(callPanel);
 if(child&&!child.closed)child.close();
}
function separate(privateChat){
 if(popup&&!popup.closed){popup.focus();return}
 let child;
 try{
  if(!privateChat||window.innerWidth>=850){
   child=window.open('','_blank','popup=yes,width='+Math.min(screen.availWidth,1338)+',height='+Math.min(screen.availHeight,713)+',resizable=yes');
  }
  if(child){
   const doc=child.document;
   doc.title='OurSpace · Call';
   for(const link of document.querySelectorAll('link[rel="stylesheet"],link[rel="icon"]')){
    const clone=link.cloneNode(true);clone.href=link.href;doc.head.append(clone);
   }
   doc.body.style.background='#15131d';
   callPanel.close();doc.body.append(callPanel);
   popup=child;mini.hidden=true;back.hidden=false;
   child.addEventListener('pagehide',()=>{if(popup===child){popup=null;$('end').click()}},{once:true});
   callPanel.showModal();child.focus();return;
  }
 }catch{popup=null;if(callPanel.ownerDocument!==document){callPanel.close();home.append(callPanel)}child?.close()}
 mini.hidden=false;if(!callPanel.open)callPanel.showModal();
}
mini.onclick=()=>{callPanel.close();callPanel.classList.add('parked');callPanel.show();back.hidden=false};
back.onclick=()=>{if(popup&&!popup.closed){popup.focus();return}callPanel.close();callPanel.classList.remove('parked');callPanel.showModal();back.hidden=true};
window.addEventListener('pagehide',()=>{if(popup)restore()});

function sessionId(){
  const t=Date.now().toString(16).padStart(12,'0');
  return t.slice(0,8)+'-'+t.slice(8)+'-7'+crypto.randomUUID().slice(15);
}
// Match CallHistory.bubbleKey on Android so both participants react to one record.
function callKey(id){
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id))return null;
 const hex=id.replaceAll('-',''),alphabet='-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
 const high=BigInt('0x'+hex.slice(0,16)),low=BigInt('0x'+hex.slice(16));
 let key='';
 for(const shift of [58,52,46,40,34,28,22,16,6,0])key+=alphabet[Number(high>>BigInt(shift)&63n)];
 for(let shift=54;shift>=0;shift-=6)key+=alphabet[Number(low>>BigInt(shift)&63n)];
 return key;
}
const two=n=>String(n).padStart(2,'0');
function callText(s,state,seconds){
 const elapsed=(seconds>=3600?Math.floor(seconds/3600)+' h ':'')+(seconds>=3600?two(Math.floor(seconds/60)%60):Math.floor(seconds/60))+' min '+two(seconds%60)+' sec';
 const outcome=state==='declined'?'Declined call':s.connected?'Completed · '+elapsed:s.answered?'Call not connected':'Missed call';
 const date=new Date(s.started);
 return '☎ OurSpace call · '+(s.video?'Video':'Voice')+' call\n'+outcome+'\nStarted '+date.toLocaleDateString('en-US',{month:'short',day:'numeric'})+', '+date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
}
function recap(video,seconds,react){
 const element=(name,text)=>{const n=document.createElement(name);if(text!=null)n.textContent=text;return n};
 const modal=element('dialog'),box=element('section'),wave=element('div'),done=element('button','Back to chat');
 modal.className='callRecap';modal.setAttribute('aria-label','Call summary');wave.className='soundWave';
 for(const side of [-1,1]){
  const group=element('span');
  for(const [i,h] of [3,6,12,9,19,32,16,25,10,7,14,5].entries()){
   const bar=element('i');bar.style.height=h*2+'px';bar.style.opacity=1-i*15/255;group.append(bar);
  }
  wave.append(group);if(side<0)wave.append(element('b','♥'));
 }
 box.append(element('small','OURSPACE'),wave,element('div',(video?'Video':'Voice')+' call ended'),
  element('time',[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(two).join(':')),element('span','Time together'));
 if(react){
  const card=element('section'),grid=element('div');
  card.append(element('b','How was the mood of your call?'),grid,element('small','Tap to react to this call in chat'));
  for(const [emoji,label] of [['🥰','Loved'],['😆','Amused'],['😮','Surprised'],['😢','Sad'],['😡','Angry'],['❤️','Love']]){
   const face=element('button',emoji);face.setAttribute('aria-label',label);
   face.onclick=()=>{modal.close();react(emoji)};grid.append(face);
  }
  box.append(card);
 }
 done.onclick=()=>modal.close();box.append(done);modal.append(box);document.body.append(modal);
 modal.onclose=()=>modal.remove();modal.showModal();modal.scrollTop=0;return modal;
}
export function calls({D,ref,uid,peer,watch,notice,relay,channel='calls'}){
  const path=ref(channel+'/current'),modal=$('call');
  let active=null,latest=null,queue=Promise.resolve(),disposed=false;
  let summary;
  function finish(s,state){
    if(!s||s.finished||disposed||!s.claimed)return;
    s.finished=true;
    const key=callKey(s.id),seconds=s.connected?Math.max(0,Math.floor((Date.now()-s.connected)/1000)):0;
    const root=(channel==='lockedCalls'?'lockedMessages':'messages')+'/'+key;
    const text=callText(s,state,seconds);
    // Only the originating device creates the chat entry. Never overwrite an existing row.
    if(s.outgoing&&key){
      D.runTransaction(ref(root),current=>{
        if(disposed||current!=null)return;
        return {sender:uid,text,timestamp:D.serverTimestamp()};
      }).catch(()=>{if(!disposed)notice('Call ended. Could not save the call record.')});
    }
    if(!s.connected||document.hidden||active)return;
    const mood=async emoji=>{
      try{
        const until=Date.now()+45000;
        for(let delay=400;!disposed&&Date.now()<until;delay=Math.min(4000,delay*2)){
          const row=(await D.get(ref(root))).val();
          if(disposed)return;
          if(row){
            if(row.deleted||row.sender!==(s.outgoing?uid:peer)||!row.text?.startsWith('☎ OurSpace call · '))break;
            await D.set(ref(root+'/reactions/'+uid),emoji);return;
          }
          await new Promise(resolve=>setTimeout(resolve,delay));
        }
      }catch{}
      if(!disposed)notice('Call mood could not be sent.');
    };
    summary=recap(s.video,seconds,key?mood:null);
  }
  function stop(){
    const s=active;active=null;
    clearTimeout(s?.timer);clearInterval(s?.beat);clearInterval(s?.stats);
    s?.pc?.close();
    for(const stream of [s?.stream,s?.screen])stream?.getTracks().forEach(t=>t.stop());
    $('remote').srcObject=$('self').srcObject=null;
    restore();
  }
  function patch(s,changes){
    return D.runTransaction(path,v=>{
      if(v?.sessionId!==s.id||!['accepted','ringing'].includes(v.state))return;
      return {...v,...changes,updatedAt:D.serverTimestamp()};
    },{applyLocally:false}).then(r=>{if(!r.committed)throw Error('Call unavailable')});
  }
  async function end(){
    const s=active;stop();
    if(!s?.claimed)return;
    const state=s.incoming?'declined':'ended';
    try{await patch(s,{state});finish(s,state)}
    catch{
      if(disposed)return;
      if(latest?.sessionId===s.id&&['declined','ended'].includes(latest.state))finish(s,latest.state);
      else if(s.connected)finish(s,state);
      else notice('Call closed locally.');
    }
  }
  function fail(s){if(s&&active===s){notice('Could not connect. Check permissions or network.');end()}}
  function open(id,incoming,video){
    summary?.close();
    const s=active={id,incoming,video,outgoing:!incoming,started:Date.now(),claimed:incoming,seen:new Set()};
    $('accept').hidden=!incoming;$('end').textContent=incoming?'Decline':'End';
    $('state').textContent=incoming?'Incoming '+(video?'video':'voice')+' call':'Preparing call…';
    $('mute').textContent='Mute';$('cam').textContent='Camera';$('share').textContent='Share';
    controls(false);if(incoming)modal.showModal();else separate(channel==='lockedCalls');
    s.timer=setTimeout(()=>{if(active===s)end()},60000);
    return s;
  }
  function controls(on){
    $('mute').hidden=!on;$('cam').hidden=!on||!active.video;
    $('share').hidden=!on||!active.video||!navigator.mediaDevices?.getDisplayMedia;
  }
  async function setup(s){
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:s.video?{width:{ideal:640},facingMode:'user'}:false});
    if(active!==s){stream.getTracks().forEach(t=>t.stop());return false}
    s.stream=stream;$('self').srcObject=stream;
    let servers=[{urls:'stun:stun.l.google.com:19302'}],relayed=false;
    try{const extra=await relay(false);servers.push(...extra);relayed=extra.length>0}catch{}
    if(active!==s)return false;
    const pc=s.pc=new RTCPeerConnection({iceServers:servers});
    let lastCheck=Date.now(),lastRelay=false;
    s.stats=setInterval(async()=>{
      if(active!==s||pc.connectionState!=='connected')return;
      try{
        const report=await pc.getStats();
        let pair;for(const item of report.values())if(item.type==='transport'&&item.selectedCandidatePairId)pair=report.get(item.selectedCandidatePairId);
        if(pair){lastRelay=[pair.localCandidateId,pair.remoteCandidateId].some(id=>report.get(id)?.candidateType==='relay');
          $('state').textContent=(lastRelay?'Relay':'Direct')+' · '+(pair.currentRoundTripTime!=null?Math.round(pair.currentRoundTripTime*1000)+' ms':'Connected');}
        if(relayed&&Date.now()-lastCheck>=60000){lastCheck=Date.now();try{await relay(true)}catch{if(lastRelay||!pair){notice('TURN monitoring unavailable. Call stopped to protect quota.');await end()}else{pc.setConfiguration({...pc.getConfiguration(),iceServers:[servers[0]]});relayed=false}}}
      }catch{}
    },5000);
    for(const track of stream.getTracks())pc.addTrack(track,stream);
    pc.ontrack=e=>{if(active===s)$('remote').srcObject=e.streams[0]};
    pc.onconnectionstatechange=()=>{
      if(active!==s)return;
      $('state').textContent=pc.connectionState;
      if(pc.connectionState==='connected'){s.connected??=Date.now();clearTimeout(s.timer);controls(true)}
      if(pc.connectionState==='failed')fail(s);
    };
    pc.onicecandidate=e=>{
      if(!e.candidate||active!==s)return;
      const key=D.push(ref(channel+'/current/candidates/'+uid)).key;
      D.runTransaction(path,v=>{
        if(v?.sessionId!==s.id||!['ringing','accepted'].includes(v.state))return;
        v.candidates??={};v.candidates[uid]??={};v.candidates[uid][key]=JSON.stringify(e.candidate);return v;
      },{applyLocally:false}).catch(()=>fail(s));
    };
    s.beat=setInterval(()=>{if(active===s&&s.claimed&&pc.connectionState==='connected')patch(s,{}).catch(()=>fail(s))},30000);
    return true;
  }
  async function start(video){
    if(!peer||peer===uid)throw Error('Sign in with your partner UID to enable calls.');
    if(active){back.click();return}if(disposed)return;
    const s=open(sessionId(),false,video);
    try{
      if(!await setup(s))return;
      const r=await D.runTransaction(path,v=>{
        if(active!==s||v&&!['declined','ended','missed','cancelled'].includes(v.state)&&Date.now()-(v.updatedAt||v.createdAt||0)<90000)return;
        return {sessionId:s.id,caller:uid,callee:peer,kind:video?'video':'voice',createdAt:D.serverTimestamp(),updatedAt:D.serverTimestamp(),state:'ringing'};
      },{applyLocally:false});
      if(!r.committed)throw Error('Busy');
      s.claimed=true;
      if(active!==s){await patch(s,{state:'ended'});return}
      $('state').textContent='Ringing…';
      await s.pc.setLocalDescription(await s.pc.createOffer());
      await patch(s,{offer:JSON.stringify(s.pc.localDescription)});
    }catch{fail(s)}
  }
  async function sync(s,v){
    if(active!==s||s.incoming||!s.pc)return;
    const pc=s.pc;
    if(!pc.remoteDescription&&v.answer&&v.caller===uid)await pc.setRemoteDescription(JSON.parse(v.answer));
    if(!pc.remoteDescription)return;
    for(const [key,value] of Object.entries(v.candidates?.[peer]||{})){
      if(s.seen.has(key))continue;s.seen.add(key);
      const c=JSON.parse(value);
      if(c.candidate)await pc.addIceCandidate(c);
    }
  }
  function enqueue(s,v){queue=queue.then(()=>sync(s,v)).catch(()=>fail(s))}
  function listen(){
    if(!peer||peer===uid)return;
    watch(channel+'/current',v=>{
      latest=v;
      if(active?.id&&active.id===v?.sessionId){
        if(Number.isFinite(v.createdAt))active.started=v.createdAt;
        if(v.answer)active.answered=true;
        if(active.claimed&&['declined','ended','missed','cancelled'].includes(v.state)){
          const s=active;stop();finish(s,v.state);return;
        }
      }
      if(active?.claimed&&(active.id!==v?.sessionId||!['ringing','accepted'].includes(v?.state)||(active.incoming&&!active.answering&&v.state==='accepted')))stop();
      if(!active&&v?.state==='ringing'&&v.caller===peer&&v.callee===uid&&v.offer&&Date.now()-v.createdAt<60000)open(v.sessionId,true,v.kind==='video');
      if(active&&active.id===v?.sessionId)enqueue(active,v);
    });
  }
  $('accept').onclick=async()=>{
    const s=active;if(!s?.incoming||s.answering)return;
    s.answering=true;$('accept').hidden=true;separate(channel==='lockedCalls');
    try{
      if(!await setup(s))return;
      await s.pc.setRemoteDescription(JSON.parse(latest.offer));
      await s.pc.setLocalDescription(await s.pc.createAnswer());
      const result=await D.runTransaction(path,v=>{
        if(s!==active||v?.sessionId!==s.id||v.state!=='ringing')return;
        return {...v,state:'accepted',answer:JSON.stringify(s.pc.localDescription),updatedAt:D.serverTimestamp()};
      },{applyLocally:false});
      if(!result.committed){if(active===s)stop();return}
      if(active!==s)return;
      s.incoming=false;$('end').textContent='End';$('state').textContent='Connecting…';enqueue(s,latest);
    }catch{fail(s)}
  };
  $('end').onclick=end;modal.oncancel=e=>{e.preventDefault();end()};
  $('mute').onclick=()=>{const t=active.stream.getAudioTracks()[0];t.enabled=!t.enabled;$('mute').textContent=t.enabled?'Mute':'Unmute'};
  $('cam').onclick=()=>{const t=active.stream.getVideoTracks()[0];t.enabled=!t.enabled;$('cam').textContent=t.enabled?'Camera':'Cam off'};
  $('share').onclick=async()=>{
    const s=active;
    try{
      if(s.screen){s.screen.getTracks().forEach(t=>t.stop());await s.restore();return}
      const stream=await modal.ownerDocument.defaultView.navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
      if(s!==active){stream.getTracks().forEach(t=>t.stop());return}
      s.screen=stream;const sender=s.pc.getSenders().find(x=>x.track?.kind==='video');
      const track=stream.getVideoTracks()[0];
      s.restore=async()=>{if(active!==s)return;s.screen=null;$('share').textContent='Share';await sender.replaceTrack(s.stream.getVideoTracks()[0])};
      track.onended=()=>s.restore().catch(()=>fail(s));await sender.replaceTrack(track);$('share').textContent='Stop sharing';
    }catch{s.screen?.getTracks().forEach(t=>t.stop());s.screen=null;$('state').textContent='Screen unavailable'}
  };
  return {listen,start,stop(){disposed=true;summary?.close();stop()}};
}


