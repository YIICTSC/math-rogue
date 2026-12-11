import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:[
 'atlas','atlasChunk','atlasRuntime','atlasWorld','atlasWire','rasterAtlas','earthRoadTraffic','earthRoadTrafficSource','earthRoadTrafficLogic',
].map(module=>'export * from "./src/rpg/earthWorld/'+module+'";').join('\n')+'\nexport {addPlayer} from "./src/rpg/engine";'},
 define:{'import.meta.env':JSON.stringify({BASE_URL:'/',DEV:false,PROD:true,MODE:'production',SSR:true})},
 bundle:true,platform:'node',format:'esm',write:false});
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const road=(x,z,x2,z2,{direction=0,large=true,elevated=false,width=8,speed=11}={})=>({
 key:[x,z,x2,z2,elevated].join(','),a:{x,z},b:{x:x2,z:z2},direction,large,elevated,width,speed});
const base=[road(-70,0,0,0),road(0,0,70,0)];
const left=m.makeTrafficLanes(base);
assert.equal(left.length,2,'two gently connected sidewalks form two opposite traffic lanes');
for(const lane of left){
 const q=m.trafficLanePoint(lane,48);
 assert(Math.sign(q.z)===-Math.sign(q.dx),'vehicle is on its left regardless of heading');
}
const [one]=m.makeTrafficLanes([road(-64,0,64,0,{direction:-1})]);
assert.equal(m.trafficLanePoint(one,30).dx,-1,'mapped reverse one-way');
const junction=m.makeTrafficLanes([road(-64,0,64,0),road(0,-40,0,40)]);
assert(junction.every(lane=>{for(let s=0;s<lane.length;s++)if(Math.hypot(m.trafficLanePoint(lane,s).x,m.trafficLanePoint(lane,s).z)<4.8)return false;return true;}),'do not cut through unclassified junction');
assert.equal(m.makeTrafficLanes([road(-74,0,74,0),road(0,-40,0,40,{elevated:true})]).length,4,'stacked roads do not falsely stop one another');
assert.equal(m.earthTrafficSide({lat:35.74,lon:140.311}),'left');
for(const [lat,lon] of [[43.061,141.354],[33.590,130.402],[26.213,127.681],[34.342,134.047]])
 assert.equal(m.earthTrafficSide({lat,lon}),'left',JSON.stringify([lat,lon]));
for(const [lat,lon] of [[51.5,-.12],[35.18,129.07],[37.57,126.98],[25.13,121.744],[43.9,145.685]])
 assert.equal(m.earthTrafficSide({lat,lon}),undefined,JSON.stringify([lat,lon]));
const sim=new m.TrafficSimulation(),flat=()=>3;
sim.setLanes(left);
const focus={x:0,z:0,y:3};
for(let i=0;i<250;i++)sim.update(.08,focus,flat,10,{x:15,z:-1.75,y:3});
assert(sim.cars.length>=4);
assert(new Set(sim.cars.map(c=>c.vehicle.id)).size>=3,'visible mixed compact/sedan/SUV/van/lorry types');
assert(sim.cars.some(c=>m.trafficLanePoint(c.lane,c.s).dx>0)&&sim.cars.some(c=>m.trafficLanePoint(c.lane,c.s).dx<0));
const follower=sim.cars.filter(c=>{const q=m.trafficLanePoint(c.lane,c.s);return q.dx>0&&q.x<15;}).sort((a,b)=>b.s-a.s)[0];
assert(follower&&m.trafficLanePoint(follower.lane,follower.s).x+follower.vehicle.length*.5<=12.61&&follower.speed<1.4,'approaching car does not drive into player');
for(const c of sim.cars)for(const a of sim.cars){
 if(c.id===a.id||c.lane.key!==a.lane.key)continue;
 assert(Math.abs(c.s-a.s)+.001>=(a.vehicle.length+c.vehicle.length)*.5+1.8,'a following vehicle maintains its gap');
}
// A busy fixture with parallel mapped roads, observed from a moving
// player. Check distance, pacing, frame variation, and physical gaps.
const neighbourhood=[-18,-9,0,9,18].flatMap(z=>[road(-105,z,0,z),road(0,z,105,z)]);
for(const [profile,budget] of Object.entries(m.EARTH_TRAFFIC_BUDGET)){
 const stream=new m.TrafficSimulation();
 stream.setLanes(m.makeTrafficLanes(neighbourhood));
 let time=0,peak=0,last=-Infinity,total=0;
 const seen=new Set(),kinds=new Set(),previous=new Map(),deltas=[.025,.05,.1,.075];
 for(let i=0;i<1500;i++){
  const dt=deltas[i%deltas.length];time+=dt;
  const eye={x:Math.sin(time*.07)*16,z:0,y:3};
  stream.update(dt,eye,flat,budget,eye);
  peak=Math.max(peak,stream.cars.length);
  assert(stream.cars.length<=budget);
  for(const c of stream.cars){
   const pose=m.trafficPose(c,flat);
   if(!seen.has(c.id)){
    assert(time-last>=2.59,'traffic must not appear in bursts');
    assert(Math.hypot(pose.x-eye.x,pose.z-eye.z)>=24,'new traffic starts away from the player');
    assert(c.speed>=2,'cars arrive at a plausible moving pace');
    seen.add(c.id);kinds.add(c.vehicle.id);last=time;total++;
   }
   const before=previous.get(c.id);
   if(before){
    assert(c.s>=before.s,'traffic does not snap backward');
    assert(c.s-before.s<=c.lane.speed*dt+.001,'traffic movement is bounded by speed');
    assert(c.speed-before.speed<=1.85*dt+.001&&before.speed-c.speed<=4.6*dt+.001,'ordinary acceleration/braking is progressive');
   }
   previous.set(c.id,{speed:c.speed,s:c.s});
  }
 }
 assert(peak>=Math.min(3,budget)&&total>=6&&kinds.size>=3,'traffic is sparse rather than absent');
 console.log('PASS sparse moving traffic',profile,{peak,arrivals:total,types:kinds.size});
}
const project=m.makeEarthProject('Traffic synthetic geometry',{lat:35.74,lon:140.31},1000);
const world=m.createEarthWorld(project,undefined,0),chunks=new m.EarthChunks(project);
m.attachEarthChunks(world,chunks);m.addPlayer(world,'local','Test');world.hostId='local';world.started=true;
const elevations={heights:new Int16Array(256).fill(3),sources:new Uint8Array(256).fill(1),land:new Uint8Array(256),failures:0};
const line=(id,kind,x,z,x2,z2,tags={})=>({id,type:'line',kind:'road',a:{x,z},b:{x:x2,z:z2},bounds:[Math.min(x,x2),Math.min(z,z2),Math.max(x,x2),Math.max(z,z2)],tags:{highway:kind,...tags}});
const features=[line(1,'primary',-72,.5,72,.5,{width:8,maxspeed:'40'}),line(2,'footway',-60,12,60,12),line(3,'residential',-60,15,60,15,{access:'private'}),line(4,'secondary',-40,22,40,22,{oneway:-1,width:6}),line(5,'residential',-60,6,60,6,{width:1.2,oneway:'yes'})];
for(let x=-5;x<=4;x++)for(let z=-1;z<=1;z++)chunks.put(await m.generateEarthChunk(project,x,z,elevations,features,'ready',async()=>3));
const local=m.earthTrafficRoads(chunks.get(0,0));
assert(local.some(r=>r.speed===40/3.6));
assert(local.every(r=>r.a.z!==12&&r.a.z!==15&&r.a.z!==6),'pedestrian-only and private roads do not acquire traffic');
assert(m.earthTrafficRoads(chunks.get(0,1)).some(r=>r.a.z===22&&r.direction===-1));
const writer=new m.EarthChunkWriter(),packet=writer.build(chunks,{x:0,z:0});
const peerChunks=new m.EarthChunks(project);
assert(m.applyEarthChunks(peerChunks,{x:0,z:0},packet));
assert(peerChunks.get(0,0));
assert.deepEqual(peerChunks.get(0,0).deck,chunks.get(0,0).deck);
assert.equal(m.earthTrafficRoads(peerChunks.get(0,0)).length,0,'wire-only atlas receipts never infer traffic from raster road regions');
const model=m.makeTrafficLanes(local).find(lane=>m.trafficLanePoint(lane,20).dx>0);
const ground=m.earthTrafficGround(world,chunks),vehicle=m.TRAFFIC_VEHICLES[1];
const p=m.trafficLanePoint(model,72);
assert.deepEqual(ground(p,model,vehicle),{y:3.035,pitch:0});
const cells=[];
for(let x=-6;x<=8;x++)for(let z=-4;z<=3;z++){
 const c=chunks.column(x,z);
 if(!c||c.chunk.deck[c.index]===m.MISSING_HEIGHT)continue;
 cells.push([c.chunk,c.index,c.chunk.deck[c.index]]);
 if(x>=3)c.chunk.deck[c.index]=4;
}
const uphill=ground({...p,x:3.01},model,vehicle);
assert(uphill&&uphill.pitch>0&&uphill.y>3.2,'pitch matches a rising mapped deck and keeps the nose above pavement');
const downhill=ground({...p,x:3.01,dx:-1,dz:0},model,vehicle);
assert(downhill&&downhill.pitch<0,'pitch reverses on the same descent');
for(const [chunk,index,y] of cells)chunk.deck[index]=y;
for(const [chunk,index,y] of cells)if(index%16===2)chunk.deck[index]=y+2;
assert.equal(ground({...p,x:2.5},model,vehicle),undefined,'refuse a two-metre ledge');
for(const [chunk,index,y] of cells)chunk.deck[index]=y;

assert.equal(ground({...p,z:12},model,vehicle),undefined);
assert.equal(ground({...p,x:80},model,vehicle),undefined);
const col=chunks.column(p.x,p.z);col.chunk.track[col.index]=1;
assert.equal(ground(p,model,vehicle),undefined,'do not assume a railway crossing is clear');
console.log('PASS Earth traffic: left side, reverse one-way, no unmapped intersection turns, separated decks, five classes, lead/player yield, strict deck footprint, and pedestrian/private/rail exclusion');
