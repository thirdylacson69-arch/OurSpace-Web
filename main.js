import {memories} from './memories.js?v=219';
import {captures} from './capture.js?v=218';
import {manilaDay,elapsed} from './clock.js?v=217';
import {workspace} from './workspace.js?v=218';
import {pictures,portrait,previews} from './photos.js?v=218';
import {access} from './local.js?v=210';
import {challenge,request,waitForApproval,storedSession} from './integration/opaque-client.mjs?v=217';
import {database} from './integration/opaque-database.mjs?v=214';
import {qrCanvas} from './integration/qr-render.mjs?v=210';
import {linked} from './online.js?v=219';
import {filePacket} from './media.js?v=214';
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
  $('title').textContent=title;
  if(items.some(n=>n?.matches?.('.grid.collection')))$('title').append(items.shift());
  $('body').replaceChildren(...items);
  if(!$('sheet').open)$('sheet').showModal();
  $('sheet').scrollTop=0;
}
const close=()=>$('sheet').close();
$('close').onclick=close;
$('sheet').addEventListener('click',e=>{
 if(e.target!==$('sheet')||!$('body').querySelector('.grid.collection'))return;
 const r=$('sheet').getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
});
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
const gallery=previews(()=>cloud,openMedia);
const layout=workspace({$,portrait,pictures,describe,gallery,session:()=>cloud,handlers:{
 regular(){if(cloud?.locked)exitPrivate();else{$('search').value='';syncComposer();onlyPins=false;render(true)}},
 account:profiles,contact:profiles,custom:customize,mediaBtn:showGallery,locate:locationPanel,
 historyBtn(){cloud?.older()}
}});
let viewerURL='',viewSequence=0;
function clearViewer(){
 viewSequence++;
 if(viewerURL)URL.revokeObjectURL(viewerURL);
 viewerURL='';
 for(const player of $('body').querySelectorAll('video,audio'))player.pause();
}
$('sheet').addEventListener('close',clearViewer);
let wallKey,activityTimer;
function activity(presence){
 const sessions=Object.entries(presence||{}).filter(([key])=>key!=='lastSeen').map(([,p])=>Number(p?.updatedAt)||0);
 const latest=Math.max(0,...sessions),last=Math.max(latest,Number(presence?.lastSeen?.updatedAt)||0);
 const active=latest>0&&Math.abs(Date.now()-latest)<60000;
 const minutes=Math.max(1,Math.floor((Date.now()-last)/60000));
 const ago=minutes<60?minutes+' min':minutes<1440?Math.floor(minutes/60)+' hr':Math.floor(minutes/1440)+' d';
 return {active,label:active?'Active now':last?'Last seen '+ago+' ago':'Activity unavailable'};
}
function updateActivity(){
 clearTimeout(activityTimer);
 const {active,label}=activity(cloud?.appearance().presence);
 $('avatar').classList.toggle('online',active);$('lastActive').classList.toggle('isActive',active);
 $('avatar').title='Play or pause Tibok · Earl Agustin';
 $('listFace').classList.toggle('online',active);
 $('presence').hidden=true;$('presence').textContent=$('lastActive').textContent=cloud?label:'';
 if(cloud)activityTimer=setTimeout(updateActivity,15000);
}

function refreshProfile(){
 const {wallpaper}=cloud?.appearance()||{};
 const image=wallpaper?.mode==='custom'?wallpaper.image:'';
 if(image!==wallKey){wallKey=image;portrait($('wall'),{cover:image},true)}
 updateActivity();

 const peer=cloud?.profiles()[1]||{};
 portrait($('avatar'),peer);layout.profile(cloud?.profiles()[0]||{},peer);
 $('status').textContent=cloud?peer.nickname||'Your partner':'On this device';
}
function profileCard(p){
 const box=el('section',null,'profileCard'),cover=el('div',null,'cover'),photo=el('div',null,'avatar');
 portrait(cover,p,true);portrait(photo,p);
 box.append(cover,photo,el('strong',p.nickname||'OurSpace'),el('p',p.motto||''));
 return box;
}
async function encodePhoto(file,cover){
 if(file.size>12000000)throw Error('Choose a photo under 12 MB.');
 const bitmap=await createImageBitmap(file);
 try{
  const canvas=el('canvas'),ctx=canvas.getContext('2d');
  canvas.width=cover?720:300;canvas.height=300;
  if(cover==='wall'){
   const ratio=Math.min(1,1080/Math.max(bitmap.width,bitmap.height));
   canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  }
  const scale=Math.max(canvas.width/bitmap.width,canvas.height/bitmap.height);
  ctx.fillStyle='#fff7f9';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,(canvas.width-bitmap.width*scale)/2,(canvas.height-bitmap.height*scale)/2,bitmap.width*scale,bitmap.height*scale);
  for(const q of [.87,.73,.55,.38,.24]){
   const data=canvas.toDataURL('image/jpeg',q).split(',')[1];
   if(data.length<=(cover==='wall'?160000:60000))return data;
  }
  throw Error('Choose a smaller picture.');
 }finally{bitmap.close()}
}
function showGallery(initial){
 const list=el('div',null,'collection'),tabs=el('div',null,'filters'),info=el('small');
 function select(kind,tab){
  for(const node of tabs.children)node.setAttribute('aria-pressed',String(node===tab));
  list.replaceChildren();
  for(const m of [...rows].reverse()){
   const parts=pictures(m);
   if(parts.length&&kind!=='file'&&(!kind||parts.some(part=>part.type===kind)))list.append(gallery.tiles(m,kind));
   else if(filePacket(m.text)&&(!kind||kind==='file'))list.append(btn('↓ '+describe(m),()=>actions(m)));
  }
  info.textContent=list.childElementCount?'Loaded messages · newest first':'No matching attachments in loaded messages.';
 }
 for(const [label,kind] of [['All',''],['Photos','image'],['Videos','video'],['Voice','voice'],['Files','file']]){
  const tab=btn(label,()=>select(kind,tab));tabs.append(tab);
 }
 panel(cloud.locked?'Locked media & files':'Shared media & files',tabs,info,list,btn('Load older messages',()=>{close();cloud.older()}));
 const choice=['','image','video'].includes(initial)?initial:'';
 select(choice,tabs.children[['','image','video'].indexOf(choice)]);
}
async function openMedia(m,index){
 const session=cloud,serial=session?.serial,parts=pictures(m),part=parts[index];
 if(!session||!part)return;
 clearViewer();const seq=viewSequence;
 const hold=el('div','Opening…','viewer'),bar=el('div',null,'photoControls');
 if(index>0)bar.append(btn('Previous',()=>openMedia(m,index-1)));
 if(index+1<parts.length)bar.append(btn('Next',()=>openMedia(m,index+1)));
 bar.append(btn('Message',()=>{clearViewer();actions(m)}));
 panel(parts.length>1?'Album · '+(index+1)+' / '+parts.length:part.type==='voice'?'Voice message':part.type==='video'?'Video':'Photo',hold,bar);
 try{
  const blob=part.file?(await session.download(m)).blob:await session.asset(m,index,false);
  if(seq!==viewSequence||cloud!==session||session.serial!==serial||!hold.isConnected||!$('sheet').open)return;
  viewerURL=URL.createObjectURL(blob);
  const media=el(part.type==='image'?'img':part.type==='video'?'video':'audio');
  media.controls=true;media.playsInline=true;
  media.onerror=()=>hold.replaceChildren(el('p','Preview unavailable on this browser.'));
  media.src=viewerURL;hold.replaceChildren(media);
  const save=el('a','Save');save.download=part.file?.name||'OurSpace-'+m.id+'-'+index+'.'+(blob.type.split('/')[1]?.replace(/[^a-z0-9]/gi,'')||'bin');save.href=viewerURL;bar.append(save);
 }catch{if(seq===viewSequence)hold.replaceChildren(btn('Could not open. Retry',()=>openMedia(m,index)))}
}

let seenTimer;
function markVisible(){
 clearTimeout(seenTimer);
 const session=cloud,locked=session?.locked;
 if(!session)return;
 seenTimer=setTimeout(()=>{
  if(cloud!==session||document.hidden||!document.hasFocus()||session.locked!==locked||$('sheet').open||$('call').open)return;
  const bounds=$('feed').getBoundingClientRect(),ids=[];
  for(const node of $('feed').querySelectorAll('[data-unseen]')){
   const rect=node.getBoundingClientRect();
   if(rect.bottom>bounds.top+8&&rect.top<bounds.bottom-8)ids.push(node.dataset.unseen);
  }
  if(ids.length)session.seen(ids).catch(()=>notice('Read receipts could not sync.'));
 },550);
}
$('feed').addEventListener('scroll',markVisible,{passive:true});
window.addEventListener('focus',markVisible);
$('sheet').addEventListener('close',markVisible);
function syncComposer(){
 const d=$('draft');
 $('composer').classList.toggle('writing',!!d.value.trim());
 if(!d.getClientRects().length)return;
 d.style.height='auto';
 d.style.height=d.scrollHeight+'px';
}
$('draft').addEventListener('input',()=>{syncComposer();cloud?.typing(!!$('draft').value.trim())});
window.addEventListener('resize',syncComposer);
$('status').onclick=()=>{if(!$('tools').matches('[aria-expanded=true]'))$('tools').click()};
$('status').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('status').click()}};
$('draft').addEventListener('blur',()=>cloud?.typing(false));
// Older cached shells predate the two inline selection controls.
for(const [id,label,where] of [['cancelSelection','←　Select messages','before'],['deleteSelected','','after']]){
 if(!$(id)){
  const control=el('button',label);
  control.id=id;control.hidden=true;
  $('stage')[where](control);
 }
}
let selection=null;
function stopSelection(){
 selection=null;
 $('stage').parentElement.classList.remove('selecting');
 $('cancelSelection').hidden=$('deleteSelected').hidden=true;
}
function updateSelection(){
 if(!selection)return;
 const {ids,busy}=selection;
 const remove=$('deleteSelected');
 remove.textContent='Delete ('+ids.size+')';
 remove.disabled=busy||!ids.size;
 for(const node of $('feed').querySelectorAll('[data-select-id]')){
  node.setAttribute('aria-pressed',String(ids.has(node.dataset.selectId)));
 }
}
function beginSelection(m){
 if(!cloud||!m.id||m.sender!==mine()||!rows.some(r=>r.id===m.id&&r.sender===mine()))return;
 close();
 selection={session:cloud,serial:cloud.serial,ids:new Set([String(m.id)]),busy:false};
 $('stage').parentElement.classList.add('selecting');
 $('cancelSelection').hidden=$('deleteSelected').hidden=false;
 render();
 $('cancelSelection').focus({preventScroll:true});
}
$('cancelSelection').onclick=()=>{stopSelection();render()};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&selection&&!$('sheet').open&&!$('call').open)$('cancelSelection').click()
});
$('deleteSelected').onclick=async()=>{
 const job=selection;
 if(!job||job.busy||!job.ids.size)return;
 job.busy=true;updateSelection();
 const valid=()=>selection===job&&cloud===job.session&&cloud.serial===job.serial;
 try{
  for(const id of [...job.ids]){
   if(!valid())return;
   const m=rows.find(r=>String(r.id)===id&&r.sender===mine());
   if(m)await job.session.remove(m);
   job.ids.delete(id);
  }
  if(valid()){stopSelection();render()}
 }catch(e){
  if(valid()){stopSelection();render();notice('Could not delete all selected messages.')}
 }
};
function render(bottom=false){
  gallery.reset();

  const feed=$('feed'),atEnd=feed.scrollHeight-feed.clientHeight-feed.scrollTop<50,top=feed.scrollTop;
  urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  const list=document.createDocumentFragment(),q=$('search').value.toLowerCase();
  let lastDay,previous;
  for(const m of rows){
    if(onlyPins&&!m.pin||!describe(m).toLowerCase().includes(q))continue;
    const b=btn('',()=>actions(m),'bubble'+(m.sender===mine()?' mine':''));
    if(selection){
     if(m.sender===mine()&&m.id)b.dataset.selectId=String(m.id);
     else b.disabled=true;
     b.onclick=e=>{
      e.preventDefault();
      if(!selection||selection.busy||!b.dataset.selectId)return;
      const id=b.dataset.selectId,ids=selection.ids;
      if(ids.has(id))ids.delete(id);else ids.add(id);
      updateSelection();
     };
    }
    const date=new Date(m.timestamp),day=date.toDateString();
    if(m.timestamp&&day!==lastDay){lastDay=day;list.append(el('div',day===new Date().toDateString()?'Today':date.toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'}),'day'))}
    if(!m.type&&[11,12,13].includes(+m.bubbleStyle))b.dataset.skin=m.bubbleStyle;
    if(previous&&previous.sender===m.sender&&m.timestamp-previous.timestamp<120000&&!unpack(m.text).quoted)b.classList.add('continued');
    previous=m;
    if(!selection){
     let press,origin,opened=false;
     const cancel=()=>clearTimeout(press);
     const hold=()=>{
      cancel();
      if(opened||!b.isConnected||selection||$('sheet').open)return;
      opened=true;actions(m);
     };
     b.oncontextmenu=e=>{e.preventDefault();hold()};
     b.onpointerdown=e=>{
      cancel();opened=false;
      if(e.button!==0||!e.isPrimary)return;
      origin=e;press=setTimeout(hold,500);
     };
     b.onpointermove=e=>{if(origin&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>8)cancel()};
     b.onpointercancel=b.onpointerup=b.onpointerleave=cancel;
     b.addEventListener('click',e=>{
      if(opened&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
     },true);
    }
    let start;
    if(!selection)b.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
    if(!selection)b.ontouchend=e=>{const end=e.changedTouches[0];if(!$('sheet').open&&start&&end.clientX-start.clientX>65&&Math.abs(end.clientY-start.clientY)<28&&!m.text.startsWith('☎')){e.preventDefault();compose(m,false)}};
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
      const parts=pictures(m),label=describe(m);
      if(parts.length&&cloud){
       b.classList.add('visual');b.append(gallery.tiles(m));
       if(!parts[0].file&&label&&!/^(📷 Photo|▶ Video|▶ Voice message|Album · [0-9]+ items)$/.test(label))b.append(el('span',label));
      }else b.append(el('span',label));
    }
    if(cloud&&text.startsWith('☎ OurSpace call'))b.append(el('strong','↗ Call back','callback'));
    if(cloud&&m.sender===cloud.peer&&!m.seen)b.dataset.unseen=m.id;
    const receipt=cloud&&m.sender===mine()?(m.seen?' · Seen':m.delivered?' · Delivered':' · Sent'):'';
    if(m.timestamp){b.title=new Date(m.timestamp).toLocaleString();b.append(el('small',(m.edited?'Edited · ':'')+new Date(m.timestamp).toLocaleString([],{hour:'2-digit',minute:'2-digit'})+receipt,'stamp'))}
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
  feed.replaceChildren(list);updateSelection();layout.draw(rows,onlyPins);feed.scrollTop=!selection&&(bottom||atEnd)?feed.scrollHeight:top;markVisible();
}
async function local(bottom=false){
  const v=++version,data=await access('getAll');
  if(v===version&&!cloud){rows=data.sort((a,b)=>a.timestamp-b.timestamp);render(bottom)}
}
async function save(m){await access('put',m);await local()}
async function send(text,file,files,caption){
  const session=cloud,serial=session?.serial;
  
  const msg={text,sender:mine(),timestamp:Date.now()};
  if(file)msg.file=file;
  if(reply)msg.text=JSON.stringify({ourspace_reply_v:1,text,replyToId:reply.id,replyToSender:reply.sender,replyToText:describe(reply).slice(0,130)});
  if(cloud){
   if(files){msg.files=files;msg.caption=caption}
   if(reply&&file)msg.reply=JSON.parse(msg.text);
   await session.send(msg);
   if(session!==cloud||serial!==session.serial)return;
  }
  else {msg.id=crypto.randomUUID();await save(msg)}
  reset();$('search').value='';syncComposer();onlyPins=false; render(true);
}
function reset(){syncComposer();reply=editing=null;$('quote').hidden=true;notice('')}
function compose(m,edit){
  close();reset();if(edit){editing=m;$('draft').value=unpack(m.text).text}else reply=m;
  syncComposer();
  $('quote').textContent='✕  '+(edit?'Edit':'Reply')+' · '+describe(m);$('quote').hidden=false;$('draft').focus();
}
$('quote').onclick=()=>{if(editing)$('draft').value='';reset()};
function actions(m){
  const items=pictures(m).length&&cloud?[btn('Open media',()=>openMedia(m,0))]:[],call=m.text.startsWith('☎ OurSpace call'),wheel=m.text.startsWith('🎡 Spin the Wheel Result:'),file=m.file||m.type==='file'||filePacket(m.text);
  if(!file&&!call){
    const bar=el('div',null,'row');
    for(const emoji of ['❤️','😆','😮','😢','😡','🥰'])bar.append(btn(emoji,async()=>{
      close();const val=m.reactions?.[mine()]===emoji?null:emoji;
      if(cloud)await cloud.react(m.id,val);else await save({...m,reactions:{local:val}});
    }));
    items.push(bar);
    if(!wheel&&!pictures(m).length&&describe(m)!=='Sticker'){
      items.push(btn('Copy',()=>{close();return navigator.clipboard.writeText(unpack(m.text).text)}));
      if(m.sender===mine()&&Date.now()-m.timestamp<600000)items.push(btn('Edit',()=>compose(m,true)));
    }
    items.push(btn(m.pin?'Unpin':'Pin',()=>{close();return cloud?cloud.pin(m,describe(m)):save({...m,pin:!m.pin})}));
  }
  if(cloud&&filePacket(m.text))items.push(btn('Download',async()=>{const session=cloud,serial=session.serial,{blob,name}=await session.download(m);if(session!==cloud||serial!==session.serial)return;const a=el('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}));
  if(m.edited&&cloud)items.push(btn('Edit history',async()=>{
   const session=cloud,serial=session.serial,history=await session.history(m);
   if(session!==cloud||session.serial!==serial||!$('sheet').open)return;
   const items=Object.values(history||{}).sort((a,b)=>b.versionAt-a.versionAt);
   panel('Edit history',el('strong','Current'),el('p',describe(m)),...items.flatMap(v=>[el('small',new Date(v.versionAt).toLocaleString()),el('p',unpack(v.text).text)]));
  }));
  if(!call)items.push(btn('Reply',()=>compose(m,false)));
  if(m.file){
    const a=el('a','Download '+m.file.name);a.href=URL.createObjectURL(m.file);urls.push(a.href);a.download=m.file.name;items.push(a);
    if(/^(audio|video)\//.test(m.file.type)){const player=el(m.file.type.split('/')[0]);player.src=a.href;player.controls=true;items.push(player)}
  }
  if(call&&cloud)items.push(btn('Call back',()=>{close();return cloud.start(m.text.includes('Video call'))}));
  if(cloud&&m.sender===mine())items.push(btn('Delete',()=>beginSelection(m)));
  if(!cloud)items.push(btn('Delete',async()=>{close();await access('delete',m.id);await local()}));
  panel('Message',...items);
}
$('composer').onsubmit=guard(async e=>{
  e.preventDefault();const d=$('draft'),t=d.value.trim();if(!t||d.disabled)return;
  cloud?.typing(false);d.disabled=true;
  try{
    if(editing){
      if(Date.now()-editing.timestamp>=600000)throw Error('The edit window has closed.');
      const message=unpack(editing.text);
      const encoded=message.quoted?JSON.stringify({...JSON.parse(editing.text),text:t}):t;
      if(cloud)await cloud.editMessage(editing,encoded);else await save({...editing,text:encoded});reset();
    }else await send(t);
    d.value='';syncComposer();
  }finally{d.disabled=false;d.focus()}
});
$('draft').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$('composer').requestSubmit()}};
$('search').oninput=()=>render();
$('pins').onclick=()=>{onlyPins=!onlyPins;render()};
const book=memories({$,el,btn,panel,close,send,notice,current:()=>cloud,dates:anniversary});
$('stickers').onclick=guard(book.stickers);
const capture=captures({$,el,btn,panel,notice,send,pick,current:()=>cloud,review:files=>review(files,false)});
function review(files,any){
 const session=cloud,serial=session?.serial,caption=el('input'),list=el('div',null,'selection');
 clearViewer();
 caption.placeholder='Add a caption';caption.maxLength=500;
 if(files.length===1&&!any&&/^(image|video)\//.test(files[0].type)){
  const preview=el(files[0].type.startsWith('video')?'video':'img');
  preview.controls=true;preview.playsInline=true;viewerURL=URL.createObjectURL(files[0]);preview.src=viewerURL;list.append(preview);
 }
 for(const f of files)list.append(el('small',f.name+' · '+Math.ceil(f.size/1024)+' KB'));
 panel(session?.locked?'Send to locked chat':'Send attachment',list,...(session&&!any?[caption]:[]),btn(session?.locked?'Send privately':'Send',async()=>{
  if(session!==cloud||serial!==session?.serial)return;
  close();await send(files[0].name,files[0],files,caption.value.trim());
 },'go'));
}
function pick(camera,any=false){
 const session=cloud,locked=!!session?.locked,input=el('input');
 input.type='file';input.multiple=!!session&&!camera&&!any;
 if(!any)input.accept='image/*,video/*';
 if(camera)input.setAttribute('capture','environment');
 input.onchange=guard(async()=>{
  const files=Array.from(input.files);input.value='';
  if(!files.length||session!==cloud)return;
  if(files.length>20)throw Error('Choose up to 20 items.');
  const show=()=>{if(session===cloud&&locked===!!session?.locked)review(files,any)};
  if(locked&&!session.locked)await unlockChat(show);else show();
 });
 input.click();
}
$('gallery').onclick=()=>pick(false);
$('camera').onclick=guard(()=>{book.pause();return capture.camera()});
$('mic').onclick=guard(()=>{book.pause();return capture.voice()});
$('more').onclick=()=>{
 const session=cloud,serial=session?.serial,search=el('input'),list=el('div',null,'fileChoices'),folder=el('input');
 folder.type='file';folder.webkitdirectory=true;search.type='search';search.placeholder='Search files…';search.hidden=true;
 const valid=()=>session===cloud&&serial===session?.serial&&list.isConnected&&$('sheet').open;
 let files=[];
 search.oninput=()=>{
  const q=search.value.trim().toLowerCase();
  const matches=files.filter(f=>f.webkitRelativePath.toLowerCase().includes(q));
  list.replaceChildren(el('small',matches.length>100?'First 100 results · refine your search':matches.length+' files'));
  for(const file of matches.slice(0,100))list.append(btn(file.webkitRelativePath,()=>{if(valid())review([file],true)}));
 };
 folder.onchange=()=>{if(!valid())return;files=Array.from(folder.files);search.hidden=false;search.oninput()};
 panel('Send a file',el('small','Up to 100 MB per file','fileIntro'),btn('Choose a file',()=>pick(false,true),'go'),
 ...(!session?.locked&&'webkitdirectory' in folder?[btn('Browse a folder',()=>folder.click())]:[]),
 ...(session&&!session.locked?[btn('Share Location',locationPanel)]:[]),search,list);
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
  stopSelection();
 book.stop();capture.stop();
  gallery.clear();clearViewer();cloud=session;clearTimeout(clockTimer);layout.reset();$('relock').hidden=true;$('body').replaceChildren();refreshProfile();if(session)showChat();version++;rows=[];reset();$('draft').value=$('search').value='';syncComposer();onlyPins=false;
  $('audio').hidden=$('video').hidden=!cloud;$('more').hidden=false;$('lockchat').hidden=!cloud;
  $('status').textContent=cloud?'Your partner':'On this device';render(true);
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
async function enterLinked({token,uid,peer,anniversary}){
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
 const auth={currentUser:{uid},async link(path,body,headers={},signal){
   if(closed)throw Error('Signed out.');
   const original=session.serial;
   const r=await fetch(endpoint+'/pair'+path,{signal,method:'POST',body,headers:{...D.privateHeaders(),...(body instanceof FormData?{}:{'Content-Type':'application/json'}),...headers,Authorization:'Bearer '+token},redirect:'error',cache:'no-store'});
   if(r.status===401)await revoked();
   if(r.status===423&&cloud===session&&session.locked&&session.serial===original)exitPrivate();
   if(path==='/private/open'&&!r.ok)throw Error(({403:'Incorrect PIN.',409:'PIN changed. Reopen locked chat.',429:'Too many attempts. Wait a minute.'})[r.status]||'Could not verify PIN. Try again.');
   if(!r.ok)throw Error('Linked service unavailable ('+r.status+').');
   return r;
 }};
 session=linked({D,ref,auth,uid,peer,notice,done:()=>finish(false)});
 session.anniversary=anniversary;cancelQR();close();switchMode(session);
 session.listen(data=>{if(cloud===session){rows=data;render()}},()=>{if(cloud===session)refreshProfile()},()=>{if(cloud===session)exitPrivate()});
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
 const email=el('input'),password=el('input'),msg=el('small');
 email.type='email';email.autocomplete='username';email.placeholder='Email';
 password.type='password';password.autocomplete='current-password';password.placeholder='Password';
 for(const field of [email,password]){field.required=true;field.setAttribute('aria-label',field.placeholder)}
 msg.setAttribute('role','status');
 const controller=new AbortController();
 $('sheet').addEventListener('close',()=>{controller.abort();password.value=''}, {once:true});
 let busy=false;
 const submit=btn('Log in',go,'go');
 const qr=btn('Back to QR code',close);
 async function api(action,body){
  const res=await fetch(endpoint+'/pair/email/'+action,{method:'POST',redirect:'error',cache:'no-store',
    signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!res.ok)throw Error(res.status===429?'Too many attempts. Wait before trying again.':
   res.status>=500?'Email sign-in unavailable. Try QR login.':'Check your email and password.');
  return res.json()
 }

 async function go(){
  if(busy||!email.reportValidity()||!password.reportValidity())return;
  busy=submit.disabled=email.disabled=password.disabled=true;
  msg.textContent='Signing in…';
  try{
   const session=await api('login',{email:email.value.trim(),password:password.value});
   if(!controller.signal.aborted&&$('sheet').open)await enterLinked(session);
  }catch(e){if(!controller.signal.aborted)msg.textContent=e instanceof TypeError?'Check your connection and try again.':e.message}
  finally{password.value='';busy=submit.disabled=email.disabled=password.disabled=false}
 }
 for(const f of [email,password])f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go()}};
 const form=el('div',null,'credentials');
 const field=(title,input)=>{const label=el('label',title);label.append(input);return label};
 const show=el('input'),toggle=el('label',null,'reveal');
 show.type='checkbox';
 show.onchange=()=>{
  const cursor=password.selectionStart;
  password.type=show.checked?'text':'password';
  if(cursor!==null)password.setSelectionRange(cursor,cursor);
 };
 toggle.append(show,'Show password');
 form.append(el('h2','Welcome back'),el('p','Log in to your shared space.'),field('Email address',email),field('Password',password),toggle,submit,msg,qr);
 const intro=el('div',null,'entry');
 for(const child of document.querySelectorAll('#signin .entry > :not(#card)'))intro.append(child.cloneNode(true));
 intro.append(form);
 panel('Sign in with email',intro);
}
function customize(){
 const session=cloud,choices=el('div',null,'choices'),input=el('input');
 input.type='file';input.accept='image/*';
 for(const [i,name] of [[0,'Classic'],[11,'Peach'],[12,'Sky'],[13,'Honey']]){
  const item=btn(name,async()=>{await session.skin(i);close()},'bubble mine');
  if(i)item.dataset.skin=i;
  item.setAttribute('aria-pressed',String((session.appearance().style[session.uid]||0)===i));choices.append(item);
 }
 panel('Chat appearance',el('strong','My message bubbles'),choices,el('strong','Wallpaper for both of you'),input,btn('Apply photo',async()=>{
  if(!input.files[0])throw Error('Select a photo first.');
  const image=await encodePhoto(input.files[0],'wall');
  if(session!==cloud||!input.isConnected||!$('sheet').open)return;
  await session.background(image);close();
 },'go'),btn('Restore default wallpaper',async()=>{await session.background('');close()}));
}
$('menu').onclick=()=>{
  const modes=el('div',null,'row modes');for(const t of ['Light','Dark','OLED'])modes.append(btn(t,()=>{theme(t);$('menu').click()},document.documentElement.dataset.mode===t?'go':''));
  panel('OurSpace',el('strong','Appearance'),modes,cloud?btn('Profiles',profiles):btn('Local files',album),...(cloud?[btn('Chat appearance',customize),btn(cloud.locked?'Locked media & files':'Shared media & files',showGallery),btn(cloud.locked?'Lock & exit':'Locked chat',()=>{close();$('lockchat').click()})]:[]),...(cloud?[btn('Load older messages',()=>{close();cloud.older()}),btn('Partner location',locationPanel)]:[]),cloud?btn('Sign out',async()=>{await cloud.logout();close();switchMode(null);await startLogin()}):btn('Connect OurSpace',()=>{close();return startLogin()}),el('small',cloud?'Sign out before leaving a shared device. Online messages are separate from local messages.':'Local messages and attachments are visible to anyone using this browser profile.'));
};
for(const id of ['audio','video'])$(id).onclick=guard(()=>cloud.start(id==='video'));
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?v=221',{updateViaCache:'none'}).catch(()=>notice('Offline installation unavailable.'));
const chat=document.querySelector('main');
function route(hash){history.replaceState(null,'','#'+hash)}
function showChat(){
 cancelQR();$('qrbox').replaceChildren();$('signin').hidden=true;chat.hidden=false;route('chat');
 layout.reset();counter()
}
async function startLogin(){
 syncIcon();chat.hidden=true;$('signin').hidden=false;route('login');$('loginError').textContent='';
 $('qrbox').replaceChildren(el('p','Preparing QR code…'));
 await login()
}
$('email').onclick=()=>{cancelQR();$('qrbox').replaceChildren();emailLogin()};

$('appearance').onclick=()=>{theme(document.documentElement.dataset.mode==='Light'?'Dark':'Light');syncIcon()};
function syncIcon(){$('appearance').textContent=document.documentElement.dataset.mode==='Light'?'☾':'☀'}

$('avatar').onclick=book.music;
function dateKey(){return 'ourspace-date-'+mine()}
let clockTimer;
function counter(){
 clearTimeout(clockTimer);
 if(!cloud)return;
 const date=localStorage.getItem(dateKey())||cloud.anniversary;
 const value=elapsed(date,manilaDay());
 $('holiday')?.toggleAttribute('hidden',new Date().getMonth()!==11||!!cloud?.locked);
 $('days').textContent=value?.days?'♡ '+String(value.days).replace(/^♡\s*/,''):'OurSpace';
 $('period').textContent=value?.period||'Set your anniversary';
 $('since').textContent=value?.since||'Choose date';
 clockTimer=setTimeout(counter,30000);
}
$('together').onclick=guard(book.story);
function anniversary(){
 book.pause();
 const date=el('input');date.type='date';date.max=manilaDay();date.value=localStorage.getItem(dateKey())||cloud.anniversary||'';
 panel('Days together',el('small','Use the app anniversary or choose a date for this browser.'),date,btn('Save',()=>{
  if(!date.reportValidity()||!date.value)return;
  localStorage.setItem(dateKey(),date.value);counter();close()
 },'go'),btn('Use app date',()=>{localStorage.removeItem(dateKey());counter();close()}))
};
guard(async()=>{syncIcon();$('email').disabled=true;await restore();$('email').disabled=false;if(!cloud)await startLogin()})();
function profiles(){
  const [me,peer]=cloud.profiles();
  const name=el('input'),bio=el('textarea');
  name.placeholder='Nickname';name.maxLength=40;name.value=me.nickname||'';
  bio.placeholder='Bio';bio.value=me.motto||'';bio.maxLength=160;
  const hero=profileCard(peer),self=profileCard(me),changes={};
  hero.append(el('small',activity(cloud.appearance().presence).label));
  const pick=kind=>{
   const input=el('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';
   input.onchange=guard(async()=>{if(input.files[0]){
    changes[kind]=await encodePhoto(input.files[0],kind==='cover');
    portrait(self.querySelector('.'+kind),{...me,...changes},kind==='cover');
   }});input.click()
  };
  const controls=el('div',null,'photoControls');controls.append(btn('Change photo',()=>pick('avatar')),btn('Change cover',()=>pick('cover')));
  name.setAttribute('aria-label','Nickname');bio.setAttribute('aria-label','Bio');
  panel('Profiles',hero,el('strong','Edit your profile'),self,controls,name,bio,btn('Save profile',async()=>{
    if(!name.value.trim())throw Error('Nickname required.');
    await cloud.edit(name.value.trim(),bio.value.trim(),changes);close();notice('Profile saved.');
  },'go'));
}
function album(){
  const entries=rows.filter(m=>m.file).reverse();
  panel('Local files',el('small',entries.length+' attachments'),...entries.map(m=>btn(m.file.name,()=>actions(m))));
}
function resetChannel(){
 stopSelection();
 book.stop();capture.stop();
 clearViewer();gallery.clear();rows=[];reset();clearTimeout(seenTimer);
 $('body').replaceChildren();$('quote').textContent=$('title').textContent='';
 $('draft').value=$('search').value='';syncComposer();onlyPins=false;
 
 $('relock').hidden=!cloud?.locked;$('holiday')?.toggleAttribute('hidden',new Date().getMonth()!==11||!!cloud?.locked);layout.reset();
 render(true);refreshProfile();
}
function exitPrivate(){
 if(!cloud?.locked)return;
 close();cloud.lock();resetChannel();
}
async function unlockChat(after){
 const session=cloud,exists=await session.pinExists(),pin=el('input'),confirm=el('input'),error=el('small');
 if(session!==cloud||document.hidden||session.locked)return;
 for(const field of [pin,confirm]){field.type='password';field.inputMode='numeric';field.maxLength=8;field.autocomplete='off'}
 pin.placeholder='PIN';confirm.placeholder='Confirm PIN';
 const submit=btn(exists?'Unlock chat':'Save PIN & open',async()=>{
  submit.disabled=true;
  try{
   await session.unlock(pin.value,confirm.value);
   if(session!==cloud)return;
   if(document.hidden||!$('sheet').open||!pin.isConnected){exitPrivate();return}
   close();resetChannel();after?.();
  }catch(e){error.textContent=e.message;pin.focus()}
  finally{pin.value=confirm.value='';submit.disabled=false}
 },'go');
 const gate=el('section',null,'pinGate');
 const icon=$('lockchat').querySelector('svg').cloneNode(true);
 icon.querySelector('path').setAttribute('d','M7 10V8.5A5 6.5 0 0 1 17 8.5V10 M7 10H17Q20 10 20 13V19Q20 22 17 22H7Q4 22 4 19V13Q4 10 7 10ZM12 15V18');
 const label=(name,input)=>{const l=el('label',name);l.append(input);return l};
 gate.append(icon,el('h2',exists?'Your private space':'Create your PIN'),
  el('p',exists?'PIN synced · Enter your PIN to open Locked Chat.':'Enter and confirm 4–8 digits. Your PIN will sync to this account.'),
  label('Passcode',pin),...(exists?[]:[label('Confirm passcode',confirm)]),error,submit);
 panel('Locked chat',gate);
 for(const field of [pin,confirm])field.onkeydown=e=>{if(e.key==='Enter')submit.click()};
 pin.focus();
}
$('relock').onclick=exitPrivate;
$('lockchat').onclick=guard(()=>cloud?.locked?exitPrivate():cloud&&unlockChat());
document.addEventListener('visibilitychange',()=>{if(document.hidden)exitPrivate()});
window.addEventListener('pagehide',exitPrivate);
function locationPanel(){
 const session=cloud;if(!session)return;
 const info=el('p');

 panel('Partner location',el('small','Location works only in the foreground. Sharing requires your permission and grants your selected partner access to your last location.'),info,
 btn('View partner location',async()=>{const r=await session.location.read();if(!r){info.textContent='No shared location available.';return}
 info.textContent=[r.resolved_address||'Last shared position',r.latitude+', '+r.longitude,r.updated_at||''].join(' · ');
 const a=el('a','Open map (shares coordinates with map provider)');a.href='https://www.openstreetmap.org/?mlat='+encodeURIComponent(r.latitude)+'&mlon='+encodeURIComponent(r.longitude);a.target='_blank';a.rel='noopener noreferrer';$('body').append(a)}),
 btn('Start sharing my location',async()=>{await session.location.start(t=>info.textContent=t);info.textContent='Waiting for GPS…'}),
 btn('Pause GPS',()=>{session.location.stop();info.textContent='Paused. Last shared location remains visible.'}),
 btn('Stop sharing and revoke access',async()=>{await session.location.revoke();info.textContent='Location access revoked.'}));
}

