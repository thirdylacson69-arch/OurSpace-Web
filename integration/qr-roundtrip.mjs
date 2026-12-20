import {challenge} from './opaque-client.mjs';
import {qrCanvas} from './qr-render.mjs';
import decode from './jsQR.js';
import assert from 'node:assert/strict';
for(let i=0;i<8;i++){
 const c=await challenge();
 let pixels;
 const canvas={getContext(){pixels=new Uint8ClampedArray(this.width*this.height*4);return {fillRect(x,y,w,h){for(let j=y;j<y+h;j++)pixels.fill(this.fillStyle==='#ffffff'?255:17,(j*canvas.width+x)*4,(j*canvas.width+x+w)*4)}}}};
 qrCanvas(c.payload,canvas);
 assert.equal(decode(pixels,canvas.width,canvas.height,{inversionAttempts:'dontInvert'}).data,c.payload);
 assert.equal(c.payload.split(':')[5],c.code);
 assert(!c.payload.includes(c.token.split('.')[1]));
}
console.log('8 web QR roundtrips passed');
