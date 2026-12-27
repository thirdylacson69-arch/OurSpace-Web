export function workspace({$,portrait,pictures,describe,gallery,session,handlers}){
 const root=document.querySelector('main'),wide=matchMedia('(min-width:1100px)'),mobile=matchMedia('(max-width:759px)');
 let details=wide.matches,list=false;
 function panels(){
  const overlay=!wide.matches&&(details||list);
  root.classList.toggle('details',details);
  root.classList.toggle('list',list);
  root.classList.toggle('overlay',overlay);
  $('tools').setAttribute('aria-expanded',String(details));
  $('railChats').setAttribute('aria-expanded',String(list));
  $('openList').setAttribute('aria-expanded',String(list));
  $('stage').parentElement.inert=overlay;
  $('inbox').inert=details&&!wide.matches;
 }
 function collapse(){
  list=false;if(!wide.matches)details=false;panels();
 }
 function adapt(){list=false;details=wide.matches;panels()}
 for(const m of [wide,mobile])m.addEventListener('change',adapt);
 $('openList').onclick=()=>{list=true;details=wide.matches&&details;panels();$('hideList').focus()};
 $('tools').onclick=()=>{details=!details;list=false;panels();if(details&&!wide.matches)$('hideDetails').focus()};
 $('hideDetails').onclick=()=>{details=false;panels();$('tools').focus()};
 $('shade').onclick=collapse;
 $('hideList').onclick=()=>{collapse();$(wide.matches?'railChats':'openList').focus()};
 $('railChats').onclick=()=>$('openList').click();
 $('editProfile').onclick=()=>{collapse();handlers.account()};
 $('listSettings').onclick=()=>$('menu').click();
 $('chatQuick').onclick=()=>$('regular').click();
 $('quickLock').onclick=()=>$('lockchat').click();
 $('cloudDrive').onclick=()=>{collapse();handlers.cloud()};
 $('cloudDrive').onclick=()=>{collapse();handlers.cloud()};
 $('messageNow').onclick=()=>{collapse();$('endSearch').click();if(!$('unpinView').hidden)$('pins').click();$('draft').focus()};
 document.addEventListener('keydown',e=>{
  if(root.hidden||$('sheet').open||$('call').open||e.key!=='Escape')return;
  if(list||root.classList.contains('overlay'))collapse();
  else if(!$('toolsbar').hidden)$('endSearch').click();
  else if(details)$('hideDetails').click();
 });
 $('find').oninput=()=>{
  const value=$('find').value.trim().toLowerCase();
  $('regular').hidden=!$('listName').textContent.toLowerCase().includes(value);
  $('privateRow').hidden=!session()||!'locked chat'.includes(value);
  $('noChats').hidden=!$('regular').hidden||!$('privateRow').hidden;
 };
 $('regular').onclick=()=>{collapse();handlers.regular();$('toolsbar').hidden=true};
 $('privateRow').onclick=()=>{collapse();if(!session()?.locked)$('lockchat').click()};
 $('findMessage').onclick=()=>{collapse();$('toolsbar').hidden=false;$('search').focus()};
 $('endSearch').onclick=()=>{$('toolsbar').hidden=true;$('search').value='';$('search').oninput()};
 $('unpinView').onclick=()=>$('pins').click();
 for(const id of ['account','custom']){
  $(id).onclick=()=>{collapse();handlers[id]()};
 }
 for(const id of ['pins','lockchat','spin','menu'])$(id).addEventListener('click',collapse);
 const feed=$('feed');
 function jumpState(){$('jump').hidden=feed.scrollHeight-feed.scrollTop-feed.clientHeight<240}
 feed.addEventListener('scroll',jumpState,{passive:true});
 $('jump').onclick=()=>feed.scrollTop=feed.scrollHeight;
 let moodTimer;
 function profile(me,peer){
  clearTimeout(moodTimer);
  const lifetime=Number(peer.moodAt)+86400000-Date.now();
  $('mood').textContent=lifetime>0?String(peer.emoji||'').slice(0,16):'';
  $('mood').hidden=!$('mood').textContent;
  if(!$('mood').hidden)moodTimer=setTimeout(()=>{$('mood').hidden=true},lifetime);

  $('listName').textContent=$('contactName').textContent=peer.nickname||'Your partner';
  $('ownName').textContent=me.nickname||'My profile';
  for(const id of ['listFace','bigFace'])portrait($(id),peer);
  portrait($('ownFace'),me);$('find').oninput();
 }
 let selected='visual',albumRows=[];
 const tabs={allTab:'visual',photoTab:'image',videoTab:'video'};
 for(const [id,kind] of Object.entries(tabs))$(id).onclick=()=>{
  selected=kind;
  for(const [key,value] of Object.entries(tabs))$(key).setAttribute('aria-pressed',String(selected===value));
  album();
 };
 $('mediaBtn').onclick=()=>{collapse();handlers.mediaBtn(selected==='visual'?'':selected)};
 function draw(rows,pinned){
  const cloud=session(),locked=!!cloud?.locked,last=rows.at(-1);
  $('snippet').textContent=locked?'Regular conversation':last?((last.sender===cloud?.uid?'You: ':'')+describe(last)).slice(0,90):'Start a conversation';
  $('regular').setAttribute('aria-current',String(!locked));
  $('privateRow').setAttribute('aria-current',String(locked));
  $('lockHint').textContent=locked?'Unlocked on this device':'PIN required';
  $('quickText').textContent=$('lockText').textContent=locked?'Lock & exit':'Locked chat';
  $('pinsText').textContent=pinned?'All messages':'Pinned messages';
  $('unpinView').hidden=!pinned;
  $('mediaLabel').textContent=locked?'Locked album':'Shared album';
  $('matches').textContent=$('search').value?feed.querySelectorAll('.bubble').length+' found':'';
  albumRows=rows;
  album();requestAnimationFrame(jumpState);
 }
 let visible=false,loading=false,generation=0;
 const attempts=new Map();
 async function fillAlbum(){
  const source=session(),key=selected,epoch=generation;
  if(!visible||loading||!source?.older||!albumRows.length)return;
  loading=true;
  try{
   while(visible&&epoch===generation&&source===session()&&key===selected&&$('recents').childElementCount<9){
    // Bound automatic history reads for sparse albums.
    const count=attempts.get(key)||0;
    if(count>=4)break;
    attempts.set(key,count+1);
    if(!await source.older())break;
   }
  }finally{
   loading=false;
   if(epoch!==generation||key!==selected)queueMicrotask(fillAlbum);
  }
 }
 const observer=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  if(visible)fillAlbum();
 });
 observer.observe($('mediaLabel'));
 function album(){
  const rows=albumRows,recent=$('recents');recent.replaceChildren();
  for(let i=rows.length-1;i>=0&&recent.childElementCount<9;i--){
   const m=rows[i];
   if(!pictures(m).some(p=>p.type==='image'||p.type==='video'))continue;
   const group=gallery.tiles(m,selected);
   for(const tile of Array.from(group.children)){
    if(recent.childElementCount===9)break;
    const b=document.createElement('button');b.setAttribute('aria-label','Open '+tile.mediaData.part.type);
    b.onclick=()=>tile.click();b.append(tile);recent.append(b);
   }
  }
  $('emptyAlbum').hidden=recent.childElementCount>0;
  queueMicrotask(fillAlbum);
 }
 panels();
 return {profile,draw,collapse,reset(){generation++;attempts.clear();albumRows=[];selected='visual';for(const [id,kind] of Object.entries(tabs))$(id).setAttribute('aria-pressed',String(kind===selected));adapt();$('find').value='';$('find').oninput();$('toolsbar').hidden=true}};
}
