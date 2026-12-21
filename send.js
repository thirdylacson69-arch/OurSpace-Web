import {uploadFile} from './media.js?v=214';
export async function prepareMessage({msg,locked,auth,request,vault,check,notice}){
 const files=msg.files||[msg.file];
 if(!files[0])return {text:msg.text};
 if(files.length>20)throw Error('Select up to 20 items.');
 const kind=f=>{
  const mime=f.type.split(';')[0];
  if(/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/.test(mime)&&f.size<=10485760)return 'image';
  if(/^video\/(mp4|webm|quicktime|3gpp)$/.test(mime)&&f.size<=(locked?100000000:20971520))return 'video';
  if(/^audio\/(mp4|ogg|mpeg|aac|wav|webm)$/.test(mime)&&f.size<=2000000&&(locked||mime!=='audio/webm'))return 'voice';
  return 'file';
 };
 if(files.length>1&&files.some(f=>!['image','video'].includes(kind(f))))throw Error('Choose photos up to 10 MB or videos up to '+(locked?'100 MB.':'20 MB.'));
 const media=[];
 for(const [i,f] of files.entries()){
  check();
  const type=kind(f);
  notice('Uploading '+(locked?'privately ':'')+(i+1)+' of '+files.length+'…');
  if(locked){
   const item=await vault.publish(f,type,check,notice);
   if(type==='voice'&&f.seconds)item.duration=f.seconds;
   media.push(item);
  }
  else if(type==='file')media.push(await uploadFile(request,f));
  else{
   const form=new FormData(),voice=type==='voice';
   const ext=f.type.includes('ogg')?'ogg':f.type.includes('mpeg')?'mp3':f.type.includes('wav')?'wav':f.type.includes('aac')?'aac':'m4a';
   form.append('file',f,voice?'Voice.'+ext:f.name);
   const r=await auth.link('/media/publish'+(voice?'?voice=1':''),form);
   const a=await r.json();
   if(!a.publicId||!a.format)throw Error('Media was not sent.');
   media.push(voice?{type,audioId:a.publicId,audioFormat:a.format,duration:a.duration||f.seconds||0}
     :{type,mediaId:a.publicId,mediaFormat:a.format,width:a.width||0,height:a.height||0,duration:a.duration||0});
  }
 }
 check();
 const first=media[0],packet=typeof first==='string';
 const data=packet?{}:media.length===1?first:{type:'album',media,itemCount:media.length};
 let text=packet?first:msg.caption||({voice:'▶ Voice message',image:'📷 Photo',video:'▶ Video',album:'Album · '+media.length+' items'})[data.type];
 if(msg.reply)text=JSON.stringify({...msg.reply,text});
 return {...data,text};
}
