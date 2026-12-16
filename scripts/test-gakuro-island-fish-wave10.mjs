import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const dir='./src/mini-games/gakuro-island/';
const modules=['engine','fishCatalog','fishing','museum','museumLayout','museumHabitatLayouts','museumHabitatMotion','islandFishWave10Cards','islandOriginalFishWave10Models'];
const bundle=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const ids=e.WAVE10_FISH_IDS;
assert.equal(new Set(e.FISH_IDS.filter(id=>!e.isWave11Fish(id)&&!e.isWave12Fish(id)&&!e.isWave13Fish(id)&&!e.isWave14Fish(id)&&!e.isWave15Fish(id)&&!e.isWave20Fish(id))).size,54);assert.equal(ids.length,8);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Island',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
let cumulative=start;
const signatures=new Set();
for(const id of ids){
 const f=e.FISH_CATALOG[id],opposite=f.water==='sea'?'river':'sea';
 assert(!e.fishInWater(opposite,{season:'winter',hour:2,weather:'rain'}).includes(id));
 const tile=world.tiles.find(t=>e.canWalk(world,t)&&e.fishingSpot({...start,position:t})?.water===f.water);assert(tile,id);
 let ready,cast;
 for(let clockMinutes=0;clockMinutes<360*1440;clockMinutes+=180){
  const state={...cumulative,position:{x:tile.x,z:tile.z},clockMinutes,inventory:{...cumulative.inventory,rod:1}};
  const pool=e.fishInWater(f.water,e.getConditions(state));
  const index=pool.indexOf(id);if(index<0)continue;
  ready=state;cast=e.castLine(state,1000,.35,(index+.29)/pool.length);break;
 }
 assert(ready&&cast&&cast.fish===id,id+' reachable in actual seasonal pool');
 assert.equal(e.reelLine(ready,cast,cast.biteAt-1).code,'early');
 const caught=e.reelLine(ready,cast,cast.biteAt);assert.equal(caught.code,'caught');assert.equal(caught.state.inventory[id],1);
 const d=e.donateHabitatSpecimen({...caught.state,position:door},'fish',id);
 assert.equal(d.code,'donated');assert.equal(d.state.inventory[id],0);
 cumulative=e.readIslandSave(e.writeIslandSave(d.state));assert.equal(cumulative.fishLog[id],1);assert.equal(cumulative.fishDonations[id],true);
 assert.notEqual(e.donateHabitatSpecimen(cumulative,'fish',id).code,'donated');
 const legacy=JSON.parse(e.writeIslandSave(cumulative));delete legacy.state.inventory[id];
 assert.equal(e.readIslandSave(JSON.stringify(legacy)).inventory[id],0);
 const card=e.FISH_WAVE10_OBSERVATIONS[id];assert.equal(card.length,2);
 for(const sentence of card){assert.equal(sentence.length,3);assert(sentence.every(s=>s.length>5));}
 const model=e.buildWave10Fish(id,f.color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 const size=new e.Box3().setFromObject(model.root).getSize(new e.Vector3());
 assert(size.toArray().every(x=>x>=.03&&x<=.57),id+': bounded, fully 3D geometry '+size.toArray());
 const parts=[];let vertices=0;
 model.root.traverse(m=>{
  if(!m.isMesh)return;
  const a=m.geometry.getAttribute('position').array;
  assert(a.every(Number.isFinite));vertices+=a.length/3;
  parts.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),m.position.toArray(),m.scale.toArray(),m.rotation.toArray()]);
 });
 assert(vertices>600&&vertices<9500,id+': '+vertices);
 const sig=JSON.stringify(parts);assert(!signatures.has(sig),id+' differs in geometry');signatures.add(sig);
}
for(const id of ids){assert.equal(cumulative.fishLog[id],1);assert.equal(cumulative.fishDonations[id],true);}
console.log('PASS fish 46 → 54: eight unique original 3D meshes and three-language observation cards; real seasonal casting, catch, donation, legacy inventory fill, and cumulative save/reopen.');

const existing=e.MUSEUM_ROOM_STATIONS.fish.filter(s=>!e.isSideFishBasin(s)&&!e.FISH_WAVE15_STATIONS.some(n=>n.id===s.id)&&!e.FISH_WAVE10_STATIONS.some(n=>n.id===s.id));
const newStations=e.FISH_WAVE10_STATIONS;
const stations=[...existing,...newStations];
assert.deepEqual([...new Set(newStations.flatMap(s=>s.ids))].sort(),[...ids].sort());
const queue=[e.MUSEUM_ENTRY],visited=new Set([JSON.stringify(e.MUSEUM_ENTRY)]);
for(let i=0;i<queue.length;i++)for(const [dx,dz] of [[.2,0],[-.2,0],[0,.2],[0,-.2]]){
 const p=e.museumStep(queue[i],dx,dz,stations),key=[p.x,p.z].map(v=>v.toFixed(2)).join(',');
 if(!visited.has(key)){visited.add(key);queue.push(p);}
}
for(const station of stations)assert(queue.some(p=>e.museumDistance(p,station)<=1.27),'Reachable: '+station.id);
for(let z=1.1;z<=6;z+=.05)assert(e.museumCanStand({x:4,z},stations),'Old center aisle must stay open');
assert(e.museumCanStand({x:2,z:6},stations));assert(e.museumCanStand({x:6,z:6},stations));
for(const station of newStations)for(const [i,id] of station.ids.entries()){
 const sample=e.buildWave10Fish(id,e.FISH_CATALOG[id].color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 sample.root.scale.setScalar(e.AQUARIUM_FISH_SCALE);
 const move=id==='islandMudskipper'?'bottom':'swim'; // Matches the integrated gallery policy.
 const {x,y,z}=e.habitatAnchor('fish',move,station.ids.length,i,id);
 const sweep=new e.Box3(),bounds=new e.Box3();
 for(let frame=-1;frame<=360;frame++){
  const p=e.habitatPose(move,frame/30,i,frame===-1);
  sample.root.position.set(x+p.dx,y+p.dy,z+p.dz);
  sample.root.rotation.y=p.yaw;
  if(sample.tail)sample.tail.rotation.y=p.tail;
  sweep.union(bounds.setFromObject(sample.root,true));
 }
 const label=id+': '+[...sweep.min.toArray(),...sweep.max.toArray()].map(n=>n.toFixed(4)).join(' ');
 assert(Math.max(-sweep.min.x,sweep.max.x)<.621,'width '+label);
 assert(Math.max(-sweep.min.z,sweep.max.z)<.265,'depth '+label);
 assert(sweep.min.y>=.344&&sweep.max.y<.834,'height '+label);
}
console.log('PASS all old and new tanks reachable; 2,896 transformed-mesh aquarium frames including paused pose stay inside the glass.');
