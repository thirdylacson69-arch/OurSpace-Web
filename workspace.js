export function workspace({$,portrait,pictures,describe,gallery,session,handlers}){
 const root=document.querySelector('main'),wide=matchMedia('(min-width:1100px)'),mobile=matchMedia('(max-width:759px)');
 let details=wide.matches,list=false;
 function panels(){
  const overlay=(details&&!wide.matches)||list;
  root.classList.toggle('details',details);
  root.classList.toggle('list',list);
  root.classList.toggle('overlay',overlay);
  $('tools').setAttribute('aria-expanded',String(details));
  $('openList').setAttribute('aria-expanded',String(list));
  $('stage').parentElement.inert=overlay;
  $('inbox').inert=details&&!wide.matches;
 }
 function collapse(){
  list=false;if(!wide.matches)details=false;panels();
 }
 function adapt(){list=false;details=wide.matches;panels()}
 for(const m of [wide,mobile])m.addEventListener('change',adapt);
 $('openList').onclick=()=>{list=true;details=false;panels();$('hideList').focus()};
 $('tools').onclick=()=>{details=!details;list=false;panels();if(details&&!wide.matches)$('hideDetails').focus()};
 $('hideDetails').onclick=()=>{details=false;panels();$('tools').focus()};
 $('shade').onclick=collapse;
 $('hideList').onclick=()=>{collapse();$('openList').focus()};
 document.addEventListener('keydown',e=>{
  if(root.hidden||$('sheet').open||$('call').open||e.key!=='Escape')return;
  if(root.classList.contains('overlay'))collapse();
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
 for(const id of ['account','contact','custom','mediaBtn','locate','historyBtn']){
  $(id).onclick=()=>{collapse();handlers[id]()};
 }
 for(const id of ['pins','lockchat','spin','menu'])$(id).addEventListener('click',collapse);
 const feed=$('feed');
 function jumpState(){$('jump').hidden=feed.scrollHeight-feed.scrollTop-feed.clientHeight<240}
 feed.addEventListener('scroll',jumpState,{passive:true});
 $('jump').onclick=()=>feed.scrollTop=feed.scrollHeight;
 function profile(me,peer){
  $('listName').textContent=$('contactName').textContent=peer.nickname||'Your partner';
  $('ownName').textContent=me.nickname||'My profile';
  for(const id of ['listFace','bigFace'])portrait($(id),peer);
  portrait($('ownFace'),me);$('find').oninput();
 }
 function draw(rows,pinned){
  const cloud=session(),locked=!!cloud?.locked,last=rows.at(-1);
  $('snippet').textContent=locked?'Regular conversation':last?((last.sender===cloud?.uid?'You: ':'')+describe(last)).slice(0,90):'Start a conversation';
  $('regular').setAttribute('aria-current',String(!locked));
  $('privateRow').setAttribute('aria-current',String(locked));
  $('lockHint').textContent=locked?'Unlocked on this device':'PIN required';
  $('lockText').textContent=locked?'Exit':'Locked';
  $('pinsText').textContent=pinned?'All':'Pins';
  $('unpinView').hidden=!pinned;
  $('mediaLabel').textContent=locked?'Locked media & files':'Media & files';
  $('matches').textContent=$('search').value?feed.querySelectorAll('.bubble').length+' found':'';
  const recent=$('recents');recent.replaceChildren();
  for(let i=rows.length-1;i>=0&&recent.childElementCount<6;i--){
   const m=rows[i];
   if(!pictures(m).some(p=>p.type==='image'||p.type==='video'))continue;
   const group=gallery.tiles(m,'visual');
   for(const tile of Array.from(group.children)){
    if(recent.childElementCount===6)break;
    const b=document.createElement('button');b.setAttribute('aria-label','Open '+tile.mediaData.part.type);
    b.onclick=()=>tile.click();b.append(tile);recent.append(b);
   }
  }
  requestAnimationFrame(jumpState);
 }
 panels();
 return {profile,draw,collapse,reset(){adapt();$('find').value='';$('find').oninput();$('toolsbar').hidden=true}};
}
