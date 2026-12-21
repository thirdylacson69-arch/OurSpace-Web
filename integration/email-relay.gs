// Deploy this Apps Script web app as the owner. Keep MAIL_KEY in Script Properties.
// Configure MAIL_RECIPIENTS as a comma-separated list of the two Firebase account emails.
function setupAndTest(){
 const props=PropertiesService.getScriptProperties();
 // Recipient identities must be supplied privately in Script Properties, never committed.
 if(!(props.getProperty('MAIL_RECIPIENTS')||'').trim())throw Error('Configure MAIL_RECIPIENTS privately before running setup.');
 if(!props.getProperty('MAIL_KEY'))props.setProperty('MAIL_KEY',Utilities.getUuid()+Utilities.getUuid());
 const owner=Session.getEffectiveUser().getEmail();
 if(!owner)throw Error('Run as the Gmail owner.');
 sendBrandedEmail(owner,'000000',true);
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
  sendBrandedEmail(data.to,data.code,false);
  return answer(true);
 }catch(err){return answer(false)}
}

 // Self-contained HTML email: embedded OurSpace icon, plain-text fallback, no remote resources.
function sendBrandedEmail(to, code, test){
 if(!test&&!/^\d{6}$/.test(code))throw Error('Invalid email code');
 const title=test?'Email delivery test':'Verify your sign-in';
 const message=test?'Your OurSpace email design is ready. This is a preview, not a login code.':'Enter this code in OurSpace to finish signing in.';
 const body=test?'OurSpace email delivery test. Example code: 000 000 (not valid).':'Your OurSpace sign-in code is '+code+'. It expires in 5 minutes. Never share this code. If you did not request it, change your password.';
 const display=test?'000000':code;
 const logo=Utilities.newBlob(Utilities.base64Decode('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'),'image/jpeg','ourspace-logo.jpg');
 const html='<!doctype html><html><body style="margin:0;padding:0;background:#f7f4f0;font-family:Arial,Helvetica,sans-serif;color:#263c33">'+
 '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f4f0"><tr><td align="center" style="padding:28px 14px">'+
 '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e7ded8;border-radius:22px;overflow:hidden">'+
 '<tr><td style="height:6px;background:#547566;font-size:0;line-height:0">&nbsp;</td></tr>'+
 '<tr><td align="center" style="padding:32px 26px 8px"><img src="cid:ourspaceLogo" alt="OurSpace" width="84" height="84" style="display:block;border-radius:20px;margin:0 auto 12px;border:0"><div style="font-size:20px;line-height:26px;font-weight:bold;color:#34584a">OurSpace</div></td></tr>'+
 '<tr><td align="center" style="padding:15px 26px 8px"><h1 style="margin:0 0 10px;color:#243d32;font-size:26px;line-height:32px">'+title+'</h1><p style="margin:0;color:#5c6d62;font-size:15px;line-height:23px">'+message+'</p></td></tr>'+
 '<tr><td align="center" style="padding:20px 26px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6e6e7;border-radius:15px;border:1px solid #edd2d6"><tr><td align="center" style="padding:18px 10px"><div style="font-size:12px;font-weight:bold;color:#825361;margin-bottom:7px">'+(test?'EXAMPLE CODE':'VERIFICATION CODE')+'</div><div style="font-family:Courier New,monospace;font-weight:bold;font-size:34px;line-height:42px;letter-spacing:4px;color:#54343d">'+display+'</div></td></tr></table></td></tr>'+
 '<tr><td align="center" style="padding:10px 26px 24px;color:#5c6d62;font-size:14px;line-height:22px">'+(test?'Preview only. No login was requested.':'This code expires in <strong>5 minutes</strong>. Never share your verification code with anyone.')+'</td></tr>'+
 '<tr><td style="padding:19px 26px;border-top:1px solid #ece8e2;background:#faf8f5"><p style="margin:0;color:#5d6a61;font-size:12px;line-height:19px">'+(test?'This test confirms that your branded email can be sent.':'Didn’t request this code? Ignore this email and change your password if you suspect unauthorized access.')+'</p></td></tr>'+
 '</table><p style="font-size:12px;line-height:18px;color:#6d7b70;margin:15px 0 0">OurSpace · Account security</p></td></tr></table></body></html>';
 MailApp.sendEmail({to:to,subject:test?'OurSpace email design preview':'OurSpace sign-in code',name:'OurSpace',body:body,htmlBody:html,inlineImages:{ourspaceLogo:logo}});
}
