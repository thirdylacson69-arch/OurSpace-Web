// Deploy this Apps Script web app as the owner. Keep MAIL_KEY in Script Properties.
// Configure MAIL_RECIPIENTS as a comma-separated list of the two Firebase account emails.
function setupAndTest(){
 const props=PropertiesService.getScriptProperties();
 if(!props.getProperty('MAIL_KEY'))props.setProperty('MAIL_KEY',Utilities.getUuid()+Utilities.getUuid());
 const owner=Session.getEffectiveUser().getEmail();
 if(!owner)throw Error('Run as the Gmail owner.');
 MailApp.sendEmail({to:owner,subject:'OurSpace email delivery test',body:'OurSpace can send email from your Google account. This is a test, not a login code.',name:'OurSpace'});
}
function doPost(e){
 const answer=sent=>ContentService.createTextOutput(JSON.stringify({sent})).setMimeType(ContentService.MimeType.JSON);
 try{
  const raw=e.postData.contents;
  if(raw.length>1500)return answer(false);
  const props=PropertiesService.getScriptProperties(),obj=JSON.parse(raw),key=props.getProperty('MAIL_KEY');
  if(!key||typeof obj.payload!=='string'||typeof obj.sig!=='string'||!/^[a-f0-9]{64}$/.test(obj.sig))return answer(false);
  const signature=Utilities.computeHmacSha256Signature(obj.payload,key,Utilities.Charset.UTF_8).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');
  let mismatch=0;for(let i=0;i<64;i++)mismatch|=signature.charCodeAt(i)^obj.sig.charCodeAt(i);
  if(mismatch)return answer(false);
  const data=JSON.parse(obj.payload),allowed=(props.getProperty('MAIL_RECIPIENTS')||'').split(',').map(v=>v.trim().toLowerCase()).filter(Boolean);
  if(!Number.isSafeInteger(data.time)||Math.abs(Date.now()-data.time)>60000||
     !/^[a-f0-9]{32}$/.test(data.id)||!/^\d{6}$/.test(data.code)||
     typeof data.to!=='string'||!allowed.includes(data.to.toLowerCase()))return answer(false);
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(3000))return answer(false);
  try{
   const recent=JSON.parse(props.getProperty('RECENT')||'[]').filter(x=>Date.now()-x.time<180000);
   if(recent.length>=6||recent.some(x=>x.id===data.id)||MailApp.getRemainingDailyQuota()<1)return answer(false);
   recent.push({id:data.id,time:Date.now()});props.setProperty('RECENT',JSON.stringify(recent));
  }finally{lock.releaseLock()}
  MailApp.sendEmail({to:data.to,subject:'OurSpace sign-in code',name:'OurSpace',body:'Your OurSpace sign-in code is '+data.code+'. It expires in 5 minutes. Never share this code.'});
  return answer(true);
 }catch(err){return answer(false)}
}
