import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {WebSocket,WebSocketServer} from 'ws';
import {VISIT_CODE,VISIT_REJOIN_MS,VISIT_MAX_MS,VISIT_SESSION,VISIT_MAX_GUESTS,readIslandVisitWire,visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';
import type {IslandVisitPreview} from '../src/mini-games/gakuro-island/islandVisitPreview';

type Participant={id:number;socket:WebSocket|null;token:string;absentUntil:number;approved:boolean};
type Room={code:string;until:number;map:IslandVisitPreview;host:Participant;guests:Map<number,Participant>;sequence:number};
type Connection={room:Room;member:Participant;role:'host'|'guest'};
const newToken=()=>randomBytes(32).toString('base64url');
function send(socket:WebSocket|null,data:unknown){
 if(socket?.readyState===WebSocket.OPEN&&socket.bufferedAmount<64_000)socket.send(JSON.stringify(data));
}
/** Local-development listener only. Not registered in the normal game server. */
export function createIslandVisitDevService(origin:string,{now=Date.now,roomMs=VISIT_MAX_MS,rejoinMs=VISIT_REJOIN_MS}={}){
 const url=new URL(origin);
 if(url.origin!==origin||url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Visit dev UI must be on loopback');
 if(!Number.isSafeInteger(roomMs)||roomMs<1||roomMs>VISIT_MAX_MS||!Number.isSafeInteger(rejoinMs)||rejoinMs<1||rejoinMs>VISIT_REJOIN_MS)throw Error('Invalid visit lifetime');
 const rooms=new Map<string,Room>();
 const server=createServer((_req,res)=>{res.writeHead(404).end();});
 const ws=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:49_152});
 const active=(room:Room,p:Participant)=>room.host===p||room.guests.get(p.id)===p;
 function issue(room:Room,p:Participant,role:Connection['role']){
  send(p.socket,{type:'session',role,code:room.code,token:p.token,expiresAt:room.until});
 }
 function status(room:Room){
  send(room.host.socket,{type:'roster',guests:[...room.guests.values()].map(({id,approved,socket})=>({id,approved,connected:Boolean(socket)}))});
  for(const p of room.guests.values())send(p.socket,room.host.socket
    ?p.approved?{type:'view',map:room.map}:{type:'waiting'}
    :{type:'paused'});
 }
 function goodbye(p:Participant){
  send(p.socket,{type:'closed'});
  p.token='';const s=p.socket;p.socket=null;s?.close(1000);
 }
 function stop(room:Room){
  rooms.delete(room.code);goodbye(room.host);
  for(const p of room.guests.values())goodbye(p);
  room.guests.clear();
 }
 function sweep(t:number){
  for(const room of rooms.values()){
   if(t>=room.until||(!room.host.socket&&t>=room.host.absentUntil)){stop(room);continue;}
   let changed=false;
   for(const [id,p] of room.guests)if(!p.socket&&t>=p.absentUntil){room.guests.delete(id);goodbye(p);changed=true;}
   if(changed)status(room);
  }
 }
 const interval=setInterval(()=>sweep(now()),1000);interval.unref();
 server.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/island-visit-dev'||req.headers.origin!==origin||ws.clients.size>=64){socket.destroy();return;}
  ws.handleUpgrade(req,socket,head,s=>ws.emit('connection',s));
 });
 ws.on('connection',(socket:WebSocket)=>{
  let current:Connection|null=null,count=0,windowAt=now();
  const timer=setTimeout(()=>{if(!current)socket.close(1008);},10000);timer.unref();
  function attach(room:Room,member:Participant,role:Connection['role']){
   current={room,member,role};member.socket=socket;member.absentUntil=0;clearTimeout(timer);issue(room,member,role);status(room);
  }
  socket.on('error',()=>{});
  socket.on('message',(raw,binary)=>{
   if(binary){socket.close(1003);return;}
   const t=now();if(t-windowAt>=1000){count=0;windowAt=t;}if(++count>12){socket.close(1008);return;}
   let data:Record<string,unknown>|null=null;
   try{data=visitRecord(JSON.parse(raw.toString()));}catch{}
   if(!data||typeof data.type!=='string'){send(socket,{type:'denied'});return;}
   sweep(t);
   if(!current){
    if(data.type==='open'&&data.confirmed===true&&rooms.size<12){
     const map=readIslandVisitWire(data.map);if(!map){send(socket,{type:'denied'});return;}
     let code:string;do{code=randomBytes(8).toString('hex').toUpperCase();}while(rooms.has(code));
     const host:Participant={id:0,token:newToken(),socket,approved:true,absentUntil:0};
     const room:Room={code,host,until:t+roomMs,map,guests:new Map(),sequence:0};
     rooms.set(code,room);attach(room,host,'host');return;
    }
    const room=typeof data.code==='string'&&VISIT_CODE.test(data.code)?rooms.get(data.code):null;
    if(room&&data.type==='request'&&room.host.socket&&room.guests.size<VISIT_MAX_GUESTS&&room.sequence<1000){
     const guest={id:++room.sequence,token:newToken(),socket,approved:false,absentUntil:0};
     room.guests.set(guest.id,guest);attach(room,guest,'guest');return;
    }
    if(room&&data.type==='resume'&&typeof data.token==='string'&&VISIT_SESSION.test(data.token)){
     const member=[room.host,...room.guests.values()].find(p=>p.token===data?.token);
     if(member&&!member.socket&&t<member.absentUntil){attach(room,member,member===room.host?'host':'guest');return;}
    }
    send(socket,{type:'denied'});return;
   }
   const {room,member,role}=current;
   if(!rooms.has(room.code)||!active(room,member)||member.socket!==socket){socket.close(1000);return;}
   if(role==='host'){
    if(data.type==='close'){stop(room);return;}
    const guest=typeof data.id==='number'&&Number.isSafeInteger(data.id)?room.guests.get(data.id):null;
    if(guest&&data.type==='approve'){guest.approved=true;status(room);return;}
    if(guest&&data.type==='remove'){room.guests.delete(guest.id);goodbye(guest);status(room);return;}
   }
   if(role==='guest'&&data.type==='leave'){room.guests.delete(member.id);goodbye(member);status(room);return;}
   send(socket,{type:'denied'});
  });
  socket.on('close',()=>{
   clearTimeout(timer);if(!current)return;
   const {room,member}=current;
   if(!rooms.has(room.code)||!active(room,member)||member.socket!==socket)return;
   member.socket=null;member.absentUntil=Math.min(now()+rejoinMs,room.until);status(room);
  });
 });
 return {listen(port=0){return new Promise<number>((resolve,reject)=>{
  server.once('error',reject);
  server.listen(port,'127.0.0.1',()=>{server.off('error',reject);const a=server.address();if(a&&typeof a!=='string')resolve(a.port);else reject(Error('No address'));});
 });},close(){clearInterval(interval);for(const r of rooms.values())stop(r);for(const s of ws.clients)s.terminate();ws.close();return new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}};
}
