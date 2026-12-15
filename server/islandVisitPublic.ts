import {CLOSED_COTTAGES,decodeCottageCommand,pruneCottages,stepCottages,type IslandVisitCottages} from '../src/mini-games/gakuro-island/islandVisitCottages';
import {randomBytes} from 'node:crypto';
import type {IncomingMessage,ServerResponse} from 'node:http';
import type {Duplex} from 'node:stream';
import {WebSocket,WebSocketServer} from 'ws';
import {createIslandVisitRoom,stepIslandVisitRoom} from '../src/mini-games/gakuro-island/islandVisitRoom';
import {decodeIslandVisitClient,decodeIslandVisitServer,VISIT_PACKET_LIMIT} from '../src/mini-games/gakuro-island/islandVisitWire';
import {ISLAND_VISIT_PUBLIC_PATH,ISLAND_VISIT_PUBLIC_STATUS_PATH,ISLAND_VISIT_PUBLIC_VERSION} from '../src/mini-games/gakuro-island/islandVisitPublicProtocol';

type Room=NonNullable<ReturnType<typeof createIslandVisitRoom>['room']>;
type Transition=ReturnType<typeof createIslandVisitRoom>;
type Peer={ws:WebSocket;code?:string;alive:boolean;openedAt:number;received:number;windowAt:number;cottages?:true;lastStep?:number};
const PEER_LIMIT=32,ROOM_LIMIT=6,BACKLOG=96*1024;
const ACTIONS=new Set(['open','request','resume','approve','decline','revoke','leave','close']);
const RESPONSES=new Set(['session','roster','view','waiting','paused','closed','denied']);
function validOrigin(text:string){
 try{const u=new URL(text);return u.origin===text&&u.protocol==='https:'&&!u.username&&!u.password;}
 catch{return false;}
}

/** HTTP terminates behind the platform's TLS edge. Island stays off unless both server settings are set. */
export function createIslandVisitPublic(enabled:string|undefined,originList:string|undefined,cottagesFlag?:string){
 const values=(originList??'').split(',').map(s=>s.trim()).filter(Boolean);
 const origins=new Set(enabled==='1'&&values.length&&values.every(validOrigin)?values:[]);
 const cottagesEnabled=cottagesFlag==='1';
 const cottageRooms=new Map<string,IslandVisitCottages>();
 const allowed=(req:IncomingMessage)=>typeof req.headers.origin==='string'&&origins.has(req.headers.origin);
 const wss=new WebSocketServer({noServer:true,maxPayload:VISIT_PACKET_LIMIT,perMessageDeflate:false});
 const peers=new Map<string,Peer>(),rooms=new Map<string,Room>();
 let closed=false,lastPing=Date.now();
 const token=()=>randomBytes(32).toString('base64url');

 const send=(peer:Peer,raw:Transition['effects'][number]['packet'])=>{
  if(peer.ws.readyState!==WebSocket.OPEN)return;
  const packet=decodeIslandVisitServer(raw);
  if(!packet||!RESPONSES.has(packet.type)){peer.ws.terminate();return;}
  const payload=JSON.stringify(packet),size=Buffer.byteLength(payload);
  if(size>VISIT_PACKET_LIMIT||peer.ws.bufferedAmount+size>BACKLOG){peer.ws.terminate();return;}
  peer.ws.send(payload,e=>{if(e)peer.ws.terminate();});
 };
 const denied=(peer:Peer)=>send(peer,{type:'denied'});
 const sendCottages=(code:string,room:Room,to?:string)=>{
  if(!cottagesEnabled||!room.host.connection)return;
  const state=cottageRooms.get(code)??CLOSED_COTTAGES;
  for(const member of [room.host,...room.guests]){
   if(!member.approved||!member.connection||(to&&member.connection!==to))continue;
   const peer=peers.get(member.connection);
   if(!peer?.cottages||peer.ws.readyState!==WebSocket.OPEN)continue;
   const payload=JSON.stringify({type:'cottages-state',seat:member.seat,...state});
   if(peer.ws.bufferedAmount+Buffer.byteLength(payload)>BACKLOG)peer.ws.terminate();
   else peer.ws.send(payload,e=>{if(e)peer.ws.terminate();});
  }
 };
 const apply=(code:string,out:Transition)=>{
  if(out.room)rooms.set(code,out.room);else {rooms.delete(code);cottageRooms.delete(code);}
  const old=out.room&&cottageRooms.get(code);
  const pruned=old&&out.room?pruneCottages(old,new Set(out.room.guests.filter(g=>g.approved).map(g=>g.seat))):null;
  if(pruned&&pruned!==old)cottageRooms.set(code,pruned);
  for(const effect of out.effects){
   const peer=peers.get(effect.connection);
   if(!peer)continue;
   if(effect.packet.type==='session')peer.code=code;
   send(peer,effect.packet);
   if(effect.close){peer.code=undefined;peer.ws.close(1000);}
  }
  if(out.room&&((pruned&&pruned!==old)||out.effects.some(e=>e.packet.type==='session'||e.packet.type==='view')))sendCottages(code,out.room);
  if(!out.room)for(const peer of peers.values())if(peer.code===code)peer.code=undefined;
 };
 const tick=(now:number)=>{
  for(const [code,room] of rooms)apply(code,stepIslandVisitRoom(room,{type:'tick',now}));
 };
 const pulse=origins.size?setInterval(()=>{
  const now=Date.now(),ping=now-lastPing>=20_000;
  if(ping)lastPing=now;
  tick(now);
  for(const peer of peers.values()){
   if(!peer.code&&now-peer.openedAt>15_000)peer.ws.terminate();
   else if(ping){
    if(!peer.alive){peer.ws.terminate();continue;}
    peer.alive=false;peer.ws.ping();
   }
  }
 },1_000):undefined;
 pulse?.unref();
 wss.on('connection',ws=>{
  const connection=randomBytes(16).toString('hex'),openedAt=Date.now();
  const peer:Peer={ws,alive:true,openedAt,received:0,windowAt:openedAt};
  peers.set(connection,peer);
  ws.on('pong',()=>{peer.alive=true;});ws.on('error',()=>ws.terminate());
  ws.on('close',()=>{
   peers.delete(connection);
   const code=peer.code,room=code&&rooms.get(code);
   if(!closed&&code&&room)apply(code,stepIslandVisitRoom(room,{type:'disconnect',connection,now:Date.now()}));
  });
  ws.on('message',(data,binary)=>{
   if(closed||ws.readyState!==WebSocket.OPEN)return;
   const now=Date.now();
   if(now-peer.windowAt>=10_000){peer.windowAt=now;peer.received=0;}
   if(binary||++peer.received>(peer.cottages?64:24)){ws.close(1008);return;}
   let raw:unknown;
   try{raw=JSON.parse(data.toString());}catch{denied(peer);return;}
   if(cottagesEnabled&&raw&&typeof raw==='object'&&'type' in raw&&raw.type==='cottages-listen'&&Object.keys(raw).length===1){
    const code=peer.code,room=code&&rooms.get(code);
    if(code&&room){peer.cottages=true;sendCottages(code,room,connection);}
    return;
   }
   const cottages=cottagesEnabled&&peer.cottages&&decodeCottageCommand(raw);
   if(cottages){
    tick(now);
    const code=peer.code,room=code&&rooms.get(code);
    const actor=room&&[room.host,...room.guests].find(m=>m.connection===connection&&m.approved);
    if(!code||!room||!actor||!room.host.connection||ws.readyState!==WebSocket.OPEN){ws.send('{"type":"cottages-unavailable"}');return;}
    if(cottages.type==='cottages-step'){
     if(peer.lastStep!==undefined&&now-peer.lastStep<120)return;
     peer.lastStep=now;
    }
    const old=cottageRooms.get(code)??CLOSED_COTTAGES;
    const next=stepCottages(old,room.map,actor.seat,cottages);
    if(next!==old){cottageRooms.set(code,next);sendCottages(code,room);}
    else sendCottages(code,room,connection);
    return;
   }
   const message=decodeIslandVisitClient(raw);
   if(!message||!ACTIONS.has(message.type)){denied(peer);return;}
   tick(now);
   if(ws.readyState!==WebSocket.OPEN)return;
   if(message.type==='open'){
    if(peer.code||rooms.size>=ROOM_LIMIT){denied(peer);return;}
    let code:string;do{code=randomBytes(8).toString('hex').toUpperCase();}while(rooms.has(code));
    apply(code,createIslandVisitRoom({connection,code,token:token(),message,now}));
    return;
   }
   const joining=message.type==='request'||message.type==='resume';
   if(joining&&peer.code){denied(peer);return;}
   const code=joining?message.code:peer.code,room=code&&rooms.get(code);
   if(!code||!room){denied(peer);return;}
   apply(code,stepIslandVisitRoom(room,{type:'packet',connection,message,now,...(joining?{issuedToken:token()}:{})}));
  });
 });
 return {
  status(req:IncomingMessage,res:ServerResponse){
   if(req.url!==ISLAND_VISIT_PUBLIC_STATUS_PATH)return false;
   const available=!closed&&req.method==='GET'&&allowed(req);
   res.setHeader('Vary','Origin');res.setHeader('Cache-Control','no-store');
   res.setHeader('Content-Type','application/json');
   if(available)res.setHeader('Access-Control-Allow-Origin',req.headers.origin!);
   res.writeHead(available?200:404);
   res.end(JSON.stringify(available?{version:ISLAND_VISIT_PUBLIC_VERSION,mode:'terrain-read-only',...(cottagesEnabled?{cottages:true}:{})}:{error:'not found'}));
   return true;
  },
  upgrade(req:IncomingMessage,socket:Duplex,head:Buffer){
   if(req.url!==ISLAND_VISIT_PUBLIC_PATH)return false;
   if(closed||req.method!=='GET'||!allowed(req)||req.headers['sec-websocket-protocol']!==undefined||peers.size>=PEER_LIMIT){
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');return true;
   }
   wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));
   return true;
  },
  close(){
   if(closed)return;
   closed=true;clearInterval(pulse);rooms.clear();cottageRooms.clear();
   for(const peer of peers.values())peer.ws.terminate();
   peers.clear();wss.close();
  },
 };
}

