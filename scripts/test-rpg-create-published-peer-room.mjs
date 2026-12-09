import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createServer} from 'vite';

// Use the shipped RpgRoom handshake and action code with an in-process,
// ordered transport, not a signaling service or real accounts.
const loader=await createServer({configFile:false,publicDir:false,optimizeDeps:{noDiscovery:true,entries:[]},
 server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
const connections=new Map(),wire=[],peers=new Set(),rooms=[];
class Link extends EventEmitter {
 open=false; dataChannel={bufferedAmount:0};
 constructor(peer,owner){super();this.peer=peer;this.owner=owner;}
 send(data){
  if(!this.open)return;
  const packet=structuredClone(data);
  if(this.owner.old&&['hello','resume'].includes(packet.type))delete packet.createBuild;
  wire.push({from:this.owner.id,packet});
  queueMicrotask(()=>{if(this.other.open)this.other.emit('data',packet);});
 }
 close(){
  if(!this.open)return;
  this.open=false;this.other.open=false;
  this.emit('close');this.other.emit('close');
 }
}
class Transport extends EventEmitter {
 destroyed=false;disconnected=false;blocked=false;
 constructor(id){super();this.id=id;connections.set(id,this);peers.add(this);}
 connect(id){
  if(this.blocked)throw Error('test connection temporarily held');
  const server=connections.get(id);assert(server);
  const client=new Link(id,this),host=new Link(this.id,server);
  client.other=host;host.other=client;
  queueMicrotask(()=>{server.emit('connection',host);client.open=host.open=true;host.emit('open');client.emit('open');});
  return client;
 }
 destroy(){this.destroyed=true;if(connections.get(this.id)===this)connections.delete(this.id);}
}
const wait=async(check,label)=>{
 for(let i=0;i<300;i++){if(check())return;await new Promise(r=>setTimeout(r,10));}
 throw Error(label);
};
try{
 const load=n=>loader.ssrLoadModule('/src/rpg/'+n+'.ts');
 const [N,E,C,V,P]=await Promise.all(['network','engine','creative','voxel','createMode2/actionPolicy'].map(load));
 const now=Date.now(),seed=42,basis=E.createWorld(seed,undefined,0,now,'COOP');C.openCreativeWorld(basis,{life:{bag:{}}});
 let start,authored;
 outer:for(let z=5;z<40;z++)for(let x=5;x<85;x++){
  if(V.protectedVoxel(basis,x,z)||V.protectedVoxel(basis,x+1,z))continue;
  const y=V.floorAt(basis,x,z,V.terrainHeight(basis,x,z)+1);
  if(y===null||!Number.isInteger(y)||V.voxelWater(basis,x,z)||V.voxelWater(basis,x+1,z)||V.blockAt(basis,x+1,y,z)||!V.blockAt(basis,x+1,y-1,z))continue;
  start={x:x+.5,y,z:z+.5};authored={x:x+1,y,z,block:'plank'};break outer;
 }
 assert(start&&authored);
 const scenario={version:1,world:{seed,start,edits:[authored]},rules:{materials:'gather',allowFlight:false,goal:null,combat:'off'}};
 const publication={version:1,availability:'preview-only',title:'  建築 Cafe\u0301  ',genre:'build',materials:'gather',
  actionPolicy:P.createActionPolicy({blockPlace:true,blockBreak:true,itemGather:true}),
  seating:{minimum:2,maximum:2,hostCounts:true,lateJoin:'closed'}};
 const title='建築 Café';
 const original=JSON.stringify({scenario,publication}),where={x:authored.x,y:authored.y,z:authored.z},key=V.voxelKey(where.x,where.y,where.z);
 function room(old=false){
  const r=new N.RpgRoom(()=>{},()=>{});
  r.open=async id=>{const p=new Transport(id);p.old=old;r.peer=p;return p;};
  rooms.push(r);return r;
 }
 const host=room(),guest=room();
 await host.createPublishedBuildRoom({scenario,publication},'Builder',{assignment:{id:'never-send-host-assignment'}});
 assert.equal(host.publishedBuildTitle,title);
 assert.equal(host.publishedBuildStatus.players,1);assert.equal(host.publishedBuildStatus.capacity,2);
 assert(!host.world.started&&!host.publishedBuildStatus.canStart);
 host.send({type:'rpg-start'});assert(!host.world.started,'below minimum');
 const outdated=room(true);
 await assert.rejects(outdated.join(host.code,'Old'),/同じバージョン/);
 assert.equal(host.publishedBuildStatus.players,1);outdated.close(false);
 let gotSetup;
 await guest.prepareInviteJoin(host.code,'Guest',value=>{gotSetup=value;});
 assert(gotSetup&&!gotSetup.assignment);assert.equal(guest.publishedBuildTitle,title);assert.equal(guest.publishedBuildStatus.players,1);
 guest.enterWorld({profile:'never-send-guest-profile'});
 await wait(()=>guest.world?.players[guest.selfId],'normal invite handshake');
 assert.equal(host.publishedBuildStatus.players,2);assert.equal(guest.publishedBuildReady,false);
 assert.equal(guest.publishedBuildTitle,title);
 host.setPublishedBuildProtagonist('magic-akari');
 guest.setPublishedBuildProtagonist('high-school-caretaker');
 await wait(()=>guest.world.players[host.selfId]?.publishedBuildProtagonist==='magic-akari'&&
  host.world.players[guest.selfId]?.publishedBuildProtagonist==='high-school-caretaker','both approved models synchronize');
 const sender=guest.connections.get('host');
 sender.send({type:'published-build-protagonist',id:host.selfId,protagonist:'not-a-model'});
 sender.send({type:'published-build-protagonist',id:host.selfId,protagonist:'magic-ren'});
 await wait(()=>host.world.players[guest.selfId]?.publishedBuildProtagonist==='magic-ren','sender changes only their own appearance');
 sender.send({type:'published-build-protagonist',protagonist:{url:'never-load-injected-url'}});
 await new Promise(r=>setTimeout(r,25));
 assert.equal(host.world.players[host.selfId].publishedBuildProtagonist,'magic-akari');
 assert.equal(host.world.players[guest.selfId].publishedBuildProtagonist,'magic-ren');
 assert(!host.world.players[guest.selfId].profile&&!guest.world.players[host.selfId].profile);
 const full=room();
 await assert.rejects(full.join(host.code,'Seat three'),/満員/);
 full.close(false);
 const guestId=guest.selfId;
 guest.peer.blocked=true;
 guest.connections.get('host').close();
 await wait(()=>!host.world.players[guestId],'lobby guest disconnected');
 assert.equal(host.publishedBuildStatus.players,2,'disconnected seat remains counted');
 assert.equal(host.publishedBuildStatus.connectedPlayers,1);
 const reserved=room();
 await assert.rejects(reserved.join(host.code,'Reserved seat'),/満員/);
 reserved.close(false);
 guest.peer.blocked=false;
 await wait(()=>host.world.players[guestId]&&guest.connections.get('host')?.open,'same ID resumes before start');
 assert.equal(guest.selfId,guestId);
 assert.equal(host.world.players[guestId].publishedBuildProtagonist,'magic-ren','cosmetic persists after reconnect');
 host.send({type:'rpg-start'});assert(!host.world.started,'guest not ready');
 assert(guest.setPublishedBuildReady(true));
 await wait(()=>guest.publishedBuildReady&&host.publishedBuildStatus.canStart,'authority acknowledges readiness');
 host.send({type:'rpg-start'});
 await wait(()=>guest.world.started&&guest.publishedBuildStatus.phase==='playing','host-only start reaches guest');
 assert(!guest.setPublishedBuildReady(false));
 const late=room();
 await assert.rejects(late.join(host.code,'After start'),/新しく参加/);
 late.close(false);
 guest.send({type:'native-profile',profile:{marker:'never-send-guest-profile'}});
 guest.send({type:'voxel-creative-flight'});assert(!host.world.players[guestId].creativeFlight);
 await new Promise(r=>setTimeout(r,300));
 guest.send({type:'voxel-break',...where});
 await wait(()=>host.world.voxels.edits[key]===null&&guest.world.voxels.edits[key]===null,'host-validated break replicated');
 const mined=structuredClone(host.world.players[guestId].life.bag);
 guest.peer.blocked=true;guest.connections.get('host').close();
 await wait(()=>!host.world.players[guestId],'started player disconnected');
 assert.equal(host.publishedBuildStatus.players,2);
 guest.peer.blocked=false;
 await wait(()=>host.world.players[guestId]&&guest.connections.get('host')?.open,'authenticated reconnect despite closed late-join');
 assert.deepEqual(host.world.players[guestId].life.bag,mined,'temporary disconnection must preserve this match’s inventory');
 assert.equal(guest.publishedBuildReady,true);
 assert.equal(guest.publishedBuildTitle,title);
 for(const type of ['lobby','init','published-build-status']){
  const packets=wire.filter(x=>x.packet.type===type).map(x=>x.packet);
  assert(packets.length&&packets.every(packet=>(packet.publishedBuild??packet.summary)?.title===title),type);
 }
 guest.close(false);
 await wait(()=>host.publishedBuildStatus.players===1,'voluntary exit frees the host-inclusive seat');
 assert.equal(JSON.stringify({scenario,publication}),original);
 assert(!JSON.stringify(wire).includes('never-send-'),'private host setup and guest profile must never be transmitted');
 const regular=room(),normalGuest=room(true);
 await regular.create('Normal',undefined,0,'COOP',false);
 await normalGuest.join(regular.code,'V1 capability guest');
 assert(!regular.publishedBuildStatus&&!normalGuest.publishedBuildStatus);
 assert.equal(Object.keys(regular.world.players).length,2);
 assert.equal(regular.publishedBuildTitle,undefined);assert.equal(normalGuest.publishedBuildTitle,undefined);
 console.log('PASS shipped Peer host/guest room lifecycle: closed late join, old client rejection only for v2, host-inclusive seat cap, lobby resume, readiness-gated start, authorized synced build and no private profile/assignment');
}finally{
 for(const r of rooms.reverse())r.close(false);
 for(const p of peers)p.destroy();
 await loader.close();
}
