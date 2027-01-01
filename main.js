import {connectMedia,mediaState,rich,stickerHash,stickerImage} from './studio-media.js?v=277';
import {showMoments,clearPhotoCache} from './moments.js?v=252';
import {connectUploads,showCloud,cloudPhotoCache,stopCloudUpload} from './cloud.js?v=285';
import {memories} from './memories.js?v=282';
import {captures} from './capture.js?v=218';
import {manilaDay,elapsed} from './clock.js?v=217';
import {workspace} from './workspace.js?v=279';
import {pictures,portrait,previews} from './photos.js?v=288';
import {access} from './local.js?v=210';
import {challenge,request,waitForApproval,storedSession,validSessionToken} from './integration/opaque-client.mjs?v=242';
import {database} from './integration/opaque-database.mjs?v=242';
import {qrCanvas} from './integration/qr-render.mjs?v=252';
import {linked} from './online.js?v=277';
import {filePacket} from './media.js?v=214';
const callNodes=new Map(Array.from(document.querySelectorAll('#call,#call [id]'),el=>[el.id,el]));
const $=id=>callNodes.get(id)||document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const notice=t=>($('signin').hidden?$('notice'):$('loginError')).textContent=t;
const guard=fn=>async e=>{try{await fn(e)}catch(error){$('sheet').close();notice(error.message||'Action failed. Please retry.')}};
const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.onclick=guard(fn);return b};
let rows=[],cloud=null,reply=null,editing=null,onlyPins=false,urls=[],version=0;
const mine=()=>cloud?.uid||'local';
const theme=mode=>{document.documentElement.dataset.mode=mode;localStorage.setItem('ourspace-theme',mode)};
theme(localStorage.getItem('ourspace-theme')||'Light');

function alignStory(sheet,thread){
  const fit=()=>{
    const r=thread.getBoundingClientRect();
    if(!r.width||!r.height)return;
    sheet.style.setProperty('--story-x',r.left+'px');
    sheet.style.setProperty('--story-y',r.top+'px');
    sheet.style.setProperty('--story-w',r.width+'px');
    sheet.style.setProperty('--story-h',r.height+'px');
  };
  const observer=new ResizeObserver(fit);
  observer.observe(thread);window.addEventListener('resize',fit);fit();
  return ()=>{observer.disconnect();window.removeEventListener('resize',fit)};
}

const widePanel=matchMedia('(min-width:1100px)');
const sideActive=()=>$('sheet').open&&$('sheet').classList.contains('sideSheet')&&widePanel.matches;
const blocksChat=()=>$('sheet').open&&!sideActive();
function showPanelMode(){
 const sheet=$('sheet'),side=widePanel.matches&&sheet.classList.contains('sideSheet');
 if(sheet.open&&sheet.matches(':modal')===side)sheet.close();
 if(!sheet.open){if(side)sheet.show();else sheet.showModal()}
}
widePanel.addEventListener('change',()=>{
 if(!$('sheet').open||!$('sheet').classList.contains('sideSheet'))return;
 if(widePanel.matches&&!document.querySelector('main.details'))layout.openDetails();
 showPanelMode();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.defaultPrevented&&sideActive()&&!document.querySelector('dialog:modal')){
  e.preventDefault();$('sheet').close();
 }
});
function panel(title,...items){
  const docked=['Locked chat','Customise','Settings','Spin the Wheel'].includes(title)||
    items.some(n=>n?.matches?.('.accountView,.profileEditor'));
  $('sheet').classList.toggle('sideSheet',docked);
  if(docked&&matchMedia('(min-width:1100px)').matches&&!document.querySelector('main.details'))layout.openDetails();
  $('title').textContent=title;
  if(items.some(n=>n?.matches?.('.grid.collection')))$('title').append(items.shift());
  $('body').replaceChildren(...items);
  showPanelMode();
  $('sheet').scrollTop=0;
}
const close=()=>$('sheet').close();
$('close').onclick=close;
$('sheet').addEventListener('click',e=>{
 const menu=$('body').querySelector('.messageMenu');
 if(menu&&(e.target===menu||e.target===$('body')||e.target===$('sheet'))){close();return}
 if(e.target!==$('sheet')||!($('sheet').matches('.sideSheet')&&matchMedia('(min-width:1100px)').matches)&&!$('body').querySelector('.grid.collection,.fileChoices,.customTabs'))return;
 const r=$('sheet').getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
});
function unpack(raw){
  const text=String(raw||'');
  try{const p=JSON.parse(text);if(p?.ourspace_reply_v===1&&typeof p.text==='string')return {text:p.text,quoted:typeof p.replyToText==='string'?p.replyToText:'',replyId:typeof p.replyToId==='string'?p.replyToId:'',replySender:typeof p.replyToSender==='string'?p.replyToSender:'',replyEnvelope:true}}catch{}
  return {text};
}
function replyInfo(m,message=unpack(m.text)){
  const id=message.replyId||(typeof m.replyToId==='string'?m.replyToId:'');
  const sender=message.replySender||(typeof m.replyToSender==='string'?m.replyToSender:'');
  const quoted=message.quoted||(typeof m.replyToText==='string'?m.replyToText:'');
  return message.replyEnvelope||id||quoted?{id,sender,quoted}:null;
}
function describe(m){
  const packet=filePacket(m.text);if(packet)return packet.name;
  const t=unpack(m.text).text;
  if(stickerHash(t)||/^\[\[ourspace_sticker:v1:\d{2,3}\]\]$/.test(t))return 'Sticker';
  return t.split('\nWheel options: ')[0]||m.type||'Attachment';
}
const gallery=previews(()=>cloud,openMedia);
const albumCount=el('small',null,'albumCount');
$('recents').before(albumCount);
new MutationObserver(()=>{
 const n=$('recents').childElementCount;
 albumCount.textContent=n?n+(n===1?' item':' items'):'';
}).observe($('recents'),{childList:true});
const layout=workspace({$,portrait,pictures,describe,gallery,session:()=>cloud,handlers:{
 regular(){if(cloud?.locked)exitPrivate();else{$('search').value='';syncComposer();onlyPins=false;render(true)}},
 account:profiles,custom:customize,mediaBtn:showGallery,cloud:()=>{const owner=cloud;if(!owner?.driveFetch){notice('Sign in to open Hamstah Cloud.');return}showCloud({session:owner,onBackgroundFinish:notice,request:owner.driveFetch,isCurrent:()=>cloud===owner})}
}});
let viewerURL='',viewSequence=0,closeMoments;
function clearViewer(){
 closeMoments?.();closeMoments=null;
 viewSequence++;
 if(viewerURL)URL.revokeObjectURL(viewerURL);
 viewerURL='';
 for(const player of $('body').querySelectorAll('video,audio'))player.pause();
}
$('sheet').addEventListener('close',()=>{if(!$('sheet').open)clearViewer()});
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
 $('avatar').title='Open profile · Hold and release to play or pause theme song';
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
 if($('callFace')){portrait($('callFace'),peer);$('callName').textContent=peer.nickname||peer.displayName||peer.name||'Your partner'}
 portrait($('avatar'),peer);layout.profile(cloud?.profiles()[0]||{},peer);
 $('status').textContent=cloud?peer.nickname||'Your partner':'On this device';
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
let sideMedia;
function showGallery(initial){
 if(!cloud)return;
 sideMedia?.close();
 if($('sheet').open)close();
 const pane=$('details'),oldTop=pane.scrollTop,session=cloud,serial=cloud.serial;
 if(!document.querySelector('main').classList.contains('details'))layout.openDetails();
 const root=el('section',null,'sideMedia'),head=el('div',null,'sideMediaHead'),title=el('strong',cloud.locked?'Locked media, files and links':'Media, files and links');
 const back=btn('‹',leave);back.setAttribute('aria-label','Back to profile');
 const gallery=previews(()=>cloud,openMedia);
 const live=()=>root.isConnected&&cloud===session&&session.serial===serial;
 function leave(){gallery.reset();gallery.clear();root.remove();pane.scrollTop=oldTop;sideMedia=null;$('mediaBtn').focus({preventScroll:true})}
 let sectionName='Media',version='',busy=false,more=true;
 const key=()=>rows.map(m=>m.id+':'+(m.editedAt||0)).join('|');

 const list=el('div',null,'collection'),tabs=el('div',null,'filters'),info=el('small'),bar=el('div',null,'mediaBar');
 let kind=['image','video'].includes(initial)?initial:'visual';
 const paths={Media:'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2zM3 18l6-6 5 5 4-5 4 5M7 7a2 2 0 1 0 .01 0',Files:'M4 1h10l6 6v16H4zM14 1v7h6M8 12h8M8 17h7',Links:'M10 14a5 5 0 0 1 0-7l4-4a5 5 0 0 1 7 7l-4 4a5 5 0 0 1-7 0ZM14 10a5 5 0 0 1 0 7l-4 4a5 5 0 0 1-7-7l4-4a5 5 0 0 1 7 0Z'};
 function icon(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',paths[name]);svg.append(p);return svg;
 }
 function card(section,label,detail,fn,preview){
  const item=btn('',fn,'mediaRow'),thumb=el('span'),copy=el('span');
  thumb.append(icon(section));if(preview)portrait(thumb,{avatar:preview});
  copy.append(el('span',label),el('small',detail));item.append(thumb,copy);list.append(item);return item;
 }
 let selected=new Set();
 const sender=btn('Shared by ▾',()=>{
  const draft=new Set(selected),mask=el('div',null,'senderMask'),sheet=el('div',null,'senderSheet'),line=el('div'),people=[];
  function dismiss(){mask.remove();sender.focus()}
  function paint(){for(const [id,b] of people)b.setAttribute('aria-pressed',String(draft.has(id)))}
  const cancel=btn('←',dismiss);cancel.setAttribute('aria-label','Cancel');
  line.append(cancel,el('span','Shared by'),btn('Clear',()=>{draft.clear();paint()}));sheet.append(line);
  session.profiles().forEach((profile,i)=>{
   const id=i?session.peer:mine(),face=el('span'),b=btn('',()=>{if(draft.has(id))draft.delete(id);else draft.add(id);paint()},'senderChoice');
   portrait(face,profile);b.append(face,el('span',profile.nickname||profile.displayName||(i?'Your partner':'You')),el('i'));people.push([id,b]);sheet.append(b);
  });
  sheet.append(btn('Save',()=>{selected=draft;dismiss();select('Media')},'saveSender'));paint();
  mask.append(sheet);root.append(mask);mask.onclick=e=>{if(e.target===mask)dismiss()};cancel.focus();
 });
 tabs.append(sender);
 function select(section){
  tabs.hidden=section!=='Media';
  for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab===sender?selected.size>0:tab.value===kind));
  for(const tab of bar.children)tab.setAttribute('aria-pressed',String(tab.value===section));
  sectionName=section;version=key();gallery.reset();list.replaceChildren();list.dataset.section=section;
  for(const m of [...rows].reverse()){
   if(section==='Media'&&selected.size&&!selected.has(m.sender))continue;
   if(section==='Links'){
    if(filePacket(m.text))continue;
    for(const url of unpack(m.text).text.match(/https?:\/\/[^\s<>"']+/gi)||[]){
     let u;try{u=new URL(url)}catch{continue}
     if(!['https:','http:'].includes(u.protocol))continue;
     const meta=m.linkPreview?.url===url?m.linkPreview:{};
     card('Links',String(meta.title||m.linkTitle||url),u.hostname,()=>window.open(u.href,'_blank','noopener,noreferrer'),meta.thumbnail||m.linkThumbnail);
    }
   }else if(section==='Files'){
    const file=filePacket(m.text);
    if(file)card('Files',file.name,(file.bytes/1024).toFixed(1)+' KB',()=>actions(m));

   }else if(pictures(m).some(p=>['image','video'].includes(p.type)&&(kind==='visual'||p.type===kind))){
    const group=gallery.tiles(m,kind);
    for(const tile of Array.from(group.children)){
     const item=btn('',()=>tile.click(),'mediaTile');item.setAttribute('aria-label','Open '+tile.mediaData.part.type);
     item.append(tile);list.append(item);
    }
   }
  }
  const total=list.childElementCount;
  info.textContent=total+(total===1?' item':' items');
  list.scrollTop=0;if(!busy)requestAnimationFrame(older);
 }
 for(const [label,value] of [['Photos','image'],['Videos','video']]){
  const tab=btn(label,()=>{kind=kind===value?'visual':value;select('Media')});tab.value=value;tabs.append(tab);
 }
 for(const name of ['Media','Files','Links']){
  const tab=btn(name,()=>select(name));tab.prepend(icon(name));tab.value=name;bar.append(tab);
 }
 head.append(back,title);root.append(head,tabs,info,list,bar);pane.append(root);
 function redraw(){
  if(!live())return;
  const y=list.scrollTop;select(sectionName);list.scrollTop=y;
 }
 async function older(){
  if(!live()||busy||!more||!list.clientHeight||list.scrollHeight-list.scrollTop-list.clientHeight>120)return;
  busy=true;info.textContent=list.childElementCount+' items · loading older media…';
  try{more=await session.older()}finally{busy=false}
  if(!live())return;
  const n=list.childElementCount;info.textContent=n+(n===1?' item':' items');
  if(more&&list.scrollHeight<=list.clientHeight)requestAnimationFrame(older);
 }
 function onScroll(){older()}
 list.addEventListener('scroll',onScroll,{passive:true});
 sideMedia={close(){list.removeEventListener('scroll',onScroll);leave()},refresh(){if(!live())sideMedia.close();else if(key()!==version)redraw()}};
 back.onclick=()=>sideMedia.close();
 back.focus({preventScroll:true});select('Media');
}

async function openMedia(m,index,overview=false){
 const session=cloud,serial=session?.serial,parts=pictures(m),part=parts[index];
 if(!session||!part)return;
 clearViewer();const seq=viewSequence;
 if(part.type==='image'||part.type==='video'){
  const valid=()=>seq===viewSequence&&cloud===session&&session.serial===serial;
  reader.pause();book.pause();
  closeMoments=showMoments({
   parts,index,grouped:overview&&parts.length>=4,m,session,valid,portrait,
   cameraIcon:$('camera').querySelector('svg'),
   actions:()=>{if(valid())actions(m)},
   reply:camera=>{
    if(!valid())return;
    const start=()=>{if(session===cloud&&serial===session.serial)$('camera').click()};
    if(camera&&$('sheet').open)$('sheet').addEventListener('close',start,{once:true});
    else if(camera)requestAnimationFrame(start);
    compose(m,false);
   }
  });
  return;
 }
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
  const save=el('a','Save');save.download=part.file?.name||'Hamstah-'+m.id+'-'+index+'.'+(blob.type.split('/')[1]?.replace(/[^a-z0-9]/gi,'')||'bin');save.href=viewerURL;bar.append(save);
 }catch{if(seq===viewSequence)hold.replaceChildren(btn('Could not open. Retry',()=>openMedia(m,index)))}
}

let seenTimer;
function markVisible(){
 clearTimeout(seenTimer);
 const session=cloud,locked=session?.locked;
 if(!session)return;
 seenTimer=setTimeout(()=>{
  if(cloud!==session||document.hidden||!document.hasFocus()||session.locked!==locked||blocksChat()||($('call').open&&$('call').ownerDocument===document&&!$('call').classList.contains('parked')))return;
  const bounds=$('feed').getBoundingClientRect(),ids=[];
  for(const node of $('feed').querySelectorAll('[data-unseen]')){
   const rect=node.getBoundingClientRect();
   if(rect.bottom>bounds.top+8&&rect.top<bounds.bottom-8)ids.push(node.dataset.unseen);
  }
  if(ids.length)session.seen(ids).catch(()=>notice('Read receipts could not sync.'));
 },550);
}
let previousScroll=0;
function readEarlier(){
 if(!cloud||selection||onlyPins||$('search').value||blocksChat())return;
 return cloud.older();
}
$('feed').addEventListener('scroll',()=>{
 markVisible();
 const feed=$('feed'),y=feed.scrollTop;
 if(y<160&&y<previousScroll)readEarlier();
 previousScroll=y;
},{passive:true});
$('feed').addEventListener('wheel',e=>{
 if(e.deltaY<0&&$('feed').scrollTop<=0)readEarlier();
},{passive:true});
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
$('status').onclick=()=>{if(!$('avatar').matches('[aria-expanded=true]'))layout.openDetails()};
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
 if(e.key==='Escape'&&selection&&!$('sheet').open&&!($('call').open&&$('call').ownerDocument===document&&!$('call').classList.contains('parked')))$('cancelSelection').click()
});
$('deleteSelected').onclick=async()=>{
 const job=selection;
 if(!job||job.busy||!job.ids.size)return;
 job.busy=true;updateSelection();
 const valid=()=>selection===job&&cloud===job.session&&cloud.serial===job.serial;
 const selected=[...job.ids].map(id=>({id,message:rows.find(r=>String(r.id)===id&&r.sender===mine())}));
 let deleted=0,reason='';
 for(const {id,message} of selected){
  if(!valid())return;
  if(!message){job.ids.delete(id);reason='Some messages are no longer available.';continue;}
  try{
   await job.session.remove(message);
   if(!valid())return;
   job.ids.delete(id);deleted++;updateSelection();
  }catch(e){
   if(!valid())return;
   reason=e?.message||'Deletion unavailable. Try again.';
   if(/\((429|502|503|504)\)/.test(reason))break;
  }
 }
 if(!valid())return;
 job.busy=false;
 if(job.ids.size){render();notice((deleted?deleted+' deleted. ':'')+job.ids.size+' remaining. '+(reason||'Try again.'));}
 else{stopSelection();render();if(reason)notice((deleted?deleted+' deleted. ':'')+reason);}
};
function callInfo(text){
 const match=/^☎ OurSpace call · (Video call|Voice call)\n([^\n]+)\n([\s\S]+)$/.exec(text);
 return match&&{video:match[1]==='Video call',title:match[1],outcome:match[2],started:match[3]};
}
function cardBadge(kind){
 const paths={
  video:'M12 13H21Q24 13 24 16V24Q24 27 21 27H12Q9 27 9 24V16Q9 13 12 13 M25 17L31 13V27L25 23Z',
  voice:'M12 9Q8 11 10 17Q14 27 24 30Q30 32 31 27L25 22Q23 21 21 24Q15 22 15 17Q19 15 17 12L14 9Z',
  file:'M12 8H23L29 14V31H12ZM23 8V14H29M20 17V25M16 21L20 25L24 21'
 };
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 40 40');svg.setAttribute('class','recordBadge '+kind);svg.setAttribute('aria-hidden','true');
 path.setAttribute('d',paths[kind]);svg.append(path);return svg;
}
function recordCard(b,call,packet){
 const details=el('span',null,'recordDetails'),kind=call?(call.video?'video':'voice'):'file';
 delete b.dataset.skin;b.classList.add('record',call?'callRecord':'fileRecord');
 if(call){
  if(/^(Missed|Declined|Call not connected)/.test(call.outcome))b.classList.add('missed');
  details.append(el('b',call.title),el('span',call.outcome),el('span',call.started));
  if(cloud)details.append(el('span','Call back','callback'));
 }else{
  const size=packet.bytes>=1048576?(packet.bytes/1000000).toFixed(1)+' MB':(packet.bytes/1024).toFixed(1)+' KB';
  details.append(el('b',packet.name),el('span',size+' · Tap to download'));
 }
 b.append(cardBadge(kind),details);
}
async function downloadDocument(m,b){
 if(!cloud||b?.dataset.downloading)return;
 const session=cloud,serial=session.serial;
 if(b){b.dataset.downloading='true';b.setAttribute('aria-busy','true')}
 try{
  const {blob,name}=await session.download(m);
  if(session!==cloud||serial!==session.serial)return;
  const a=el('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 }finally{if(b){delete b.dataset.downloading;b.removeAttribute('aria-busy')}}
}
function momentCards(m,parts){
 const own=m.sender===mine(),count=parts.length,grid=count>=4,shown=Math.min(count,3);
 const group=gallery.tiles(m,'moment'),tiles=Array.from(group.children);
 group.classList.add('moments');
 const w=148,spread=count===1?0:Math.floor(w*.38),outer=w+spread+18;
 let y=grid?34:9,previous=0;
 for(let j=0;j<shown;j++){
  const index=grid?shown-1-j:j,tile=tiles[index],part=parts[index];
  const h=!grid&&part.width>0&&part.height>0?Math.round(w*Math.max(.76,Math.min(4/3,part.height/part.width))):Math.floor(w*4/3);
  if(j)y+=grid?10:previous-Math.floor(Math.min(previous,h)*.35);
  const offset=grid?[spread,0,spread/2][j]:j%2===0?spread:0;
  const left=9+(own?offset:spread-offset);
  tile.style.left=100*left/outer+'%';tile.style.width=100*w/outer+'%';
  tile.style.aspectRatio=w+'/'+h;tile.style.transform='rotate('+((own?1:-1)*[4,-4,3.5][j])+'deg)';
  tile.style.zIndex=j+1;tile.style.marginTop=100*y/outer+'%';
  tile.classList.add('moment');
  if(grid)tile.onclick=e=>{e.stopPropagation();openMedia(m,0,true)};
  const seconds=Math.max(0,Math.floor(Number(part.duration)||0));
  if(part.type==='video')tile.dataset.badge=seconds?'▶  '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'▶';
  else if(Math.min(part.width,part.height)>=720)tile.dataset.badge='HD';
  previous=h;
 }
 group.style.aspectRatio=outer+'/'+(y+previous+9);
 group.style.setProperty('--width',outer+'px');
 if(grid){
  const clips=parts.filter(p=>p.type==='video').length;
  group.append(el('span',(own?'You sent ':'Received ')+count+(clips===count?' videos':clips?' items':' photos'),'albumTag'));
 }
 return group;
}
// Match the APK: sender caption, independent quoted bubble, then the actual message.
// The quote is never a selectable message, a receipt, or a second copy of a DB row.
let replyJumpGeneration=0;
async function jumpToReply(id){
 if(!id||selection)return;
 const generation=++replyJumpGeneration,session=cloud,serial=session?.serial,deadline=Date.now()+30000;
 const current=()=>generation===replyJumpGeneration&&cloud===session&&session?.serial===serial&&!selection;
 const find=() => Array.from($('feed').querySelectorAll('[data-message-id]')).find(n=>n.dataset.messageId===id);
 if(onlyPins||$('search').value){onlyPins=false;$('search').value='';render()}
 let node=find();
 for(let pages=0;!node&&session&&current()&&Date.now()<deadline&&pages<20;pages++){
  if(session.isMessageDeleted?.(id)||!await session.older())break;
  if(!current())return;
  node=find();
 }
 if(!current())return;
 if(!node){notice(session?.isMessageDeleted?.(id)?'Message deleted':'Original message is unavailable.');return}
 node.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 node.classList.remove('replyTarget');void node.offsetWidth;node.classList.add('replyTarget');
 setTimeout(()=>node.classList.remove('replyTarget'),1800);
}
function replyContext(m,info,original,face){
 const own=m.sender===mine(),originalSender=original?.sender||info.sender;
 const originalIsMine=originalSender===mine(),self=!!originalSender&&originalSender===m.sender;
 const deleted=!!info.id&&!!(cloud?.isMessageDeleted?.(info.id)||original?.deleted);
 const caption=own?(self?'You replied to yourself':'You replied to your partner'):
  (self?'Partner replied to themselves':originalIsMine?'Partner replied to you':'Partner replied');
 const group=el('div',null,'replyContext'+(own?' outgoing':''));
 group.append(el('span','↩ '+caption,'replyCaption'));
 let preview=el('span',null,'replyQuote'+(originalIsMine?' originalMine':''));
 const quotedText=unpack(info.quoted).text,quotedFile=filePacket(info.quoted);
 const value=deleted?'Message deleted':quotedFile?'File · '+quotedFile.name:
  stickerHash(quotedText)||/^\[\[ourspace_sticker:v1:\d{2,3}\]\]$/.test(quotedText)?'Sticker':quotedText||(original?describe(original):'Message');
 if(face)setFace(preview,face);
 if(!deleted&&!cloud?.locked&&original&&[11,12,13].includes(+original.bubbleStyle))preview.dataset.skin=original.bubbleStyle;
 preview.append(rich(el('span',value,'replyText'),value));
 if(!deleted&&original){
  const text=unpack(original.text).text,sticker=text.match(/^\[\[ourspace_sticker:v1:(\d{2,3})\]\]$/),parts=pictures(original);
  if(stickerHash(text)){preview=el('span',null,'replySticker');preview.append(stickerImage(stickerHash(text),el('img')))}else if(sticker&&Number(sticker[1])<142){
   preview=el('span',null,'replySticker');const image=el('img');
   image.src='art/'+String(+sticker[1]).padStart(2,'0')+'.webp';image.alt='Quoted sticker';image.width=92;image.height=92;preview.append(image);
  }else if(parts[0]?.type==='voice'){
   preview=el('span',null,'replyVoice'+(originalIsMine?' originalMine':''));
   const bars=el('span',null,'replyVoiceBars');
   for(let i=0;i<18;i++){const bar=el('i');bar.style.height=(7+(i*13%19))+'px';bars.append(bar)}
   const seconds=Math.max(0,Math.floor(Number(original.duration||parts[0].duration)||0));
   preview.append(el('span','▶','replyPlay'),bars,el('span',seconds?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'Voice','replyDuration'));
   preview.setAttribute('aria-label','Quoted voice message');
  }else if(cloud&&parts.length&&['image','video'].includes(parts[0].type)){
   const tile=gallery.tiles(original,'visual').firstElementChild;
   if(tile){tile.onclick=null;preview=el('span',null,'replyMedia');preview.append(tile);if(parts[0].type==='video')preview.append(el('span','▶','replyVideoPlay'))}
  }else if(original.file&&/^image\/(jpeg|png|webp|gif)$/.test(original.file.type)){
   preview=el('span',null,'replyMedia');const image=el('img');
   image.src=URL.createObjectURL(original.file);urls.push(image.src);image.alt='Quoted photo';preview.append(image);
  }
 }
 group.append(preview);
 if(info.id&&!selection&&!deleted){
  group.tabIndex=0;group.setAttribute('role','button');
  group.setAttribute('aria-label',caption+': '+value+'. Go to original message');
  group.onclick=guard(()=>jumpToReply(info.id));
  group.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();group.click()}};
 }
 return group;
}
function render(bottom=false){
  mediaState()?.prune();
  gallery.reset();

  const feed=$('feed'),atEnd=feed.scrollHeight-feed.clientHeight-feed.scrollTop<50,top=feed.scrollTop;
  const bounds=feed.getBoundingClientRect();
  const anchor=!bottom&&!atEnd&&!selection&&Array.from(feed.querySelectorAll('[data-message-id]')).find(b=>b.getBoundingClientRect().bottom>=bounds.top);
  const anchorTop=anchor&&anchor.getBoundingClientRect().top;
  urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  const list=document.createDocumentFragment(),q=$('search').value.toLowerCase();
  const messagesById=new Map(rows.filter(m=>m.id!=null).map(m=>[String(m.id),m]));
  let lastDay,previous;
  const face=Number(localStorage.getItem(fontKey()))||0;
  for(const m of rows){
    if(onlyPins&&!m.pin||!describe(m).toLowerCase().includes(q))continue;
    const message=unpack(m.text),replyData=replyInfo(m,message);
    const call=callInfo(m.text),packet=filePacket(m.text);
    const b=btn('',e=>{
     if(packet&&cloud)return downloadDocument(m,b);
     if(call&&cloud){
      if(!e.detail||e.target.closest('.callback'))return cloud.start(call.video);
      return;
     }
     if(!e.detail||m.file)return actions(m,b);
     b.classList.toggle('expandedTime');
    },'bubble'+(m.sender===mine()?' mine':''));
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
    b.dataset.messageId=String(m.id);
    if((!m.type||m.type==='text')&&face)setFace(b,face);
    if((!m.type||m.type==='text')&&[11,12,13].includes(+m.bubbleStyle))b.dataset.skin=m.bubbleStyle;
    if(previous&&previous.sender===m.sender&&m.timestamp-previous.timestamp<120000&&!replyData)b.classList.add('continued');
    previous=m;
    if(!selection){
     let press,origin,opened=false;
     const cancel=()=>clearTimeout(press);
     const hold=()=>{
      cancel();
      if(opened||!b.isConnected||selection||blocksChat())return;
      opened=true;actions(m,b);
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
    if(!selection)b.ontouchend=e=>{const end=e.changedTouches[0];if(!blocksChat()&&start&&end.clientX-start.clientX>65&&Math.abs(end.clientY-start.clientY)<28&&!m.text.startsWith('☎')){e.preventDefault();compose(m,false)}};
    const {text}=message;
    if(replyData)b.classList.add('replyMessage');
    if(m.pin)b.append(el('small','Pinned'));
    const art=text.match(/^\[\[ourspace_sticker:v1:(\d{2,3})\]\]$/);
    const card=spinCard(text,m.timestamp);
    if(call||packet)recordCard(b,call,packet);
    else if(card){delete b.dataset.skin;b.classList.add('spinResult');b.append(card)}
    else if(stickerHash(text)){const img=stickerImage(stickerHash(text),el('img'));img.width=136;img.height=136;b.classList.add('art');b.append(img)}else if(art&&Number(art[1])<142){
      const img=el('img');img.src='art/'+String(+art[1]).padStart(2,'0')+'.webp';img.alt='Sticker';img.width=136;img.height=136;b.classList.add('art');b.append(img);
    }else{
      if(m.file&&/^image\/(jpeg|png|webp|gif)$/.test(m.file.type)){
        const img=el('img');img.src=URL.createObjectURL(m.file);urls.push(img.src);img.alt='';b.append(img);
      }
      const parts=pictures(m),label=describe(m);
      if(parts.length&&cloud){
       b.classList.add('visual');
       if(parts.every(p=>p.type==='image'||p.type==='video')){
        b.classList.add('photoRecord');b.append(momentCards(m,parts));
       }else b.append(gallery.tiles(m));
       if(!parts[0].file&&label&&!/^(📷 Photo|▶ Video|▶ Voice message|Album · [0-9]+ items)$/.test(label))b.append(rich(el('span',label),label));
      }else b.append(rich(el('span',label),label));
    }
    if(cloud&&m.sender===cloud.peer&&!m.seen)b.dataset.unseen=m.id;
    const receipt=cloud&&m.sender===mine()?(m.seen?' · Seen':m.delivered?' · Delivered':' · Sent'):'';
    
    if(m.timestamp){b.append(el('small',(m.edited?'Edited · ':'')+new Date(m.timestamp).toLocaleString([],{hour:'2-digit',minute:'2-digit'})+receipt,'stamp'))}
    if(receipt&&m.timestamp)b.lastChild.dataset.delivery=receipt.slice(3);
    const reacts=Object.values(m.reactions||{}).filter(x=>typeof x==='string').slice(0,2).join('');
    if(reacts)b.append(rich(el('span',reacts,'react'),reacts));
    if(replyData)list.append(replyContext(m,replyData,messagesById.get(replyData.id),face));
    list.append(b);
  }
  if(!list.childNodes.length){
    const box=el('div',null,'welcome'),img=el('img');img.src='art/00.webp';img.alt='';
    box.append(img,el('h1',q||onlyPins?'No matches':cloud?'Your conversation':'Your space for two'),el('p',q||onlyPins?'Try another search or turn off Pins.':cloud?'Send a message to get started.':'Local mode saves messages on this browser. Sign in to chat with your partner.'));
    if(!cloud&&!q&&!onlyPins)box.append(btn('Connect Hamstah',startLogin,'go'));
    list.append(box);
  }
  feed.replaceChildren(list);updateSelection();layout.draw(rows,onlyPins);sideMedia?.refresh();feed.scrollTop=!selection&&(bottom||atEnd)?feed.scrollHeight:top;
  if(anchor){
   const match=Array.from(feed.querySelectorAll('[data-message-id]')).find(b=>b.dataset.messageId===anchor.dataset.messageId);
   if(match)feed.scrollTop+=match.getBoundingClientRect().top-anchorTop;
  }
  previousScroll=feed.scrollTop;markVisible();
}
async function local(bottom=false){
  const v=++version,data=await access('getAll');
  if(v===version&&!cloud){rows=data.sort((a,b)=>a.timestamp-b.timestamp);render(bottom)}
}
async function save(m){await access('put',m);await local()}
async function send(text,file,files,caption,standalone=false){
  const session=cloud,serial=session?.serial;
  
  const msg={text,sender:mine(),timestamp:Date.now()};
  if(file)msg.file=file;
  if(!standalone&&reply)msg.text=JSON.stringify({ourspace_reply_v:1,text,replyToId:reply.id,replyToSender:reply.sender,replyToText:describe(reply).replace(/\s+/g,' ').slice(0,200)});
  if(cloud){
   if(files){msg.files=files;msg.caption=caption}
   if(!standalone&&reply&&(file||files?.length))msg.reply=JSON.parse(msg.text);
   await session.send(msg);
   if(session!==cloud||serial!==session.serial)return;
  }
  else {msg.id=crypto.randomUUID();await save(msg)}
  if(!standalone){reset();$('search').value='';syncComposer();onlyPins=false}
  render(true);
}
function reset(){syncComposer();reply=editing=null;$('quote').hidden=true;notice('')}
function compose(m,edit){
  close();reset();if(edit){editing=m;$('draft').value=unpack(m.text).text}else reply=m;
  syncComposer();
  $('quote').textContent='✕  '+(edit?'Edit':'Reply')+' · '+describe(m);$('quote').hidden=false;$('draft').focus();
}
$('quote').onclick=()=>{if(editing)$('draft').value='';reset()};
function actions(m,source){
  const items=!source&&pictures(m).length&&cloud?[btn('Open media',()=>openMedia(m,0))]:[],call=m.text.startsWith('☎ OurSpace call'),wheel=m.text.startsWith('🎡 Spin the Wheel Result:'),file=m.file||m.type==='file'||filePacket(m.text);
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
  if(!source&&cloud&&filePacket(m.text))items.push(btn('Download',()=>downloadDocument(m)));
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
  if(!source&&call&&cloud)items.push(btn('Call back',()=>{close();return cloud.start(m.text.includes('Video call'))}));
  if(cloud&&m.sender===mine())items.push(btn('Delete',()=>beginSelection(m)));
  if(!cloud)items.push(btn('Delete',async()=>{close();await access('delete',m.id);await local()}));
  if(source&&!items.length)return;
  if(source&&items.length){
   const menu=el('div',null,'messageMenu'+(m.sender===mine()?' outgoing':''));
   const reactions=items.findIndex(node=>node.classList.contains('row'));
   if(reactions>=0)menu.append(...items.splice(reactions,1));
   if(!call&&!file){
    const preview=source.cloneNode(false);preview.inert=true;
    function copy(node){
     if(node.tagName!=='IMG'){
      const clone=node.cloneNode(false);
      for(const child of node.childNodes)clone.appendChild(copy(child));
      return clone;
     }
     const original=node;
     const canvas=el('canvas');canvas.width=original.clientWidth||140;canvas.height=original.clientHeight||140;
     if(original.naturalWidth)canvas.getContext('2d')?.drawImage(original,0,0,canvas.width,canvas.height);
     return canvas;
    }
    for(const child of source.childNodes)preview.appendChild(copy(child));
    preview.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
    menu.append(preview);
   }else menu.classList.add('simple');
   const options=el('div');
   items.sort((a,b)=>Number(b.textContent==='Reply')-Number(a.textContent==='Reply'));
   for(const item of items){item.dataset.action=item.textContent;options.append(item)}
   if(items.length)menu.append(options);
   panel('Message',menu);
  }else panel('Message',...items);
}
$('composer').onsubmit=guard(async e=>{
  e.preventDefault();const d=$('draft'),t=d.value.trim();if(!t||d.disabled)return;
  cloud?.typing(false);d.disabled=true;
  try{
    if(editing){
      if(Date.now()-editing.timestamp>=600000)throw Error('The edit window has closed.');
      const message=unpack(editing.text);
      const encoded=message.replyEnvelope?JSON.stringify({...JSON.parse(editing.text),text:t}):t;
      if(cloud)await cloud.editMessage(editing,encoded);else await save({...editing,text:encoded});reset();
    }else await send(t);
    d.value='';syncComposer();
  }finally{d.disabled=false;d.focus()}
});
$('draft').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$('composer').requestSubmit()}};
$('search').oninput=()=>render();
$('pins').onclick=()=>{onlyPins=!onlyPins;render()};
const storyPane=el('dialog'),storyBody=el('div');
storyPane.id='storyPane';storyBody.id='storyBody';storyPane.setAttribute('aria-label','Our Story');
storyPane.append(storyBody);document.body.append(storyPane);
let releaseReader;
function closeReader(){
 if(!storyPane.open)return;
 storyPane.close();storyBody.replaceChildren();releaseReader?.();releaseReader=null;
 document.querySelector('main .thread').inert=false;
}
function openReader(title,bar,host){
 const thread=document.querySelector('main .thread');
 storyBody.replaceChildren(bar,host);
 if(!storyPane.open){releaseReader=alignStory(storyPane,thread);storyPane.show();thread.inert=true}
 bar.querySelector('button')?.focus({preventScroll:true});
}
const reader=memories({$:id=>id==='sheet'?storyPane:$(id),el,btn,panel:openReader,close:closeReader,send,notice,current:()=>cloud,dates:anniversary});
document.addEventListener('keydown',e=>{
 if(storyPane.open&&e.key==='Escape'&&!e.defaultPrevented&&!$('sheet').open&&!document.querySelector('dialog:modal'))closeReader();
});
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
$('camera').onclick=guard(()=>{reader.pause();book.pause();return capture.camera()});
$('mic').onclick=guard(()=>{reader.pause();book.pause();return capture.voice()});
$('more').onclick=()=>{
 const session=cloud,serial=session?.serial,search=el('input'),list=el('div',null,'fileChoices'),folder=el('input');
 folder.type='file';folder.webkitdirectory=true;search.type='search';search.placeholder='Search files...';search.hidden=false;
 const valid=()=>session===cloud&&serial===session?.serial&&list.isConnected&&$('sheet').open;
 let files=[];
 search.oninput=()=>{
  const q=search.value.trim().toLowerCase();
  const matches=files.filter(f=>f.webkitRelativePath.toLowerCase().includes(q));
  list.replaceChildren(el('small',matches.length>100?'First 100 results · refine your search':matches.length+' files'));
  for(const file of matches.slice(0,100))list.append(btn(file.webkitRelativePath,()=>{if(valid())review([file],true)}));
 };
 folder.onchange=()=>{if(!valid())return;files=Array.from(folder.files);search.hidden=false;search.oninput()};
 panel('Send a file',...(session&&!session.locked?[btn('Share Location',locationPanel,'go')]:[]),
 el('small','Up to 100 MB per file','fileIntro'),search,btn('Choose a file',()=>pick(false,true)),
 ...(!session?.locked&&'webkitdirectory' in folder?[btn('Browse a folder',()=>folder.click())]:[]),
 list);
};
function spinCard(text,timestamp){
 if(!text.startsWith('🎡 Spin the Wheel Result: '))return;
 try{
  const {winner,options}=JSON.parse(text.split('\nWheel options: ')[1]);
  if(!Array.isArray(options)||options.length>12||!options.includes(winner)||!options.every(x=>typeof x==='string'&&x.length<=28))return;
  const card=el('span',null,'spinCard');
  card.append(el('b','🎡  Spin the Wheel'),el('span','Automatic spin result'),el('hr'),el('b','Wheel options'));
  for(const x of options)card.append(el(x===winner?'b':'span',(x===winner?'✓  ':'•  ')+x));
  card.append(el('hr'),el('span','The wheel landed on'),el('strong',winner),el('span','✓  Spin completed'+(timestamp>0?'   '+new Date(timestamp).toLocaleTimeString([],{hour:'numeric',minute:'2-digit',hour12:true}):'')));
  return card;
 }catch{return}
}
$('spin').onclick=()=>{
 const session=cloud,serial=session?.serial,options=[],colors=['#f9a8d4','#a7f3d0','#bfdbfe','#fde68a','#ddd6fe','#fbcfe8','#99f6e4','#fed7aa','#c7d2fe','#bbf7d0','#fecaca','#e9d5ff'];
 const page=el('section',null,'wheelPage'),head=el('div'),heading=el('div'),exit=btn('Close',close),card=el('div',null,'wheelCard'),meta=el('div'),count=el('span'),number=el('span','Spin #1'),wheel=btn('',spin),disc=el('span'),hub=el('b'),result=el('div'),retry=btn('Retry',queue),choices=el('div'),history=el('div'),form=el('form'),input=el('input'),add=el('button','Add');
 let busy=false,angle=0,round=1,winner;
 const live=()=>page.isConnected&&$('sheet').open&&cloud===session&&session?.serial===serial;
 heading.append(el('strong','Spin the Wheel'),el('small','Let luck decide for both of you'));head.append(heading,exit);
 meta.append(count,number);wheel.append(disc,hub);
 card.append(meta,wheel,el('small','Results go straight to your chat'));
 input.maxLength=28;input.placeholder='Add a choice';input.setAttribute('aria-label','Add a choice');
 form.append(input,add);page.append(head,card,result,retry,el('small','Choices'),choices,history,form);
 panel('Spin the Wheel',page);
 function lock(active){
  busy=active;
  for(const control of page.querySelectorAll('button,input'))control.disabled=active;
  wheel.disabled=active||options.length<2;
 }
 function draw(){
  const n=options.length;
  count.textContent=n+(n===1?' choice':' choices');hub.textContent=n<2?'Add 2+':'SPIN';
  result.hidden=retry.hidden=true;choices.replaceChildren();disc.replaceChildren();
  if(!n)choices.append(el('p','No choices yet\nAdd at least two options below.'));
  disc.style.background=n?'conic-gradient('+options.map((_,i)=>colors[i]+' '+i*360/n+'deg '+((i+1)*360/n-.4)+'deg, #f4f4f6 0 '+(i+1)*360/n+'deg').join(',')+')':'#f1f1f4';
  options.forEach((x,i)=>{
   const row=el('div'),dot=el('i'),remove=btn('×',()=>{options.splice(i,1);draw()});
   remove.setAttribute('aria-label','Remove '+x);dot.style.background=colors[i];
   row.append(dot,el('span',x),el('small',Math.round(100/n)+'%'),remove);choices.append(row);
   const label=el('span',x);label.style.transform='rotate('+((i+.5)*360/n-90)+'deg) translateX(105%)';disc.append(label);
  });
  rotate();lock(false);
 }
 function rotate(){
  disc.style.transform='rotate('+angle+'deg)';
  Array.from(disc.children).forEach((item,i)=>{
   const bearing=(angle+(i+.5)*360/options.length+270)%360;
   item.style.transform=item.style.transform.split(' rotate(')[0]+(bearing>90&&bearing<270?' rotate(180deg)':'');
  });
 }
 input.oninput=()=>input.setCustomValidity('');
 form.onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const x=input.value.trim(),error=!x?'Enter a choice':options.length>=12?'Up to 12 choices':options.some(a=>a.toLowerCase()===x.toLowerCase())?'Already on the wheel':'';
  if(error){input.setCustomValidity(error);input.reportValidity();return}
  options.push(x);input.value='';draw();
 };
 function spin(){
  if(busy||options.length<2||!live())return;
  lock(true);result.hidden=retry.hidden=true;
  for(const node of choices.children)node.className='';
  const i=Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*options.length);
  winner=options[i];
  const start=angle%360,delta=1800+(720-(i+.5)*360/options.length-start)%360,at=performance.now();
  function frame(now){
   if(!live())return;
   const t=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,Math.max(0,(now-at)/4200));
   angle=start+delta*(1-(1-t)**4);rotate();
   if(t<1)requestAnimationFrame(frame);else queue();
  }
  requestAnimationFrame(frame);
 }
 async function queue(){
  if(!live())return;
  lock(true);retry.hidden=true;result.hidden=false;result.textContent='🎉  '+winner;
  const text='🎡 Spin the Wheel Result: '+winner+'!\nWheel options: '+JSON.stringify({winner,options});
  try{await send(text,null,null,null,true)}
  catch{if(live()){result.textContent+='\nNot queued — retry required';retry.disabled=retry.hidden=false;exit.disabled=false}return}
  if(!live())return;
  result.textContent+='\nQueued in chat';number.textContent='Spin #'+(++round);
  choices.children[options.indexOf(winner)].className='winner';
  if(!history.childElementCount)history.append(el('small','Recent spins'));
  history.firstChild.after(el('div',winner+'   ·   Queued'));
  if(history.childElementCount>6)history.lastChild.remove();
  lock(false);
 }
 draw();
};
const seasons=['original','halloween','christmas','valentine','anniversary','new_year'];
function season(now=new Date()){
 const m=now.getMonth()+1,d=now.getDate();
 return m===10||m===11&&d<=2?'halloween':m===12&&d<=25?'christmas':m===2&&d<=14?'valentine':m===3&&d===21?'anniversary':m===12||m===1&&d<=7?'new_year':'original';
}
function studioIcon(name){
 const icon=seasons.includes(name)?name:season();
 for(const rel of ['icon','apple-touch-icon','manifest']){
  const link=document.querySelector('link[rel="'+rel+'"]');
  if(rel==='icon')link.sizes.value='256x256';
  const path=rel==='manifest'?'studio-'+icon+'.json':'studio-'+icon+'.png';
  if(link.getAttribute('href')!==path)link.href=path;
 }
 return icon;
}
function intro(url,effect,signal){
 if(signal.aborted||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const layer=document.createElement('div'),img=new Image();
 layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:99999;display:grid;place-items:center;overflow:hidden;background:linear-gradient(150deg,#19382f,#35544d,#463346)';
 Object.assign(img.style,{width:'min(55vw,32vh,230px)',maxHeight:'60vh',objectFit:'contain',borderRadius:'23%'});
 img.src=url;
 img.onload=()=>{
  if(signal.aborted||document.hidden)return;
  layer.append(img);document.body.append(layer);
  const remove=()=>{layer.remove();window.removeEventListener('pointerdown',remove,true);window.removeEventListener('keydown',remove,true);signal.removeEventListener('abort',remove)};
  signal.addEventListener('abort',remove);window.addEventListener('pointerdown',remove,true);window.addEventListener('keydown',remove,true);
  layer.animate([{opacity:1},{opacity:1,offset:.68},{opacity:0}],1450).onfinish=remove;
  img.animate([{transform:'scale(.87)',opacity:.4},{transform:'scale(1)',opacity:1}],450);
  const snow=effect==='snowfall';
  if(!snow&&effect!=='fireworks')return;
  for(let i=0;i<54;i++){
   const dot=document.createElement('i'),angle=i*2*Math.PI/18,r=50+Math.random()*75;
   dot.style.cssText='position:absolute;border-radius:50%;width:5px;height:5px;background:'+(snow?'white':['#ffbdcb','#fff1ab','#acf2ee'][i%3]);
   dot.style.left=(snow?Math.random()*100:[21,79,48][Math.floor(i/18)])+'%';
   dot.style.top=(snow?-3:[28,68,17][Math.floor(i/18)])+'%';
   layer.append(dot);
   dot.animate([{transform:'translate(0,0)',opacity:1},{transform:snow?'translate(35px,110vh)':'translate('+Math.cos(angle)*r+'px,'+Math.sin(angle)*r+'px)',opacity:0}],{duration:snow?2450:860,delay:snow?-Math.random()*1950:160*Math.floor(i/18),fill:'both'});
  }
 };
}
function studioCSS(s){
 const color=k=>typeof s[k]==='string'&&/^#[a-f0-9]{6}$/i.test(s[k])?s[k]:'';
 const num=(k,min,max,unit='px')=>Number.isInteger(s[k])&&s[k]>=min&&s[k]<=max?s[k]+unit:'';
 const rule=(selector,props)=>selector+'{'+Object.entries(props).filter(([,v])=>v).map(([k,v])=>k+':'+v+'!important').join(';')+'}';
 const font=new Map([['sans','system-ui,sans-serif'],['mono','monospace'],['rounded','ui-rounded,system-ui'],['serif','serif']]).get(s.font);
 const elevation=num('bubbleElevation',0,4);
 const bubble='#feed .bubble:not(.art)';
 return rule('html main',{'--canvas':color('background'),'--panel':color('surface'),'--text':color('text'),'--brand':color('accent'),'--muted':color('muted'),'--sent':color('outgoing'),'--chip':color('incoming'),'font-size':num('textScale',90,115,'%'),'font-family':font})+
 rule('html main header,html #together',{background:color('header')})+rule('html #composer',{background:color('composer')})+
 rule('html #together,html #inbox .threadRow',{'border-radius':num('cardRadius',8,32)})+
 rule(bubble,{'font-family':font,'font-size':num('bubbleFontSize',12,20),'border-radius':num('bubbleRadius',6,32),'max-width':num('bubbleWidth',55,85,'%'),'margin-top':num('bubbleGap',2,12),'padding-inline':num('bubblePaddingX',8,18),'padding-block':num('bubblePaddingY',6,14),'box-shadow':elevation?(s.bubbleElevation?'0 '+elevation+' 8px #0002':'none'):'',border:color('bubbleBorder')||s.bubbleShape==='outline'?'1px solid '+(color('bubbleBorder')||'currentColor'):s.bubbleShape==='solid'?'none':''})+
 rule(bubble+'.mine',{color:color('outgoingText'),background:color('outgoing')})+rule(bubble+':not(.mine)',{color:color('incomingText'),background:color('incoming')});
}
function connectStudio(auth){
 const controller=new AbortController(),{signal}=controller,style=typeof CSSStyleSheet!=='undefined'&&CSSStyleSheet.prototype.replaceSync&&'adoptedStyleSheets' in document?new CSSStyleSheet():null;
 if(style)document.adoptedStyleSheets=[...document.adoptedStyleSheets,style];
 let current='',busy=false,last=0,urls=[],played=false;
 const started=Date.now();
 const clear=()=>{urls.forEach(url=>URL.revokeObjectURL(url));urls=[]};
 async function refresh(){
  if(signal.aborted||busy||document.hidden||Date.now()-last<15000)return;
  busy=true;last=Date.now();
  try{
   const get=asset=>auth.link('/studio',JSON.stringify({asset}),{},signal);
   const {config:c,version}=await (await get()).json();
   if(signal.aborted||c?.schema!==1||typeof c.enabled!=='boolean'||!Array.isArray(c.assets))return;
   const key=version+'-'+season();
   if(current===key)return;
   const cfg=c.enabled?c:{},s=cfg.style||{};
   const mode=new Map([['oled','OLED'],['dark','Dark'],['light','Light']]).get(cfg.theme);
   document.documentElement.dataset.mode=mode||localStorage.getItem('ourspace-theme')||'Light';
   syncIcon();
   const icon=studioIcon(cfg.launcherIcon);
   let rules=studioCSS(s);style?.replaceSync(rules);clear();
   const role=cfg.holiday==='off'||cfg.splash==='original'?'splash':seasons.includes(cfg.splash)?cfg.splash:season()==='original'?'splash':season();
   const effect=cfg.holiday==='off'?'none':!cfg.animation||cfg.animation==='local'?({christmas:'snowfall',new_year:'fireworks'}[role]):cfg.animation;
   async function image(role){
    const id=cfg.assets?.find(x=>x.role===role)?.id;
    if(!/^[0-9a-f]{64}$/.test(id||''))return '';
    const blob=await (await get(id)).blob();
    if(signal.aborted||blob.size>8388608||!/^image\/(png|jpeg|webp)$/.test(blob.type))return '';
    const url=URL.createObjectURL(blob);urls.push(url);return url;
   }
   const wall=s.wallpaper==='image'?image('wallpaper').catch(()=>null):Promise.resolve('');
   if(!played){
    played=true;
    const src=await image(role).catch(()=>'')||(role!=='splash'&&await image('splash').catch(()=>''))||'studio-'+(seasons.includes(cfg.splash)&&cfg.holiday!=='off'?cfg.splash:cfg.holiday==='off'?'original':icon)+'.png';
    if(Date.now()-started<2200)intro(src,effect,signal);
   }
   const url=await wall;
   if(signal.aborted)return;
   if(url||s.wallpaper==='solid')rules+='#wall img{display:none}#wall{background:'+(url?'url("'+url+'") center/cover': 'var(--canvas)')+'!important}';
   style?.replaceSync(rules);
   if(url!==null)current=key;
  }catch{}finally{busy=false}
 }
 const timer=setInterval(refresh,60000);
 document.addEventListener('visibilitychange',refresh,{signal});window.addEventListener('online',refresh,{signal});refresh();
 return ()=>{controller.abort();clearInterval(timer);clear();if(style)document.adoptedStyleSheets=document.adoptedStyleSheets.filter(x=>x!==style);studioIcon();document.documentElement.dataset.mode=localStorage.getItem('ourspace-theme')||'Light';syncIcon()};
}
let stopStudio,stopMedia;
studioIcon();

function switchMode(session){
  stopMedia?.();stopMedia=null;stopStudio?.();stopStudio=null;
  stopSelection();
 document.querySelector('dialog.portraitView')?.close();closeReader();reader.stop();book.stop();capture.stop();
  sideMedia?.close();gallery.clear();clearPhotoCache();clearViewer();if(cloud!==session)stopCloudUpload(cloud);cloud=session;clearTimeout(clockTimer);layout.reset();$('relock').hidden=true;$('body').replaceChildren();refreshProfile();if(session)showChat();version++;rows=[];reset();$('draft').value=$('search').value='';syncComposer();onlyPins=false;
  $('video').hidden=!cloud;$('more').hidden=false;$('lockchat').hidden=!cloud;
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
 qrCanvas(pair.payload,canvas,'./hamstah-192.png');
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
 if(!validSessionToken(token)||!uid||!peer||uid===peer)throw Error('Account verification failed.');
 await storedSession('set',{token});
 let session,closed=false;
 async function finish(remote){
  if(closed)return;closed=true;stopCloudUpload(session);
  try{if(!remote)await request(endpoint,token,'logout',{},AbortSignal.timeout(6000))}
  catch{notice('Signed out locally. Revoke the browser on your phone too.')}
  finally{await (await session?.photoCache)?.clear().catch(()=>{});await storedSession('clearIf',token)}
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
 const activeCloud=session;
 session.photoCache=cloudPhotoCache(token).catch(()=>null);
 session.driveFetch=async(method,path='',body,signal)=>{
  if(closed||cloud!==activeCloud)throw Error('Your linked session ended.');
  const headers={Authorization:'Bearer '+token,'X-Account':uid};
  if(body!==undefined)headers['Content-Type']=(body instanceof Blob||body instanceof ArrayBuffer||ArrayBuffer.isView(body))?'application/octet-stream':'application/json';
  return fetch('https://hamstah-drive.thirdylacson69.workers.dev/web/files'+path,{method,headers,body,signal,cache:'no-store',redirect:'error'});
 };
 session.account=async(action,data={})=>(await auth.link('/account/'+action,JSON.stringify(data))).json();
 session.anniversary=anniversary;cancelQR();close();switchMode(session);stopStudio=connectStudio(auth);stopMedia=connectMedia(auth,()=>{if(cloud===session)render()});connectUploads(session,token,uid,notice);
 session.listen(data=>{if(cloud===session){rows=data;render()}},()=>{if(cloud===session)refreshProfile()},()=>{if(cloud===session)exitPrivate()});
}
async function restore(){
 let saved;
 try{
  saved=await storedSession('get');
  if(!saved||cloud)return;
  if(!validSessionToken(saved.token)){await storedSession('clearIf',saved.token);return}
  const account=await request(endpoint,saved.token,'status',{},AbortSignal.timeout(8000));
  if(account.active&&!cloud)await enterLinked({...account,token:saved.token});
 }catch(e){if(e.status===401&&saved){await (await cloudPhotoCache(saved.token).catch(()=>null))?.clear().catch(()=>{});await storedSession('clearIf',saved.token);}else notice('Unable to restore session. Reconnect and refresh.')}
 finally{restoring=false}
}

function emailLogin(){
 const email=el('input'),password=el('input'),msg=el('small');
 email.type='email';email.autocomplete='username';email.placeholder='Email';
 password.type='password';password.autocomplete='current-password';password.placeholder='Password';
 for(const field of [email,password]){field.required=true;field.setAttribute('aria-label',field.placeholder)}
 msg.setAttribute('role','status');
 const controller=new AbortController();
 $('sheet').addEventListener('close',()=>{controller.abort();password.value='';code.value='';pending=null}, {once:true});
 let busy=false,pending=null;
 const submit=btn('Log in',go,'go');
 const code=el('input');code.type='text';code.inputMode='numeric';code.autocomplete='one-time-code';code.maxLength=6;code.placeholder='6-digit code';code.setAttribute('aria-label','Email verification code');
 const verify=btn('Verify code',go,'go'),restart=btn('Use email and password again',()=>{controller.abort();code.value='';pending=null;emailLogin()});
 const qr=btn('Back to QR code',close);
 async function api(action,body){
  const res=await fetch(endpoint+'/pair/email/'+action,{method:'POST',redirect:'error',cache:'no-store',
    signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!res.ok)throw Error(res.status===429?'Too many attempts. Wait before trying again.':
   res.status>=500?'Email sign-in unavailable. Try QR login.':action==='verify'?'Incorrect, expired or already used code.':'Check your email and password.');
  return res.json()
 }

 async function go(){
  if(busy)return;
  if(!pending&&(!email.reportValidity()||!password.reportValidity()))return;
  if(pending&&!/^\d{6}$/.test(code.value.trim())){msg.textContent='Enter the 6-digit code.';code.focus();return}
  if(pending&&Date.now()>=pending.expires){msg.textContent='Code expired. Start again.';return}
  busy=submit.disabled=email.disabled=password.disabled=verify.disabled=code.disabled=restart.disabled=true;
  msg.textContent=pending?'Verifying…':'Signing in…';
  try{
   const session=pending?await api('verify',{uid:pending.uid,challenge:pending.challenge,code:code.value.trim()}):
    await api('login',{email:email.value.trim(),password:password.value});
   if(controller.signal.aborted||!$('sheet').open)return;
   if(session.verificationRequired){
    if(typeof session.challenge!=='string'||!session.uid||!Number.isFinite(session.expires))throw Error('Verification unavailable. Try again.');
    pending=session;password.value='';
    form.replaceChildren(el('h2','Check your email'),el('p','Enter the six-digit code sent to your email. It expires in 5 minutes.'),field('Verification code',code),verify,msg,restart,qr);
    msg.textContent='Code sent. Check your inbox or spam.';code.disabled=false;code.focus();return;
   }
   await enterLinked(session);
  }catch(e){
   if(!controller.signal.aborted)msg.textContent=e instanceof TypeError?'Check your connection and try again.':e.message;
  }
  finally{password.value='';code.value='';busy=submit.disabled=email.disabled=password.disabled=verify.disabled=code.disabled=restart.disabled=false}
 }
 for(const f of [email,password,code])f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go()}};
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
const chatFonts=['Roboto,system-ui,sans-serif','"Arial Rounded MT Bold","Trebuchet MS",system-ui','"Roboto Light","Segoe UI Light",sans-serif','Consolas,monospace','Georgia,serif','"Times New Roman",serif','"Segoe Script","Brush Script MT",cursive','"Comic Sans MS",casual,cursive'];
const fontKey=()=> 'ourspace-font-'+mine();
function setFace(node,n){
 node.style.fontFamily=chatFonts[n]||chatFonts[0];
 node.style.fontWeight=n===1||n===4?'700':n===2?'300':'400';
}
function customize(){
 const session=cloud,tabs=el('div',null,'customTabs'),choices=el('div',null,'customGrid'),input=el('input'),footer=el('div',null,'customActions');
 const initialSkin=session.appearance().style[session.uid]||0,initialFace=Number(localStorage.getItem(fontKey()))||0;
 let face=initialFace,skin=initialSkin,photo,section=0;
 const preview=btn('Preview',()=>{
  const box=el('div',null,'chatPreview'),sample=el('div',$('contactName').textContent,'bubble mine');
  if(skin)sample.dataset.skin=skin;setFace(sample,face);
  if(photo!=='' )portrait(box,{cover:photo??session.appearance().wallpaper?.image},true);
  box.append(sample);box.onclick=()=>paint(section);choices.replaceChildren(box);
 });
 const apply=btn('Apply',async()=>{
  if(session!==cloud)return;
  apply.disabled=true;
  if(photo!==undefined)await session.background(photo);
  if(session!==cloud||!tabs.isConnected)return;
  if(skin!==initialSkin)await session.skin(skin);
  if(session!==cloud||!tabs.isConnected)return;
  localStorage.setItem(fontKey(),String(face));render();close();
 });
 input.type='file';input.accept='image/*';
 input.onchange=guard(async()=>{
  if(!input.files[0])return;
  const data=await encodePhoto(input.files[0],'wall');
  if(session===cloud&&tabs.isConnected){photo=data;paint(0)}
 });
 function paint(i){
  section=i;choices.replaceChildren();choices.classList.toggle('themeGrid',!i);choices.classList.toggle('fontGrid',i===1);choices.scrollTop=0;
  apply.disabled=photo===undefined&&skin===initialSkin&&face===initialFace;
  for(const [j,tab] of Array.from(tabs.children).entries())tab.setAttribute('aria-pressed',String(i===j));
  const labels=[['Current','Upload'],['Default','Bubble','Deco','Editor','Poster','Serif','Signature','Casual'],['Default','Luca','Sora','Ruca']][i];
  labels.forEach((label,j)=>{
   const n=i===2&&j?j+10:j;
   const item=btn('',()=>{
    if(!i&&j){input.click();return}
    if(!i)photo=undefined;else if(i===1)face=n;else skin=n;
    paint(i);
   });
   const tile=el('span');
   if(!i){
    if(!j&&$('wall').firstElementChild)portrait(tile,{cover:session.appearance().wallpaper?.image},true);
    if(j&&photo)portrait(tile,{cover:photo},true);else if(j)tile.textContent='+';
   }else if(i===1){tile.textContent=label;setFace(tile,j)}
   else{tile.className='bubble mine';if(n)tile.dataset.skin=n}
   if(i===1)item.append(tile);else item.append(tile,el('small',label));item.setAttribute('aria-pressed',String(i===2?n===skin:i===1?n===face:j===Number(!!photo)));choices.append(item);
  });
  if(!i&&$('wall').firstElementChild)choices.append(btn('Restore default wallpaper',()=>{photo='';paint(0)}));
 }
 ['Theme','Font','Bubbles'].forEach((label,i)=>tabs.append(btn(label,()=>paint(i))));
 const modes=el('div',null,'row modes');for(const t of ['Light','Dark','OLED'])modes.append(btn(t,()=>{theme(t);syncIcon();for(const child of modes.children)child.classList.toggle('go',child.textContent===t)},document.documentElement.dataset.mode===t?'go':''));
 footer.append(preview,apply);panel('Customise',tabs,choices,footer);footer.prepend(modes);paint(0);
}
const prefPaths=['M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4','M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2zM3 18l6-6 5 5 4-5 4 5M7 7a2 2 0 1 0 .01 0','M12 22C7 17 2 13 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 5-5 9-10 14Z','M2 5h7l3 3h10v12H2zM2 10h20','M5 4h14v12H5zM2 20h20','M5 10h14v12H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v3'];
async function accountPage(kind,logout){
 const owner=cloud,devices=kind==='devices',title=devices?'Devices':'Storage & sync';
 const box=el('section',null,'accountView'),list=el('div'),status=el('small','Loading…');
 const reload=()=>accountPage(kind,logout),refresh=btn('Refresh',reload);
 const live=()=>cloud===owner&&box.isConnected&&$('sheet').open;
 const time=x=>x&&Number.isFinite(+new Date(x))?new Date(x).toLocaleString():'Unavailable';
 const size=n=>{if(!Number.isFinite(n))return 'Unavailable';let i=0;while(n>=1000&&i<4){n/=1000;i++}return Number(n.toFixed(2))+' '+['B','KB','MB','GB','TB'][i]};
 function card(label,value){
  const c=el('section',null,'accountCard');c.append(el('strong',label));if(value)c.append(el('span',value));list.append(c);return c;
 }
 const actions=el('div',null,'row');actions.append(btn('‹ Settings',preferences),refresh);refresh.disabled=true;
 box.append(actions,status,list);panel(title,box);
 try{
  const data=await owner.account(kind);if(!live())return;
  if(devices){
   status.textContent=data.devices.length+' linked web sessions';
   for(const d of data.devices.sort((a,b)=>Number(b.current)-Number(a.current)||b.createdAt-a.createdAt)){
    const c=card(d.label==='OurSpace Web'?'Hamstah Web':d.label,d.current?'This browser':'Linked browser');
    for(const t of [d.device,d.area,d.ip?'IP · '+d.ip:'','Linked · '+time(d.createdAt),'Expires · '+time(d.expires)])if(t)c.append(el('small',t));
    const remove=btn(d.current?'Log out':'Unlink device',()=>{
     const choice=el('div',null,'row');
     choice.append(btn('Cancel',()=>choice.replaceWith(remove)),btn('Confirm log out',async()=>{
      if(!live())return;
      choice.querySelectorAll('button').forEach(b=>b.disabled=true);
      try{if(d.current)return await logout();
       const result=await owner.account('unlink',{id:d.id});if(!result.ok)throw Error();
       if(live())await reload();
      }catch{if(live()){choice.replaceWith(remove);status.textContent='Could not confirm sign-out. Refresh to check.'}}
     }));remove.replaceWith(choice);
    });c.append(remove);
   }
  }else{
   status.textContent=(data.cached?'Cached report · ':'Updated · ')+time(data.measuredAt);
   for(const p of data.providers){
    const known=Number.isFinite(p.usedBytes),cap=p.capacityBytes;
    const c=card(p.name,size(p.usedBytes)+(known&&cap?' / '+size(cap):''));
    if(known&&cap){const bar=el('progress');bar.max=cap;bar.value=p.usedBytes;bar.setAttribute('aria-label',p.name);c.append(bar,el('small',size(Math.max(0,cap-p.usedBytes))+' remaining'))}
    if(p.id==='firebase')c.append(el('small','Estimate from synced messages only. Other Firebase data is excluded.'));
    else if(p.estimated)c.append(el('small','Estimated logical size'));
    if(p.measuredAt)c.append(el('small','Measured · '+time(p.measuredAt)));
   }
   const sync=card('Sync status',data.messages?data.messages.count+' indexed messages':'Message count unavailable');
   if(data.migration)sync.append(el('small',data.migration.indexed+' indexed media · '+data.migration.duplicatesPending+' duplicates pending · '+data.migration.deletedCopiesPending+' deletions pending'));
   sync.append(el('small','App storage allowances exclude bandwidth and other projects. Provider reports may be delayed.'));
   const local=await navigator.storage?.estimate?.().catch(()=>null);if(!live())return;
   card('Browser storage',size(local?.usage));
   list.append(btn(owner.locked?'Locked media & files':'Shared media & files',()=>showGallery()));
  }
 }catch(e){if(live())status.textContent='Report unavailable. Check your connection and refresh.'}
 finally{refresh.disabled=false}
}
function preferences(){
 const root=el('section',null,'apkPrefs');
 const group=t=>root.append(el('h3',t));
 function row(i,title,fn,sub){
  const button=btn('',fn,'prefItem p'+i),label=el('span',title),icon=el('i');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',prefPaths[i]);svg.append(path);icon.append(svg);
  if(sub)label.append(el('small',sub));
  button.append(icon,label,el('span',i===2?'':'›','prefEnd'));root.append(button);return button;
 }
 group('YOUR SPACE');
 row(0,'Edit profile & mood',profiles);
 group('DATA');
 row(3,'Storage & sync',()=>accountPage('storage'));
 group('ACCOUNT');
 const logout=async()=>{await cloud.logout();close();switchMode(null);await startLogin()};
 row(4,'Devices',()=>accountPage('devices',logout),'Manage connected devices');
 row(5,'Log out',logout);
 panel('Settings',root);
}
$('menu').onclick=()=>{
  if(cloud)return preferences();
  const modes=el('div',null,'row modes');for(const t of ['Light','Dark','OLED'])modes.append(btn(t,()=>{theme(t);$('menu').click()},document.documentElement.dataset.mode===t?'go':''));
  panel('Settings',el('strong','Appearance'),modes,cloud?btn('Edit profile',profiles):btn('Local files',album),...(cloud?[btn(cloud.locked?'Locked media & files':'Shared media & files',showGallery),btn(cloud.locked?'Lock & exit':'Locked chat',()=>{close();$('lockchat').click()})]:[]),cloud?btn('Sign out',async()=>{await cloud.logout();close();switchMode(null);await startLogin()}):btn('Connect Hamstah',()=>{close();return startLogin()}),el('small',cloud?'Sign out before leaving a shared device. Online messages are separate from local messages.':'Local messages and attachments are visible to anyone using this browser profile.'));
};
$('video').onclick=guard(()=>cloud.start(true));
$('video').oncontextmenu=e=>{e.preventDefault();if(cloud)panel('Call',btn('Voice call',()=>{close();return cloud.start(false)}),btn('Video call',()=>{close();return cloud.start(true)}))};
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?v=293',{updateViaCache:'none'}).catch(()=>notice('Offline installation unavailable.'));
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

{
 const avatar=$('avatar');
 let press=null,skipClick=false;
 avatar.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  skipClick=false;
  press={id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp};
  avatar.setPointerCapture?.(e.pointerId);
 });
 function cancelPress(e){
  if(press?.id!==e.pointerId)return;
  press=null;skipClick=true;
 }
 avatar.addEventListener('pointermove',e=>{
  if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12)cancelPress(e);
 });
 avatar.addEventListener('pointercancel',cancelPress);
 avatar.addEventListener('lostpointercapture',cancelPress);
 avatar.addEventListener('contextmenu',e=>e.preventDefault());
 avatar.addEventListener('dragstart',e=>e.preventDefault());
 avatar.addEventListener('pointerup',e=>{
  if(press?.id!==e.pointerId)return;
  const held=e.timeStamp-press.start>=500;
  press=null;
  if(held){skipClick=true;book.music()}
 });
 avatar.onclick=e=>{
  if(skipClick&&e.detail!==0){skipClick=false;return}
  skipClick=false;
  layout.openDetails();
 };
 avatar.addEventListener('keydown',e=>{
  if(e.key===' '&&e.shiftKey){e.preventDefault();if(!e.repeat)book.music()}
 });

}
function dateKey(){return 'ourspace-date-'+mine()}
let clockTimer;
function counter(){
 clearTimeout(clockTimer);
 if(!cloud)return;
 const date=localStorage.getItem(dateKey())||cloud.anniversary;
 const value=elapsed(date,manilaDay());
 $('holiday')?.toggleAttribute('hidden',new Date().getMonth()!==11||!!cloud?.locked);
 $('days').textContent=value?.days?'♡ '+String(value.days).replace(/^♡\s*/,''):'Hamstah';
 $('period').textContent=value?.period||'Set your anniversary';
 $('since').textContent=value?.since||'Choose date';
 clockTimer=setTimeout(counter,30000);
}
$('together').onclick=guard(reader.story);
function anniversary(){
 reader.pause();book.pause();
 const date=el('input');date.type='date';date.max=manilaDay();date.value=localStorage.getItem(dateKey())||cloud.anniversary||'';
 panel('Days together',el('small','Use the app anniversary or choose a date for this browser.'),date,btn('Save',()=>{
  if(!date.reportValidity()||!date.value)return;
  localStorage.setItem(dateKey(),date.value);counter();close()
 },'go'),btn('Use app date',()=>{localStorage.removeItem(dateKey());counter();close()}))
};
guard(async()=>{syncIcon();$('email').disabled=true;await restore();$('email').disabled=false;if(!cloud)await startLogin()})();
function profileWeb(raw){
 const v=String(raw??'').trim();if(!v)return '';
 if(/^[\/]|^https?:\/{3}|^https?:(?!\/\/)/i.test(v)||/[\s\\]/.test(v)||/^(?!https?:)[a-z][\w+.-]*:/i.test(v)&&!/^[\w.-]+\.\w+:\d+(?:\/|$)/.test(v))return null;
 try{
  const u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);
  if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port==='0'||!/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname)||u.href.length>2048)return null;
  return u.href;
 }catch{return null}
}
function siteBadge(host){
 const brands=[
 ['facebook.com fb.com fb.watch','Facebook','f','#1877f2'],['instagram.com','Instagram','◎','linear-gradient(35deg,#f7ae35,#e42a70,#8037d3)'],
 ['tiktok.com','TikTok','♪','#111'],['youtube.com youtu.be','YouTube','▶','#f00'],['x.com twitter.com','X','𝕏','#111'],
 ['github.com','GitHub','GH','#25292e'],['spotify.com','Spotify','≋','#138c43'],['t.me','Telegram','➤','#229ed9'],['threads.net','Threads','@','#151515'],['messenger.com','Messenger','ϟ','#654cf6'],['pinterest.com','Pinterest','P','#c91428']];
 return brands.find(([sites])=>sites.split(' ').some(s=>host===s||host.endsWith('.'+s)))||['',host.replace(/^www\./,''),'↗','#536682'];
}
function showPortrait(who,source){
 document.querySelectorAll('dialog.portraitView[open]').forEach(d=>d.close());
 if(!cloud)return;
 const profile=cloud.profiles()[who]||{},dialog=el('dialog',null,'portraitView'),face=el('div',null,'portraitPhoto'),links=el('div',null,'portraitLinks');
 const back=btn('←',()=>dialog.close());back.setAttribute('aria-label','Back to profile');
 dialog.setAttribute('aria-label',profile.nickname||'Profile');portrait(face,profile);
 for(let i=1;i<=4;i++){
  const url=profileWeb(profile['link'+i]);if(!url)continue;
  const host=new URL(url).hostname,[,label,glyph,color]=siteBadge(host);
  const a=el('a'),icon=el('b',glyph),caption=el('span',label);
  icon.style.background=color;icon.setAttribute('aria-hidden','true');
  const paths={
   Instagram:'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17.5 6.5h.1',
   Spotify:'M4 8q9-3 16 1M5 12q8-2.5 14 1M6 16q6-2 11 1',
   TikTok:'M14 4v12a4 4 0 1 1-4-4M14 4q1 5 6 5',
   YouTube:'M9 6l10 6-10 6z',Facebook:'M14 24V14h3l.6-4H14V7c0-1 .5-1.6 1.8-1.6H18V2a17 17 0 0 0-3-.3c-3.4 0-5 2-5 5V10H7v4h3v10Z',
   Telegram:'M2 11 22 3 18 21 11 16 8 19 7 14 18 7 6 13Z',
   Messenger:'M3 15 10 8 14 11 21 7 14 16 10 13Z'
  };
  if(paths[label]){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width',24);svg.setAttribute('height',24);path.setAttribute('d',paths[label]);
   if(['Instagram','TikTok','Spotify'].includes(label)){path.setAttribute('fill','none');path.setAttribute('stroke','white');path.setAttribute('stroke-width',label==='TikTok'?3:2);path.setAttribute('stroke-linecap','round')}
   else path.setAttribute('fill','white');
   svg.append(path);icon.replaceChildren(svg);
  }
  a.href=url;a.rel='noopener noreferrer';a.target='_blank';a.title=url;a.setAttribute('aria-label',label+' · '+url);
  a.append(icon,caption);links.append(a);
  let timer,copied=false,x,y;
  const cancel=()=>clearTimeout(timer);
  a.onpointerdown=e=>{cancel();copied=false;if(e.button!==0)return;x=e.clientX;y=e.clientY;timer=setTimeout(async()=>{
   copied=true;try{await navigator.clipboard.writeText(url);caption.textContent='Copied'}catch{caption.textContent='Copy failed'}
   setTimeout(()=>caption.textContent=label,1400)
  },520)};
  a.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>9)cancel()};
  a.onpointerup=a.onpointerleave=a.onpointercancel=cancel;
  a.oncontextmenu=e=>{if(copied)e.preventDefault()};
  a.onclick=e=>{if(copied){e.preventDefault();copied=false}};
  dialog.addEventListener('close',cancel,{once:true});
 }
 dialog.append(back,face,links);document.body.append(dialog);
 const anchor=source?.closest('#inbox,#sheet')||$('details');
 const dock=widePanel.matches;
 const releaseDock=dock&&anchor===$('inbox')?alignStory(dialog,anchor):null;
 const leave=()=>dialog.close();
 const escape=e=>{if(e.key==='Escape'&&!document.querySelector('dialog:modal')){e.preventDefault();e.stopImmediatePropagation();leave()}};
 if(dock){
  if(anchor===$('details')&&!document.querySelector('main.details'))layout.openDetails();
  dialog.classList.add('portraitDock');
  if(anchor===$('inbox'))dialog.classList.add('portraitLeft');
  dialog.show();
  document.addEventListener('keydown',escape,true);
 }else dialog.showModal();
 widePanel.addEventListener('change',leave);
 dialog.addEventListener('close',()=>{
  releaseDock?.();widePanel.removeEventListener('change',leave);
  document.removeEventListener('keydown',escape,true);
  dialog.remove();
 },{once:true});
}
function bindPortrait(node,who){
 node.title='View profile photo and links';
 if(!node.closest('button')){node.tabIndex=0;node.setAttribute('role','button');node.setAttribute('aria-label',node.title);
 node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();showPortrait(who,node)}}}
 node.onclick=e=>{e.stopPropagation();showPortrait(who,node)};
}
bindPortrait($('bigFace'),1);bindPortrait($('ownFace'),0);
function profiles(){
  const [me]=cloud.profiles();
  const name=el('input'),bio=el('textarea');
  name.placeholder='Nickname';name.maxLength=40;name.value=me.nickname||'';
  bio.placeholder='Bio';bio.value=me.motto||'';bio.maxLength=160;
  const face=el('div',null,'avatar'),changes={},owner=cloud;
  portrait(face,me);bindPortrait(face,0);
  const pick=()=>{
   const input=el('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';
   input.onchange=guard(async()=>{if(input.files[0]){
    changes.avatar=await encodePhoto(input.files[0],false);
    if(owner===cloud&&editor.isConnected){
     portrait(face,{...me,...changes});
    }
   }});input.click()
  };

  name.setAttribute('aria-label','Nickname');bio.setAttribute('aria-label','Bio');
  const editor=el('section',null,'profileEditor'),fields=el('div'),bar=el('div');
  const full=el('span',me.name||me.displayName||me.nickname||'');
  for(const [title,node] of [['Name',full],['Nickname',name],['Bio',bio]]){
   const field=el('label',title);field.append(node);fields.append(field);
  }
  const mood=el('section',null,'moodPanel'),head=el('div'),grid=el('div',null,'moodGrid');
  const current=Date.now()-Number(me.moodAt)<86400000?String(me.emoji||''):'';
  const options=new Map();
  function choose(value,save=true){
   if(save){changes.emoji=value;changes.moodAt=value?Date.now():0}
   for(const [key,b] of options)b.setAttribute('aria-pressed',String(key===value));
  }
  const clear=btn('No mood',()=>choose(''));options.set('',clear);
  head.append(el('span','Mood · 24 hours'),clear);
  grid.setAttribute('role','group');grid.setAttribute('aria-label','Choose mood');
  for(const value of new Set(['🥰','😆','😮','😢','😡','❤️','😊','😴','🥺','😍',current])){
   if(!value)continue;
   const b=btn(value,()=>choose(value));options.set(value,b);grid.append(b);
  }
  choose(current,false);mood.append(head,grid);
  const links=[];
  for(let i=1;i<=4;i++){
   const field=el('label','Link '+i+' of 4 · Optional'),input=el('input');
   input.placeholder='https://';input.inputMode='url';input.autocapitalize='none';input.spellcheck=false;
   input.value=me['link'+i]||'';input.oninput=()=>input.setCustomValidity('');
   links.push(input);field.append(input);fields.append(field);
  }
  fields.append(mood);
  const change=btn('Change profile photo',pick);
  editor.append(face,change,fields,bar);
  bar.append(btn('Cancel',close),btn('Save profile',async()=>{
    if(!name.value.trim())throw Error('Nickname required.');
    if(owner!==cloud)return;
    const patch={...changes};
    for(const [i,input] of links.entries()){
     const key='link'+(i+1);if(input.value===(me[key]||''))continue;
     const url=profileWeb(input.value);
     if(url===null){input.setCustomValidity('Enter a valid website address up to 2048 characters.');input.reportValidity();return}
     patch[key]=url||null;
    }
    try{await owner.edit(name.value.trim(),bio.value.trim(),patch)}
    catch{notice('Could not save profile. Please try again.');return}
    if(owner===cloud&&editor.isConnected){close();notice('Profile saved.')}
  },'go'));
  panel('Edit profile',editor);
}
function album(){
  const entries=rows.filter(m=>m.file).reverse();
  panel('Local files',el('small',entries.length+' attachments'),...entries.map(m=>btn(m.file.name,()=>actions(m))));
}
function resetChannel(){
 sideMedia?.close();
 stopSelection();
 document.querySelector('dialog.portraitView')?.close();closeReader();reader.stop();book.stop();capture.stop();
 clearViewer();clearPhotoCache();gallery.clear();rows=[];reset();clearTimeout(seenTimer);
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


{
 const panel=$('call'),local=$('self'),remote=$('remote');

 const art={"more":"<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><circle cx=\"4\" cy=\"12\" r=\"1.4\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\"/><circle cx=\"20\" cy=\"12\" r=\"1.4\"/></svg>","cam":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"6\" width=\"13\" height=\"12\" rx=\"2.5\"/><path d=\"M16 10l5-3v10l-5-3\"/></svg>","speaker":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 9h4l4-4v14l-4-4H3z\"/><path class=\"speaker-waves\" d=\"M15 8a6 6 0 010 8M18 5a10 10 0 010 14\"/><path class=\"speaker-off\" d=\"M16 9l5 6m0-6-5 6\"/></svg>","mute":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\"/><path d=\"M5 11v1a7 7 0 0014 0v-1M12 19v3m-3 0h6\"/><path class=\"mode-mark\" d=\"M4 4l16 16\"/></svg>","end":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7 3.1c.6-.2 1.2.1 1.5.6l2 3.5c.3.5.2 1.1-.2 1.5l-1.6 1.6a14 14 0 005 5l1.6-1.6c.4-.4 1-.5 1.5-.2l3.5 2c.5.3.8.9.6 1.5-.5 2.1-1.9 3.4-4 3.4-5.6-.2-13.1-7.7-13.3-13.3 0-2.1 1.3-3.5 3.4-4z\"/></svg>","flip":"<svg viewBox=\"0 0 24 24\"><path d=\"M3 7h4l2-3h6l2 3h4v13H3zM8 13a4 4 0 0 1 7-3l1 2m0-3v3h-3m3 2a4 4 0 0 1-7 2l-1-2m0 3v-3h3\"/></svg>","flash":"<svg viewBox=\"0 0 24 24\"><path d=\"M13 2L4 14h7l-1 8 10-12h-7z\"/></svg>","share":"<svg viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"4\" width=\"20\" height=\"14\" rx=\"3\"/><path d=\"M8 21h8m-4-7V8m-3 3 3-3 3 3\"/></svg>","accept":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7 3.1c.6-.2 1.2.1 1.5.6l2 3.5c.3.5.2 1.1-.2 1.5l-1.6 1.6a14 14 0 005 5l1.6-1.6c.4-.4 1-.5 1.5-.2l3.5 2c.5.3.8.9.6 1.5-.5 2.1-1.9 3.4-4 3.4-5.6-.2-13.1-7.7-13.3-13.3 0-2.1 1.3-3.5 3.4-4z\"/></svg>"};
 const nav=panel.querySelector('nav'),menu=document.createElement('section');
 menu.id='callMenu';panel.append(menu);
 function control(id,label,parent){
  const b=document.createElement('button');b.type='button';b.id='call'+id;b.title=label;b.setAttribute('aria-label',label);parent.append(b);return b;
 }
 function paint(b,id){
  if(b.firstElementChild)return;
  const svg=new DOMParser().parseFromString(art[id].replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '),'image/svg+xml').documentElement;
  b.replaceChildren(document.importNode(svg,true));
 }
 const more=control('More','More',nav),speaker=control('Speaker','Mute call audio',nav);
 paint(more,'more');paint(speaker,'speaker');
 nav.append($('accept'),more,$('cam'),speaker,$('mute'),$('end'));
 const noise=control('Noise','Noise suppression',menu);noise.textContent='Noise suppression';
 menu.append($('share'));menu.hidden=true;
 const expanded=on=>{menu.hidden=!on;more.setAttribute('aria-expanded',String(on))};
 more.onclick=()=>expanded(menu.hidden);
 speaker.onclick=()=>{remote.muted=!remote.muted;syncCall()};
 noise.onclick=async()=>{const t=local.srcObject?.getAudioTracks()[0];if(!t)return;try{await t.applyConstraints({...t.getConstraints(),noiseSuppression:!t.getSettings().noiseSuppression});syncCall()}catch{noise.textContent='Noise suppression unavailable'}};
 const video=v=>v.srcObject?.getVideoTracks().some(t=>t.readyState==='live'&&t.enabled&&!t.muted);
 function syncCall(){
  panel.classList.toggle('hasPeer',panel.open&&!!video(remote)&&remote.videoWidth>0);
  local.hidden=!panel.open||!video(local);
  speaker.hidden=more.hidden=$('mute').hidden;
  const audio=local.srcObject?.getAudioTracks()[0];
  noise.hidden=!audio?.getCapabilities?.().noiseSuppression;
  noise.setAttribute('aria-pressed',String(!!audio?.getSettings().noiseSuppression));
  if(noise.hidden&&$('share').hidden)more.hidden=true;
  if(more.hidden)expanded(false);
  speaker.setAttribute('aria-pressed',String(!remote.muted));
  speaker.title=remote.muted?'Unmute call audio':'Mute call audio';speaker.setAttribute('aria-label',speaker.title);
  for(const id of ['mute','cam','end','accept','share']){
   const b=$(id);
   if(!b.firstElementChild){
    const label=b.textContent;b.title=label;b.setAttribute('aria-label',label);
    b.setAttribute('aria-pressed',String(['Unmute','Camera','Stop sharing'].includes(label)));
    paint(b,id);if(id==='share')b.append(label==='Share'?'Share screen':label);
   }
  }
 }
 let drag,pos,timer;
 function place(x,y){
  const w=panel.clientWidth-local.offsetWidth-10,h=panel.clientHeight-local.offsetHeight-10;
  x=Math.max(10,Math.min(w,x));y=Math.max(10,Math.min(h,y));
  const r=nav.getBoundingClientRect();
  if(x<r.right+6&&x+local.offsetWidth>r.left-6)y=Math.max(10,Math.min(y,r.top-local.offsetHeight-8));
  local.style.left=x+'px';local.style.top=y+'px';pos={x,y};
 }
 local.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();expanded(false);const r=local.getBoundingClientRect();
  drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};local.setPointerCapture(e.pointerId);
 };
 local.onpointermove=e=>{if(drag?.id===e.pointerId)place(e.clientX-drag.x,e.clientY-drag.y)};
 local.onlostpointercapture=local.onpointercancel=local.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null};
 new ResizeObserver(()=>{if(panel.open&&pos&&!local.hidden)place(pos.x,pos.y)}).observe(panel);
 panel.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!more.contains(e.target))expanded(false)});
 new MutationObserver(()=>{clearInterval(timer);drag=pos=null;if(!panel.open)remote.muted=false;expanded(false);local.style.left=local.style.top='';syncCall();if(panel.open)timer=setInterval(syncCall,400)}).observe(panel,{attributes:true,attributeFilter:['open']});
 for(const v of [local,remote])v.addEventListener('playing',syncCall);
 for(const id of ['mute','cam','share','end','accept'])new MutationObserver(syncCall).observe($(id),{childList:true,attributes:true,attributeFilter:['hidden']});
 syncCall();
}
