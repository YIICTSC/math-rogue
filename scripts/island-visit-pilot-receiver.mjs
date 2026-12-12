/**
 * Isolated read-only visit pilot receiver. Not an application or Render entry point.
 * Deploying this module, exposing its HTTP listener, or using ordinary saves is out of scope.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { build } from 'esbuild';
import { WebSocket, WebSocketServer } from 'ws';
import { syntheticIsland } from './island-visit-pilot-fixture.mjs';

export const PILOT = '/__island-visit-pilot/';
const COOKIE = '__Host-island-visit-pilot';
const VISITOR_SEATS = 3, MAX_LOGINS = 20, MAX_TEXT = 4096;
const KEY = /^[A-Za-z0-9_-]{43}$/;
const hostMessages = new Set(['approve','decline','revoke','close','open','resume']);
const visitorMessages = new Set(['request','resume','leave']);
const token = () => randomBytes(32).toString('base64url');
const hash = v => createHash('sha256').update(v).digest();
const escapeKey = (v,expected) => typeof v==='string' && KEY.test(v) && timingSafeEqual(hash(v),expected);
const url = s => new URL(s,import.meta.url);
const navigation = '<link rel="stylesheet" href="'+PILOT+'client.css">';
const header = '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>学ロアイランド隔離試験</title>'+navigation;
const form = (action,body) => '<form method="post" action="'+PILOT+action+'" enctype="application/x-www-form-urlencoded">'+body+'</form>';
const press = s => '<button type="submit">'+s+'</button>';
const prompt = host => form(host?'operator/admit':'admit','<label>'+(host?'試験の管理鍵':'試験の入場鍵')+' <input name="key" type="password" autocomplete="off" maxlength="43" required></label>'+press('試験に入る'));
const validOrigin = origin => {
 try {
  const u=new URL(origin);
  return origin===u.origin && u.protocol==='https:' && !!u.hostname && !u.username && !u.password;
 } catch { return false; }
};
const baseCss = 'body{margin:0;font:1rem system-ui,sans-serif;background:#eef4e1;color:#203a33}main{max-width:52rem;margin:1.25rem auto;padding:0 1rem}a,button,input{min-height:44px;font:inherit}form,details{margin:.75rem 0}code{overflow-wrap:anywhere}';

export async function startIslandVisitPilotReceiver({
 enabled=false, publicOrigin, operatorKey, edgeKey, until, port=0,
}={}) {
 const at=Date.now();
 if (enabled!==true || !validOrigin(publicOrigin) || !KEY.test(operatorKey??'') ||
     !KEY.test(edgeKey??'') || operatorKey===edgeKey || !Number.isSafeInteger(until) ||
     until<=at || until>at+15*60_000 || !Number.isInteger(port) || port<0 || port>65535)
  throw new Error('Pilot requires explicit enable, exact HTTPS origin, separate keys and a deadline within 15 minutes.');
 const authority=new URL(publicOrigin).host, hostGuard=hash(operatorKey), edgeGuard=hash(edgeKey);
 const visitorKey=token(), visitorGuard=hash(visitorKey);
 const unit=await build({ stdin:{
  contents:'export {createIslandVisitRoom,stepIslandVisitRoom} from "./islandVisitRoom"; export {decodeIslandVisitClient,decodeIslandVisitServer} from "./islandVisitWire"; export {createIslandVisitHostPreview} from "./islandVisitPreview";',
  resolveDir: url('../src/mini-games/gakuro-island/').pathname,
 }, bundle:true, format:'esm', platform:'node', write:false });
 const core=await import('data:text/javascript;base64,'+Buffer.from(unit.outputFiles[0].contents).toString('base64'));
 const scopes=Object.fromEntries(['near','around','whole'].map(scope=>[scope,core.createIslandVisitHostPreview(syntheticIsland,scope)]));
 if(Object.values(scopes).some(v=>!v))throw new Error('Invalid synthetic fixture.');
 // UI is the same read-only visit component; no App, accounts, saves, or service worker.
 const {outputFiles}=await build({entryPoints:[url('./fixtures/island-visit-pilot-client.tsx').pathname],bundle:true,write:false,
  jsx:'automatic',format:'esm',platform:'browser',outdir:'island-visit-pilot-assets',entryNames:'client',
  define:{'import.meta.env.DEV':'false','process.env.NODE_ENV':'"production"'}});
 const asset=name=>outputFiles.find(f=>f.path.endsWith('/'+name))?.text;
 const js=asset('client.js'),css=baseCss+(asset('client.css')??'');
 const walk=await readFile(url('../src/mini-games/gakuro-island/IslandVisitGuestWalk.tsx'),'utf8');
 const walkStyle=walk.match(/const walkCss=\x60([^\x60]*)\x60;/)?.[1];
 if(!js||!walkStyle||walkStyle.includes('||walkStyle.includes('\\'))throw new Error('Review the pilot browser CSP.');
 const originWS=publicOrigin.replace('https:','wss:'), walkHash=hash(walkStyle).toString('base64');
 const policy="default-src 'none'; script-src 'self'; style-src 'self' 'sha256-"+walkHash+"'; connect-src "+originWS+"; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'";
 let state='locked', room=null, windowAt=Date.now(), logins=0;
 const sessions=new Map(), sockets=new Set(), peers=new Map();
 const role=req=>{
  const cookies=(req.headers.cookie??'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));
  return cookies.length===1 ? sessions.get(cookies[0].slice(COOKIE.length+1)) : undefined;
 };
 const trusted=req=>req.socket.remoteAddress==='127.0.0.1' && req.headers.host===authority &&
  escapeKey(req.headers['x-island-pilot-edge'],edgeGuard) &&
  (req.headers.origin===undefined||req.headers.origin===publicOrigin);
 const send=(res,status,body,type='text/plain; charset=utf-8',ex={})=>{
  res.writeHead(status,{ 'Cache-Control':'no-store','Content-Type':type,'X-Content-Type-Options':'nosniff',
   'Referrer-Policy':'no-referrer','Content-Security-Policy':policy,'Cross-Origin-Resource-Policy':'same-origin',...ex });
  res.end(body);
 };
 const page=(res,s)=>send(res,200,header+s,'text/html; charset=utf-8');
 const cookie=(value,seconds)=>COOKIE+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+seconds;
 const redirect=(res,location,setCookie)=>send(res,303,'','text/plain; charset=utf-8',{Location:PILOT+location,...(setCookie?{'Set-Cookie':setCookie}:{})});
 const denySocket=(s,code=403)=>s.end('HTTP/1.1 '+code+' '+(code===410?'Gone':'Forbidden')+'\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
 const halt=()=>{
  if(state==='halted')return;
  state='halted';room=null;sessions.clear();
  for(const peer of peers.values())peer.ws.terminate();
  peers.clear();
 };
 const alive=()=>{if(Date.now()>=until)halt();return state!=='halted';};
 const requestFields=req=>req.method==='POST'&&req.headers.origin===publicOrigin&&
  req.headers['content-type']==='application/x-www-form-urlencoded' && req.headers['transfer-encoding']===undefined &&
  /^(0|[1-9][0-9]{0,2})$/.test(req.headers['content-length']??'') && Number(req.headers['content-length'])<=128;
 const service=createServer((req,res)=>{
  if(!trusted(req))return send(res,403,'Not admitted');
  if(!alive())return send(res,410,'Trial ended');
  const r=role(req),p=req.url;
  if(req.method==='GET'){
   if(p===PILOT)return page(res,'<main><h1>合成島の見学試験</h1><p>普段の島・セーブにはつながりません。</p>'+
    (state==='locked'?'<p>ホストの開始を待っています。</p>':r?'<a href="'+PILOT+'play">見学画面を開く</a>':prompt(false))+'</main>');
   if(p===PILOT+'operator')return page(res,'<main><h1>試験管理</h1>'+(r!=='operator'?prompt(true):
    state==='locked'?form('operator/arm',press('この試験を開始'))+'<p>開始するまで見学はできません。</p>':
    '<a href="'+PILOT+'play">ホスト画面を開く</a><details><summary>参加者用の今回限りの入場鍵</summary><code data-visitor-key>'+visitorKey+'</code></details>'+
    form('operator/stop',press('試験のアクセスを停止')))+'</main>');
   if(p===PILOT+'client.css')return send(res,200,css,'text/css; charset=utf-8');
   if(p===PILOT+'play' && state==='armed' && r)return page(res,
    '<div id="root" data-role="'+r+'"></div><script type="module" src="'+PILOT+'client.js"></script>');
   if(p===PILOT+'client.js' && state==='armed' && r)return send(res,200,js,'text/javascript; charset=utf-8');
   return send(res,404,'Not found');
  }
  const operations=new Set(['operator/admit','admit','operator/arm','operator/stop']);
  const op=typeof p==='string'&&p.startsWith(PILOT) ? p.slice(PILOT.length) : '';
  if(!operations.has(op))return send(res,404,'Not found');
  if(!requestFields(req))return send(res,403,'Not admitted');
  let data='', n=0;
  req.on('data',buf=>{n+=buf.length;if(n<=128)data+=buf.toString('utf8');else req.destroy();});
  req.on('error',()=>res.destroy());
  req.on('end',()=>{
   if(!alive())return send(res,410,'Trial ended');
   if(n!==Number(req.headers['content-length']))return send(res,403,'Not admitted');
   if(op==='operator/arm'||op==='operator/stop'){
    if(data!==''||role(req)!=='operator')return send(res,403,'Not admitted');
    if(op==='operator/stop'){
     halt();return send(res,200,'試験を停止しました。','text/plain; charset=utf-8',{'Set-Cookie':cookie('',0)});
    }
    if(state!=='locked')return send(res,409,'Already started');
    state='armed';return redirect(res,'operator');
   }
   const now=Date.now();
   if(now-windowAt>=60_000){windowAt=now;logins=0;}
   if(++logins>MAX_LOGINS)return send(res,429,'Try later');
   const host=op==='operator/admit',fields=new URLSearchParams(data);
   if([...fields.keys()].length!==1||!escapeKey(fields.get('key'),host?hostGuard:visitorGuard)||
      (!host&&state!=='armed'))return send(res,403,'Not admitted');
   const kind=host?'operator':'visitor';
   const num=[...sessions.values()].filter(v=>v===kind).length;
   if(num>=(host?1:VISITOR_SEATS)&&role(req)!==kind)return send(res,429,'Trial full');
   if(role(req)===kind)return redirect(res,host?'operator':'play');
   const value=token();sessions.set(value,kind);
   redirect(res,host?'operator':'play',cookie(value,Math.max(1,Math.ceil((until-now)/1000))));
  });
 });
 service.headersTimeout=5000;service.requestTimeout=7000;service.setTimeout(7000,s=>s.destroy());service.maxConnections=16;
 service.on('connection',s=>{sockets.add(s);s.once('close',()=>sockets.delete(s));});
 const wsServer=new WebSocketServer({noServer:true,maxPayload:MAX_TEXT,perMessageDeflate:false});
 const sendPacket=(ws,packet,finish=false)=>{
  const validated=core.decodeIslandVisitServer(packet);
  if(ws.readyState!==WebSocket.OPEN||!validated||ws.bufferedAmount>MAX_TEXT*2){ws.terminate();return;}
  ws.send(JSON.stringify(validated),err=>{if(err)ws.terminate();else if(finish)ws.close(1000);});
 };
 const apply=out=>{room=out.room;for(const e of out.effects){const p=peers.get(e.connection);if(p)sendPacket(p.ws,e.packet,e.close);}};
 const step=event=>{if(room)apply(core.stepIslandVisitRoom(room,event));};
 service.on('upgrade',(req,socket,head)=>{
  const r=role(req);
  if(!trusted(req)||req.method!=='GET'||req.url!==PILOT+'ws'||req.headers.origin!==publicOrigin||
     !r||req.headers['sec-websocket-protocol']!==undefined||peers.size>=8)return denySocket(socket);
  if(!alive()||state!=='armed')return denySocket(socket,410);
  wsServer.handleUpgrade(req,socket,head,ws=>{
   socket.setTimeout(0);const connection=randomBytes(16).toString('hex');
   peers.set(connection,{ws}); let quota=0,start=Date.now();
   const denied=()=>sendPacket(ws,{type:'denied'});
   ws.on('error',()=>ws.terminate());
   ws.on('close',()=>{
    peers.delete(connection);
    if(state==='armed')step({type:'disconnect',connection,now:Date.now()});
   });
   ws.on('message',(raw,binary)=>{
    const now=Date.now();
    if(!alive()||state!=='armed')return;
    if(now-start>=10_000){start=now;quota=0;}
    if(binary||++quota>30){ws.close(1008);return;}
    let value;try{value=JSON.parse(raw.toString());}catch{return denied();}
    let msg=core.decodeIslandVisitClient(value);
    if(!msg||!(r==='operator'?hostMessages:visitorMessages).has(msg.type))return denied();
    step({type:'tick',now});
    if(msg.type==='open'){
     // The only admissible maps are exact projections of this in-process fixture.
     // Do not use client-supplied map bytes even when the fixture matches.
     const projection=Object.values(scopes).find(m=>JSON.stringify(m)===JSON.stringify(msg.map));
     if(room||!projection)return denied();
     msg={type:'open',confirmed:true,map:projection};
     const code=randomBytes(8).toString('hex').toUpperCase();
     apply(core.createIslandVisitRoom({connection,code,token:token(),message:msg,now}));
     return;
    }
    if(!room)return denied();
    if((msg.type==='request'||msg.type==='resume')&&msg.code!==room.code)return denied();
    if(msg.type==='resume'&&((room.host.token===msg.token)!==(r==='operator')))return denied();
    step({type:'packet',connection,message:msg,now,
     ...((msg.type==='request'||msg.type==='resume')?{issuedToken:token()}:{})});
   });
  });
 });
 const now=Date.now(); if(now>=until)throw new Error('Pilot deadline expired before launch.');
 const expiry=setTimeout(halt,until-now), sweep=setInterval(()=>{if(alive())step({type:'tick',now:Date.now()});},1000);
 expiry.unref();sweep.unref();let closed=false;
 async function close(){
  if(closed)return;closed=true;halt();clearTimeout(expiry);clearInterval(sweep);
  for(const s of sockets)s.destroy();
  await Promise.all([new Promise(r=>wsServer.close(()=>r())),service.listening?new Promise(r=>service.close(()=>r())):Promise.resolve()]);
 }
 try{
  await new Promise((res,rej)=>{service.once('error',rej);service.listen(port,'127.0.0.1',res);});
  return Object.freeze({port:service.address().port,close});
 } catch(error){await close();throw error;}
}
+'{')||walkStyle.includes('\\'))throw new Error('Review the pilot browser CSP.');
 const originWS=publicOrigin.replace('https:','wss:'), walkHash=hash(walkStyle).toString('base64');
 const policy="default-src 'none'; script-src 'self'; style-src 'self' 'sha256-"+walkHash+"'; connect-src "+originWS+"; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'";
 let state='locked', room=null, windowAt=Date.now(), logins=0;
 const sessions=new Map(), sockets=new Set(), peers=new Map();
 const role=req=>{
  const cookies=(req.headers.cookie??'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));
  return cookies.length===1 ? sessions.get(cookies[0].slice(COOKIE.length+1)) : undefined;
 };
 const trusted=req=>req.socket.remoteAddress==='127.0.0.1' && req.headers.host===authority &&
  escapeKey(req.headers['x-island-pilot-edge'],edgeGuard) &&
  (req.headers.origin===undefined||req.headers.origin===publicOrigin);
 const send=(res,status,body,type='text/plain; charset=utf-8',ex={})=>{
  res.writeHead(status,{ 'Cache-Control':'no-store','Content-Type':type,'X-Content-Type-Options':'nosniff',
   'Referrer-Policy':'no-referrer','Content-Security-Policy':policy,'Cross-Origin-Resource-Policy':'same-origin',...ex });
  res.end(body);
 };
 const page=(res,s)=>send(res,200,header+s,'text/html; charset=utf-8');
 const cookie=(value,seconds)=>COOKIE+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+seconds;
 const redirect=(res,location,setCookie)=>send(res,303,'','text/plain; charset=utf-8',{Location:PILOT+location,...(setCookie?{'Set-Cookie':setCookie}:{})});
 const denySocket=(s,code=403)=>s.end('HTTP/1.1 '+code+' '+(code===410?'Gone':'Forbidden')+'\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
 const halt=()=>{
  if(state==='halted')return;
  state='halted';room=null;sessions.clear();
  for(const peer of peers.values())peer.ws.terminate();
  peers.clear();
 };
 const alive=()=>{if(Date.now()>=until)halt();return state!=='halted';};
 const requestFields=req=>req.method==='POST'&&req.headers.origin===publicOrigin&&
  req.headers['content-type']==='application/x-www-form-urlencoded' && req.headers['transfer-encoding']===undefined &&
  /^(0|[1-9][0-9]{0,2})$/.test(req.headers['content-length']??'') && Number(req.headers['content-length'])<=128;
 const service=createServer((req,res)=>{
  if(!trusted(req))return send(res,403,'Not admitted');
  if(!alive())return send(res,410,'Trial ended');
  const r=role(req),p=req.url;
  if(req.method==='GET'){
   if(p===PILOT)return page(res,'<main><h1>合成島の見学試験</h1><p>普段の島・セーブにはつながりません。</p>'+
    (state==='locked'?'<p>ホストの開始を待っています。</p>':r?'<a href="'+PILOT+'play">見学画面を開く</a>':prompt(false))+'</main>');
   if(p===PILOT+'operator')return page(res,'<main><h1>試験管理</h1>'+(r!=='operator'?prompt(true):
    state==='locked'?form('operator/arm',press('この試験を開始'))+'<p>開始するまで見学はできません。</p>':
    '<a href="'+PILOT+'play">ホスト画面を開く</a><details><summary>参加者用の今回限りの入場鍵</summary><code data-visitor-key>'+visitorKey+'</code></details>'+
    form('operator/stop',press('試験のアクセスを停止')))+'</main>');
   if(p===PILOT+'client.css')return send(res,200,css,'text/css; charset=utf-8');
   if(p===PILOT+'play' && state==='armed' && r)return page(res,
    '<div id="root" data-role="'+r+'"></div><script type="module" src="'+PILOT+'client.js"></script>');
   if(p===PILOT+'client.js' && state==='armed' && r)return send(res,200,js,'text/javascript; charset=utf-8');
   return send(res,404,'Not found');
  }
  const operations=new Set(['operator/admit','admit','operator/arm','operator/stop']);
  const op=typeof p==='string'&&p.startsWith(PILOT) ? p.slice(PILOT.length) : '';
  if(!operations.has(op))return send(res,404,'Not found');
  if(!requestFields(req))return send(res,403,'Not admitted');
  let data='', n=0;
  req.on('data',buf=>{n+=buf.length;if(n<=128)data+=buf.toString('utf8');else req.destroy();});
  req.on('error',()=>res.destroy());
  req.on('end',()=>{
   if(!alive())return send(res,410,'Trial ended');
   if(n!==Number(req.headers['content-length']))return send(res,403,'Not admitted');
   if(op==='operator/arm'||op==='operator/stop'){
    if(data!==''||role(req)!=='operator')return send(res,403,'Not admitted');
    if(op==='operator/stop'){
     halt();return send(res,200,'試験を停止しました。','text/plain; charset=utf-8',{'Set-Cookie':cookie('',0)});
    }
    if(state!=='locked')return send(res,409,'Already started');
    state='armed';return redirect(res,'operator');
   }
   const now=Date.now();
   if(now-windowAt>=60_000){windowAt=now;logins=0;}
   if(++logins>MAX_LOGINS)return send(res,429,'Try later');
   const host=op==='operator/admit',fields=new URLSearchParams(data);
   if([...fields.keys()].length!==1||!escapeKey(fields.get('key'),host?hostGuard:visitorGuard)||
      (!host&&state!=='armed'))return send(res,403,'Not admitted');
   const kind=host?'operator':'visitor';
   const num=[...sessions.values()].filter(v=>v===kind).length;
   if(num>=(host?1:VISITOR_SEATS)&&role(req)!==kind)return send(res,429,'Trial full');
   if(role(req)===kind)return redirect(res,host?'operator':'play');
   const value=token();sessions.set(value,kind);
   redirect(res,host?'operator':'play',cookie(value,Math.max(1,Math.ceil((until-now)/1000))));
  });
 });
 service.headersTimeout=5000;service.requestTimeout=7000;service.setTimeout(7000,s=>s.destroy());service.maxConnections=16;
 service.on('connection',s=>{sockets.add(s);s.once('close',()=>sockets.delete(s));});
 const wsServer=new WebSocketServer({noServer:true,maxPayload:MAX_TEXT,perMessageDeflate:false});
 const sendPacket=(ws,packet,finish=false)=>{
  const validated=core.decodeIslandVisitServer(packet);
  if(ws.readyState!==WebSocket.OPEN||!validated||ws.bufferedAmount>MAX_TEXT*2){ws.terminate();return;}
  ws.send(JSON.stringify(validated),err=>{if(err)ws.terminate();else if(finish)ws.close(1000);});
 };
 const apply=out=>{room=out.room;for(const e of out.effects){const p=peers.get(e.connection);if(p)sendPacket(p.ws,e.packet,e.close);}};
 const step=event=>{if(room)apply(core.stepIslandVisitRoom(room,event));};
 service.on('upgrade',(req,socket,head)=>{
  const r=role(req);
  if(!trusted(req)||req.method!=='GET'||req.url!==PILOT+'ws'||req.headers.origin!==publicOrigin||
     !r||req.headers['sec-websocket-protocol']!==undefined||peers.size>=8)return denySocket(socket);
  if(!alive()||state!=='armed')return denySocket(socket,410);
  wsServer.handleUpgrade(req,socket,head,ws=>{
   socket.setTimeout(0);const connection=randomBytes(16).toString('hex');
   peers.set(connection,{ws}); let quota=0,start=Date.now();
   const denied=()=>sendPacket(ws,{type:'denied'});
   ws.on('error',()=>ws.terminate());
   ws.on('close',()=>{
    peers.delete(connection);
    if(state==='armed')step({type:'disconnect',connection,now:Date.now()});
   });
   ws.on('message',(raw,binary)=>{
    const now=Date.now();
    if(!alive()||state!=='armed')return;
    if(now-start>=10_000){start=now;quota=0;}
    if(binary||++quota>30){ws.close(1008);return;}
    let value;try{value=JSON.parse(raw.toString());}catch{return denied();}
    let msg=core.decodeIslandVisitClient(value);
    if(!msg||!(r==='operator'?hostMessages:visitorMessages).has(msg.type))return denied();
    step({type:'tick',now});
    if(msg.type==='open'){
     // The only admissible maps are exact projections of this in-process fixture.
     // Do not use client-supplied map bytes even when the fixture matches.
     const projection=Object.values(scopes).find(m=>JSON.stringify(m)===JSON.stringify(msg.map));
     if(room||!projection)return denied();
     msg={type:'open',confirmed:true,map:projection};
     const code=randomBytes(8).toString('hex').toUpperCase();
     apply(core.createIslandVisitRoom({connection,code,token:token(),message:msg,now}));
     return;
    }
    if(!room)return denied();
    if((msg.type==='request'||msg.type==='resume')&&msg.code!==room.code)return denied();
    if(msg.type==='resume'&&((room.host.token===msg.token)!==(r==='operator')))return denied();
    step({type:'packet',connection,message:msg,now,
     ...((msg.type==='request'||msg.type==='resume')?{issuedToken:token()}:{})});
   });
  });
 });
 const now=Date.now(); if(now>=until)throw new Error('Pilot deadline expired before launch.');
 const expiry=setTimeout(halt,until-now), sweep=setInterval(()=>{if(alive())step({type:'tick',now:Date.now()});},1000);
 expiry.unref();sweep.unref();let closed=false;
 async function close(){
  if(closed)return;closed=true;halt();clearTimeout(expiry);clearInterval(sweep);
  for(const s of sockets)s.destroy();
  await Promise.all([new Promise(r=>wsServer.close(()=>r())),service.listening?new Promise(r=>service.close(()=>r())):Promise.resolve()]);
 }
 try{
  await new Promise((res,rej)=>{service.once('error',rej);service.listen(port,'127.0.0.1',res);});
  return Object.freeze({port:service.address().port,close});
 } catch(error){await close();throw error;}
}
