import {createHash} from 'node:crypto';
import {WebSocket,WebSocketServer} from 'ws';
import type {Server} from 'node:http';
import {CLASS_CAP,CLASS_ID} from '../src/mini-games/gakuro-island/islandClassroomWire';
import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';
import {createIslandClassroomAuthority,type SchoolIdentityVerifier} from './islandClassroomCore';

type Authority=ReturnType<typeof createIslandClassroomAuthority>;
type Subscription={credential:string;actor:string;classroom:string;rev:number;publishing:boolean;again:boolean};

export function attachClassroomStream(server:Server,origin:string,authority:Authority,verify:SchoolIdentityVerifier){
 const book=new Map<WebSocket,Subscription>();
 const wss=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:5300});
 let closing=false;
 function send(socket:WebSocket,result:unknown){
  if(socket.readyState===WebSocket.OPEN){if(socket.bufferedAmount>96_000)socket.terminate();else socket.send(JSON.stringify(result));}
 }
 async function deliver(socket:WebSocket,entry:Subscription){
  if(entry.publishing){entry.again=true;return;}
  entry.publishing=true;
  try{
   while(!closing&&book.get(socket)===entry&&socket.readyState===WebSocket.OPEN){
    entry.again=false;
    const result=await authority(entry.credential,{action:'read',classroom:entry.classroom});
    if(book.get(socket)!==entry||socket.readyState!==WebSocket.OPEN)return;
    if(result.kind!=='ok'||!result.classroom){send(socket,{type:'denied'});socket.close(1008);return;}
    if(result.classroom.rev>entry.rev){
     entry.rev=result.classroom.rev;
     send(socket,{type:'snapshot',classroom:result.classroom});
    }
    if(!entry.again)break;
   }
  }catch{socket.close(1011);}
  finally{entry.publishing=false;}
 }
 server.on('upgrade',(req,socket,head)=>{
  if(closing||req.url!=='/island-classroom-stream'||req.headers.origin!==origin||wss.clients.size>=54){socket.destroy();return;}
  wss.handleUpgrade(req,socket,head,client=>wss.emit('connection',client));
 });
 wss.on('connection',(socket:WebSocket)=>{
  let received=false;
  const timer=setTimeout(()=>socket.close(1008),7500);timer.unref();
  socket.on('error',()=>{});
  socket.on('close',()=>{book.delete(socket);clearTimeout(timer);});
  socket.on('message',async(raw,binary)=>{
   if(received||binary){socket.close(1008);return;}
   received=true;
   try{
    const data=visitRecord(JSON.parse(raw.toString()));
    if(!data||data.type!=='subscribe'||typeof data.credential!=='string'||data.credential.length>4096
      ||typeof data.classroom!=='string'||!CLASS_ID.test(data.classroom)){socket.close(1008);return;}
    const identity=await verify(data.credential);
    const initial=identity?await authority(data.credential,{action:'read',classroom:data.classroom}):null;
    if(closing||socket.readyState!==WebSocket.OPEN)return;
    if(!identity||initial?.kind!=='ok'||!initial.classroom){send(socket,{type:'denied'});socket.close(1008);return;}
    const actor=createHash('sha256').update(JSON.stringify([identity.issuer,identity.tenant,identity.subject])).digest('hex');
    const inRoom=[...book.values()].filter(s=>s.classroom===data.classroom);
    if(inRoom.length>=CLASS_CAP+1||inRoom.some(s=>s.actor===actor)){
     send(socket,{type:'unavailable'});socket.close(1008);return;
    }
    clearTimeout(timer);
    const entry={credential:data.credential,actor,classroom:data.classroom,rev:-1,publishing:false,again:false};
    book.set(socket,entry);
    // Re-check after placing the subscriber to avoid a missed mutation during authentication.
    void deliver(socket,entry);
   }catch{socket.close(1008);}
  });
 });
 const sweep=setInterval(()=>{
  for(const [socket,entry] of book)void deliver(socket,entry);
 },5000);sweep.unref();
 return {
  changed(classroom:string){for(const [socket,entry] of book)if(entry.classroom===classroom)void deliver(socket,entry);},
  close(){closing=true;clearInterval(sweep);for(const ws of wss.clients)ws.terminate();book.clear();wss.close();},
 };
}
