import {createHash} from 'node:crypto';
import {WebSocket,WebSocketServer} from 'ws';
import type {Server,IncomingMessage} from 'node:http';
import {CLASS_CAP,CLASS_ID,type ClassroomView,type ClassroomFacility} from '../src/mini-games/gakuro-island/islandClassroomWire';
import {classroomMap,classNearbyDoors} from '../src/mini-games/gakuro-island/islandClassroomMap';
import {canWalk,type Island,type Point} from '../src/mini-games/gakuro-island/islandCreativeStudioData';
import {indoorStep,newRoomSpot} from '../src/mini-games/gakuro-island/islandPlazaRoomState';
import {getPlazaSpawn,getPlazaStep} from '../src/mini-games/gakuro-island/islandPlazaPresence';
import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';
import {createIslandClassroomAuthority,type SchoolIdentityVerifier} from './islandClassroomCore';

type Authority=ReturnType<typeof createIslandClassroomAuthority>;
type Subscription={credential:string;actor:string;classroom:string;rev:number;publishing:boolean;again:boolean;walking?:{seat:number;point:Point;inside?:{kind:ClassroomFacility;point:Point}};busy?:boolean;motionEpoch?:number;limit?:{since:number;count:number}};

export function attachClassroomStream(server:Server,origin:string,authority:Authority,verify:SchoolIdentityVerifier,upstreamOnly=false){
 const book=new Map<WebSocket,Subscription>();
 const requiredRevision=new Map<string,number>();
 const maps=new Map<string,{rev:number;world:Island}>();
 const wss=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:5300});
 let closing=false;
 function send(socket:WebSocket,result:unknown){
  if(socket.readyState===WebSocket.OPEN){if(socket.bufferedAmount>96_000)socket.terminate();else socket.send(JSON.stringify(result));}
 }
 function walkers(classroom:string){
  return [...book].filter(([socket,entry])=>socket.readyState===WebSocket.OPEN&&entry.classroom===classroom&&entry.walking);
 }
 function publishWalk(classroom:string){
  const active=walkers(classroom).filter(([,e])=>e.rev>=(requiredRevision.get(classroom)??0));
  const groups=new Map<string,Array<{seat:number}&Point>>();
  for(const [,e] of active){
   const w=e.walking!,where=w.inside?.kind??'outdoor';
   let list=groups.get(where);if(!list){list=[];groups.set(where,list);}
   list.push({seat:w.seat,...(w.inside?.point??w.point)});
  }
  for(const [socket,e] of active){
   const w=e.walking!,facility=w.inside?.kind??null;
   send(socket,{type:'walkers',walk:{self:w.seat,facility,walkers:groups.get(facility??'outdoor')}});
  }
 }
 function worldFor(view:ClassroomView){
  const cached=maps.get(view.id);
  if(cached&&cached.rev>=view.rev)return cached.world;
  const world=classroomMap(view.groups);
  maps.set(view.id,{rev:view.rev,world});
  const active=walkers(view.id),positions=()=>active.flatMap(([,p])=>p.walking?[p.walking.point]:[]);
  let changed=false;
  for(const [socket,e] of active)if(e.walking&&!canWalk(world,e.walking.point)){
   const p=getPlazaSpawn(world,positions());
   if(p)e.walking={...e.walking,point:p};else{e.walking=undefined;send(socket,{type:'walk-exited'});}
   changed=true;
  }
  if(changed)publishWalk(view.id);
  return world;
 }
 async function movement(socket:WebSocket,d:Record<string,unknown>,entry:Subscription){
  if(d.type==='walk-exit'){
   entry.motionEpoch=(entry.motionEpoch??0)+1;entry.walking=undefined;
   send(socket,{type:'walk-exited'});publishWalk(entry.classroom);return;
  }
  if(entry.busy||(d.type!=='walk-enter'&&d.type!=='walk-step'&&d.type!=='class-door'&&d.type!=='class-out'))return;
  const now=Date.now();
  if(!entry.limit||now-entry.limit.since>=1000)entry.limit={since:now,count:0};
  if(++entry.limit.count>8)return;
  const epoch=entry.motionEpoch??0;entry.busy=true;
  try{
   const fresh=await authority(entry.credential,{action:'read',classroom:entry.classroom});
   if(book.get(socket)!==entry||socket.readyState!==WebSocket.OPEN||epoch!==(entry.motionEpoch??0))return;
   if(fresh.kind!=='ok'||!fresh.classroom){send(socket,{type:'denied'});socket.close(1008);return;}
   const view=fresh.classroom;if(view.archived)return;
   const world=worldFor(view);
   if(d.type==='walk-enter'&&!entry.walking){
    const pos=getPlazaSpawn(world,walkers(entry.classroom).map(([,e])=>e.walking!.point));
    if(pos)entry.walking={seat:view.seat,point:pos};
   }else if(d.type==='walk-step'&&entry.walking){
    const w=entry.walking;
    if(w.inside){
     const next=indoorStep(w.inside.kind,w.inside.point,d.dx,d.dz);if(!next)return;
     w.inside.point=next;
    }else{
     const next=getPlazaStep(world,w.point,d.dx,d.dz);if(!next)return;
     w.point=next;
    }
   }else if(d.type==='class-door'&&entry.walking&&!entry.walking.inside){
    const kind=classNearbyDoors(entry.walking.point).find(k=>k===d.facility);if(!kind)return;
    const used=walkers(entry.classroom).flatMap(([,e])=>e.walking?.inside?.kind===kind?[e.walking.inside.point]:[]);
    entry.walking.inside={kind,point:newRoomSpot(used,kind)};
   }else if(d.type==='class-out'&&entry.walking?.inside){
    entry.walking.inside=undefined;
   }
   publishWalk(entry.classroom);
  }catch{socket.close(1011);}
  finally{entry.busy=false;}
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
     if(result.classroom.archived&&entry.walking){
      entry.walking=undefined;send(socket,{type:'walk-exited'});publishWalk(entry.classroom);
     }
     if(walkers(entry.classroom).length)worldFor(result.classroom);
     send(socket,{type:'snapshot',classroom:result.classroom});
     if(entry.walking)publishWalk(entry.classroom);
    }
    if(!entry.again)break;
   }
  }catch{socket.close(1011);}
  finally{entry.publishing=false;}
 }
 server.on('upgrade',(req,socket,head)=>{
  if(closing||req.url!=='/island-classroom-stream'||req.headers.origin!==origin||wss.clients.size>=54){socket.destroy();return;}
  if(upstreamOnly&&!req.headers.authorization?.startsWith('Bearer ')){socket.destroy();return;}
  wss.handleUpgrade(req,socket,head,client=>wss.emit('connection',client,req));
 });
 wss.on('connection',(socket:WebSocket,req:IncomingMessage)=>{
  const upstream=upstreamOnly?req.headers.authorization?.slice(7):undefined;
  let received=false;
  const timer=setTimeout(()=>socket.close(1008),7500);timer.unref();
  socket.on('error',()=>{});
  socket.on('close',()=>{
   const entry=book.get(socket);book.delete(socket);clearTimeout(timer);
   if(entry?.walking)publishWalk(entry.classroom);
   if(entry&&![...book.values()].some(e=>e.classroom===entry.classroom)){maps.delete(entry.classroom);requiredRevision.delete(entry.classroom);}
  });
  socket.on('message',async(raw,binary)=>{
   if(binary){socket.close(1008);return;}
   try{
    const data=visitRecord(JSON.parse(raw.toString()));
    const active=book.get(socket);
    if(active){if(data)void movement(socket,data,active);return;}
    if(received){socket.close(1008);return;}
    received=true;
    const token=upstreamOnly?upstream:data?.credential;
    if(!data||data.type!=='subscribe'||typeof token!=='string'||token.length>4096
      ||upstreamOnly&&'credential' in data||typeof data.classroom!=='string'||!CLASS_ID.test(data.classroom)){socket.close(1008);return;}
    const identity=await verify(token);
    const initial=identity?await authority(token,{action:'read',classroom:data.classroom}):null;
    if(closing||socket.readyState!==WebSocket.OPEN)return;
    if(!identity||initial?.kind!=='ok'||!initial.classroom){send(socket,{type:'denied'});socket.close(1008);return;}
    const actor=createHash('sha256').update(JSON.stringify([identity.issuer,identity.tenant,identity.subject])).digest('hex');
    const inRoom=[...book.values()].filter(s=>s.classroom===data.classroom);
    if(inRoom.length>=CLASS_CAP+1||inRoom.some(s=>s.actor===actor)){
     send(socket,{type:'unavailable'});socket.close(1008);return;
    }
    clearTimeout(timer);
    const entry={credential:token,actor,classroom:data.classroom,rev:-1,publishing:false,again:false};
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
  changed(classroom:string,rev:number){
   if([...book.values()].some(e=>e.classroom===classroom))requiredRevision.set(classroom,rev);
   for(const [socket,entry] of book)if(entry.classroom===classroom)void deliver(socket,entry);},
  close(){closing=true;clearInterval(sweep);for(const ws of wss.clients)ws.terminate();book.clear();maps.clear();requiredRevision.clear();wss.close();},
 };
}
