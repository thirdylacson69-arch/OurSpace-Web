const ORIGIN='https://thirdylacson69-arch.github.io';
const routes={
 '/media/file/upload':['MEDIA','/file/upload','POST'],
 '/media/file/download':['MEDIA','/file/download','POST'],
 '/archive/message/delete':['ARCHIVE','/message/delete','POST'],
 '/turn':['TURN','/turn','GET']
};
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type, X-File-Name, X-File-Sha256','Vary':'Origin','Cache-Control':'no-store'};
export default {
 async fetch(req,env){
  const url=new URL(req.url),route=routes[url.pathname];
  if(!route||req.headers.get('Origin')!==ORIGIN)return new Response('Not found',{status:404});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!==route[2])return new Response('Method not allowed',{status:405,headers:cors});
  if(!/^Bearer [A-Za-z0-9._-]+$/.test(req.headers.get('Authorization')||''))return new Response('Unauthorized',{status:401,headers:cors});
  // Existing authenticated services remain solely responsible for authorization.
  const [service,path]=route;
  const hosts={MEDIA:'ourspace-vm',ARCHIVE:'ourspace-v2-test',TURN:'ourspace-turn'};
  const target=new URL(path,'https://'+hosts[service]+'.thirdylacson69.workers.dev');
  if(service==='TURN'&&url.searchParams.get('check')==='1')target.searchParams.set('check','1');
  const headers=new Headers();
  for(const name of ['Authorization','Content-Type','X-File-Name','X-File-Sha256'])if(req.headers.has(name))headers.set(name,req.headers.get(name));
  try{
   const resp=await env[service].fetch(new Request(target,{method:req.method,headers,body:req.method==='POST'?req.body:null,redirect:'manual'}));
   if(resp.status>=300&&resp.status<400)return new Response('Unexpected upstream redirect',{status:502,headers:cors});
   const out=new Headers(cors);
   for(const name of ['Content-Type','Content-Disposition'])if(resp.headers.has(name))out.set(name,resp.headers.get(name));
   return new Response(resp.body,{status:resp.status,headers:out});
  }catch{return new Response('Storage service unavailable',{status:502,headers:cors})}
 }
};
