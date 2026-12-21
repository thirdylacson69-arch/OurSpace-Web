import {access} from './local.js?v=210';
import {challenge,request,waitForApproval,storedSession} from './integration/opaque-client.mjs?v=210';
import {database} from './integration/opaque-database.mjs?v=210';
import {qrCanvas} from './integration/qr-render.mjs?v=210';
import {linked} from './online.js?v=210';
import {filePacket} from './media.js?v=210';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const notice=t=>($('signin').hidden?$('notice'):$('loginError')).textContent=t;
const guard=fn=>async e=>{try{await fn(e)}catch(error){$('sheet').close();notice(error.message||'Action failed. Please retry.')}};
const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.onclick=guard(fn);return b};
let rows=[],cloud=null,reply=null,editing=null,onlyPins=false,urls=[],version=0;
const mine=()=>cloud?.uid||'local';
const theme=mode=>{document.documentElement.dataset.mode=mode;localStorage.setItem('ourspace-theme',mode)};
theme(localStorage.getItem('ourspace-theme')||'Light');
function panel(title,...items){
  $('title').textContent=title;$('body').replaceChildren(...items);
  if(!$('sheet').open)$('sheet').showModal();
  $('sheet').scrollTop=0;
}
const close=()=>$('sheet').close();
$('close').onclick=close;
function unpack(raw){
  const text=String(raw||'');
  try{const p=JSON.parse(text);if(p?.ourspace_reply_v===1&&typeof p.text==='string')return {text:p.text,quoted:String(p.replyToText||'')}}catch{}
  return {text};
}
function describe(m){
  const packet=filePacket(m.text);if(packet)return packet.name;
  const t=unpack(m.text).text;
  if(/^\[\[ourspace_sticker:v1:\d{2,3}\]\]$/.test(t))return 'Sticker';
  return t.split('\nWheel options: ')[0]||m.type||'Attachment';
}
function render(bottom=false){
  const peer=cloud?.profiles()?.[1];
  $('avatar').textContent=Array.from(String(peer?.nickname||'♡'))[0].toUpperCase();
  const feed=$('feed'),atEnd=feed.scrollHeight-feed.clientHeight-feed.scrollTop<50,top=feed.scrollTop;
  urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  const list=document.createDocumentFragment(),q=$('search').value.toLowerCase();
  for(const m of rows){
    if(onlyPins&&!m.pin||!describe(m).toLowerCase().includes(q))continue;
    const b=btn('',()=>actions(m),'bubble'+(m.sender===mine()?' mine':''));
    const {text,quoted}=unpack(m.text);
    if(quoted)b.append(el('small','↳ '+quoted.slice(0,130)));
    if(m.pin)b.append(el('small','Pinned'));
    const art=text.match(/^\[\[ourspace_sticker:v1:(\d{2,3})\]\]$/);
    if(art&&Number(art[1])<142){
      const img=el('img');img.src='art/'+String(+art[1]).padStart(2,'0')+'.webp';img.alt='Sticker';img.width=136;img.height=136;b.classList.add('art');b.append(img);
    }else{
      if(m.file&&/^image\/(jpeg|png|webp|gif)$/.test(m.file.type)){
        const img=el('img');img.src=URL.createObjectURL(m.file);urls.push(img.src);img.alt='';b.append(img);
      }
      b.append(el('span',describe(m)));
    }
    if(m.timestamp)b.append(el('small',new Date(m.timestamp).toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})));
    const reacts=Object.values(m.reactions||{}).filter(x=>typeof x==='string').slice(0,2).join('');
    if(reacts)b.append(el('span',reacts,'react'));
    list.append(b);
  }
  if(!list.childNodes.length){
    const box=el('div',null,'welcome'),img=el('img');img.src='art/00.webp';img.alt='';
    box.append(img,el('h1',q||onlyPins?'No matches':cloud?'Your conversation':'Your space for two'),el('p',q||onlyPins?'Try another search or turn off Pins.':cloud?'Send a message to get started.':'Local mode saves messages on this browser. Sign in to chat with your partner.'));
    if(!cloud&&!q&&!onlyPins)box.append(btn('Connect OurSpace',startLogin,'go'));
    list.append(box);
  }
  feed.replaceChildren(list);feed.scrollTop=bottom||atEnd?feed.scrollHeight:top;
}
async function local(bottom=false){
  const v=++version,data=await access('getAll');
  if(v===version&&!cloud){rows=data.sort((a,b)=>a.timestamp-b.timestamp);render(bottom)}
}
async function save(m){await access('put',m);await local()}
async function send(text,file){
  
  const msg={text,sender:mine(),timestamp:Date.now()};
  if(file)msg.file=file;
  if(reply)msg.text=JSON.stringify({ourspace_reply_v:1,text,replyToId:reply.id,replyToSender:reply.sender,replyToText:describe(reply).slice(0,130)});
  if(cloud)await cloud.send(msg);
  else {msg.id=crypto.randomUUID();await save(msg)}
  reset();$('search').value='';onlyPins=false; $('pins').textContent='Pins';render(true);
}
function reset(){reply=editing=null;$('quote').hidden=true;notice('')}
function compose(m,edit){
  close();reset();if(edit){editing=m;$('draft').value=unpack(m.text).text}else reply=m;
  $('quote').textContent='✕  '+(edit?'Edit':'Reply')+' · '+describe(m);$('quote').hidden=false;$('draft').focus();
}
$('quote').onclick=()=>{if(editing)$('draft').value='';reset()};
function actions(m){
  const items=[],call=m.text.startsWith('☎ OurSpace call'),wheel=m.text.startsWith('🎡 Spin the Wheel Result:'),file=m.file||m.type==='file'||filePacket(m.text);
  if(!file&&!call){
    const bar=el('div',null,'row');
    for(const emoji of ['❤️','😆','😮','😢','😡','🥰'])bar.append(btn(emoji,async()=>{
      close();const val=m.reactions?.[mine()]===emoji?null:emoji;
      if(cloud)await cloud.react(m.id,val);else await save({...m,reactions:{local:val}});
    }));
    items.push(bar);
    if(!wheel&&describe(m)!=='Sticker'){
      items.push(btn('Copy',()=>{close();return navigator.clipboard.writeText(unpack(m.text).text)}));
      if(m.sender===mine()&&Date.now()-m.timestamp<600000)items.push(btn('Edit',()=>compose(m,true)));
    }
    items.push(btn(m.pin?'Unpin':'Pin',()=>{close();return cloud?cloud.pin(m,describe(m)):save({...m,pin:!m.pin})}));
  }
  if(cloud&&filePacket(m.text))items.push(btn('Download',async()=>{const {blob,name}=await cloud.download(m);const a=el('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}));
  if(!call)items.push(btn('Reply',()=>compose(m,false)));
  if(m.file){
    const a=el('a','Download '+m.file.name);a.href=URL.createObjectURL(m.file);urls.push(a.href);a.download=m.file.name;items.push(a);
    if(/^(audio|video)\//.test(m.file.type)){const player=el(m.file.type.split('/')[0]);player.src=a.href;player.controls=true;items.push(player)}
  }
  if(call&&cloud)items.push(btn('Call back',()=>{close();return cloud.start(m.text.includes('Video call'))}));
  if(cloud&&m.sender===mine())items.push(btn('Delete',async()=>{close();await cloud.remove(m)}));
  if(!cloud)items.push(btn('Delete',async()=>{close();await access('delete',m.id);await local()}));
  panel('Message',...items);
}
$('composer').onsubmit=guard(async e=>{
  e.preventDefault();const d=$('draft'),t=d.value.trim();if(!t||d.disabled)return;
  d.disabled=true;
  try{
    if(editing){
      if(Date.now()-editing.timestamp>=600000)throw Error('The edit window has closed.');
      const message=unpack(editing.text);
      const encoded=message.quoted?JSON.stringify({...JSON.parse(editing.text),text:t}):t;
      if(cloud)await cloud.editMessage(editing,encoded);else await save({...editing,text:encoded});reset();
    }else await send(t);
    d.value='';
  }finally{d.disabled=false;d.focus()}
});
$('draft').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$('composer').requestSubmit()}};
$('search').oninput=()=>render();
$('pins').onclick=()=>{onlyPins=!onlyPins;$('pins').textContent=onlyPins?'All':'Pins';render()};
$('stickers').onclick=()=>{
  const grid=el('div',null,'grid');
  for(let i=0;i<142;i++){
    const n=String(i).padStart(2,'0'),img=el('img');img.loading='lazy';img.src='art/'+n+'.webp';img.alt='Sticker '+n;
    const b=btn('',()=>{close();return send('[[ourspace_sticker:v1:'+n+']]')});b.append(img);grid.append(b);
  }
  panel('Stickers',grid);
};
function pick(camera){
 const session=cloud,input=el('input');input.type='file';input.accept=camera?'image/*':'image/*,video/*';
 if(camera)input.setAttribute('capture','environment');
 input.onchange=guard(()=>{if(session===cloud&&!cloud?.locked&&input.files[0])return send(input.files[0].name,input.files[0])});
 input.click();
}
$('gallery').onclick=()=>pick(false);
$('camera').onclick=()=>pick(true);
$('mic').onclick=guard(async()=>{
 if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia)throw Error('Microphone requires HTTPS and a supported browser.');
 await record();
});
$('more').onclick=()=>{
  const input=el('input');input.type='file';input.onchange=guard(()=>{const f=input.files[0];if(f){close();return send(f.name,f)}});
  panel('Attachment',el('small',cloud?'Uploaded to your existing storage when selected.':'Stored in this browser only.'),input);
  if(!cloud&&window.MediaRecorder&&navigator.mediaDevices?.getUserMedia)$('body').append(btn('Record voice message',record));
};
$('spin').onclick=()=>{
  const input=el('textarea'),result=el('strong');input.rows=5;input.placeholder='One choice per line';input.maxLength=1000;
  const share=btn('Send result',()=>{close();return send(share.value)},'go');share.hidden=true;
  input.oninput=()=>{share.hidden=true;result.textContent=''};
  panel('Spin the Wheel',input,btn('Spin',()=>{
    const options=input.value.split('\n').map(x=>x.trim()).filter(Boolean);
    if(options.length<2){result.textContent='Add at least two choices.';return}
    const winner=options[Math.floor(Math.random()*options.length)];
    result.textContent='🎡 '+winner;share.value='🎡 Spin the Wheel Result: '+winner+'!\nWheel options: '+JSON.stringify({winner,options});share.hidden=false;
  }),result,share);
};
function switchMode(session){
  cloud=session;if(session)showChat();version++;rows=[];reset();$('draft').value=$('search').value='';onlyPins=false;$('pins').textContent='Pins';
  $('audio').hidden=$('video').hidden=!cloud;$('more').hidden=false;$('lockchat').hidden=!cloud;$('lockchat').textContent='Locked chat';
  $('status').textContent=cloud?'Firebase · latest 150':'On this device';render(true);
}
const endpoint='https://ourspace-vm.thirdylacson69.workers.dev';
let pending,restoring=true;
function cancelQR(){pending?.abort();pending=null}
$('sheet').addEventListener('close',()=>{if(!cloud&&!$('signin').hidden&&!pending)guard(login)()});
async function login(){
 if(restoring||cloud||$('signin').hidden)return;
 cancelQR();
 const ctl=pending=new AbortController(),pair=await challenge();
 if(ctl.signal.aborted)return;
 const frame=el('div',null,'qrFrame'),canvas=el('canvas'),box=$('qrbox');
 qrCanvas(pair.payload,canvas);
 frame.append(canvas,el('strong',pair.code));
 const old=box.lastElementChild;
 box.replaceChildren(frame);
 if(old?.classList.contains('qrFrame')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&frame.animate){
  old.setAttribute('aria-hidden','true');
  box.prepend(old);
  const opts={duration:330,easing:'cubic-bezier(.22,.8,.28,1)'};
  old.animate([{transform:'translateX(0)'},{transform:'translateX(-100%)'}],opts).onfinish=()=>old.remove();
  frame.animate([{transform:'translateX(100%)'},{transform:'translateX(0)'}],opts);
 }
 notice('');
 const renew=()=>{if(!ctl.signal.aborted)guard(login)()};
 const timer=setTimeout(renew,Math.max(0,pair.expires-Date.now()));
 ctl.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
 while(!ctl.signal.aborted){
  let session;
  try{
   session=await waitForApproval(endpoint,pair,ctl.signal);
  }catch(e){
   if(ctl.signal.aborted)return;
   if(Date.now()>=pair.expires){renew();return}
   notice('Connection interrupted. Retrying…');
   await new Promise(resolve=>setTimeout(resolve,5000));
   if(!ctl.signal.aborted)notice('');
   continue;
  }
  if(ctl.signal.aborted||$('signin').hidden||!canvas.isConnected)return;
  clearTimeout(timer);
  try{await enterLinked(session)}
  catch(e){if(!ctl.signal.aborted){notice('Unable to sign in. Retrying…');setTimeout(renew,5000)}}
  return;
 }
}
async function enterLinked({token,uid,peer}){
 if(!uid||!peer||uid===peer)throw Error('Account verification failed.');
 await storedSession('set',{token});
 let session,closed=false;
 async function finish(remote){
  if(closed)return;closed=true;
  try{if(!remote)await request(endpoint,token,'logout',{},AbortSignal.timeout(6000))}
  catch{notice('Signed out locally. Revoke the browser on your phone too.')}
  finally{const current=await storedSession('get');if(current?.token===token)await storedSession('clear')}
 }
 async function revoked(){
  if(closed||cloud!==session)return;
  const clearing=finish(true);
  switchMode(null);close();await session.logout();await clearing;await startLogin();notice('This device was signed out.');
 }
 const {D,ref}=database(endpoint,token,revoked);
 const auth={currentUser:{uid},async link(path,body,headers={}){
   if(closed)throw Error('Signed out.');
   const r=await fetch(endpoint+'/pair'+path,{method:'POST',body,headers:{'Content-Type':'application/json',...headers,Authorization:'Bearer '+token},redirect:'error',cache:'no-store'});
   if(r.status===401)await revoked();
   if(!r.ok)throw Error('Linked service unavailable ('+r.status+').');
   return r;
 }};
 session=linked({D,ref,auth,uid,peer,notice,done:()=>finish(false)});
 cancelQR();close();switchMode(session);
 session.listen(data=>{if(cloud===session){rows=data;render()}});
}
async function restore(){
 try{
  const saved=await storedSession('get');
  if(!saved||cloud)return;
  const account=await request(endpoint,saved.token,'status',{},AbortSignal.timeout(8000));
  if(account.active&&!cloud)await enterLinked({...account,token:saved.token});
 }catch(e){if(e.status===401)await storedSession('clear');else notice('Unable to restore session. Reconnect and refresh.')}
 finally{restoring=false}
}

function emailLogin(){
 const email=el('input'),password=el('input'),code=el('input'),msg=el('small');
 email.type='email';email.autocomplete='username';email.placeholder='Email';
 password.type='password';password.autocomplete='current-password';password.placeholder='Password';
 code.inputMode='numeric';code.autocomplete='one-time-code';code.placeholder='6-digit code';code.maxLength=6;code.pattern='[0-9]{6}';
 for(const field of [email,password,code]){field.required=true;field.setAttribute('aria-label',field.placeholder)}
 msg.setAttribute('role','status');
 const controller=new AbortController();
 $('sheet').addEventListener('close',()=>{controller.abort();password.value=code.value=''}, {once:true});
 let challengeId='',busy=false,available=false;
 async function checkService(){
   if(busy)return;
   busy=true;
   const again=btn('Try again',checkService);
   msg.textContent='Checking email sign-in…';
   panel('Sign in with email',msg,qr);
   try{
    const status=await api('ready',{});
    if(controller.signal.aborted||!$('sheet').open)return;
    if(status.ready!==true)throw Error('Email verification is not enabled yet.');
    available=true;start();
   }catch(e){
    if(controller.signal.aborted||!$('sheet').open)return;
    msg.textContent=e instanceof TypeError?'Check your connection and try again.':'Email verification is unavailable. No password was sent. Open OurSpace Web on a computer and scan its QR code from Settings → Devices → Add Device on your phone.';
    panel('Sign in with email',msg,qr,again);
   }finally{busy=false}
 }
 const submit=btn('Send verification code',go,'go');
 const qr=btn('Back to QR code',close);
 const retry=btn('Request another code',()=>{if(!busy)start()});
 function start(){
   challengeId='';code.value='';password.value='';msg.textContent='';
   submit.textContent='Send verification code';
   panel('Sign in with email',email,password,submit,msg,qr);
 }
 async function api(action,body){
  const res=await fetch(endpoint+'/pair/email/'+action,{method:'POST',redirect:'error',cache:'no-store',
    signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!res.ok)throw Error(res.status===429?'Too many attempts. Wait before trying again.':
   action==='ready'||res.status>=500?'Email sign-in is unavailable. Use the QR code.':
   action==='verify'?'Code incorrect or expired. Try again or request a new code.':'Check your email and password.');
  return res.json()
 }
 async function go(){
  if(busy||!available||controller.signal.aborted)return;
  msg.textContent='';
  if(!(challengeId?code.reportValidity():email.reportValidity()&&password.reportValidity()))return;
  busy=submit.disabled=retry.disabled=email.disabled=password.disabled=code.disabled=true;
  msg.textContent=challengeId?'Checking code…':'Checking email sign-in…';
  try{
   if(!challengeId){
    const ready=await api('ready',{});
    if(ready.ready!==true)throw Error('Use QR sign-in while email is unavailable.');
    msg.textContent='Sending verification code…';
    const result=await api('start',{email:email.value.trim(),password:password.value});
    if(controller.signal.aborted||!$('sheet').open)return;
    if(!result.challenge)throw Error('No code sent. Please try again.');
    password.value='';challengeId=result.challenge;
    submit.textContent='Verify and sign in';
    panel('Verify your email',el('p','Enter the six digits sent to '+email.value.trim()+'. The code expires in 5 minutes.'),code,submit,msg,retry,qr);
    msg.textContent='';
   }else{
    const session=await api('verify',{challenge:challengeId,code:code.value.trim()});
    if(!controller.signal.aborted&&$('sheet').open)await enterLinked(session);
   }
  }catch(e){if(!controller.signal.aborted)msg.textContent=e instanceof TypeError?'Check your connection and try again.':e.message}
  finally{
   code.value='';
   busy=submit.disabled=retry.disabled=email.disabled=password.disabled=code.disabled=false;
   if(challengeId&&code.isConnected)code.focus();
  }
 }
 for(const f of [email,password,code])f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go()}};
 checkService();
}
$('menu').onclick=()=>{
  const modes=el('div',null,'row');for(const t of ['Light','Dark','OLED'])modes.append(btn(t,()=>theme(t)));
  panel('OurSpace',el('strong','Appearance'),modes,cloud?btn('Profiles',profiles):btn('Local files',album),...(cloud?[btn('Load older messages',()=>{close();cloud.older()}),btn('Partner location',locationPanel)]:[]),cloud?btn('Sign out',async()=>{await cloud.logout();close();switchMode(null);await startLogin()}):btn('Connect OurSpace',()=>{close();return startLogin()}),el('small',cloud?'Sign out before leaving a shared device. Online messages are separate from local messages.':'Local messages and attachments are visible to anyone using this browser profile.'));
};
for(const id of ['audio','video'])$(id).onclick=guard(()=>cloud.start(id==='video'));
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?v=211',{updateViaCache:'none'}).catch(()=>notice('Offline installation unavailable.'));
const chat=document.querySelector('main');
function route(hash){history.replaceState(null,'','#'+hash)}
function showChat(){
 cancelQR();$('qrbox').replaceChildren();$('signin').hidden=true;chat.hidden=false;route('chat');
 $('toolsbar').hidden=true;$('tools').setAttribute('aria-expanded','false');counter()
}
async function startLogin(){
 syncIcon();chat.hidden=true;$('signin').hidden=false;route('login');$('loginError').textContent='';
 $('qrbox').replaceChildren(el('p','Preparing QR code…'));
 await login()
}
$('email').onclick=()=>{cancelQR();$('qrbox').replaceChildren();emailLogin()};

$('appearance').onclick=()=>{theme(document.documentElement.dataset.mode==='Light'?'Dark':'Light');syncIcon()};
function syncIcon(){$('appearance').textContent=document.documentElement.dataset.mode==='Light'?'☾':'☀'}
$('tools').onclick=()=>{$('toolsbar').hidden=!$('toolsbar').hidden;$('tools').setAttribute('aria-expanded',String(!$('toolsbar').hidden))};
$('avatar').onclick=()=>cloud?profiles():$('menu').click();
function dateKey(){return 'ourspace-date-'+mine()}
function today(){const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function counter(){
 const date=localStorage.getItem(dateKey());
 $('days').textContent=date?'♡ '+Math.round((Date.parse(today())-Date.parse(date))/86400000)+' days together':'♡ OurSpace';
 $('since').textContent=date?'Since '+new Date(date+'T12:00').toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'Set your anniversary'
}
$('together').onclick=()=>{
 const date=el('input');date.type='date';date.max=today();date.value=localStorage.getItem(dateKey())||'';
 panel('Days together',el('small','Saved on this browser for this account.'),date,btn('Save',()=>{if(!date.reportValidity())return;localStorage.setItem(dateKey(),date.value);counter();close()},'go'))
};
guard(async()=>{syncIcon();$('email').disabled=true;await restore();$('email').disabled=false;if(!cloud)await startLogin()})();
function profiles(){
  const [me,peer]=cloud.profiles();
  const name=el('input'),bio=el('textarea');
  name.placeholder='Nickname';name.maxLength=40;name.value=me.nickname||'';
  bio.placeholder='Bio';bio.value=me.motto||'';bio.maxLength=160;
  panel('Profiles',el('strong',peer.nickname||'Partner'),el('p',peer.motto||''),el('strong','Edit your profile'),name,bio,btn('Save profile',async()=>{
    if(!name.value.trim())throw Error('Nickname required.');
    await cloud.edit(name.value.trim(),bio.value.trim());close();notice('Profile saved.');
  },'go'));
}
function album(){
  const entries=rows.filter(m=>m.file).reverse();
  panel('Local files',el('small',entries.length+' attachments'),...entries.map(m=>btn(m.file.name,()=>actions(m))));
}
async function record(){
  const session=cloud;
  const prompt=el('small','Waiting for microphone access…');
  panel('Voice message',prompt);
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const release=()=>stream.getTracks().forEach(t=>t.stop());
  if(!prompt.isConnected||!$('sheet').open||cloud!==session||session?.locked){release();return}
  try{
    const recorder=new MediaRecorder(stream),parts=[];
    let keep=false;
    const stop=()=>{if(recorder.state!=='inactive')recorder.stop();release()};
    $('sheet').addEventListener('close',stop,{once:true});
    recorder.ondataavailable=e=>parts.push(e.data);
    recorder.onstop=guard(async()=>{
      clearTimeout(timer);release();
      if(!keep||cloud!==session||session?.locked||!parts.length)return;
      const type=recorder.mimeType,extension=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';
      await send('Voice message',new File(parts,'Voice.'+extension,{type}));
    });
    recorder.start();const timer=setTimeout(()=>{stop();close();notice('Recording discarded at 5 minutes.')},300000);
    prompt.textContent='Recording · close to discard · 5 min maximum';
    $('body').append(btn(session?'Stop and send file':'Stop and save here',()=>{keep=true;stop();close()},'go'));
  }catch(error){release();throw error}
}

$('lockchat').onclick=guard(async()=>{
 if(!cloud)return;
 if(cloud.locked){reset();$('draft').value='';cloud.lock();$('lockchat').textContent='Locked chat';$('more').hidden=false;return}
 const exists=await cloud.pinExists(),pin=el('input'),confirm=el('input');
 for(const field of [pin,confirm]){field.type='password';field.inputMode='numeric';field.maxLength=8}
 pin.placeholder='PIN';confirm.placeholder='Confirm PIN';
 panel(exists?'Unlock private chat':'Set your cloud PIN',pin,...(exists?[]:[confirm]),btn('Continue',async()=>{
  await cloud.unlock(pin.value,confirm.value);if(document.hidden){cloud.lock();throw Error('Unlock again when the app is visible.')}reset();$('draft').value='';$('lockchat').textContent='Lock & exit';$('more').hidden=true;close()
 },'go'));
});

document.addEventListener('visibilitychange',()=>{if(document.hidden&&cloud?.locked){reset();$('draft').value='';rows=[];cloud.lock();$('lockchat').textContent='Locked chat';$('more').hidden=false;render()}});

function locationPanel(){
 const session=cloud;if(!session)return;
 const key=el('input'),info=el('p');key.type='password';key.placeholder='Supabase publishable key';
 const setup=()=>{if(key.value.trim())session.location.setKey(key.value)};
 panel('Partner location',el('small','Location works only in the foreground. Sharing requires your permission and grants your selected partner access to your last location.'),key,info,
 btn('View partner location',async()=>{setup();const r=await session.location.read();if(!r){info.textContent='No shared location available.';return}
 info.textContent=[r.resolved_address||'Last shared position',r.latitude+', '+r.longitude,r.updated_at||''].join(' · ');
 const a=el('a','Open map (shares coordinates with map provider)');a.href='https://www.openstreetmap.org/?mlat='+encodeURIComponent(r.latitude)+'&mlon='+encodeURIComponent(r.longitude);a.target='_blank';a.rel='noopener noreferrer';$('body').append(a)}),
 btn('Start sharing my location',async()=>{setup();await session.location.start(t=>info.textContent=t);info.textContent='Waiting for GPS…'}),
 btn('Pause GPS',()=>{session.location.stop();info.textContent='Paused. Last shared location remains visible.'}),
 btn('Stop sharing and revoke access',async()=>{setup();await session.location.revoke();info.textContent='Location access revoked.'}));
}
