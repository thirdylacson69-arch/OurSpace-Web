const node=(tag,cls,text)=>{
 const item=document.createElement(tag);
 if(cls)item.className=cls;
 if(text!=null)item.textContent=text;
 return item;
};
function button(label,text,run,cls){
 const b=node('button',cls,text);b.type='button';b.setAttribute('aria-label',label);b.title=label;b.onclick=run;return b;
}
function relativeTime(stamp){
 if(!(stamp>0))return 'Shared album';
 const minutes=Math.max(0,Math.floor((Date.now()-stamp)/60000));
 if(minutes<1)return 'Just now';
 const formatter=new Intl.RelativeTimeFormat('en',{numeric:'auto'});
 if(minutes<60)return formatter.format(-minutes,'minute');
 if(minutes<1440)return formatter.format(-Math.floor(minutes/60),'hour');
 if(minutes<10080)return formatter.format(-Math.floor(minutes/1440),'day');
 return new Date(stamp).toLocaleDateString();
}
function canShare(file){
 try{return typeof navigator.share==='function'&&!!navigator.canShare?.({files:[file]})}catch{return false}
}
function saveBlob(blob,name){
 const link=node('a');link.download=name;link.href=URL.createObjectURL(blob);link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
function mediaPlayer(video){
 const rail=node('div','momentRail'),elapsed=node('span'),total=node('span'),seek=node('input');
 const play=button('Play','▶',()=>{if(video.paused)video.play().catch(()=>{});else video.pause()});
 const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 function update(){
  const t=video.currentTime||0,d=Number.isFinite(video.duration)?video.duration:0;
  seek.max=d;seek.value=t;elapsed.textContent=time(t);total.textContent=time(d);
  play.textContent=video.paused?'▶':'Ⅱ';play.title=video.paused?'Play':'Pause';play.setAttribute('aria-label',play.title);
 }
 seek.type='range';seek.min=0;seek.step=.1;seek.setAttribute('aria-label','Seek');seek.oninput=()=>video.currentTime=+seek.value;
 const skip=n=>button(n<0?'Back ten seconds':'Forward ten seconds',n<0?'−10':'+10',()=>{
  if(Number.isFinite(video.duration))video.currentTime=Math.min(video.duration,Math.max(0,video.currentTime+n));
 });
 rail.append(play,skip(-10),elapsed,seek,total,skip(10));
 video.onloadedmetadata=video.ontimeupdate=video.onplay=video.onpause=video.onended=update;update();return rail;
}
function gestures(stage,frame,media,move,back,toggle,signal){
 const points=new Map(),photo=media.tagName==='IMG';
 let zoom=1,x=0,y=0,start,distance=0,multi=false,timer,last=0;
 function fit(){
  const w=media.naturalWidth||media.videoWidth,h=media.naturalHeight||media.videoHeight;
  if(!w||!h)return;
  const scale=Math.min(stage.clientWidth/w,stage.clientHeight/h);
  frame.style.width=w*scale+'px';frame.style.height=h*scale+'px';
  const maxX=Math.max(0,(w*scale*zoom-stage.clientWidth)/2),maxY=Math.max(0,(h*scale*zoom-stage.clientHeight)/2);
  x=Math.min(maxX,Math.max(-maxX,x));y=Math.min(maxY,Math.max(-maxY,y));
  frame.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
  frame.classList.toggle('magnified',zoom>1);
 }
 const observer=new ResizeObserver(fit);observer.observe(stage);
 signal.addEventListener('abort',()=>{clearTimeout(timer);observer.disconnect()},{once:true});
 media.addEventListener(photo?'load':'loadedmetadata',fit,{signal});fit();
 const gap=()=>{const [a,b]=points.values();return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
 const listen=(name,fn)=>stage.addEventListener(name,fn,{signal});
 listen('pointerdown',e=>{
  if(e.button!==0||e.target.closest('button,input,.momentRail'))return;
  stage.setPointerCapture(e.pointerId);points.set(e.pointerId,e);
  if(points.size===1){start=e;multi=false}
  else{multi=true;distance=gap();clearTimeout(timer)}
 });
 listen('pointermove',e=>{
  const old=points.get(e.pointerId);if(!old)return;
  points.set(e.pointerId,e);
  if(points.size>1){
   if(photo){const next=gap();zoom=Math.max(1,Math.min(5,zoom*next/distance));distance=next;fit()}
   return;
  }
  if(zoom>1){x+=e.clientX-old.clientX;y+=e.clientY-old.clientY;fit();return}
  const dy=e.clientY-start.clientY;
  if(!multi&&dy>24&&dy>Math.abs(e.clientX-start.clientX)*1.4){
   frame.style.transform='translateY('+dy*.55+'px)';frame.style.opacity=Math.max(.4,1-dy/Math.max(1,stage.clientHeight));
  }
 });
 function finish(e){
  if(!points.delete(e.pointerId)||points.size)return;
  frame.style.opacity='';fit();
  if(multi||e.type!=='pointerup')return;
  const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY;
  if(zoom===1&&dy>72&&dy>Math.abs(dx)*1.3)return back();
  if(zoom===1&&Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)return move(dx<0?1:-1);
  if(Math.hypot(dx,dy)>9)return;
  if(!photo)return toggle();
  clearTimeout(timer);
  if(last&&e.timeStamp-last<300){last=0;zoom=zoom>1?1:2.5;x=y=0;fit()}
  else{last=e.timeStamp;timer=setTimeout(toggle,300)}
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(type,finish);
 listen('wheel',e=>{
  if(!photo||!e.deltaY)return;
  e.preventDefault();zoom=Math.max(1,Math.min(5,zoom*Math.exp(-e.deltaY*.002)));fit();
 });
}
// Keep original photos in memory only, scoped to one active chat.
const photos=new Map();
let owner,revision,bytes=0;
export function clearPhotoCache(){
 photos.clear();bytes=0;owner=revision=undefined;
}
function cachedPhoto(session,m,part,i,read){
 if(session.locked||!m.id)return read();
 if(owner!==session||revision!==session.serial){
  clearPhotoCache();owner=session;revision=session.serial;
 }
 const key=JSON.stringify([m.id,i,part.mediaId,part.file?.fileId,m.timestamp]);
 const hit=photos.get(key);
 if(hit){photos.delete(key);photos.set(key,hit);return hit.job}
 const entry={size:0};
 entry.job=Promise.resolve().then(read).then(blob=>{
  if(photos.get(key)!==entry)return blob;
  entry.size=blob.size;bytes+=entry.size;
  while(bytes>32*1024*1024||photos.size>24){
   const first=photos.keys().next().value;
   bytes-=photos.get(first).size;photos.delete(first);
  }
  return blob;
 },error=>{if(photos.get(key)===entry)photos.delete(key);throw error});
 photos.set(key,entry);
 return entry.job;
}
export function showMoments({parts,index,grouped,m,session,valid,portrait,cameraIcon,reply,actions}){
 const dialog=node('dialog','momentsDialog'),top=node('div','momentsTop'),stage=node('div','momentsStage'),dock=node('div','momentsDock');
 const face=node('span','momentsFace'),byline=node('div','momentsByline'),own=session.uid===m.sender,profile=session.profiles()[own?0:1]||{};
 const more=node('div','momentsMenu'),edits=new Map();
 let generation=0,disposed=false,src='',media,blob,controller,overview=false,editing=false,exitEdit;
 const live=()=>!disposed&&valid()&&dialog.open;
 const fetchPart=(i,preview=false)=>{
  if(!preview&&edits.has(i))return Promise.resolve(edits.get(i));
  const part=parts[i],read=()=>part.file?session.download(m).then(r=>r.blob):session.asset(m,i,preview);
  return !preview&&part.type==='image'?cachedPhoto(session,m,part,i,read):read();
 };
 const fileName=(i,b)=>edits.has(i)?'OurSpace-edit-'+(i+1)+'.jpg':parts[i].file?.name||'OurSpace-'+m.id+'-'+(i+1)+'.'+(b.type.split('/')[1]?.replace(/[^a-z0-9]/gi,'')||(parts[i].type==='video'?'mp4':'jpg'));
 function reset(){
  generation++;controller?.abort();controller=new AbortController();
  if(media?.tagName==='VIDEO'){media.pause();media.removeAttribute('src');media.load()}
  if(src)URL.revokeObjectURL(src);
  src='';blob=media=null;more.hidden=true;menu.setAttribute('aria-expanded','false');stage.replaceChildren();
 }
 function destroy(){
  if(disposed)return;
  disposed=true;reset();edits.clear();dialog.close();dialog.remove();
 }
 function back(){
  if(editing)return exitEdit();
  if(!more.hidden){more.hidden=true;return}
  if(grouped&&!overview)return grid();
  destroy();
 }
 function answer(camera){if(live()){destroy();reply(camera)}}
 const close=button('Close viewer','×',back,'momentsClose');
 portrait(face,profile);
 byline.append(node('b','',own?'You':profile.nickname||'Partner'),node('span','',relativeTime(m.timestamp)));
 const save=button('Save photo','',()=>{if(blob&&live())saveBlob(blob,fileName(index,blob))},'momentsSave');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d','M12 3V15M8 11L12 15L16 11M4 21H20');svg.append(path);save.append(svg);
 const lens=button('Camera reply','',()=>answer(true),'momentsLens');lens.append(cameraIcon.cloneNode(true));
 const menu=button('Media options','···',()=>{more.hidden=!more.hidden;menu.setAttribute('aria-expanded',String(!more.hidden))},'momentsMore');
 const respond=button('Reply to this moment','Reply to this moment…',()=>answer(false),'momentsReply');
 const share=button('Share','Share',async()=>{
  more.hidden=true;if(!live()||!blob)return;
  const file=new File([blob],fileName(index,blob),{type:blob.type});
  try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError'&&live()){share.textContent='Could not share. Retry';more.hidden=false}}
 });
 const edit=button('Edit photo','Edit photo',()=>{
  if(!live()||!media?.naturalWidth||editing)return;
  more.hidden=true;editing=true;
  exitEdit=editor(dialog,media,result=>{
   editing=false;if(!live())return;
   if(result){edits.set(index,result);render(index)}
  });
 });
 const message=button('Message','Message',()=>{if(live()){destroy();actions()}});
 more.hidden=true;more.append(share,edit,message);dock.append(lens,respond,menu);top.append(close,face,byline,save);
 const all=button('Save all','Save all',async()=>{
  const run=generation;all.disabled=true;
  try{
   for(let i=0;i<parts.length;i++){
    if(!live()||run!==generation)return;
    all.textContent=(i+1)+' / '+parts.length;
    const data=await fetchPart(i);
    if(!live()||run!==generation)return;
    saveBlob(data,fileName(i,data));
   }
  }catch{if(live())all.textContent='Retry';return}
  finally{all.disabled=false}
  all.textContent='Save all';
 },'momentsAll');
 top.append(all);
 function mode(gridMode){
  overview=gridMode;dialog.classList.toggle('overview',gridMode);dialog.classList.remove('edge');
  face.hidden=byline.hidden=save.hidden=dock.hidden=gridMode;all.hidden=!gridMode;all.textContent='Save all';
 }
 function grid(){
  reset();mode(true);const run=generation;
  const list=node('div','momentsGrid');stage.append(list);
  const pending=[];
  parts.forEach((part,i)=>{
   const cell=button((part.type==='video'?'Video ':'Photo ')+(i+1),'',()=>render(i));
   if(part.type==='video')cell.dataset.badge='▶';
   else if(Math.min(part.width,part.height)>=720)cell.dataset.badge='HD';
   pending.push([i,cell]);list.append(cell);
  });
  async function load(){
   while(live()&&run===generation&&pending.length){
    const [i,cell]=pending.shift();
    try{
     const data=await fetchPart(i,true);if(!live()||run!==generation)return;
     const img=node('img'),url=URL.createObjectURL(data);img.alt=cell.title;
     img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url;cell.append(img);
    }catch{cell.textContent=cell.title}
   }
  }
  load();load();stage.scrollTop=0;
 }
 function move(delta){const next=index+delta;if(!overview&&!editing&&next>=0&&next<parts.length)render(next)}
 async function render(i){
  reset();mode(false);index=i;
  const run=generation,part=parts[index],video=part.type==='video';
  const current=()=>live()&&generation===run;
  save.disabled=edit.disabled=share.disabled=true;edit.hidden=video;
  save.title=video?'Save video':'Save photo';save.setAttribute('aria-label',save.title);
  stage.replaceChildren(node('span','momentsLoading','Opening…'));
  function failed(){if(current())stage.replaceChildren(button('Retry','Could not open this media. Tap to retry',()=>render(i)))}
  try{
   const data=await fetchPart(i);if(!current())return;
   blob=data;src=URL.createObjectURL(blob);media=node(video?'video':'img');
   const frame=node('div','momentsFrame');frame.append(media);stage.replaceChildren(frame);
   if(video){media.playsInline=true;stage.append(mediaPlayer(media))}
   else{
    media.alt='Photo '+(i+1)+' of '+parts.length;media.draggable=false;
    media.onload=()=>{if(current())edit.disabled=false};
    if(Math.min(part.width,part.height)>=720)frame.classList.add('hd');
   }
   media.onerror=failed;media.src=src;save.disabled=share.disabled=false;
   share.hidden=!canShare(new File([blob],fileName(i,blob),{type:blob.type}));
   const toggle=()=>{if(!more.hidden)more.hidden=true;else dialog.classList.toggle('edge')};
   gestures(stage,frame,media,move,back,toggle,controller.signal);
   if(i)stage.append(button('Previous','‹',()=>move(-1),'momentsPrev'));
   if(i+1<parts.length)stage.append(button('Next','›',()=>move(1),'momentsNext'));
   if(video)media.play().catch(()=>{});
  }catch{failed()}
 }
 dialog.setAttribute('aria-label','Our Moments');dialog.append(top,stage,dock,more);
 dialog.oncancel=e=>{e.preventDefault();back()};
 dialog.onclose=destroy;
 dialog.onkeydown=e=>{
  if(editing||e.target.tagName==='INPUT')return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
 };
 dialog.addEventListener('pointerdown',e=>{if(!more.contains(e.target)&&e.target!==menu)more.hidden=true});
 document.body.append(dialog);dialog.showModal();
 if(grouped)grid();else render(index);
 return destroy;
}

// Edits exist only in the open viewer. Save and Share use the edited copy.
function editor(dialog,image,finish){
 const root=node('section','momentEditor'),bar=node('div'),title=node('div'),work=node('div','editWork'),canvas=node('canvas'),ctx=canvas.getContext('2d');
 const tools=node('div'),colors=node('div'),range=node('input'),hint=node('small'),history=[];
 let mode='Draw',start,text='',color='#ffffff',closed=false,saving=false,crop;
 const scale=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight));
 canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
 ctx.drawImage(image,0,0,canvas.width,canvas.height);
 function leave(result){
  if(closed)return;closed=true;history.length=0;root.remove();finish(result);
 }
 function stash(){
  if(history.length===4)history.shift();
  history.push(ctx.getImageData(0,0,canvas.width,canvas.height));
 }
 function restore(data){canvas.width=data.width;canvas.height=data.height;ctx.putImageData(data,0,0)}
 title.append(node('b','','Edit Image'),node('small','','Draw, Text, or Crop'));
 bar.append(button('Close editor','‹',()=>leave()),title,button('Done','Done',()=>{
  if(saving)return;saving=true;
  if(crop)applyCrop();
  canvas.toBlob(data=>{saving=false;if(data)leave(data);else hint.textContent='Could not prepare this image.'},'image/jpeg',.95);
 }));
 const apply=button('Apply','✓ Apply',applyCrop),undo=button('Undo','↶ Undo',()=>{
  if(crop){restore(crop.data);crop=null;return}
  if(history.length)restore(history.pop());
 });
 function setMode(next){
  if(next==='Text'){const value=window.prompt('Add text',text)?.trim();if(!value)return;text=value.slice(0,300)}
  if(crop){restore(crop.data);crop=null}
  mode=next;apply.hidden=mode!=='Crop';
  for(const control of tools.children)control.setAttribute('aria-pressed',String(control.title===mode));
  hint.textContent=mode==='Draw'?'Draw with your finger. Undo removes the last stroke.':mode==='Crop'?'Drag to select an area, then tap Apply.':'Tap the photo to place your text.';
 }
 for(const label of ['Draw','Text','Crop'])tools.append(button(label,label,()=>setMode(label)));
 const pick=node('input');pick.type='color';pick.value=color;pick.setAttribute('aria-label','Custom color');pick.oninput=()=>color=pick.value;
 for(const value of ['#ffffff','#000000','#ff80ad','#86efac','#fde047','#60a5fa','#ef4444']){
  const swatch=button('Color '+value,'',()=>{color=value;pick.value=color});swatch.style.background=value;colors.append(swatch)
 }
 colors.append(pick);
 const size=node('div'),readout=node('span','','5px');range.type='range';range.min=1;range.max=40;range.value=5;range.setAttribute('aria-label','Brush size');
 range.oninput=()=>readout.textContent=range.value+'px';size.append(node('small','','BRUSH SIZE'),range,readout,undo,apply);
 function coords(e){
  const r=canvas.getBoundingClientRect();
  return [Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*canvas.width),Math.round(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*canvas.height)];
 }
 function applyCrop(){
  if(!crop)return;
  const {data,x,y,w,h}=crop;restore(data);crop=null;if(w<2||h<2)return;
  stash();restore(ctx.getImageData(x,y,w,h));hint.textContent='Crop applied. Draw, add text, or tap Done.';
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||saving)return;
  if(crop){restore(crop.data);crop=null}
  canvas.setPointerCapture(e.pointerId);start=coords(e);
  if(mode==='Crop'){crop={data:ctx.getImageData(0,0,canvas.width,canvas.height),w:0,h:0};return}
  stash();ctx.strokeStyle=ctx.fillStyle=color;ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=Number(range.value);
  if(mode==='Text'){ctx.font='bold '+Math.max(16,Number(range.value)*6)+'px sans-serif';ctx.fillText(text,...start);start=null}
  else{ctx.beginPath();ctx.moveTo(...start);ctx.lineTo(start[0]+.1,start[1]);ctx.stroke()}
 };
 canvas.onpointermove=e=>{
  if(!start||!e.isPrimary)return;
  const [x,y]=coords(e);
  if(crop){
   Object.assign(crop,{x:Math.min(start[0],x),y:Math.min(start[1],y),w:Math.abs(x-start[0]),h:Math.abs(y-start[1])});
   ctx.putImageData(crop.data,0,0);ctx.strokeStyle='white';ctx.lineWidth=3;ctx.strokeRect(crop.x,crop.y,crop.w,crop.h);
  }else{ctx.lineTo(x,y);ctx.stroke()}
 };
 canvas.onpointercancel=canvas.onpointerup=()=>start=null;
 work.append(canvas);root.append(bar,work,tools,colors,size,hint);dialog.append(root);setMode(mode);bar.firstChild.focus();
 return ()=>leave();
}
