const $=id=>document.getElementById(id);
function sessionId(){
  const t=Date.now().toString(16).padStart(12,'0');
  return t.slice(0,8)+'-'+t.slice(8)+'-7'+crypto.randomUUID().slice(15);
}
export function calls({D,ref,uid,peer,watch,notice,relay,channel='calls'}){
  const path=ref(channel+'/current'),modal=$('call');
  let active=null,latest=null,queue=Promise.resolve(),disposed=false;
  function stop(){
    const s=active;active=null;
    clearTimeout(s?.timer);clearInterval(s?.beat);clearInterval(s?.stats);
    s?.pc?.close();
    for(const stream of [s?.stream,s?.screen])stream?.getTracks().forEach(t=>t.stop());
    $('remote').srcObject=$('self').srcObject=null;
    modal.close();
  }
  function patch(s,changes){
    return D.runTransaction(path,v=>{
      if(v?.sessionId!==s.id||!['accepted','ringing'].includes(v.state))return;
      return {...v,...changes,updatedAt:D.serverTimestamp()};
    },{applyLocally:false}).then(r=>{if(!r.committed)throw Error('Call unavailable')});
  }
  async function end(){
    const s=active;stop();
    if(s&&s.claimed)try{await patch(s,{state:s.incoming?'declined':'ended'})}catch{notice('Call closed locally.')}
  }
  function fail(s){if(s&&active===s){notice('Could not connect. Check permissions or network.');end()}}
  function open(id,incoming,video){
    const s=active={id,incoming,video,claimed:incoming,seen:new Set()};
    $('accept').hidden=!incoming;$('end').textContent=incoming?'Decline':'End';
    $('state').textContent=incoming?'Incoming '+(video?'video':'voice')+' call':'Preparing call…';
    $('mute').textContent='Mute';$('cam').textContent='Camera';$('share').textContent='Share';
    controls(false);modal.showModal();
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
      if(pc.connectionState==='connected'){clearTimeout(s.timer);controls(true)}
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
    if(active||disposed)return;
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
      if(active?.claimed&&(active.id!==v?.sessionId||!['ringing','accepted'].includes(v?.state)||(active.incoming&&!active.answering&&v.state==='accepted')))stop();
      if(!active&&v?.state==='ringing'&&v.caller===peer&&v.callee===uid&&v.offer&&Date.now()-v.createdAt<60000)open(v.sessionId,true,v.kind==='video');
      if(active&&active.id===v?.sessionId)enqueue(active,v);
    });
  }
  $('accept').onclick=async()=>{
    const s=active;if(!s?.incoming||s.answering)return;
    s.answering=true;$('accept').hidden=true;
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
      const stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
      if(s!==active){stream.getTracks().forEach(t=>t.stop());return}
      s.screen=stream;const sender=s.pc.getSenders().find(x=>x.track?.kind==='video');
      const track=stream.getVideoTracks()[0];
      s.restore=async()=>{if(active!==s)return;s.screen=null;$('share').textContent='Share';await sender.replaceTrack(s.stream.getVideoTracks()[0])};
      track.onended=()=>s.restore().catch(()=>fail(s));await sender.replaceTrack(track);$('share').textContent='Stop sharing';
    }catch{s.screen?.getTracks().forEach(t=>t.stop());s.screen=null;$('state').textContent='Screen unavailable'}
  };
  return {listen,start,stop(){disposed=true;stop()}};
}

