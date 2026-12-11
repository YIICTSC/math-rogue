/** Isolated loopback reverse-proxy simulator. No deployment or production imports. */
import {createServer,request as upstreamRequest} from 'node:https';
import {startIslandVisitPreflight} from './island-visit-preflight.mjs';
const BIND='127.0.0.1',BASE='/island-visit-preflight/',WS=BASE+'ws';
const secureKey=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const HTTP_GET=new Set([BASE,BASE+'operator',BASE+'client.css',BASE+'client.js']);
const HTTP_POST=new Set([BASE+'admit',BASE+'operator/admit',BASE+'operator/stop']);
const exactPublicOrigin=s=>{try{const u=new URL(s);return u.origin===s&&u.protocol==='https:'&&u.hostname===BIND&&!!u.port;}catch{return false;}};

export async function startIslandVisitPreflightEdge({enabled=false,key,cert,admissionKey,operatorKey,edgeKey,expectedOrigin,port=0}={}){
 if(enabled!==true||!key||!cert||![admissionKey,operatorKey,edgeKey].every(secureKey)||
  new Set([admissionKey,operatorKey,edgeKey]).size!==3||!Number.isInteger(port)||port<0||port>65535||
  expectedOrigin!==undefined&&!exactPublicOrigin(expectedOrigin))
  throw new Error('Explicit trial mode, loopback HTTPS authority, TLS and three independent 32-byte keys are required.');
 let backend,origin='',closing=false;
 const sockets=new Set();
 const exact=req=>origin!==''&&req.headers.host===new URL(origin).host&&req.socket.remoteAddress===BIND;
 const fail=(res,status)=>{res.writeHead(status,{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});res.end('Trial is unavailable');};
 const rejectSocket=socket=>socket.end('HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
 const retain=socket=>{sockets.add(socket);socket.once('close',()=>sockets.delete(socket));};
 function request(req,headers){
  // Fixed internal target. Do not trust X-Forwarded-Host, user routes, or incoming edge keys.
  return upstreamRequest({hostname:BIND,port:Number(new URL(backend.backendOrigin).port),ca:cert,rejectUnauthorized:true,
   agent:false,path:req.url,method:req.method,headers:{Host:new URL(origin).host,'X-Island-Pilot-Edge':edgeKey,...headers}});
 }
 const edge=createServer({key,cert,minVersion:'TLSv1.2'},(req,res)=>{
  if(closing||!backend||!exact(req))return fail(res,404);
  const allowedGet=req.method==='GET'&&HTTP_GET.has(req.url),allowedPost=req.method==='POST'&&HTTP_POST.has(req.url);
  if(!allowedGet&&!allowedPost)return fail(res,404);
  if(allowedPost&&(req.headers.origin!==origin||req.headers['content-type']!=='application/x-www-form-urlencoded'||
    !/^\d{1,3}$/.test(req.headers['content-length']??'')||Number(req.headers['content-length'])>256||
    req.headers['transfer-encoding']!==undefined))return fail(res,403);
  const up=request(req,{...(req.headers.cookie?{Cookie:req.headers.cookie}:{}),
   ...(allowedPost?{Origin:origin,'Content-type':req.headers['content-type'],'Content-length':req.headers['content-length']}:{}),
  });
  up.setTimeout(5_000,()=>up.destroy());
  up.once('error',()=>{if(!res.headersSent)fail(res,502);else res.destroy();});
  up.once('response',response=>{
   const allowed=['cache-control','content-type','content-security-policy','referrer-policy','x-content-type-options','location','set-cookie'];
   const headers=Object.fromEntries(allowed.filter(h=>response.headers[h]!==undefined).map(h=>[h,response.headers[h]]));
   res.writeHead(response.statusCode??502,headers);response.pipe(res);
  });
  req.once('aborted',()=>up.destroy());req.pipe(up);
 });
 edge.maxConnections=24;edge.headersTimeout=5_000;edge.requestTimeout=8_000;edge.setTimeout(8_000,s=>s.destroy());
 edge.on('connection',retain);
 edge.on('upgrade',(req,socket,head)=>{
  const k=req.headers['sec-websocket-key'];
  if(closing||!backend||!exact(req)||req.method!=='GET'||req.url!==WS||req.headers.origin!==origin||
    req.headers.upgrade?.toLowerCase()!=='websocket'||req.headers['sec-websocket-version']!=='13'||
    req.headers['sec-websocket-protocol']!==undefined||typeof k!=='string'||!(/^[A-Za-z0-9+/]{22}==$/.test(k)))return rejectSocket(socket);
  const upstream=request(req,{Origin:origin,Cookie:req.headers.cookie??'',Upgrade:'websocket',Connection:'Upgrade',
   'Sec-WebSocket-Version':'13','Sec-WebSocket-Key':k});
  upstream.setTimeout(5_000,()=>upstream.destroy());
  upstream.once('error',()=>socket.destroy());
  upstream.once('response',response=>{response.resume();rejectSocket(socket);});
  socket.once('close',()=>upstream.destroy());
  upstream.once('upgrade',(response,pipe,backHead)=>{
   if(response.statusCode!==101||typeof response.headers['sec-websocket-accept']!=='string'||socket.destroyed){pipe.destroy();socket.destroy();return;}
   retain(pipe);pipe.setTimeout(0);socket.setTimeout(0);
   const cleanup=()=>{pipe.destroy();socket.destroy();};
   pipe.on('error',cleanup);socket.on('error',cleanup);pipe.once('close',cleanup);socket.once('close',cleanup);
   socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+response.headers['sec-websocket-accept']+'\r\n\r\n');
   if(backHead.length)socket.write(backHead);
   if(head.length)pipe.write(head);
   pipe.pipe(socket);socket.pipe(pipe);
  });
  upstream.end();
 });
 async function close(){
  if(closing)return;closing=true;for(const s of sockets)s.destroy();
  await backend?.close();
  if(edge.listening)await new Promise(resolve=>edge.close(resolve));
 }
 try{
  await new Promise((resolve,reject)=>{edge.once('error',reject);edge.listen(port,BIND,resolve);});
  origin='https://'+BIND+':'+edge.address().port;
  if(expectedOrigin&&origin!==expectedOrigin)throw new Error('Expected trial HTTPS origin differs from the listening edge.');
  backend=await startIslandVisitPreflight({enabled:true,key,cert,admissionKey,handoff:{frontOrigin:origin,operatorKey,edgeKey}});
  return {origin,url:origin+BASE,operatorUrl:origin+BASE+'operator',backendOrigin:backend.backendOrigin,close};
 }catch(e){await close();throw e;}
}
