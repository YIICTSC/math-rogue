import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:[
 'atlas','atlasChunk','atlasRuntime','atlasWorld','rasterAtlas','earthRoadTraffic','earthRoadTrafficSource','earthRoadTrafficLogic',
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
const project=m.makeEarthProject('Traffic synthetic geometry',{lat:35.74,lon:140.31},1000);
const world=m.createEarthWorld(project,undefined,0),chunks=new m.EarthChunks(project);
m.attachEarthChunks(world,chunks);m.addPlayer(world,'local','Test');world.hostId='local';world.started=true;
const elevations={heights:new Int16Array(256).fill(3),sources:new Uint8Array(256).fill(1),land:new Uint8Array(256),failures:0};
const line=(id,kind,x,z,x2,z2,tags={})=>({id,type:'line',kind:'road',a:{x,z},b:{x:x2,z:z2},bounds:[Math.min(x,x2),Math.min(z,z2),Math.max(x,x2),Math.max(z,z2)],tags:{highway:kind,...tags}});
const features=[line(1,'primary',-72,.5,72,.5,{width:8,maxspeed:'40'}),line(2,'footway',-60,12,60,12),line(3,'residential',-60,15,60,15,{access:'private'}),line(4,'secondary',-40,22,40,22,{oneway:-1,width:6})];
for(let x=-5;x<=4;x++)for(let z=-1;z<=1;z++)chunks.put(await m.generateEarthChunk(project,x,z,elevations,features,'ready',async()=>3));
const local=m.earthTrafficRoads(chunks.get(0,0));
assert(local.some(r=>r.speed===40/3.6));
assert(local.every(r=>r.a.z!==12&&r.a.z!==15),'pedestrian-only and private roads do not acquire traffic');
assert(m.earthTrafficRoads(chunks.get(0,1)).some(r=>r.a.z===22&&r.direction===-1));
const model=m.makeTrafficLanes(local).find(lane=>m.trafficLanePoint(lane,20).dx>0);
const ground=m.earthTrafficGround(world,chunks),vehicle=m.TRAFFIC_VEHICLES[1];
const p=m.trafficLanePoint(model,72);
assert.equal(ground(p,model,vehicle),3.018);
assert.equal(ground({...p,z:12},model,vehicle),undefined);
assert.equal(ground({...p,x:80},model,vehicle),undefined);
const col=chunks.column(p.x,p.z);col.chunk.track[col.index]=1;
assert.equal(ground(p,model,vehicle),undefined,'do not assume a railway crossing is clear');
console.log('PASS Earth traffic: left side, reverse one-way, no unmapped intersection turns, separated decks, five classes, lead/player yield, strict deck footprint, and pedestrian/private/rail exclusion');
