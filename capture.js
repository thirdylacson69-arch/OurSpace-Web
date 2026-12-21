const release=s=>s?.getTracks().forEach(t=>t.stop());
const format=list=>list.find(t=>MediaRecorder.isTypeSupported(t));
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const failure=e=>e.name==='NotAllowedError'?'Allow access in browser site settings.':e.name==='NotFoundError'?'Device not found.':e.name==='NotReadableError'?'Device is in use by another app.':e.message||'Capture unavailable.';

// Browsers that only record WebM need a native-compatible voice container.
async function voiceFile(blob){
 if(!blob.type.includes('webm'))return new File([blob],blob.type.includes('ogg')?'Voice.ogg':'Voice.m4a',{type:blob.type});
 const ctx=new OfflineAudioContext(1,1,16000);
 const pcm=await ctx.decodeAudioData(await blob.arrayBuffer()),samples=pcm.getChannelData(0);
 const data=new DataView(new ArrayBuffer(44+samples.length*2));
 function str(i,s){for(const c of s)data.setUint8(i++,c.charCodeAt(0))}
 str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data');
 for(const [k,v] of [[4,data.byteLength-8],[16,16],[24,16000],[28,32000],[40,data.byteLength-44]])data.setUint32(k,v,true);
 for(const [k,v] of [[20,1],[22,1],[32,2],[34,16]])data.setUint16(k,v,true);
 samples.forEach((x,i)=>data.setInt16(44+2*i,Math.max(-1,Math.min(1,x))*32767,true));
 return new File([data],'Voice.wav',{type:'audio/wav'});
}
export function captures({$,el,btn,panel,notice,send,review,pick,current}){
 let cancel=()=>{};
 function stop(){cancel();cancel=()=>{}}
 function active(){
  const session=current(),serial=session?.serial;
  return ()=>session===current()&&serial===session?.serial;
 }
 async function voice(){
  stop();
  const same=active(),bar=$('recordBar'),canvas=$('levels'),pen=canvas.getContext('2d');
  let stream,rec,ctx,timer,done=false,elapsed=0,start=0,paused=false,parts=[];
  function end(){
   done=true;clearInterval(timer);
   if(rec&&rec.state!=='inactive')rec.stop();
   release(stream);ctx?.close().catch(()=>{});bar.hidden=true;$('composer').hidden=false;
  }
  cancel=end;
  try{
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Microphone recording unavailable.');
   notice('Opening microphone…');
   stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
   if(done||!same()){release(stream);return}
   const mimeType=format(['audio/mp4','audio/ogg;codecs=opus','audio/webm;codecs=opus','audio/webm']);
   rec=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),audioBitsPerSecond:32000});
   const max=rec.mimeType.includes('webm')?60:300;
   ctx=new AudioContext();const analyser=ctx.createAnalyser();analyser.fftSize=256;
   ctx.createMediaStreamSource(stream).connect(analyser);
   const buf=new Uint8Array(256);
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   rec.onerror=()=>{if(!done){end();notice('Recording failed. Please retry.')}};
   rec.onstop=()=>{if(!done){end();notice('Microphone disconnected.')}};
   const duration=()=>elapsed+(paused?0:performance.now()-start);
   const pause=$('pauseVoice');
   function label(){pause.setAttribute('aria-label',paused?'Resume recording':'Pause recording');pause.classList.toggle('paused',paused)}
   pause.onclick=()=>{
    if(done)return;
    if(paused){rec.resume();start=performance.now()}else{elapsed=duration();rec.pause()}
    paused=!paused;label();
   };
   $('discardVoice').onclick=()=>{end();notice('')};
   $('sendVoice').onclick=async()=>{
    if(done)return;
    const seconds=duration()/1000;
    if(seconds<.4){notice('Record a little longer.');return}
    const ready=new Promise(resolve=>rec.addEventListener('stop',resolve,{once:true}));
    end();notice('Preparing voice message…');
    try{
     await ready;
     const file=await voiceFile(new Blob(parts,{type:rec.mimeType}));
     if(!file.size||file.size>2000000)throw Error('Voice limit is 2 MB.');
     if(same()){file.seconds=seconds;await send('Voice message',file)}
    }catch(e){if(same())notice(failure(e))}
   };
   rec.start();start=performance.now();label();notice('');$('composer').hidden=true;bar.hidden=false;
   pen.clearRect(0,0,320,36);$('elapsed').textContent='0:00';
   timer=setInterval(()=>{
    if(paused)return;
    const seconds=Math.floor(duration()/1000);$('elapsed').textContent=clock(seconds);
    if(seconds>=max){pause.click();pause.disabled=true;notice('Recording limit reached. Send or discard.');return}
    analyser.getByteTimeDomainData(buf);const height=Math.min(34,3+Math.max(...buf.map(n=>Math.abs(n-128)))*.8);
    pen.drawImage(canvas,-5,0);pen.clearRect(315,0,5,36);pen.fillStyle='#593044';pen.fillRect(316,18-height/2,3,height);
   },75);pause.disabled=false;
  }catch(e){if(!done){end();notice(failure(e))}}
 }
 async function camera(){
  stop();
  const same=active(),view=el('video'),hint=el('small'),controls=el('div',null,'row lens'),sheet=$('sheet');
  let stream,rec,done=false,round=0,timer,facing='environment';
  view.autoplay=true;view.muted=true;view.playsInline=true;view.className='cameraView';
  function end(){
   if(done)return;done=true;clearInterval(timer);sheet.removeEventListener('close',onClose);
   if(rec&&rec.state!=='inactive')rec.stop();
   release(stream);view.srcObject=null;
  }
  function onClose(){if(!sheet.open||!view.isConnected)end()}
  cancel=()=>{if(valid())sheet.close();end()};
  function valid(){return !done&&same()&&view.isConnected&&sheet.open}
  function finish(file){
   if(!valid())return;
   end();review([file]);
  }
  const photo=btn('Take photo',async()=>{
   const c=el('canvas');c.width=view.videoWidth;c.height=view.videoHeight;
   if(!c.width||!c.height){hint.textContent='Wait for camera preview.';return}
   c.getContext('2d').drawImage(view,0,0);
   c.toBlob(blob=>{if(blob)finish(new File([blob],'Camera.jpg',{type:'image/jpeg'}));else hint.textContent='Try again.'},'image/jpeg',.9);
  },'go');
  const flip=btn('Flip',()=>{facing=facing==='environment'?'user':'environment';return start()});
  const movie=btn('Video',async()=>{
   if(rec?.state==='recording'){rec.stop();return}
   movie.disabled=true;photo.disabled=flip.disabled=true;
   try{
    const mic=await navigator.mediaDevices.getUserMedia({audio:true});
    if(!valid()){release(mic);return}
    stream.addTrack(mic.getAudioTracks()[0]);
    const mimeType=format(['video/mp4','video/webm;codecs=vp8,opus','video/webm']);
    rec=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:1700000});
    const parts=[];let bytes=0;
    rec.ondataavailable=e=>{parts.push(e.data);bytes+=e.data.size;if(bytes>18000000&&rec.state==='recording')rec.stop()};
    rec.onstop=()=>{
     if(!valid())return;
     clearInterval(timer);
     if(!bytes||bytes>20971520){hint.textContent='Try a shorter video.';start();return}
     const ext=rec.mimeType.includes('mp4')?'mp4':'webm';
     finish(new File(parts,'Camera.'+ext,{type:'video/'+ext}));
    };
    rec.start(500);movie.textContent='Stop';movie.disabled=false;let seconds=0;
    timer=setInterval(()=>{hint.textContent='Recording '+clock(++seconds);if(seconds>=60&&rec.state==='recording')rec.stop()},1000);
   }catch(e){hint.textContent=failure(e);stream?.getAudioTracks().forEach(t=>{stream.removeTrack(t);t.stop()});movie.disabled=photo.disabled=flip.disabled=false}
  });
  const fallback=btn('Use device camera or file',()=>{end();sheet.close();pick(true)});
  async function start(){
   const id=++round;release(stream);controls.replaceChildren();movie.textContent='Video';
   hint.textContent='Opening camera…';
   try{
    if(!navigator.mediaDevices?.getUserMedia)throw Error('Use your device camera below.');
    const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1280}}});
    if(!valid()||id!==round){release(input);return}
    stream=input;view.srcObject=input;await view.play();
    if(!valid()||id!==round)return;
    hint.textContent='Review before sending';movie.disabled=photo.disabled=flip.disabled=false;
    controls.append(flip,photo);if(window.MediaRecorder)controls.append(movie);
   }catch(e){release(stream);hint.textContent=failure(e);controls.replaceChildren(btn('Retry',start))}
  }
  panel('Camera',view,hint,controls,fallback);sheet.addEventListener('close',onClose);await start();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',stop);
 return {camera,voice,stop};
}
