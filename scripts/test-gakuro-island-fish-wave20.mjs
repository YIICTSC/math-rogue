import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const dir='./src/mini-games/gakuro-island/';
const modules=['engine','fishCatalog','islandChannel','islandPondEdit','islandBridgePreview','islandBridgeTopology','fishing','museum','museumLayout','islandDoorway','museumHabitatLayouts','museumHabitatMotion','islandFishWave20Cards','museumHabitatModels','islandItemModel3d'];
const bundle=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const ids=e.WAVE20_FISH_IDS;
assert.equal(new Set(e.FISH_IDS).size,100);assert.equal(ids.length,6);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Island',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
const compare=(a,b)=>a.x===b.x&&a.z===b.z;
const shoreline={x:6,z:22};
const rocky=e.waterlineFishingSpot({...start,position:shoreline});
assert(rocky&&rocky.habitat==='waterline-rockpool'&&e.getTile(world,rocky.x,rocky.z).terrain==='sea');
const legacyRocks=[['asahi-coast',{x:14,z:2}],['clover-hill',{x:1,z:12}]];
for(const [seed,position] of legacyRocks){
 const s=e.createIsland({mode:'play',seed,name:'Island',playerName:'Test'},0);
 assert.equal(e.waterlineFishingSpot({...s,position})?.habitat,'waterline-rockpool');
}
for(const p of [{x:34,z:10},{x:15,z:3},{x:17,z:14},{x:29,z:19},rocky]){
 assert.equal(e.waterlineFishingSpot({...start,position:p}),null,'plain beach, estuary, ordinary bank, dock and water are distinct from a rocky coast');
 assert.equal(e.castLine({...start,position:p,inventory:{...start.inventory,rod:1}},1000,.999,.2,'waterline'),null);
}
const channelBank={x:12,z:4},fallBank={x:11,z:4},end={x:11,z:5},cells=[end,{x:12,z:5},{x:13,z:5}];
const readyGround={...start,position:channelBank,energy:20,inventory:{...start.inventory,rod:1,wood:35,stone:30}};
const channel=e.channelPreview(readyGround,cells,'dig');assert.equal(channel.code,'dug');
assert.equal(e.waterlineFishingSpot({...channel.state,position:fallBank}),null,'an actual channel still requires an installed fall');
assert.equal(e.waterlineFishingSpot({...channel.state,position:fallBank,customWaterfall:cells[1]}),null,'a middle tile must not masquerade as a waterfall');
const install=e.waterfallPreview({...channel.state,position:fallBank},end,'fall-build');assert.equal(install.code,'fall-built');
const built=e.readIslandSave(e.writeIslandSave(install.state));
assert.deepEqual(e.waterlineFishingSpot(built),{...end,water:'river',habitat:'waterline-waterfall'});
assert.equal(built.energy,15,'actual channel and waterfall use established reducer costs');
assert.equal(e.waterlineFishingSpot({...built,position:cells[1]}),null,'cannot stand in projected channel water');
assert.equal(e.waterlineFishingSpot({...built,position:{x:10,z:4}}),null,'far from constructed fall');
assert.equal(e.waterlineFishingSpot({...built,bambooExpedition:{...built.bambooExpedition,active:true}}),null);
const removed=e.waterfallPreview(built,end,'fall-remove');assert.equal(removed.code,'fall-removed');
const castBeforeRemoval=e.castLine(built,1000,.97,.15,'waterline');assert(castBeforeRemoval);
assert.equal(e.reelLine(removed.state,castBeforeRemoval,castBeforeRemoval.biteAt).code,'canceled');
assert.equal(e.castLine({...built,inventory:{...built.inventory,rod:0}},1000,.9,.5,'waterline'),null);
let cumulative=built;
const signatures=new Set();
const signature=(root,id)=>{
 root.updateMatrixWorld(true);
 const parts=[];let vertices=0;
 root.traverse(m=>{
  if(!m.isMesh)return;
  const a=m.geometry.getAttribute('position').array;
  assert(a.every(Number.isFinite));vertices+=a.length/3;
  parts.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),m.matrixWorld.toArray()]);
 });
 assert(vertices>(e.isWave20Fish(id)?600:1)&&vertices<9500,id+': '+vertices);
 return JSON.stringify(parts);
};
const previousShapes=new Set(e.FISH_IDS.filter(id=>!e.isWave20Fish(id)).map(id=>signature(e.createIslandItemModel(id),id)));
for(const id of ids){
 const f=e.FISH_CATALOG[id],habitat=f.water==='river'?'waterline-waterfall':'waterline-rockpool',pos=f.water==='river'?built.position:shoreline;
 let ready,cast;
 for(let clockMinutes=0;clockMinutes<360*1440;clockMinutes+=180){
  const s={...cumulative,position:pos,clockMinutes};
  const pool=e.fishInWater(f.water,e.getConditions(s),habitat);
  const index=pool.indexOf(id);if(index<0)continue;
  ready=s;cast=e.castLine(s,1000,.97,(index+.29)/pool.length,'waterline');break;
 }
 assert(ready&&cast&&cast.fish===id,id+' genuinely catchable at an eligible habitat and time');
 assert.equal(e.reelLine(ready,cast,cast.biteAt-1).code,'early');
 const caught=e.reelLine(ready,cast,cast.biteAt);assert.equal(caught.code,'caught');assert.equal(caught.state.inventory[id],1);
 const d=e.donateHabitatSpecimen({...caught.state,position:door},'fish',id);
 assert.equal(d.code,'donated');assert.equal(d.state.inventory[id],0);
 cumulative=e.readIslandSave(e.writeIslandSave(d.state));assert.equal(cumulative.fishLog[id],1);assert.equal(cumulative.fishDonations[id],true);
 assert.notEqual(e.donateHabitatSpecimen(cumulative,'fish',id).code,'donated');
 const legacy=JSON.parse(e.writeIslandSave(cumulative));delete legacy.state.inventory[id];
 assert.equal(e.readIslandSave(JSON.stringify(legacy)).inventory[id],0);
 const card=e.FISH_WAVE20_OBSERVATIONS[id];assert.equal(card.length,2);
 for(const sentence of card){assert.equal(sentence.length,3);assert(sentence.every(s=>s.length>5));}
 const model=e.buildSmallSpecimen(id,'fish',f.color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 const size=new e.Box3().setFromObject(model.root).getSize(new e.Vector3());
 assert(size.toArray().every(x=>x>=.03&&x<=.57),id+': bounded fully 3D geometry '+size.toArray());
 const sig=signature(model.root,id);assert.equal(sig,signature(e.createIslandItemModel(id),id));
 assert(!signatures.has(sig)&&!previousShapes.has(sig),id+' must differ from new and legacy geometry');signatures.add(sig);
}
for(const id of ids){assert.equal(cumulative.fishLog[id],1);assert.equal(cumulative.fishDonations[id],true);}
console.log('PASS 94 → 100: six genuine non-recolor meshes, localized cards, real constructed waterfall and natural rocky coast, catch → donation → save.');

const stations=e.MUSEUM_ROOM_STATIONS.fish,newStations=e.FISH_WAVE20_STATIONS,old=stations.filter(s=>!newStations.some(n=>n.id===s.id));
assert.equal(old.length,20);assert.equal(stations.length,22);
assert.deepEqual([...new Set(newStations.flatMap(s=>s.ids))].sort(),[...ids].sort());
const nearest=(a,p)=>a.filter(s=>e.museumStationFacesPlayer(s,p)).sort((a,b)=>e.museumObservationDistance(a,p)-e.museumObservationDistance(b,p))[0]?.id;
for(const [x,z] of [[2,6],[2.38,6],[5.62,6],[6,6],[2,5.17],[6,5.17],[3.23,5.1],[4.77,5.1],[1.98,5.05],[6.02,5.05],[2.36,1.1],[5.64,1.1],[2.67,5.84],[5.33,5.84],[3.10,1.35],[4.9,1.35]]){
 assert(e.museumCanStand({x,z},stations));assert.equal(nearest(stations,{x,z}),nearest(old,{x,z}),'previous display approach '+x+','+z);
}
for(let z=1.1;z<=6;z+=.025)assert(e.museumCanStand({x:4,z},stations),'center lane stays open');
for(const [z,left,right] of [[1.1,2.36,5.64],[3.21,2.95,5.05],[5.05,2.16,5.84],[6,2,6]])for(let x=left;x<=right;x+=.025)
 assert(e.museumCanStand({x,z},stations),'old lateral lane '+x+','+z);
const scan=(all)=>{
 const queue=[[80,120]],visited=new Set(['80,120']),selected=new Map(),sideSelected=new Map();
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i],p={x:x/20,z:z/20};
  const id=nearest(all,p),s=all.find(s=>s.id===id);
  if(s&&e.museumObservationDistance(s,p)<1.64)selected.set(id,(selected.get(id)??0)+1);
  for(const basin of all.filter(e.isSideFishBasin))if(e.museumSideFishBasinReach(basin,p))sideSelected.set(basin.id,(sideSelected.get(basin.id)??0)+1);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,key=nx+','+nz;
   const next={x:nx/20,z:nz/20};
   if(!visited.has(key)&&!e.crossesIslandDoor(p,next,e.MUSEUM_ENTRY,1)&&e.museumCanStand(next,all)){visited.add(key);queue.push([nx,nz]);}
  }
 }
 return {visited,selected,sideSelected};
};
const prior=scan(old),current=scan(stations);
assert.equal(nearest(stations,e.MUSEUM_ENTRY),'platform-pier','pier plaque is usable from just inside the exit before automatic departure');
assert.deepEqual(current.visited,prior.visited,'rear cabinets must not consume one old walkable cell');
for(const station of old){
 const actual=current.selected.get(station.id);
 assert(actual>=4,station.id+' has a selectable approach');
 assert.equal(actual,prior.selected.get(station.id),station.id+' preserves the old all-donated selection area');
}
for(const station of newStations){
 assert(current.sideSelected.get(station.id)>=100,station.id+' has a distinct broad real path and side control');
 assert.equal(current.selected.has(station.id),false,'do not steal old default interaction from other cases');
}
assert.equal(current.sideSelected.size,2);
for(const [i,a] of stations.entries())for(const b of stations.slice(i+1))assert(Math.abs(a.x-b.x)>=1.49||Math.abs(a.z-b.z)>=.72,'tank glass must physically separate '+a.id+'/'+b.id);
for(const station of newStations)for(const [i,id] of station.ids.entries()){
 const sample=e.buildSmallSpecimen(id,'fish',e.FISH_CATALOG[id].color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 sample.root.scale.setScalar(e.AQUARIUM_FISH_SCALE);
 const move=e.habitatMove('fish',id);
 const {x,y,z}=e.habitatAnchor('fish',move,station.ids.length,i,id);
 const sweep=new e.Box3(),bounds=new e.Box3();
 for(let frame=-1;frame<=360;frame++){
  const p=e.habitatPose(move,frame/30,i,frame===-1);
  sample.root.position.set(x+p.dx,y+p.dy,z+p.dz);sample.root.rotation.y=p.yaw;
  if(sample.tail)sample.tail.rotation.y=p.tail;
  sweep.union(bounds.setFromObject(sample.root,true));
 }
 const label=id+': '+[...sweep.min.toArray(),...sweep.max.toArray()].map(n=>n.toFixed(4)).join(' ');
 assert(Math.max(-sweep.min.x,sweep.max.x)<.621,'width '+label);
 assert(Math.max(-sweep.min.z,sweep.max.z)<.265,'depth '+label);
 assert(sweep.min.y>=.344&&sweep.max.y<.834,'height '+label);
}
console.log('PASS all 22 displays accessible, all prior walkable cells and all 20 prior selection areas preserved; 2,172 transformed aquarium frames stay inside the glass.');

const oldPool=(water,{season,hour,weather},habitat)=>e.FISH_IDS.filter(id=>{
 const f=e.FISH_CATALOG[id];
 const expectedWater=habitat==='survey-channel'||habitat==='platform-river'?'river':
  habitat==='survey-estuary'||habitat==='platform-pier'?'sea':water;
 return expectedWater===water&&f.water===water&&!e.isWave20Fish(id)&&
  e.isWave15Fish(id)===(habitat==='platform-river'||habitat==='platform-pier')&&
  e.isWave14Fish(id)===(habitat==='survey-channel'||habitat==='survey-estuary')&&
  e.isWave11Fish(id)===(habitat==='pond')&&e.isWave12Fish(id)===(habitat==='connected')&&e.isWave13Fish(id)===(habitat==='sheltered')&&
  {always:true,warm:['spring','summer'].includes(season),cold:['autumn','winter'].includes(season),day:hour>=6&&hour<18,night:hour<6||hour>=18,wet:weather==='rain'||weather==='snow'}[f.rule];
});
for(const season of ['spring','summer','autumn','winter'])for(const hour of [0,5,6,12,17,18,22])for(const weather of ['clear','cloudy','rain','snow','storm']){
 const c={season,hour,weather};
 for(const water of ['river','sea'])for(const habitat of ['natural','pond','connected','sheltered','survey-channel','survey-estuary','platform-river','platform-pier'])
  assert.deepEqual(e.fishInWater(water,c,habitat),oldPool(water,c,habitat));
}
const checked={ordinary:0,survey:0,platform:0},adjacent={ordinary:0,survey:0,platform:0};
function compareOld(s,world){
 const spots={ordinary:e.fishingSpot(s),survey:e.surveyFishingSpot(s),platform:e.platformFishingSpot(s)};
 const conditions=e.getConditions(s),newAction=e.waterlineFishingSpot(s);
 for(const [method,spot] of Object.entries(spots)){
  if(!spot){assert.equal(e.castLine(s,1000,.999,.2,method),null);continue;}
  for(const w of [.001,.50,.929,.93,.999])for(const r of [.001,.25,.50,.75,.999]){
   const ordinary=oldPool(spot.water,conditions,spot.habitat);
   const bonus=method!=='ordinary'||w<.93?[]:e.connectedFishingWater(world,spot)?oldPool(spot.water,conditions,'connected'):
    e.shelteredFishingWater(world,spot)?oldPool(spot.water,conditions,'sheltered'):[];
   const pool=bonus.length?bonus:ordinary;
   const actual=e.castLine(s,1000,w,r,method);
   assert.deepEqual(actual,{spot,from:{x:s.position.x,z:s.position.z},seed:s.seed,fish:pool[Math.floor(r*pool.length)],
    biteAt:2400+Math.floor(w*1500),endsAt:4200+Math.floor(w*1500)});
   checked[method]++;if(newAction)adjacent[method]++;
  }
 }
}
for(const seed of ['ribbon-river','asahi-coast','clover-hill']){
 const state=e.createIsland({mode:'play',seed,name:'Island',playerName:'Test'},0),map=e.getIslandForState(state);
 for(const t of map.tiles){
  if(!e.canWalk(map,t))continue;
  for(const clockMinutes of [5*60,12*60,70*1440+12*60,210*1440+22*60])
   compareOld({...state,position:{x:t.x,z:t.z},clockMinutes,inventory:{...state.inventory,rod:1}},map);
 }
}
for(const clockMinutes of [0,12*60,60*1440+8*60,160*1440+12*60]){
 compareOld({...built,clockMinutes},world);compareOld({...built,position:channelBank,clockMinutes},world);
}
const pond=e.applyIslandPondEdit(readyGround,{x:12,z:5},'dig');assert.equal(pond.code,'dug');
assert(e.fishingSpot(pond.state)?.habitat==='pond');assert(!e.waterlineFishingSpot(pond.state));
compareOld(pond.state,world);
const bridge=e.placeIslandBridge({...readyGround,position:{x:16,z:4}},{x:16,z:4},{x:20,z:4});assert.equal(bridge.code,'placed');
compareOld({...bridge.state,position:{x:17,z:4}},world);
assert(checked.ordinary>40000&&checked.survey>=1400&&checked.platform>2000&&adjacent.ordinary>0);
console.log('PASS exact legacy catches '+JSON.stringify(checked)+', including unchanged casts beside the new habitat '+JSON.stringify(adjacent));
