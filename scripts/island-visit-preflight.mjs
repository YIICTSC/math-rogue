/**
 * Standalone, explicitly opted-in, loopback-only HTTPS acceptance rig.
 * This file is never imported by either production entry point. It only serves
 * the synthetic read-only visit screen. Existing server and game routes are untouched.
 */
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {createServer} from 'node:https';
import {readFile} from 'node:fs/promises';
import {request as innerRequest} from 'node:http';
import {createRequire} from 'node:module';
import {build} from 'esbuild';

const BIND='127.0.0.1',BASE='/island-visit-preflight/',API=BASE+'ws';
const RAW='/island-visit-loopback',COOKIE='__Host-island-preflight';
const canonicalOrigin=s=>{try{const u=new URL(s);return u.origin===s&&u.protocol==='https:'&&u.hostname===BIND&&!!u.port;}catch{return false;}};
const strong=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const digest=s=>createHash('sha256').update(s).digest();
const TTL=20*60_000,MAX_ADMISSION=10,MAX_PIPES=24,MAX_LOGIN_PER_MINUTE=20;
const require=createRequire(import.meta.url);
const markup=(stage,operatorEntry=false)=>'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>島の見学試験</title><link rel="stylesheet" href="'+BASE+'client.css">'+
 (stage?'<div id="root" data-trial-role="'+stage+'"></div><script type="module" src="'+BASE+'client.js"></script>':
 '<main><h1>島の見学試験</h1><form method="post" action="'+BASE+(operatorEntry?'operator/admit':'admit')+'"><label>'+(operatorEntry?'ホストの管理鍵':'試験の入場鍵')+' <input name="key" type="password" maxlength="43" autocomplete="off" required></label><button>試験に入る</button></form></main>')+'</html>';
const baseCss='body{margin:0;font:1rem system-ui,sans-serif;background:#f4f8e9;color:#203a33}main{max-width:40rem;margin:2rem auto;padding:0 1rem}h1{font-size:1.45rem}form{display:grid;gap:.7rem}input,button{min-height:44px;font:inherit}';
const policy="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'";
export async function startIslandVisitPreflight({enabled=false,key,cert,admissionKey,port=0,handoff}={}){
 if(enabled!==true||!key||!cert||!strong(admissionKey)||!Number.isInteger(port)||port<0||port>65535)throw new Error('Explicit loopback trial, TLS credentials, and an unshared 32-byte base64url admission key are required.');
 if(handoff!==undefined&&(!handoff||!canonicalOrigin(handoff.frontOrigin)||!strong(handoff.edgeKey)||
  !strong(handoff.operatorKey)||new Set([admissionKey,handoff.operatorKey,handoff.edgeKey]).size!==3))
  throw new Error('The isolated handoff requires an exact HTTPS loopback origin and three independent keys.');
 const guard=digest(admissionKey);
 const actorGuard=handoff&&digest(handoff.operatorKey),edgeGuard=handoff&&digest(handoff.edgeKey);
 const rawKey=handoff&&randomBytes(32).toString('base64url');
 // The shared walk component has one trusted static style tag. Pin just that.
 const walkSource=await readFile(new URL('../src/mini-games/gakuro-island/IslandVisitGuestWalk.tsx',import.meta.url),'utf8');
 const walkCss=walkSource.match(/const walkCss=\x60([^\x60]*)\x60;/)?.[1];
 if(!walkCss||walkCss.includes('${')||walkCss.includes('\\'))throw new Error('The trial walk style needs a reviewed CSP rule.');
 const walkPin="'sha256-"+digest(walkCss).toString('base64')+"'";
 const {outputFiles}=await build({entryPoints:['scripts/fixtures/island-visit-preflight-client.tsx'],bundle:true,write:false,jsx:'automatic',
  format:'esm',platform:'browser',outdir:'preflight-dist',entryNames:'client',define:{'import.meta.env.DEV':'true','process.env.NODE_ENV':'"production"'}});
 const get=name=>outputFiles.find(f=>f.path.endsWith('/'+name))?.text;
 const js=get('client.js'),css=baseCss+(get('client.css')??'');
 if(!js)throw new Error('Preflight browser bundle missing.');
 const {outputFiles:[rawFile]}=await build({entryPoints:['server/islandVisitLoopback.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
 const rawExports={exports:{}};
 new Function('require','module','exports',rawFile.text)(require,rawExports,rawExports.exports);
 const {startIslandVisitLoopback}=rawExports.exports;
 const admissions=new Map(),pipes=new Set();
 let raw,authority='',origin='',loginCount=0,loginWindow=Date.now(),closing=false;
 let halted=false;
 const live=()=>{const now=Date.now();for(const [s,session] of admissions)if(now>=session.until)admissions.delete(s);};
 function authorized(req){
  live();
  const tokens=(req.headers.cookie??'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(COOKIE+'='));
  if(tokens.length!==1)return false;
  const token=tokens[0].slice(COOKIE.length+1);
  return strong(token)?(admissions.get(token)??null):null;
 }
 const exact=req=>authority!==''&&req.headers.host===authority&&(!handoff||
  strong(req.headers['x-island-pilot-edge'])&&timingSafeEqual(digest(req.headers['x-island-pilot-edge']),edgeGuard));
 const headers=(type)=>({'Cache-Control':'no-store','Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':policy.replace("style-src 'self'","style-src 'self' "+walkPin).replace("connect-src 'self'","connect-src 'self' "+origin.replace('https:','wss:'))});
 const send=(res,status,text,type='text/plain; charset=utf-8',extra={})=>{res.writeHead(status,{...headers(type),...extra});res.end(text);};
 function deny(socket){socket.end('HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');}
 const https=createServer({key,cert,minVersion:'TLSv1.2'},(req,res)=>{
  if(closing||!raw||!exact(req)||req.socket.remoteAddress!==BIND)return send(res,404,'Not found');
  if(halted)return send(res,410,'Trial ended');
  if(req.method==='GET'&&req.url===BASE)return send(res,200,markup(authorized(req)?.role),'text/html; charset=utf-8');
  if(handoff&&req.method==='GET'&&req.url===BASE+'operator')
   return send(res,200,markup(false,true),'text/html; charset=utf-8');
  if(handoff&&req.method==='POST'&&req.url===BASE+'operator/stop'){
   if(req.headers.origin!==origin||authorized(req)?.role!=='operator')return send(res,403,'Not admitted');
   halted=true;admissions.clear();
   // Deliver the operator's confirmation, then close every live trial room.
   res.once('finish',()=>{void raw.close();});
   return send(res,200,'試験を停止しました。','text/plain; charset=utf-8',
    {'Set-Cookie':COOKIE+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'});
  }
  if(req.method==='GET'&&req.url===BASE+'client.css')return send(res,200,css,'text/css; charset=utf-8');
  if(req.method==='GET'&&req.url===BASE+'client.js'&&authorized(req))return send(res,200,js,'text/javascript; charset=utf-8');
  const operatorLogin=!!handoff&&req.url===BASE+'operator/admit';
  if(req.method!=='POST'||req.url!==BASE+'admit'&&!operatorLogin)return send(res,404,'Not found');
  if(req.headers.origin!==origin||req.headers['content-type']!=='application/x-www-form-urlencoded'||!/^\d{1,3}$/.test(req.headers['content-length']??''))
   return send(res,403,'Not admitted');
  const now=Date.now();
  if(now-loginWindow>=60_000){loginCount=0;loginWindow=now;}
  if(++loginCount>MAX_LOGIN_PER_MINUTE)return send(res,429,'Try later');
  let received=0,data='';
  req.setEncoding('utf8');req.on('data',chunk=>{
   received+=Buffer.byteLength(chunk);
   if(received>256)req.destroy();
   else data+=chunk;
  });
  req.on('error',()=>res.destroy());req.on('end',()=>{
   const params=new URLSearchParams(data),candidate=params.get('key');
   if([...params.keys()].length!==1||!strong(candidate)||!timingSafeEqual(digest(candidate),operatorLogin?actorGuard:guard))return send(res,403,'Not admitted');
   live();
   if(admissions.size>=MAX_ADMISSION)return send(res,429,'Trial is full');
   const token=randomBytes(32).toString('base64url');admissions.set(token,{until:Date.now()+TTL,role:handoff?(operatorLogin?'operator':'visitor'):'local'});
   send(res,303,'','text/plain; charset=utf-8',{Location:BASE,'Set-Cookie':COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+TTL/1000});
  });
 });
 https.maxConnections=MAX_PIPES;https.headersTimeout=5_000;https.requestTimeout=8_000;https.setTimeout(8_000,s=>s.destroy());
 https.on('connection',s=>{pipes.add(s);s.once('close',()=>pipes.delete(s));});
 https.on('upgrade',(req,socket,head)=>{
  const k=req.headers['sec-websocket-key'],session=authorized(req);
  if(closing||halted||!raw||req.method!=='GET'||req.url!==API||!exact(req)||req.socket.remoteAddress!==BIND||req.headers.origin!==origin||
     req.headers.upgrade?.toLowerCase()!=='websocket'||req.headers['sec-websocket-version']!=='13'||req.headers['sec-websocket-protocol']!==undefined||
     typeof k!=='string'||!(/^[A-Za-z0-9+/]{22}==$/.test(k))||!session)return deny(socket);
  // Forward only fixed handshake fields to the private raw loopback listener.
  // Cookies, user data, and request-selected route/origin/hosts never pass the TLS edge.
  const upstream=innerRequest({hostname:BIND,port:raw.port,path:RAW,method:'GET',agent:false,headers:{
   Host:BIND+':'+raw.port,Origin:'http://'+authority,Upgrade:'websocket',Connection:'Upgrade',
   'Sec-WebSocket-Version':'13','Sec-WebSocket-Key':k,
   ...(handoff?{'X-Island-Raw-Role':session.role,'X-Island-Raw-Key':rawKey}:{}),
  }});
  upstream.setTimeout(5_000,()=>upstream.destroy(new Error('Loopback handshake timed out')));
  upstream.on('error',()=>socket.destroy());
  upstream.on('response',r=>{r.resume();deny(socket);});
  const deadline=setTimeout(()=>socket.destroy(),Math.max(0,session.until-Date.now()));
  deadline.unref();socket.once('close',()=>{clearTimeout(deadline);upstream.destroy();});
  upstream.on('upgrade',(response,pipe,replyHead)=>{
   if(response.statusCode!==101||typeof response.headers['sec-websocket-accept']!=='string'||socket.destroyed){pipe.destroy();socket.destroy();return;}
   pipes.add(pipe);pipe.on('close',()=>pipes.delete(pipe));
   pipe.setTimeout(0);socket.setTimeout(0);
   const close=()=>{pipe.destroy();socket.destroy();};
   pipe.on('error',close);socket.on('error',close);pipe.on('close',close);socket.on('close',close);
   socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+response.headers['sec-websocket-accept']+'\r\n\r\n');
   if(replyHead.length)socket.write(replyHead);
   if(head.length)pipe.write(head);
   pipe.pipe(socket);socket.pipe(pipe);
  });
  upstream.end();
 });
 async function close(){
  if(closing)return;closing=true;admissions.clear();
  for(const pipe of pipes)pipe.destroy();
  await raw?.close();
  if(https.listening)await new Promise(resolve=>https.close(resolve));
 }
 try{
  await new Promise((resolve,reject)=>{https.once('error',reject);https.listen(port,BIND,resolve);});
  const backendOrigin='https://'+BIND+':'+https.address().port;
  origin=handoff?.frontOrigin??backendOrigin;authority=new URL(origin).host;
  raw=await startIslandVisitLoopback({enabled:true,origin:'http://'+authority,
   ...(handoff?{trialAuthorize:req=>{
    const r=req.headers['x-island-raw-role'],k=req.headers['x-island-raw-key'];
    return (r==='operator'||r==='visitor')&&strong(k)&&timingSafeEqual(digest(k),digest(rawKey))?r:null;
   }}:{})});
  return Object.freeze({url:origin+BASE,origin,backendOrigin,path:API,close});
 }catch(e){await close();throw e;}
}
