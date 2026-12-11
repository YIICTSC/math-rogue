import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const root='./src/mini-games/gakuro-island/';
const sources=['islandVisitPreview','islandVisitWire','islandVisitRoom'];
const output=await build({stdin:{contents:sources.map(x=>"export * from '"+root+x+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const dir=await mkdtemp(join(tmpdir(),'island-visit-authority-'));
try{
 const file=join(dir,'test.mjs');await writeFile(file,output.outputFiles[0].contents);
 const v=await import(pathToFileURL(file).href);
 const code='ABCDEF0123456789',foreign='ABCDEF0123456788',tk=n=>'P'+n.toString(36).padStart(42,'0');
 const source={width:2,height:2,tiles:[
  {x:1,z:1,terrain:'sea',privateName:'not shared'},
  {x:0,z:1,terrain:'plaza'},
  {x:1,z:0,terrain:'bridge'},
  {x:0,z:0,terrain:'grass'},
 ],seed:'island secret',inventory:['private'],learning:[5]};
 const map=v.createIslandVisitPreview(source);
 assert.deepEqual(map,{version:1,access:'view-only',width:2,height:2,terrain:['grass','bridge','plaza','sea']});
 assert(Object.isFrozen(map)&&Object.isFrozen(map.terrain));
 assert.equal(v.createIslandVisitPreview({...source,tiles:[...source.tiles.slice(0,-1),source.tiles[1]]}),null);
 assert.equal(v.createIslandVisitPreview({...source,tiles:[...source.tiles.slice(0,-1),{x:0,z:0,terrain:'private'}]}),null);
 assert.equal(v.createIslandVisitPreview({...source,width:0}),null);
 const largest=v.createIslandVisitPreview({width:64,height:64,tiles:Array.from({length:4096},(_,i)=>({x:i%64,z:Math.floor(i/64),terrain:'bridge'}))});
 assert.equal(largest.terrain.length,4096);assert(v.readIslandVisitWire(largest));
 assert(v.readIslandVisitPacket(JSON.stringify({type:'view',map:largest})));
 assert.equal(v.readIslandVisitWire({...map,displayName:'no'}),null);
 assert.equal(v.readIslandVisitWire({...map,width:65}),null);
 assert.equal(v.readIslandVisitWire({...map,terrain:[,,,]}),null);
 assert.equal(v.normalizeIslandVisitCode(' abcdef0123456789 '),code);
 assert.equal(v.normalizeIslandVisitCode('ABCDEF012345678'),null);
 assert.equal(v.readIslandVisitPacket(new Uint8Array()),null);
 assert.equal(v.readIslandVisitPacket('['),null);
 assert.equal(v.readIslandVisitPacket('"'+('島'.repeat(17000))+'"'),null);
 for(const bad of [
  {type:'open',confirmed:false,map},{type:'open',confirmed:true,map:{...map,profile:'no'}},
  {type:'open',confirmed:true,map,name:'no'},{type:'request',code:'short'},{type:'request',code,role:'host'},
  {type:'resume',code,token:'short'},{type:'approve',seat:0},{type:'approve',seat:1.5},{type:'revoke',seat:Infinity},
  {type:'leave',inventory:[]},{type:'garden-act',action:'plant'},
 ])assert.equal(v.decodeIslandVisitClient(bad),null,JSON.stringify(bad));
 assert.equal(v.decodeIslandVisitServer({type:'roster',guests:[{seat:1,approved:true,connected:true,name:'no'}]}),null);
 assert.equal(v.decodeIslandVisitServer({type:'roster',guests:[{seat:1,approved:true,connected:true},{seat:1,approved:false,connected:false}]}),null);
 assert.equal(v.decodeIslandVisitServer({type:'session',role:'host',code,token:tk(0),expiresAt:4,maxPlayers:8}),null);
 assert.equal(v.decodeIslandVisitServer({type:'closed',reason:'secret'}),null);

 const open=(at=100)=>v.createIslandVisitRoom({connection:'h',code,token:tk(0),message:{type:'open',map,confirmed:true},now:at,roomMs:1000,rejoinMs:50});
 const simpleOpen=open(),snapshot=JSON.stringify(simpleOpen.room),messages=[];
 let room=simpleOpen.room;
 function effects(deliveries){
  for(const row of deliveries){
   assert.deepEqual(v.decodeIslandVisitServer(JSON.parse(JSON.stringify(row.packet))),row.packet);
   messages.push(row);
  }
  return deliveries;
 }
 function step(event){
  const le=v.stepIslandVisitRoom(room,event);room=le.room;return effects(le.effects);
 }
 function send(connection,message,now,issuedToken){
  return step({type:'packet',connection,message,now,issuedToken});
 }
 function disconnect(connection,now){return step({type:'disconnect',connection,now});}
 function packet(e,type,connection){return e.find(d=>d.packet.type===type&&d.connection===connection);}
 function rejects(e,connection,close=true){const denied=packet(e,'denied',connection);assert(denied);assert.equal(denied.close,close?true:undefined);assert(!e.some(x=>x.packet.type==='view'));}
 effects(simpleOpen.effects);
 assert(!packet(simpleOpen.effects,'view','h'));
 rejects(send('g1',{type:'request',code:foreign},101), 'g1');
 rejects(send('g1',{type:'request',code},102,tk(0)), 'g1'); // Adapter token collision does not mutate.
 const waiting=send('g1',{type:'request',code},103,tk(1));
 assert(packet(waiting,'waiting','g1'));assert(!packet(waiting,'view','g1'));
 assert.deepEqual(packet(waiting,'roster','h').packet.guests,[{seat:1,approved:false,connected:true}]);
 rejects(send('g1',{type:'approve',seat:1},104),'g1',false);
 rejects(send('g1',{type:'close'},105),'g1',false);
 assert.deepEqual(packet(send('h',{type:'approve',seat:1},106),'view','g1').packet.map,map);
 assert(!packet(send('h',{type:'approve',seat:1},107),'view','g1'),'replayed approval is not a second delivery');
 send('g2',{type:'request',code},108,tk(2));send('g3',{type:'request',code},109,tk(3));
 rejects(send('g4',{type:'request',code},110,tk(4)), 'g4');
 rejects(send('takeover',{type:'resume',code,token:tk(1)},111,tk(4)),'takeover'); // Live socket cannot be replaced.
 assert(packet(disconnect('h',112),'paused','g1'));
 rejects(send('g4',{type:'request',code},113,tk(4)),'g4');
 disconnect('g1',114);
 assert(packet(send('g1b',{type:'resume',code,token:tk(1)},115,tk(4)),'paused','g1b'));
 disconnect('g1b',116);
 rejects(send('old',{type:'resume',code,token:tk(1)},117,tk(5)), 'old');
 assert(!packet(send('g1c',{type:'resume',code,token:tk(4)},118,tk(5)),'view','g1c'));
 const restored=send('h2',{type:'resume',code,token:tk(0)},119,tk(6));
 assert(packet(restored,'view','g1c'));assert(!packet(restored,'view','g2'));assert(!packet(restored,'view','g3'));
 assert(packet(send('h2',{type:'decline',seat:2},120),'closed','g2').close);
 assert(packet(send('h2',{type:'revoke',seat:1},121),'closed','g1c').close);
 rejects(send('g1d',{type:'resume',code,token:tk(5)},122,tk(7)),'g1d');
 const next=send('g4',{type:'request',code},123,tk(7));assert(packet(next,'waiting','g4'));
 assert.deepEqual(packet(next,'roster','h2').packet.guests.map(x=>x.seat),[3,4]);
 rejects(send('h2',{type:'approve',seat:1},124),'h2',false); // Stale host roster cannot approve a later occupant.
 disconnect('g3',125);
 rejects(send('h2',{type:'approve',seat:3},126),'h2',false);
 rejects(send('g3b',{type:'resume',code,token:tk(3)},175,tk(8)),'g3b'); // exact grace cutoff
 assert(packet(send('g4',{type:'leave'},176),'closed','g4').close);
 const exit=send('h2',{type:'close'},177);assert(packet(exit,'closed','h2').close);assert.equal(room,null);
 assert.equal(JSON.stringify(simpleOpen.room),snapshot);

 room=open().room;
 send('g',{type:'request',code},101,tk(1));
 assert.equal(step({type:'tick',now:80}).length,0);assert.equal(room.now,101,'clock may not move backward');
 assert(packet(step({type:'tick',now:1100}),'closed','h'));assert.equal(room,null,'absolute lifetime beats active sessions');
 room=open().room;
 send('g',{type:'request',code},101,tk(1));send('h',{type:'approve',seat:1},102);
 disconnect('h',103);const late=send('h3',{type:'resume',code,token:tk(0)},153,tk(2));
 assert.equal(room,null);assert(packet(late,'closed','g'));assert(packet(late,'denied','h3'));
 assert(!messages.some(x=>x.packet.type==='view'&&!['g1','g1c','g'].includes(x.connection)));
 const wire=JSON.stringify(messages);
 for(const privateWord of ['island secret','inventory','privateName','learning','playerName','save'])assert(!wire.includes(privateWord),privateWord);
 console.log('PASS terrain-only canonical wire (64×64), approved-only delivery, private field rejection, room/seat isolation, capacity, token rotation, fresh session, rollback guard, exact expiry, revoke and close.');
}finally{await rm(dir,{recursive:true,force:true});}
