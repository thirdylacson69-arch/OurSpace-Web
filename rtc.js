import {tone,stopTone} from './studio-media.js?v=277';
function directFirst(pc,request,restart,show,halt){
 let timer,meter,busy=false,enabled=false,ended=false,attempt=0,failures=0,checking=false;
 const connected=()=>pc.connectionState==='connected'||['connected','completed'].includes(pc.iceConnectionState);
 async function count(){
  if(checking||ended)return;
  checking=true;
  try{
   const stats=await pc.getStats();let bytes=0;
   for(const row of stats.values())if(row.type==='transport')bytes+=(row.bytesReceived||0)+(row.bytesSent||0);
   const r=await request(bytes);
   if(!ended&&r.blocked){halt('Relay usage limit reached.');return}
   if(!r.checked)throw Error('Usage unavailable');
   failures=0;
  }catch{if(!ended&&++failures>=3)halt('Relay usage check unavailable.')}
  finally{checking=false}
 }
 async function activate(){
  timer=null;
  if(ended||connected()||busy||enabled)return;
  busy=true;attempt++;
  try{
   show('Trying relay…');
   const r=await request(-1);
   if(ended||connected())return;
   if(r.blocked){show('Relay limit reached');return}
   if(!r.iceServers?.length)throw Error('No TURN servers');
   const config=pc.getConfiguration();
   pc.setConfiguration({...config,iceServers:[...config.iceServers,...r.iceServers]});
   enabled=true;
   meter=setInterval(count,30000);
   show('Connecting · Relay ready');
   restart();
  }catch(e){
   if(!ended&&!connected()){show('Relay unavailable · Retrying direct');if(attempt<2)timer=setTimeout(activate,6000)}
  }finally{busy=false}
 }
 return {arm(){if(!timer&&!ended&&!enabled&&!busy&&!connected()&&attempt<2)timer=setTimeout(activate,6000)},
 stop(){ended=true;clearTimeout(timer);clearInterval(meter)},ready(){return enabled}};
}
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
   doc.title='Hamstah · Call';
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
 box.append(element('small','Hamstah'),wave,element('div',(video?'Video':'Voice')+' call ended'),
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
export function calls({D,ref,uid,peer,watch,notice,turn,alertPhone,channel='calls'}){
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
    const s=active;active=null;if(s)stopTone();
    clearTimeout(s?.timer);clearTimeout(s?.poll);clearTimeout(s?.retry);clearInterval(s?.beat);clearInterval(s?.stats);
    s?.fallback?.stop();s?.pc?.close();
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
    try{await patch(s,{state});if(s.outgoing)alertPhone(s.id,"stop").catch(()=>{});finish(s,state)}
    catch{
      if(disposed)return;
      if(latest?.sessionId===s.id&&['declined','ended'].includes(latest.state))finish(s,latest.state);
      else if(s.connected)finish(s,state);
      else if(!s.failed)notice('Call closed locally.');
    }
  }
  function fail(s,e){
    if(!s||active!==s)return;
    const reason=({NotAllowedError:'Allow microphone'+(s.video?' and camera':'')+' in browser site settings.',NotFoundError:'Requested microphone or camera was not found.',NotReadableError:'Camera or microphone is busy.'})[e?.name];
    const message=reason||(e?.message==='Busy'?'Another call is still active. End it or wait 90 seconds.':e?.status===403?'Call access denied. Check Firebase call rules.':s.stage);
    console.warn('Call stopped',s.stage,e?.name,e?.status);
    s.failed=true;notice(message);end();
  }
  function signal(s,data){
    s.out.push([D.push(ref(channel+'/current/candidates/'+uid)).key,JSON.stringify(data)]);
    if(!s.published||s.flushing)return;
    flush(s);
  }
  async function flush(s){
    if(s.flushing)return;
    s.flushing=true;
    try{
      while(active===s&&s.out.length){
        const batch=s.batch=s.out.splice(0);
        const r=await D.runTransaction(path,v=>{
          if(active!==s||v?.sessionId!==s.id||!['ringing','accepted'].includes(v.state))return;
          v.candidates??={};v.candidates[uid]??={};
          Object.assign(v.candidates[uid],Object.fromEntries(batch));return v;
        },{applyLocally:false});
        if(!r.committed)return;
        s.retries=0;
      }
    }catch(e){
      if(active===s&&++s.retries<=2){s.out.unshift(...s.batch);s.retry=setTimeout(()=>flush(s),800)}
      else if(active===s)notice('Some connection details could not sync.');
    }finally{s.flushing=false}
  }
  async function publish(s){
    const pc=s.pc;
    if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
      const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve()};
      const check=()=>{if(pc.iceGatheringState==='complete')done()};
      const timer=setTimeout(done,900);pc.addEventListener('icegatheringstatechange',check);check();
    });
    return active===s;
  }
  function ready(s){
    s.published=true;s.stage='Call connection timed out. Check both networks.';
    flush(s);
    const poll=async()=>{
      if(active!==s||s.pc.connectionState==='connected')return;
      try{
        const v=(await D.get(path)).val();
        if(active===s&&v?.sessionId===s.id&&['ringing','accepted'].includes(v.state))enqueue(s,v);
      }catch{}
      if(active===s)s.poll=setTimeout(poll,1600);
    };
    s.poll=setTimeout(poll,1000);
  }
  function open(id,incoming,video){
    summary?.close();
    const s=active={id,incoming,video,outgoing:!incoming,started:Date.now(),claimed:incoming,seen:new Set(),out:[],retries:0,stage:'Could not open microphone or camera.'};
    $('accept').hidden=!incoming;$('end').textContent=incoming?'Decline':'End';
    $('state').textContent=incoming?'Incoming '+(video?'video':'voice')+' call':'Preparing call…';
    $('mute').textContent='Mute';$('cam').textContent='Camera';$('share').textContent='Share';
    controls(false);modal.showModal();if(incoming)tone("incoming");
    s.timer=setTimeout(()=>{if(active===s){notice(s.answered?"Answered, but no direct connection. Try the same Wi-Fi.":"Call timed out before connecting.");end()}},60000);
    return s;
  }
  function controls(on){
    $('mute').hidden=!on;$('cam').hidden=!on||!active.video;
    $('share').hidden=!on||!active.video||!navigator.mediaDevices?.getDisplayMedia;
  }
  async function setup(s){
    const pendingMedia=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:s.video?{width:{ideal:640},facingMode:'user'}:false});
    if(s.outgoing)separate(channel==='lockedCalls');
    const stream=await pendingMedia;
    if(active!==s){stream.getTracks().forEach(t=>t.stop());return false}
    s.stream=stream;

    s.stage='Call setup failed. Check browser WebRTC support.';$('self').srcObject=stream;
    const pc=s.pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]});
    s.fallback=directFirst(pc,n=>turn(s.id,n),()=>{
      if(active!==s)return;
      if(s.outgoing)enqueue(s,{sessionId:s.id,candidates:{[peer]:{fallback:'{"repair":"request"}'}}});
      else signal(s,{repair:'request'});
    },label=>{if(active===s)$('state').textContent=label},reason=>{s.stage=reason;fail(s)});
    let lastRelay=false;
    s.stats=setInterval(async()=>{
      if(active!==s||pc.connectionState!=='connected')return;
      try{
        const report=await pc.getStats();
        let pair;for(const item of report.values())if(item.type==='transport'&&item.selectedCandidatePairId)pair=report.get(item.selectedCandidatePairId);
        if(pair){lastRelay=[pair.localCandidateId,pair.remoteCandidateId].some(id=>report.get(id)?.candidateType==='relay');
          $('state').textContent=(lastRelay?'Relay':'Direct')+' · '+(pair.currentRoundTripTime!=null?Math.round(pair.currentRoundTripTime*1000)+' ms':'Connected');}
      }catch{}
    },5000);
    for(const track of stream.getTracks())pc.addTrack(track,stream);
    pc.ontrack=e=>{if(active===s)$('remote').srcObject=e.streams[0]};
    pc.onconnectionstatechange=()=>{
      if(active!==s)return;
      $('state').textContent=pc.connectionState;
      if(pc.connectionState==='connected'){s.connected??=Date.now();clearTimeout(s.timer);controls(true)}
      if(['disconnected','failed'].includes(pc.connectionState)&&pc.remoteDescription)s.fallback.arm();
      if(pc.connectionState==='failed'){
        if(!s.fallback.ready()&&!s.restarted){clearTimeout(s.timer);s.timer=setTimeout(()=>fail(s),40000);s.restarted=true;return}
        if(!s.restarted&&pc.remoteDescription){
          s.restarted=true;clearTimeout(s.timer);s.timer=setTimeout(()=>fail(s),25000);
          $('state').textContent='Retrying direct call…';
          if(s.outgoing)enqueue(s,{sessionId:s.id,candidates:{[peer]:{retry:'{"repair":"request"}'}}});
          else signal(s,{repair:'request'});
        }else fail(s);
      }
    };
    pc.onicecandidate=e=>{
      if(!e.candidate||active!==s)return;
      signal(s,e.candidate.toJSON());
    };
    s.stage='Could not reach the call database. Check your connection.';
    s.beat=setInterval(()=>{if(active===s&&s.claimed&&pc.connectionState==='connected')patch(s,{}).catch(()=>console.warn('Call heartbeat missed'))},30000);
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
      if(!await publish(s))return;
      await patch(s,{offer:JSON.stringify(s.pc.localDescription)});
      if(active!==s)return;
      ready(s);
      if(active===s&&!s.answered)tone('ringback');
      alertPhone(s.id,'ring').catch(()=>{if(active===s&&!s.answered)$('state').textContent='Open Hamstah on the receiving phone. Push unavailable.'});
    }catch(e){fail(s,e)}
  }
  async function sync(s,v){
    if(active!==s||s.incoming||!s.pc||v?.sessionId!==s.id)return;
    const pc=s.pc;
    if(!pc.remoteDescription&&v.answer&&v.caller===uid){
      s.answered=true;stopTone();await pc.setRemoteDescription(JSON.parse(v.answer));s.fallback.arm();
      clearTimeout(s.timer);s.timer=setTimeout(()=>{if(active===s&&pc.connectionState!=='connected')fail(s)},45000);
    }
    if(!pc.remoteDescription)return;
    for(const [key,value] of Object.entries(v.candidates?.[peer]||{})){
      if(s.seen.has(key))continue;s.seen.add(key);
      const c=JSON.parse(value);
      if(c.repair==='request'&&s.outgoing&&pc.signalingState==='stable'){
        await pc.setLocalDescription(await pc.createOffer({iceRestart:true}));
        signal(s,{repair:'offer',seq:s.seq=(s.seq||0)+1,sdp:pc.localDescription.sdp});
      }else if(c.repair==='answer'&&c.seq===s.seq&&pc.signalingState==='have-local-offer'){
        await pc.setRemoteDescription({type:'answer',sdp:c.sdp});
      }else if(c.repair==='offer'&&!s.outgoing){
        await pc.setRemoteDescription({type:'offer',sdp:c.sdp});
        await pc.setLocalDescription(await pc.createAnswer());
        signal(s,{repair:'answer',seq:c.seq,sdp:pc.localDescription.sdp});
      }else if(c.candidate)try{await pc.addIceCandidate(c)}catch{console.warn('Skipped stale ICE candidate')}
    }
  }
  function enqueue(s,v){queue=queue.then(()=>sync(s,v)).catch(()=>fail(s))}
  function listen(){
    if(!peer||peer===uid)return;
    watch(channel+'/current',v=>{
      latest=v;
      if(active?.id&&active.id===v?.sessionId){
        if(Number.isFinite(v.createdAt))active.started=v.createdAt;
        if(v.answer||v.state==="accepted"){active.answered=true;stopTone()}
        if(active.claimed&&['declined','ended','missed','cancelled'].includes(v.state)){
          const s=active;stop();finish(s,v.state);return;
        }
      }
      if(active?.claimed&&active.outgoing&&active.id!==v?.sessionId&&(!v||v.createdAt<active.started))return;
      if(active?.claimed&&(active.id!==v?.sessionId||!['ringing','accepted'].includes(v?.state)||(active.incoming&&!active.answering&&v.state==='accepted')))stop();
      if(!active&&v?.state==='ringing'&&v.caller===peer&&v.callee===uid&&v.offer&&Date.now()-v.createdAt<60000)open(v.sessionId,true,v.kind==='video');
      if(active&&active.id===v?.sessionId)enqueue(active,v);
    });
  }
  $('accept').onclick=async()=>{
    const s=active;if(!s?.incoming||s.answering)return;
    s.answering=true;stopTone();$('accept').hidden=true;separate(channel==='lockedCalls');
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
      s.incoming=false;ready(s);s.fallback.arm();$('end').textContent='End';$('state').textContent='Connecting…';enqueue(s,latest);
    }catch(e){fail(s,e)}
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
