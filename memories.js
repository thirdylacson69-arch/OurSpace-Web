import {mediaState,stickerImage} from './studio-media.js?v=277';
const packs='0000000000000000000111111111111111112220000000000000000000000033333333333333333333333333331111111111111111111111111122222000111122220000011111';

export function memories({$,el,btn,panel,close,send,notice,current,dates}){
 async function stickers(){
  const session=current(),prefix='stickers:'+session.uid+':'+(session.locked?'private':'normal');
  const studio=mediaState(),serial=session.serial;
  if(studio)await Promise.race([studio.ready,new Promise(resolve=>setTimeout(resolve,1400))]);
  if(session!==current()||serial!==session.serial)return;
  const read=k=>JSON.parse(localStorage.getItem(prefix+k)||'[]');
  const save=(k,v)=>localStorage.setItem(prefix+k,JSON.stringify(v));
  const defaults=['jaz','thirdy','together','luca'];
  function setup(){
  const groups=studio?.packs||[],keys=defaults.concat(groups.map(p=>p.id).filter(id=>!defaults.includes(id)));
  const labels=keys.map((id,i)=>groups.find(p=>p.id===id)?.name||['Jaz','Thirdy','Together','Luca'][i]);
  const extra=(studio?.stickers||[]).filter(x=>!x.hidden);
  const filters=['Packs','Recent','Favourites','Emoji'];
  const top=el('div',null,'packRow'),tabs=el('div',null,'packRow'),grid=el('div',null,'grid collection'),count=el('small');
  let mode=0,pack=0;tabs.style.overflowX='auto';
  function draw(){
   studio?.prune(grid);
   function choices(row,names,index,select){
    row.replaceChildren(...names.map((name,i)=>{
     const b=btn(name,()=>{select(i);draw()});if(row===tabs)b.style.flex='1 0 auto';b.style.paddingInline='8px';b.setAttribute('aria-pressed',i===index);return b;
    }));
   }
   choices(top,filters,mode,i=>mode=i);choices(tabs,labels,pack,i=>pack=i);tabs.hidden=mode!==0;
   if(mode===3){
    const entries=studio?.emoji||[];
    count.textContent='Studio · '+entries.length+' emoji';grid.replaceChildren();grid.scrollTop=0;
    if(!entries.length)grid.append(el('small','No Studio emoji available.'));
    for(const item of entries){
     const img=el('img');img.alt=item.key;studio.image(img,'emoji/image',item);
     const b=btn('',()=>{
      if(session!==current()||serial!==session.serial)return;
      const d=$('draft');
      if(d.value.length-d.selectionEnd+d.selectionStart+item.key.length>d.maxLength)return notice('Message too long');
      close();d.setRangeText(item.key,d.selectionStart,d.selectionEnd,'end');d.focus();d.dispatchEvent(new Event('input',{bubbles:true}));
     });
     b.title=item.name;b.append(img);grid.append(b);
    }
    return;
   }
   const all=Array.from({length:packs.length},(_,i)=>i).concat(extra.map(e=>e.hash));
   const fav=read('fav'),ids=mode===1?read('recent').filter(i=>all.includes(i)):all.filter(i=>mode===2?fav.includes(i):typeof i==='string'?extra.find(e=>e.hash===i).pack===keys[pack]:+packs[i]===pack);
   count.textContent=(mode?filters[mode]:labels[pack])+' · '+ids.length+' stickers';
   grid.replaceChildren();grid.scrollTop=0;
   if(!ids.length)grid.append(el('small',mode===1?'Your recently sent stickers appear here.':'Hold any sticker to save it here.'));
   for(const i of ids){
    const n=String(i).padStart(2,'0'),img=el('img');img.loading='lazy';if(typeof i==='string')stickerImage(i,img);else{img.src='art/'+n+'.webp';img.alt=labels[packs[i]]+' sticker '+(i+1)}
    let timer,held=false,x,y;
    const b=btn('',async e=>{
     if(held||current()!==session||serial!==session.serial)return;
     if(e.shiftKey)return toggle();
     close();await send(typeof i==='string'?'[[ourspace_sticker:v2:'+i+']]':'[[ourspace_sticker:v1:'+n+']]');
     if(current()===session)save('recent',[i,...read('recent').filter(j=>j!==i)].slice(0,24));
    });
    function toggle(){
     if(!b.isConnected||!$('sheet').open)return;
     held=true;save('fav',fav.includes(i)?fav.filter(j=>j!==i):[...fav,i]);
     const offset=grid.scrollTop;draw();grid.scrollTop=offset;
    }
    b.title='Hold or Shift-click to favourite';b.append(img);
    if(fav.includes(i))b.append(el('span','★'));
    b.onpointerdown=e=>{if(e.button!==0)return;held=false;x=e.clientX;y=e.clientY;timer=setTimeout(toggle,520)};
    b.onpointermove=e=>{if(Math.hypot(x-e.clientX,y-e.clientY)>9)clearTimeout(timer)};
    b.onpointercancel=b.onpointerleave=b.onpointerup=()=>clearTimeout(timer);
    b.oncontextmenu=e=>{e.preventDefault();clearTimeout(timer);if(!held)toggle()};
    grid.append(b);
   }
  }
  draw();panel('Stickers',count,top,tabs,grid,el('small','Tap a sticker to send · Hold to favourite · Tap emoji to insert'));
  if(studio){
   const redraw=()=>{if(grid.isConnected&&$('sheet').open&&session===current()&&serial===session.serial){studio.prune(grid);setup()}};
   studio.redraw=redraw;
   $('sheet').addEventListener('close',()=>{studio.prune(grid);if(studio.redraw===redraw)studio.redraw=null},{once:true});
  }
  }
  setup();
 }
 let cache={},epoch=0,player,preview,loading=false;
 const avatar=$('avatar');
 async function load(name){
  const studio=mediaState(),role=name==='clip'?'story':name;
  if(studio&&name!=='pages'){
   await studio.ready;
   if(mediaState()!==studio)throw Error('Session changed');
   const item=studio.slots[role];if(item)return studio.asset('audio',item);
  }
  if(cache[name])return cache[name];
  const session=current(),start=epoch;
  const job=(async()=>{
   const assets=await (cache.catalog??=session.storyCatalog());
   if(!Array.isArray(assets[name])||!assets[name].length)throw Error('Missing memory');
   const parts=[];
   for(let i=0;i<assets[name].length;i+=2){
    if(start!==epoch)throw Error('Session changed');
    parts.push(...await Promise.all(assets[name].slice(i,i+2).map(async ([id,bytes])=>{
     let blob;
     try{blob=await session.memory(id,bytes)}
     catch(error){
      if(start!==epoch||current()!==session||!/network|failed to fetch|\(50[234]\)/i.test(error.message))throw error;
      await new Promise(resolve=>setTimeout(resolve,500));
      if(start!==epoch||current()!==session)throw error;
      blob=await session.memory(id,bytes);
     }
     return Uint8Array.from(atob(await blob.text()),c=>c.charCodeAt(0));
    })));
   }
   if(start!==epoch)throw Error('Session changed');
   const blob=new Blob(parts,{type:name==='pages'?'application/json':'audio/mpeg'});
   return name==='pages'?JSON.parse(await blob.text()):URL.createObjectURL(blob);
  })();
  cache[name]=job;
  try{return await job}catch(e){if(start===epoch){delete cache[name];delete cache.catalog};throw e}
 }
 let reader;
 function stop(){reader?.dispose();
  epoch++;loading=false;player?.pause();preview?.pause();player=preview=null;
  avatar.classList.remove('vinyl','buffering');
  for(const k of ['theme','clip'])cache[k]?.then(url=>URL.revokeObjectURL(url),()=>{});
  cache={};
 }
 function pause(){reader?.pause();player?.pause();preview?.pause()}
 async function music(){
  if(loading)return;
  if(player&&!player.paused){player.pause();return}
  const start=epoch;
  preview?.pause();loading=true;avatar.classList.add('buffering');
  try{
   if(player&&player.studioKey!==mediaState()?.slots.theme?.hash)player=null;
   if(!player){
    const url=await load('theme');if(start!==epoch||document.hidden)return;
    const audio=player=new Audio(url);audio.studioKey=mediaState()?.slots.theme?.hash;audio.preload='auto';
    audio.onplaying=()=>{if(audio===player){avatar.classList.add('vinyl');notice(mediaState()?.slots.theme?.name||'Theme song')}};
    audio.onpause=audio.onended=()=>{if(audio===player){avatar.classList.remove('vinyl');notice('')}};
   }
   if(player.error)player.load();
   await player.play();
  }catch(e){if(start===epoch)notice(e.name==='NotAllowedError'?'Tap the portrait again to play the theme song.':'Could not play the theme song. Tap to retry.')}
  finally{if(start===epoch){loading=false;avatar.classList.remove('buffering')}}
 }
 function narrator(host,bar,tl,box,play,status){
  const synth=window.speechSynthesis,picker=el('select');
  const parts=[];
  for(const node of host.querySelectorAll('section h2,section p')){
   for(const text of node.textContent.replace(/([.!?])\s+/g,'$1\n').split(/\n+/).filter(Boolean))
    for(const chunk of text.match(/.{1,175}(?:\s+|$)|.{1,175}/gu)||[])parts.push({node,text:chunk.trim()});
  }
  let active=false,at=0,serial=0,voices=[],currentLine,rate=.9,dead=false,track,volume,utter;
  play.onclick=()=>{if(active)return pauseReading();populate();if(voices.length)start()};const again=btn('↺',()=>{pauseReading();at=0;start()}),speed=btn('0.9×',()=>{rate=rate===.9?1:rate===1?1.1:rate===1.1?.8:.9;speed.textContent=rate+'×';if(active){pauseReading();start()}});
  picker.setAttribute('aria-label','Offline voice');again.setAttribute('aria-label','Replay story');speed.setAttribute('aria-label','Narration speed');
  box.replaceChildren(play,again,speed,picker);
  function populate(){
   if(active||dead)return;
   const old=picker.value;
   const rank=v=>/female|samantha|ava\b|zira|aria\b|karen|moira|tessa|serena|victoria|joanna|hazel|susan|siri.*woman/i.test(v.name.replace(/\bmale\b/gi,''))?1:0;
   voices=(synth?.getVoices()||[]).filter(v=>v.localService&&(tl?/^(fil|tl)(-|_|$)/i:/^en(-|_|$)/i).test(v.lang)).sort((a,b)=>rank(b)-rank(a));
   picker.replaceChildren(...voices.map(v=>{const o=el('option',v.name);o.value=v.voiceURI;return o}));
   if(voices.some(v=>v.voiceURI===old))picker.value=old;
   if(!voices.length)picker.append(el('option',tl?'Install offline Filipino voice':'Install offline English voice'));
   play.disabled=false;again.disabled=picker.disabled=!voices.length;
   status.hidden=!!voices.length;
   status.textContent=voices.length?'':!synth?'Voice playback unavailable in this browser.':'No offline '+(tl?'Filipino':'English')+' voice found. Install one on your device, then tap Listen to retry.';
  }
  function pauseReading(){
   serial++;if(active)synth.cancel();active=false;utter=null;
   currentLine?.classList.remove('speaking');currentLine=null;
   if(track){try{track.volume=volume}catch{}track=null}
   play.textContent=at?'▶ Resume':'▶ Listen';
  }
  function next(id){
   if(dead||id!==serial)return;
   if(!host.isConnected||!$('sheet').open||document.hidden||at>=parts.length){if(at>=parts.length)at=0;pauseReading();return}
   const {node,text}=parts[at],voice=voices[picker.selectedIndex];
   if(node!==currentLine){
    currentLine?.classList.remove('speaking');currentLine=node;node.classList.add('speaking');
    node.scrollIntoView({block:'start',behavior:'smooth'});
   }
   const u=utter=new SpeechSynthesisUtterance(text);
   u.voice=voice;u.lang=voice.lang;u.rate=rate;u.pitch=1.03;u.volume=.88;
   u.onend=()=>{if(serial===id&&utter===u){at++;setTimeout(()=>next(id),parts[at]?.node===node?115:425)}};
   u.onerror=()=>{if(serial===id){pauseReading();play.textContent='Retry'}};
   try{synth.speak(u)}catch{u.onerror()}
  }
  function duck(audio){if(active&&audio&&audio!==track){track=audio;volume=track.volume;try{track.volume=.14}catch{track=null}}}
  function start(){
   if(!voices.length||dead)return;
   if(at>=parts.length)at=0;
   active=true;play.textContent='Ⅱ Pause';
   duck(preview);
   player?.pause();next(++serial);
  }
  picker.onchange=()=>{if(active){pauseReading();start()}};
  populate();synth?.addEventListener('voiceschanged',populate);
  const observer=new MutationObserver(()=>{if(!host.isConnected)dispose()});
  observer.observe($('body'),{childList:true});
  function dispose(){if(dead)return;dead=true;pauseReading();observer.disconnect();synth?.removeEventListener('voiceschanged',populate);box.replaceChildren(play)}
  return {dispose,duck,pause:pauseReading,playing:()=>active};
 }
 async function story(){
  reader?.dispose();
  const host=el('div',null,'book'),bar=el('div',null,'filmBar'),title=el('strong','Our Story');
  let tl=false,data;
  const back=btn('‹',close),lang=btn('Tagalog',()=>{tl=!tl;draw()});
  back.setAttribute('aria-label','Back to chat');lang.disabled=true;
  const box=el('div',null,'filmVoice'),play=btn('▶ Listen',()=>{}),status=el('div','Loading story…','filmNote');
  status.setAttribute('role','status');play.disabled=true;box.append(play);
  bar.append(back,title,lang);panel('Our Story',bar,box,status,host);host.append(el('p','Opening our story…'));
  try{data=await load('pages')}catch{status.textContent='Open the story to enable narration.';if(host.isConnected)host.replaceChildren(btn('Retry opening Our Story',story),btn('Anniversary date',dates));return}
  if(!host.isConnected||!$('sheet').open)return;
  lang.disabled=false;
  function draw(){
   reader?.dispose();preview?.pause();
   title.textContent=tl?'Kuwento Nila':'Our Story';
   back.setAttribute('aria-label',tl?'Bumalik sa chat':'Back to chat');
   lang.textContent=tl?'English':'Tagalog';
   const cover=el('div',null,'filmCover'),first=data.photos.find(p=>/roleplay/i.test(p[1]))||data.photos.find(p=>p[0]===4&&/first photo/i.test(p[1]));
   if(first){const img=el('img');img.alt=first[tl?2:1];const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(first[3]),c=>c.charCodeAt(0))],{type:'image/webp'}));img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url;cover.append(img)}
   cover.append(el('small',(tl?'MULA':'SINCE')+'  /  21 MAR 2025'),el('h2','Thirdy & Jaz'),el('span',tl?'Nagsimula sa ice candy':'It started with ice candy'));
   host.replaceChildren(cover);
   const dec=tl?'DIS':'DEC',jan=tl?'ENE':'JAN',datesList=['2024',dec+' 06, 2024',dec+' 06, 2024','',(tl?'HULING':'LATE')+' 2024 – '+jan+' 2025',dec+' 18, 2024',jan+' – FEB 2025','MAR 21, 2025','MAR 2025','MAR 30, 2025'];
   data[tl?'TAGALOG':'CHAPTERS'].forEach(([title,body],i)=>{
    const section=el('section');host.append(section);section.append(el('small',(tl?'EKSENA ':'SCENE ')+String(i+1).padStart(2,'0')+(datesList[i]?'    /    '+datesList[i]:'')),el('h2',title));
    const paragraphs=body.split('\n\n');
    if(i===4)section.append(el('p',paragraphs.shift()));
    const photo=([,en,fil,src])=>{
     const fig=el('figure'),img=el('img');img.alt=tl?fil:en;img.loading='lazy';const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(src),c=>c.charCodeAt(0))],{type:'image/webp'}));img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.loading='eager';img.src=url;
     const strip=el('div',null,'filmFrame');strip.append(img);fig.append(strip,el('figcaption',img.alt));section.append(fig);
    };
    const photos=data.photos.filter(p=>p[0]===i);
    if(i===4&&photos.length)photo(photos.shift());
    section.append(el('p',paragraphs.join('\n\n')));photos.forEach(photo);
    if(i===7){
     const card=el('aside',null,'songCard'),audio=el('audio');
     const row=el('div',null,'filmPlayer'),track=el('div'),seek=el('input'),clock=el('small','0:00 / —');
     seek.type='range';seek.min=0;seek.max=1;seek.value=0;seek.step=.1;seek.disabled=true;seek.setAttribute('aria-label','Seek');
     const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
     const update=()=>{if(Number.isFinite(audio.duration)){seek.disabled=false;seek.max=audio.duration;seek.value=audio.currentTime;clock.textContent=time(audio.currentTime)+' / '+time(audio.duration)}};
     audio.ontimeupdate=audio.onloadedmetadata=update;seek.oninput=()=>audio.currentTime=Number(seek.value);
     const play=btn('▶',async()=>{
      if(!audio.paused){audio.pause();return}
      play.disabled=true;
      try{
       if(!audio.src)audio.src=await load('clip');
       if(!card.isConnected||!$('sheet').open||document.hidden)return;
       player?.pause();preview=audio;reader?.duck(audio);await audio.play();
      }catch{clock.textContent='Tap to retry';audio.removeAttribute('src')}finally{play.disabled=false}
     });
     play.setAttribute('aria-label','Play');
     audio.onplaying=()=>{play.textContent='Ⅱ';play.setAttribute('aria-label','Pause')};
     audio.onpause=audio.onended=()=>{play.textContent='▶';play.setAttribute('aria-label','Play')};
     track.append(seek,clock);row.append(play,track);
     card.append(el('h3',tl?'Ang Theme Song Nila':'Their Theme Song'),el('span',mediaState()?.slots.story?.name||'Tibok · Earl Agustin'),el('p',data.reason[tl?0:1]),row);host.append(card);
    }
   });
   host.append(btn('Anniversary date',dates));host.scrollTop=0;$('sheet').scrollTop=0;reader=narrator(host,bar,tl,box,play,status);
  }
  draw();
 }
 $('sheet').addEventListener('close',()=>{if(!$('sheet').open){reader?.dispose();preview?.pause()}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 return {stickers,story,music,stop,pause};
}
