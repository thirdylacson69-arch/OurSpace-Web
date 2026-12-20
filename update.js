async function refresh(){
 if('serviceWorker' in navigator){
  const r=await navigator.serviceWorker.register('./sw.js?v=206b',{updateViaCache:'none'});
  const w=r.installing||r.waiting||r.active;
  if(!w)throw Error();
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(reject,60000);
    function check(){
      if(!['activated','redundant'].includes(w.state))return;
      clearTimeout(timer);w.removeEventListener('statechange',check);
      if(w.state==='activated')resolve();else reject();
    }
    w.addEventListener('statechange',check);check();
  });
 }
 location.replace('./index.html?v=206b');
}
refresh().catch(()=>document.querySelector('p').textContent='The update could not finish. Check your connection and refresh this page.');
