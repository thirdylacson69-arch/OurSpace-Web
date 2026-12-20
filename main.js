import {access} from './local.js';
import {connect} from './online.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const notice=t=>$('notice').textContent=t;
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
  const t=unpack(m.text).text;
  if(/^\[\[ourspace_sticker:v1:\d{2,3}\]\]$/.test(t))return 'Sticker';
  return t.split('\nWheel options: ')[0]||m.type||'Attachment';
}
function render(bottom=false){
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
    if(!cloud&&!q&&!onlyPins)box.append(btn('Connect OurSpace',login,'go'));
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
  if(cloud&&file)throw Error('Attachments stay on this device.');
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
  const items=[],call=m.text.startsWith('☎ OurSpace call'),wheel=m.text.startsWith('🎡 Spin the Wheel Result:'),file=m.file||m.type==='file';
  if(!file&&!call){
    const bar=el('div',null,'row');
    for(const emoji of ['❤️','😆','😮','😢','😡','🥰'])bar.append(btn(emoji,async()=>{
      close();const val=m.reactions?.[mine()]===emoji?null:emoji;
      if(cloud)await cloud.react(m.id,val);else await save({...m,reactions:{local:val}});
    }));
    items.push(bar);
    if(!wheel&&describe(m)!=='Sticker'){
      items.push(btn('Copy',()=>{close();return navigator.clipboard.writeText(unpack(m.text).text)}));
      if(!cloud&&Date.now()-m.timestamp<600000)items.push(btn('Edit',()=>compose(m,true)));
    }
    items.push(btn(m.pin?'Unpin':'Pin',()=>{close();return cloud?cloud.pin(m,describe(m)):save({...m,pin:!m.pin})}));
  }
  if(!call)items.push(btn('Reply',()=>compose(m,false)));
  if(m.file){
    const a=el('a','Download '+m.file.name);a.href=URL.createObjectURL(m.file);urls.push(a.href);a.download=m.file.name;items.push(a);
    if(/^(audio|video)\//.test(m.file.type)){const player=el(m.file.type.split('/')[0]);player.src=a.href;player.controls=true;items.push(player)}
  }
  if(call&&cloud)items.push(btn('Call back',()=>{close();return cloud.start(m.text.includes('Video call'))}));
  if(!cloud)items.push(btn('Delete',async()=>{close();await access('delete',m.id);await local()}));
  panel('Message',...items);
}
$('composer').onsubmit=guard(async e=>{
  e.preventDefault();const d=$('draft'),t=d.value.trim();if(!t||d.disabled)return;
  d.disabled=true;
  try{
    if(editing){
      if(cloud||Date.now()-editing.timestamp>=600000)throw Error('The edit window has closed.');
      const message=unpack(editing.text);
      await save({...editing,text:message.quoted?JSON.stringify({...JSON.parse(editing.text),text:t}):t});reset();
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
$('more').onclick=()=>{
  const input=el('input');input.type='file';input.onchange=guard(()=>{const f=input.files[0];if(f){close();return send(f.name,f)}});
  panel('Local attachment',el('small','Stored in this browser only.'),input);
  if(window.MediaRecorder&&navigator.mediaDevices?.getUserMedia)$('body').append(btn('Record voice message',record));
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
  cloud=session;version++;rows=[];reset();$('draft').value=$('search').value='';onlyPins=false;$('pins').textContent='Pins';
  $('audio').hidden=$('video').hidden=!cloud;$('more').hidden=!!cloud;
  $('status').textContent=cloud?'Firebase · latest 150':'On this device';render(true);
}
function login(){
  const fields=['Firebase Web API key','Email','Password','Partner UID (optional for calls)'].map((name,i)=>{
    const input=el('input');input.placeholder=name;input.type=['password','email','password','text'][i];input.autocomplete=['off','username','current-password','off'][i];return input;
  });
  const submit=btn('Sign in',async()=>{
    submit.disabled=true;submit.textContent='Connecting…';
    try{
      const session=await connect(fields.map(x=>x.value),notice);
      close();switchMode(session);
      session.listen(data=>{if(cloud===session){rows=data;render()}});
    }finally{submit.disabled=false;submit.textContent='Sign in'}
  },'go');
  panel('OurSpace online',el('p','Sign-in and chat use Google Firebase. Calls connect to your partner and use Google STUN. Local files, drafts and study data stay here. Signing in clears the current draft.'),...fields,submit);
}
$('menu').onclick=()=>{
  const modes=el('div',null,'row');for(const t of ['Light','Dark','OLED'])modes.append(btn(t,()=>theme(t)));
  panel('OurSpace',el('strong','Appearance'),modes,cloud?btn('Profiles',profiles):btn('Local files',album),cloud?btn('Sign out',async()=>{await cloud.logout();close();switchMode(null);await local(true)}):btn('Connect OurSpace',login),el('small',cloud?'Signed in for this tab. Online messages are separate from local messages.':'Local messages and attachments are visible to anyone using this browser profile.'));
};
for(const id of ['audio','video'])$(id).onclick=guard(()=>cloud.start(id==='video'));
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notice('Offline installation unavailable.'));
guard(()=>local(true))();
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
  const prompt=el('small','Waiting for microphone access…');
  panel('Voice message',prompt);
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const release=()=>stream.getTracks().forEach(t=>t.stop());
  if(!prompt.isConnected||!$('sheet').open||cloud){release();return}
  try{
    const recorder=new MediaRecorder(stream),parts=[];
    let keep=false;
    const stop=()=>{if(recorder.state!=='inactive')recorder.stop();release()};
    $('sheet').addEventListener('close',stop,{once:true});
    recorder.ondataavailable=e=>parts.push(e.data);
    recorder.onstop=guard(async()=>{
      clearTimeout(timer);release();
      if(!keep||cloud||!parts.length)return;
      const type=recorder.mimeType,extension=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';
      await send('Voice message',new File(parts,'Voice.'+extension,{type}));
    });
    recorder.start();const timer=setTimeout(()=>{stop();close();notice('Recording discarded at 5 minutes.')},300000);
    prompt.textContent='Recording · close to discard · 5 min maximum';
    $('body').append(btn('Stop and save here',()=>{keep=true;stop();close()},'go'));
  }catch(error){release();throw error}
}
