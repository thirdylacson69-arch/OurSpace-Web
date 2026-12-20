import {qrCanvas} from './qr-render.mjs';
const canvas=document.querySelector('canvas'), code=document.querySelector('output');
const status=document.querySelector('#status'), button=document.querySelector('button');
let timer;
function refresh(){
 clearInterval(timer);
 const expires=Date.now()+110000;
 const digits=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
 // Reserved test challenge. No browser credential is generated or retained.
 qrCanvas(['ourspace-link','v2','0'.repeat(32),'0'.repeat(64),expires,digits].join(':'),canvas);
 canvas.hidden=false;code.textContent=digits;
 function tick(){
  const seconds=Math.ceil((expires-Date.now())/1000);
  if(seconds>0){status.textContent='Expires in '+seconds+'s';return;}
  clearInterval(timer);canvas.hidden=true;code.textContent='';status.textContent='Expired. Generate a new test code.';
 }
 timer=setInterval(tick,500);tick();
}
button.onclick=refresh;button.disabled=false;refresh();
