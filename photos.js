import {filePacket} from './media.js?v=214';
export function pictures(m){
 if(m.type==='album')return Object.values(m.media||{}).slice(0,20);
 if(['image','video','voice'].includes(m.type))return [m];
 const p=filePacket(m.text);
 if(!p)return [];
 const ext=p.name.split('.').pop().toLowerCase();
 const type=/^(png|jpe?g|gif|webp|avif)$/.test(ext)?'image':/^(mov|mp4|m4v)$/.test(ext)?'video':/^(ogg|wav|m4a|mp3|webm|aac)$/.test(ext)?'voice':'';
 return type?[{type,file:p}]:[];
}
export function portrait(node,profile,cover=false){
 const value=profile?.[cover?'cover':'avatar'];
 const fallback=()=>node.textContent=cover?'':Array.from(profile?.nickname||'♡')[0];
 fallback();
 if(typeof value!=='string'||!value||value.length>524288)return;
 try{
  const data=Uint8Array.from(atob(value),c=>c.charCodeAt(0));
  const mime=data[0]===255?'jpeg':data[0]===137?'png':data[0]===82?'webp':data[0]===71?'gif':null;
  if(!mime)return;
  const img=new Image(),url=URL.createObjectURL(new Blob([data],{type:'image/'+mime}));
  img.onload=()=>URL.revokeObjectURL(url);
  img.onerror=()=>{URL.revokeObjectURL(url);if(node.contains(img))fallback()};
  img.alt=profile.nickname||'Profile';img.src=url;node.replaceChildren(img);
 }catch{fallback()}
}
export function previews(getSession,open){
 const cache=new Map(),queue=[];
 let running=0,epoch=0;
 let playback;
 function heartWave(){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 156 56');svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('class','voiceHeart');
  const top=[6,10,13,14,12,8,6,8,12,14,13,10,6],bottom=[3,6,9,12,15,18,20,18,15,12,9,6,3];
  const bars=[];
  for(let i=0;i<37;i++){
   const line=document.createElementNS(ns,'line'),x=2+i*152/36,j=i-12;
   const half=(i<3||i>33?3+i%3:3+(i*7+3)%9)/2;
   line.setAttribute('x1',x);line.setAttribute('x2',x);
   line.setAttribute('y1',24.4-(top[j]?top[j]*1.2:half));
   line.setAttribute('y2',24.4+(bottom[j]?bottom[j]*1.2:half));
   svg.append(line);bars.push(line);
  }
  let last=-1;
  return {svg,set value(ratio){
   const n=ratio>0?Math.min(36,Math.floor(ratio*36)):-1;
   if(last===n)return;
   for(let i=Math.min(last,n)+1;i<=Math.max(last,n);i++)bars[i].setAttribute('opacity',i<=n?'1':'0.69');
   last=n;
  }};
 }
 function stopAudio(){
  const a=playback;playback=null;
  if(!a)return;
  a.player.pause();if(a.url)URL.revokeObjectURL(a.url);
  a.button.textContent='▶';a.progress.value=0;a.time.textContent=a.durationLabel;
 }
 function voice(tile,message,index,part){
  const key=message.id+':'+index,button=document.createElement('span'),progress=heartWave(),time=document.createElement('span');
  const label=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
  button.textContent='▶';progress.value=0;time.textContent=message.duration?label(message.duration):'Voice';
  const durationLabel=time.textContent;tile.replaceChildren(button,progress.svg,time);tile.setAttribute('aria-label','Play or pause voice message');
  if(playback?.key===key){Object.assign(playback,{button,progress,time,durationLabel});playback.player.ontimeupdate?.();button.textContent=playback.player.paused?'▶':'Ⅱ'}
  tile.onclick=async e=>{
   e.stopPropagation();
   const session=getSession();if(!session)return;
   let a=playback;
   try{
    if(a?.key===key){
     if(!a.url)return;
     if(a.player.paused)await a.player.play();else a.player.pause();
     return;
    }
    stopAudio();
    const player=new Audio();a=playback={key,player,button,progress,time,durationLabel};
    button.textContent='…';
    const blob=part.file?(await session.download(message)).blob:await session.asset(message,index,false);
    if(playback!==a||session!==getSession())return;
    player.src=a.url=URL.createObjectURL(blob);
    player.onplay=()=>a.button.textContent='Ⅱ';
    player.onpause=()=>a.button.textContent='▶';
    player.onended=()=>{if(playback===a)stopAudio()};
    player.ontimeupdate=()=>{if(playback!==a)return;const total=Number.isFinite(player.duration)?player.duration:Number(message.duration);if(total>0)a.progress.value=player.currentTime/total;a.time.textContent=label(player.currentTime)};
    await player.play();
   }catch{if(playback===a){stopAudio();open(message,index)}}
  };
 }
 function clear(){
  stopAudio();
  epoch++;queue.length=0;observer.disconnect();
  for(const item of cache.values())if(item.src)URL.revokeObjectURL(item.src);
  cache.clear();
 }
 async function run(){
  while(queue.length&&running<3){
   const thumb=queue.shift();
   if(!thumb.isConnected)continue;
   const {message,index,part}=thumb.mediaData,session=getSession(),start=epoch;
   if(!session)continue;
   if(session.locked&&part.type==='video'&&!part.lockedPosterId){thumb.textContent='Open video';continue}
   const key=message.id+':'+index;
   running++;
   try{
    let item=cache.get(key);
    if(!item){
     item={};cache.set(key,item);
     item.job=(part.file?session.download(message).then(r=>r.blob):session.asset(message,index,true).catch(err=>{
       if(part.type!=='image'||start!==epoch||session!==getSession()||session.locked)throw err;
       return session.asset(message,index,false);
      }))
      .then(blob=>{
       if(start!==epoch||session!==getSession())throw Error();
       item.src=URL.createObjectURL(blob);
       if(cache.size>(session.locked?8:48))for(const [id,entry] of cache){
        if(entry.src&&id!==key){cache.delete(id);URL.revokeObjectURL(entry.src);break}
       }
       return item.src;
      });
    }
    const src=await item.job;
    if(start!==epoch||!thumb.isConnected)continue;
    const img=new Image();img.alt=part.type==='video'?'Video':'Photo';
    img.onerror=()=>{thumb.classList.add('unavailable');thumb.textContent='Open original'};
    img.src=src;thumb.replaceChildren(img);
   }catch{if(start===epoch){cache.delete(key);thumb.classList.add('unavailable');thumb.textContent=part.type==='video'?'Open video':'Open photo'}}
   finally{running--}
  }
 }
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   observer.unobserve(e.target);queue.push(e.target);
  }
  run();
 },{rootMargin:'140px'});
 function tiles(message,filter){
  const box=document.createElement('div');box.className='tiles';
  pictures(message).forEach((part,index)=>{
   if(filter==='moment'?index>=3:filter==='visual'?part.type==='voice':filter&&part.type!==filter)return;
   const tile=document.createElement('span');tile.className='tile '+part.type;
   tile.mediaData={message,index,part};
   tile.onclick=e=>{e.stopPropagation();open(message,index)};
   tile.textContent=part.type==='voice'?'▶  Voice message'+(message.duration?' · '+Math.round(message.duration)+'s':''):part.file&&part.file.bytes>5000000?'Tap to view':'Loading…';
   if(part.type==='voice')voice(tile,message,index,part);
   box.append(tile);
   if(part.type!=='voice'&&(!part.file||part.file.bytes<=5000000&&part.type==='image'))observer.observe(tile);
   else if(part.type==='video')tile.textContent='Open video';
  });
  return box;
 }
 return {tiles,clear,reset(){observer.disconnect();queue.length=0}};
}
