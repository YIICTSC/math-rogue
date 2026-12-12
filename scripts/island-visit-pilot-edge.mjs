// Isolated Render-topology candidate. Never imported by the game/server builds.
import { randomBytes } from 'node:crypto';
import { createServer, request } from 'node:http';
import { pathToFileURL } from 'node:url';
import { PILOT, startIslandVisitPilotReceiver } from './island-visit-pilot-receiver.mjs';

const readRoutes=new Set(['','operator','client.js','client.css','play'].map(x=>PILOT+x));
const postRoutes=new Set(['admit','operator/admit','operator/arm','operator/stop'].map(x=>PILOT+x));
const sha=/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]\.onrender\.com$/;
const absent=(req,names)=>names.every(n=>req.headers[n]===undefined);
const distinct=(req,names)=>names.every(n=>(req.headersDistinct[n]?.length??0)<=1);
const pick=(src,names)=>Object.fromEntries(names.filter(n=>typeof src[n]==='string').map(n=>[n,src[n]]));

export async function startIslandVisitPilotEdge({
 enabled=false,publicOrigin,operatorKey,until,port=0,bind='127.0.0.1',
}={}){
 if(enabled!==true||!Number.isInteger(port)||port<0||port>65535||!['127.0.0.1','0.0.0.0'].includes(bind))
  throw new Error('Isolated pilot not explicitly enabled.');
 const origin=new URL(publicOrigin);
 if(publicOrigin!==origin.origin||origin.protocol!=='https:'||
    (bind==='0.0.0.0'&&(!sha.test(origin.hostname)||origin.port)))
  throw new Error('Public pilot requires a single exact HTTPS onrender.com origin.');
 const edge=randomBytes(32).toString('base64url');
 const receiver=await startIslandVisitPilotReceiver({enabled:true,publicOrigin,operatorKey,edgeKey:edge,until});
 const publicSockets=new Set();let closed=false;
 const validHost=req=>distinct(req,['host','origin','cookie','content-length','content-type','upgrade','sec-websocket-key','sec-websocket-version'])&&
   req.headers.host===origin.host && (req.headers.origin===undefined||req.headers.origin===publicOrigin);
 const baseHeaders={host:origin.host,'x-island-pilot-edge':edge};
 const upstreamOptions=(req,extra)=>({hostname:'127.0.0.1',port:receiver.port,agent:false,method:req.method,path:req.url,
  headers:{...baseHeaders,...pick(req.headers,['origin','cookie',...extra])}});
 const reject=(res,status)=>{res.writeHead(status,{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8','Connection':'close'});res.end();};
 const rejectWS=(s,status=403)=>s.end('HTTP/1.1 '+status+' '+(status===410?'Gone':'Forbidden')+'\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
 const edgeServer=createServer((req,res)=>{
  // Health conveys process readiness only; never reports room state, deadline or keys.
  if(req.method==='GET'&&req.url==='/_trial-health'&&absent(req,['transfer-encoding','content-length'])){
   res.writeHead(204,{'Cache-Control':'no-store','Connection':'close'});return res.end();
  }
  if(!validHost(req))return reject(res,403);
  if(Date.now()>=until)return reject(res,410);
  const isRead=req.method==='GET'&&readRoutes.has(req.url)&&absent(req,['transfer-encoding','content-length','upgrade']);
  const isPost=req.method==='POST'&&postRoutes.has(req.url)&&req.headers.origin===publicOrigin&&
    absent(req,['transfer-encoding','upgrade'])&&req.headers['content-type']==='application/x-www-form-urlencoded'&&
    /^(0|[1-9][0-9]{0,2})$/.test(req.headers['content-length']??'')&&Number(req.headers['content-length'])<=128;
  if(!isRead&&!isPost)return reject(res,404);
  const proxy=request(upstreamOptions(req,isPost?['content-length','content-type']:[]),r=>{
   res.writeHead(r.statusCode,pick(r.headers,['cache-control','content-type','x-content-type-options','referrer-policy','content-security-policy','cross-origin-resource-policy','location']));
   r.pipe(res);
  });
  // Set-Cookie is a validated receiver-generated array; never echo request headers.
  proxy.prependOnceListener('response',r=>{if(r.headers['set-cookie'])res.setHeader('Set-Cookie',r.headers['set-cookie']);});
  proxy.on('error',()=>res.headersSent?res.destroy():reject(res,502));
  res.once('close',()=>proxy.destroy());
  req.pipe(proxy);
 });
 edgeServer.on('upgrade',(req,s,head)=>{
  if(!validHost(req)||req.method!=='GET'||req.url!==PILOT+'ws'||req.headers.origin!==publicOrigin||
    String(req.headers.upgrade).toLowerCase()!=='websocket'||req.headers['sec-websocket-version']!=='13'||
    !/^[a-zA-Z0-9+/]{22}==$/.test(req.headers['sec-websocket-key']??'')||
    !absent(req,['sec-websocket-protocol','transfer-encoding','content-length']))return rejectWS(s);
  if(Date.now()>=until)return rejectWS(s,410);
  const opts=upstreamOptions(req,['sec-websocket-version','sec-websocket-key']);
  Object.assign(opts.headers,{connection:'Upgrade',upgrade:'websocket'});
  const prox=request(opts);
  prox.once('upgrade',(r,u,rest)=>{
   if(s.destroyed){u.destroy();return;}
   const accept=r.headers['sec-websocket-accept'];
   if(r.statusCode!==101||typeof accept!=='string'||!/^[a-zA-Z0-9+/]{27}=$/.test(accept)){u.destroy();return rejectWS(s);}
   s.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
   s.setTimeout(0);u.setTimeout(0);
   if(rest.length)s.write(rest);if(head.length)u.write(head);
   s.on('error',()=>u.destroy());u.on('error',()=>s.destroy());
   s.once('close',()=>u.destroy());u.once('close',()=>s.destroy());
   s.pipe(u).pipe(s);
  });
  prox.on('response',r=>{r.resume();rejectWS(s,r.statusCode===410?410:403);});
  prox.on('error',()=>s.destroy());s.once('close',()=>prox.destroy());
  prox.end();
 });
 edgeServer.headersTimeout=5000;edgeServer.requestTimeout=7000;edgeServer.setTimeout(7000,s=>s.destroy());edgeServer.maxConnections=24;
 edgeServer.on('connection',s=>{publicSockets.add(s);s.once('close',()=>publicSockets.delete(s));});
 async function close(){
  if(closed)return;closed=true;
  for(const s of publicSockets)s.destroy();
  await Promise.all([receiver.close(),edgeServer.listening?new Promise(r=>edgeServer.close(r)):Promise.resolve()]);
 }
 try{
  await new Promise((done,fail)=>{edgeServer.once('error',fail);edgeServer.listen(port,bind,done);});
  return {port:edgeServer.address().port,close};
 }catch(e){await close();throw e;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const o=await startIslandVisitPilotEdge({
  enabled:process.env.ISLAND_TRIAL_ENABLED==='1',publicOrigin:process.env.ISLAND_TRIAL_ORIGIN,
  operatorKey:process.env.ISLAND_TRIAL_OPERATOR_KEY,until:Number(process.env.ISLAND_TRIAL_UNTIL_MS),
  port:Number(process.env.PORT||10000),bind:'0.0.0.0',
 });
 for(const name of ['SIGTERM','SIGINT'])process.once(name,()=>{void o.close();});
 console.log('Isolated pilot gateway ready; operator must explicitly arm it.');
}
