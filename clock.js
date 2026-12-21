export const manilaDay=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Manila'}).format(now);
export function elapsed(date,today){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today)return null;
 const start=new Date(date),end=new Date(today);
 if(!Number.isFinite(+start)||start.toISOString().slice(0,10)!==date)return null;
 const y=start.getUTCFullYear(),m=start.getUTCMonth(),d=start.getUTCDate();
 let months=(end.getUTCFullYear()-y)*12+end.getUTCMonth()-m;
 const anchor=n=>Date.UTC(y,m+n,Math.min(d,new Date(Date.UTC(y,m+n+1,0)).getUTCDate()));
 if(anchor(months)>end)months--;
 const unit=(n,label)=>n+' '+label+(n===1?'':'s');
 return {days:unit((end-start)/86400000,'day')+' together',
  period:[unit(Math.floor(months/12),'year'),unit(months%12,'month'),unit((end-anchor(months))/86400000,'day')].join(', '),
  since:start.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})};
}
