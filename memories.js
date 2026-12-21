const packs='0000000000000000000111111111111111112220000000000000000000000033333333333333333333333333331111111111111111111111111122222000111122220000011111';

export function memories({$,el,btn,panel,close,send,notice,current,dates}){
 function stickers(){
  const session=current(),prefix='stickers:'+session.uid+':'+(session.locked?'private':'normal');
  const read=k=>JSON.parse(localStorage.getItem(prefix+k)||'[]');
  const save=(k,v)=>localStorage.setItem(prefix+k,JSON.stringify(v));
  const labels=['Jaz','Thirdy','Together','Luca'],filters=['All packs','Recent','Favourites'];
  const top=el('div',null,'packRow'),tabs=el('div',null,'packRow'),grid=el('div',null,'grid collection'),count=el('small');
  let mode=0,pack=0;
  function draw(){
   function choices(row,names,index,select){
    row.replaceChildren(...names.map((name,i)=>{
     const b=btn(name,()=>{select(i);draw()});b.setAttribute('aria-pressed',i===index);return b;
    }));
   }
   choices(top,filters,mode,i=>mode=i);choices(tabs,labels,pack,i=>pack=i);tabs.hidden=mode!==0;
   const fav=read('fav'),ids=mode===1?read('recent'):Array.from({length:packs.length},(_,i)=>i).filter(i=>mode===2?fav.includes(i):+packs[i]===pack);
   count.textContent=(mode?filters[mode]:labels[pack])+' · '+ids.length+' stickers';
   grid.replaceChildren();grid.scrollTop=0;
   if(!ids.length)grid.append(el('small',mode===1?'Your recently sent stickers appear here.':'Hold any sticker to save it here.'));
   for(const i of ids){
    const n=String(i).padStart(2,'0'),img=el('img');img.loading='lazy';img.src='art/'+n+'.webp';img.alt=labels[packs[i]]+' sticker '+(i+1);
    let timer,held=false,x,y;
    const b=btn('',async e=>{
     if(held||current()!==session)return;
     if(e.shiftKey)return toggle();
     close();await send('[[ourspace_sticker:v1:'+n+']]');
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
  draw();panel('Stickers',count,top,tabs,grid,el('small','Tap to send · Hold to favourite'));
 }
 let cache={},epoch=0,player,preview,loading=false;
 const avatar=$('avatar');
 async function load(name){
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
 function stop(){
  epoch++;loading=false;player?.pause();preview?.pause();player=preview=null;
  avatar.classList.remove('vinyl','buffering');
  for(const k of ['theme','clip'])cache[k]?.then(url=>URL.revokeObjectURL(url),()=>{});
  cache={};
 }
 function pause(){player?.pause();preview?.pause()}
 async function music(){
  if(loading)return;
  if(player&&!player.paused){player.pause();return}
  const start=epoch;
  preview?.pause();loading=true;avatar.classList.add('buffering');
  try{
   if(!player){
    const url=await load('theme');if(start!==epoch||document.hidden)return;
    const audio=player=new Audio(url);audio.preload='auto';
    audio.onplaying=()=>{if(audio===player){avatar.classList.add('vinyl');notice('Tibok · Earl Agustin')}};
    audio.onpause=audio.onended=()=>{if(audio===player){avatar.classList.remove('vinyl');notice('')}};
   }
   if(player.error)player.load();
   await player.play();
  }catch(e){if(start===epoch)notice(e.name==='NotAllowedError'?'Tap the portrait again to play Tibok.':'Could not play Tibok. Tap to retry.')}
  finally{if(start===epoch){loading=false;avatar.classList.remove('buffering')}}
 }
 async function story(){
  const host=el('div',null,'book'),switcher=el('div',null,'packRow');
  let tl=false;
  panel('Our Story',switcher,host);host.append(el('p','Opening our story…'));
  let data;
  try{data=await load('pages')}catch{if(host.isConnected)host.replaceChildren(btn('Retry opening Our Story',story),btn('Anniversary date',dates));return}
  if(!host.isConnected||!$('sheet').open)return;
  function draw(){
   preview?.pause();
   $('title').textContent=tl?'Kuwento Nila':'Our Story';
   switcher.replaceChildren(...['English','Tagalog'].map((label,i)=>{
    const b=btn(label,()=>{tl=!!i;draw()});b.setAttribute('aria-pressed',tl===!!i);return b;
   }));
   host.replaceChildren(el('small',$('days').textContent),el('h2','Thirdy & Jaz'));
   data[tl?'TAGALOG':'CHAPTERS'].forEach(([title,body],i)=>{
    const section=el('section');section.append(el('small',(tl?'KABANATA ':'CHAPTER ')+String(i+1).padStart(2,'0')),el('h2',title));
    const paragraphs=body.split('\n\n');
    if(i===4)section.append(el('p',paragraphs.shift()));
    const photo=([,en,fil,src])=>{
     const fig=el('figure'),img=el('img');img.alt=tl?fil:en;img.loading='lazy';const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(src),c=>c.charCodeAt(0))],{type:'image/webp'}));img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.loading='eager';img.src=url;
     fig.append(img,el('figcaption',img.alt));section.append(fig);
    };
    const photos=data.photos.filter(p=>p[0]===i);
    if(i===4&&photos.length)photo(photos.shift());
    section.append(el('p',paragraphs.join('\n\n')));photos.forEach(photo);
    if(i===7){
     const card=el('aside',null,'songCard'),audio=el('audio');
     audio.controls=true;audio.onplay=()=>player?.pause();
     const play=btn('▶  Tibok · Earl Agustin',async()=>{
      play.disabled=true;
      try{
       audio.src=await load('clip');if(!card.isConnected||!$('sheet').open)return;
       preview=audio;play.hidden=true;card.append(audio);await audio.play();
      }catch{play.disabled=false;if(!play.hidden)play.textContent='Retry · Tibok'}
     });
     card.append(el('h3',tl?'Ang Theme Song Nila':'Their Theme Song'),el('p',data.reason[tl?0:1]),play);section.append(card);
    }
    host.append(section);
   });
   host.append(btn('Anniversary date',dates));$('sheet').scrollTop=0;
  }
  draw();
 }
 $('sheet').addEventListener('close',()=>preview?.pause());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 return {stickers,story,music,stop,pause};
}
