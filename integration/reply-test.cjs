const fs=require('fs'),assert=require('node:assert/strict'),vm=require('node:vm');
// Mock DOM regression checks for the production reply renderer (no network or account data).
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../main.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../style.css'),'utf8');
const extract=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const functions=extract('function unpack(raw)','const gallery=previews')+extract('let replyJumpGeneration=0;','async function local(bottom=false)')+extract('const chatFonts=','function customize()');
const setup=`
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node};
const guard=fn=>async e=>await fn(e);
const btn=(label,fn,cls)=>{const node=el('button',label,cls);node.onclick=guard(fn);return node};
let cloud=null,rows=[],selection=null,onlyPins=false,urls=[],previousScroll=0,sideMedia=null;
const mine=()=>cloud?.uid||'local';
const notice=t=>$('notice').textContent=t;
const pictures=m=>m.type==='album'?Object.values(m.media||{}):['image','video','voice'].includes(m.type)?[m]:[];
const filePacket=()=>null, callInfo=()=>null, spinCard=()=>null,markVisible=()=>{},updateSelection=()=>{},actions=()=>{},compose=()=>{};
const recordCard=()=>{},layout={draw(){}};
const gallery={reset(){},tiles(m){const box=el('div');for(const p of pictures(m)){const tile=el('span','Preview','tile '+p.type);box.append(tile)}return box}};
const momentCards=m=>gallery.tiles(m);
`;
const fixtures=`
function envelope(text,id,sender,quoted){return JSON.stringify({ourspace_reply_v:1,text,replyToId:id,replyToSender:sender,replyToText:quoted})}
const base=Date.now()-10000;
const example=[
 {id:'a',sender:'peer',timestamp:base,text:'Original partner text',bubbleStyle:12},
 {id:'b',sender:'me',timestamp:base+1,text:envelope('My separate reply','a','peer','Original partner text')},
 {id:'c',sender:'me',timestamp:base+2,text:'My original'},
 {id:'d',sender:'peer',timestamp:base+3,text:envelope('Partner reply','c','me','My original')},
 {id:'e',sender:'me',timestamp:base+4,text:envelope('My reply to myself','c','me','My original')},
 {id:'f',sender:'peer',timestamp:base+5,text:envelope('Their self reply','a','peer','Original partner text')},
 {id:'g',sender:'me',timestamp:base+6,text:envelope('Old reply','deleted','peer','hidden deleted text')},
 {id:'h',sender:'peer',timestamp:base+7,text:envelope('Safe literal','older-reference','me','<img onerror=bad>')},
 {id:'s',sender:'peer',timestamp:base+8,text:'[[ourspace_sticker:v1:01]]'},
 {id:'rs',sender:'me',timestamp:base+9,text:envelope('Sticker reply','s','peer','Sticker')},
 {id:'p',sender:'peer',timestamp:base+10,type:'image',text:'📷 Photo'},
 {id:'rp',sender:'me',timestamp:base+11,text:envelope('Photo reply','p','peer','Photo')},
 {id:'v',sender:'peer',timestamp:base+12,type:'voice',duration:12,text:'Voice message'},
 {id:'rv',sender:'me',timestamp:base+13,text:envelope('Voice reply','v','peer','Voice message')},
 {id:'legacy',sender:'peer',timestamp:base+14,replyToId:'c',replyToSender:'me',replyToText:'My original',text:'Legacy reply'},
 {id:'plain',sender:'me',timestamp:base+15,text:'No quote here'}
];
cloud={uid:'me',peer:'peer',serial:1,locked:false,isMessageDeleted:id=>id==='deleted',older:async()=>false};
rows=example;render(true);
window.fixture={setSelection(){selection={};render()},normal(){selection=null;render()},lock(){cloud.locked=true;render()},unlock(){cloud.locked=false;render()},
 older(){cloud.older=async()=>{if(rows.some(m=>m.id==='older-reference'))return false;rows=[{id:'older-reference',sender:'me',timestamp:base-500,text:'An earlier message'},...rows];render();return true}},
 unpack,replyInfo};
`;

class Node {
 constructor(tag='#fragment'){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.dataset={};this.style={};this.attrs={};this._text='';this.className='';this.scrollTop=0;this.scrollHeight=1000;this.clientHeight=500;this.isConnected=true;this.classList={add:(...c)=>{this.className=[...new Set([...this.className.split(/\s+/).filter(Boolean),...c])].join(' ')},remove:(...c)=>{this.className=this.className.split(/\s+/).filter(x=>!c.includes(x)).join(' ')},contains:c=>this.className.split(/\s+/).includes(c)}}
 set textContent(t){this._text=String(t);this.children=[]} get textContent(){return this._text+this.children.map(x=>x.textContent).join('')}
 append(...nodes){for(const n of nodes){if(n.tagName==='#FRAGMENT'){this.append(...n.children.slice());continue}if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);this.children.push(n);n.parent=this}}
 replaceChildren(...n){this.children=[];this._text='';this.append(...n)}
 get childNodes(){return this.children} get firstElementChild(){return this.children[0]||null} get lastChild(){return this.children.at(-1)||null}
 get previousElementSibling(){return this.parent?.children[this.parent.children.indexOf(this)-1]||null}
 setAttribute(k,v){this.attrs[k]=String(v)}
 querySelectorAll(sel){const match=n=>sel==='[data-message-id]'?n.dataset.messageId!==undefined:sel.startsWith('.')?n.classList.contains(sel.slice(1)):n.tagName===sel.toUpperCase();let out=[];for(const c of this.children){if(match(c))out.push(c);out.push(...c.querySelectorAll(sel))}return out}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null}
 getBoundingClientRect(){return {top:0,bottom:100}}
 addEventListener(){}
 scrollIntoView(){this.jumped=true}
 click(){return this.onclick?.({})}
}
const nodes={feed:new Node('div'),search:new Node('input'),notice:new Node('div'),sheet:new Node('dialog')};nodes.search.value='';nodes.sheet.open=false;
const sandbox={document:{createElement:t=>new Node(t),createDocumentFragment:()=>new Node(),getElementById:id=>nodes[id]},localStorage:{getItem:()=>null},window:{},matchMedia:()=>({matches:true}),setTimeout:()=>{},URL,Date,Map,Set,Array,JSON,Math,Promise,console};
vm.createContext(sandbox);vm.runInContext(setup+functions+fixtures,sandbox);
const api=sandbox.window.fixture,feed=nodes.feed;
const actual=id=>feed.querySelectorAll('[data-message-id]').find(n=>n.dataset.messageId===id);
const quote=id=>actual(id).previousElementSibling;
const text=(node,sel)=>node.querySelector(sel)?.textContent;
const check=(id,label,body)=>{assert.ok(quote(id).classList.contains('replyContext'));assert.equal(text(quote(id),'.replyCaption'),'↩ '+label);assert.equal(text(quote(id),'.replyText'),body);assert.equal(actual(id).querySelector('.replyText'),null)};
(async()=>{
assert.equal(feed.querySelectorAll('.replyContext').length,10);assert.equal(feed.querySelectorAll('[data-message-id]').length,16);
check('b','You replied to your partner','Original partner text');check('d','Partner replied to you','My original');check('e','You replied to yourself','My original');check('f','Partner replied to themselves','Original partner text');check('g','You replied to your partner','Message deleted');check('h','Partner replied to you','<img onerror=bad>');check('legacy','Partner replied to you','My original');
assert.ok(quote('b').classList.contains('outgoing'));assert.equal(quote('b').querySelector('.replyQuote').dataset.skin,12);
assert.ok(quote('d').querySelector('.replyQuote').classList.contains('originalMine'));assert.ok(!quote('d').classList.contains('outgoing'));
assert.equal(feed.querySelectorAll('.replySticker').length,1);assert.equal(feed.querySelectorAll('.replyMedia').length,1);assert.equal(feed.querySelectorAll('.replyVoice').length,1);assert.equal(text(quote('rv'),'.replyDuration'),'0:12');
assert.equal(quote('g').attrs.role,undefined);assert.equal(quote('h').querySelectorAll('img').length,0);
api.setSelection();assert.ok(feed.querySelectorAll('.replyContext').every(n=>!n.attrs.role));
api.normal();await quote('b').click();assert.ok(actual('a').jumped&&actual('a').classList.contains('replyTarget'));
api.older();await quote('h').click();assert.ok(actual('older-reference').jumped);
api.lock();assert.equal(quote('b').querySelector('.replyQuote').dataset.skin,undefined);
assert.equal(api.unpack('plain').text,'plain');assert.ok(api.unpack(JSON.stringify({ourspace_reply_v:1,text:'test',replyToId:'a'})).replyEnvelope);
assert.ok(css.includes('#feed .replyContext.outgoing{align-items:flex-end;margin-left:auto}'));assert.ok(css.includes('-webkit-line-clamp:3'));assert.ok(css.includes('[data-mode=OLED] #feed .replyQuote'));
console.log('PASS: separate quote / actual bubbles, own/peer/self captions, old replies, deleted, no HTML injection, media, selection, jump/older, locked preview, theme styles.');
})().catch(e=>{console.error(e);process.exit(1)});
