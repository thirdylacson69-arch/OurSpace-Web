const endpoint='https://ourspace-web-gateway.thirdylacson69.workers.dev/turn';
export async function relay(auth,check=false){
 const response=auth.link?await auth.link("/turn",JSON.stringify({check})):await fetch(endpoint+(check?'?check=1':''),{headers:{Authorization:'Bearer '+await auth.currentUser.getIdToken()},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(7000)});
 if(!response.ok)throw Error('TURN service unavailable.');
 const data=await response.json();
 if(data.blocked===true)throw Error('TURN quota guard blocked relay.');
 if(check){if(data.checked!==true)throw Error('TURN monitoring not confirmed.');return true}
 return (Array.isArray(data.iceServers)?data.iceServers:[]).filter(x=>x&&x.username&&x.credential&&[].concat(x.urls||[]).every(u=>typeof u==='string'&&/^turns?:/i.test(u)));
}
