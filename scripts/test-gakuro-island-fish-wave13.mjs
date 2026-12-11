import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const dir='./src/mini-games/gakuro-island/';
const modules=['engine','fishCatalog','islandPondEdit','fishing','museum','museumLayout','museumHabitatLayouts','museumHabitatMotion','islandFishWave13Cards','museumHabitatModels','islandItemModel3d'];
const bundle=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const ids=e.WAVE13_FISH_IDS;
assert.equal(new Set(e.FISH_IDS.filter(id=>!e.isWave14Fish(id)&&!e.isWave15Fish(id)&&!e.isWave20Fish(id))).size,78);assert.equal(ids.length,8);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Island',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
let cumulative=start;
const signatures=new Set();
for(const id of ids){
 const f=e.FISH_CATALOG[id],opposite=f.water==='sea'?'river':'sea';
 assert(!e.fishInWater(opposite,{season:'winter',hour:2,weather:'rain'}).includes(id));
 const tile=world.tiles.find(t=>{
  if(!e.canWalk(world,t))return false;
  const s=e.fishingSpot({...start,position:t});
  return s?.water===f.water&&e.shelteredFishingWater(world,s);
 });assert(tile,id);
 let ready,cast;
 for(let clockMinutes=0;clockMinutes<360*1440;clockMinutes+=180){
  const state={...cumulative,position:{x:tile.x,z:tile.z},clockMinutes,inventory:{...cumulative.inventory,rod:1}};
  const pool=e.fishInWater(f.water,e.getConditions(state),'sheltered');
  const index=pool.indexOf(id);if(index<0)continue;
  ready=state;cast=e.castLine(state,1000,.97,(index+.29)/pool.length);break;
 }
 assert(ready&&cast&&cast.fish===id,id+' reachable in actual sheltered-water seasonal pool');
 assert.equal(e.reelLine(ready,cast,cast.biteAt-1).code,'early');
 const caught=e.reelLine(ready,cast,cast.biteAt);assert.equal(caught.code,'caught');assert.equal(caught.state.inventory[id],1);
 const d=e.donateHabitatSpecimen({...caught.state,position:door},'fish',id);
 assert.equal(d.code,'donated');assert.equal(d.state.inventory[id],0);
 cumulative=e.readIslandSave(e.writeIslandSave(d.state));assert.equal(cumulative.fishLog[id],1);assert.equal(cumulative.fishDonations[id],true);
 assert.notEqual(e.donateHabitatSpecimen(cumulative,'fish',id).code,'donated');
 const legacy=JSON.parse(e.writeIslandSave(cumulative));delete legacy.state.inventory[id];
 assert.equal(e.readIslandSave(JSON.stringify(legacy)).inventory[id],0);
 const card=e.FISH_WAVE13_OBSERVATIONS[id];assert.equal(card.length,2);
 for(const sentence of card){assert.equal(sentence.length,3);assert(sentence.every(s=>s.length>5));}
 const model=e.buildSmallSpecimen(id,'fish',f.color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 const size=new e.Box3().setFromObject(model.root).getSize(new e.Vector3());
 assert(size.toArray().every(x=>x>=.03&&x<=.57),id+': bounded, fully 3D geometry '+size.toArray());
 const geometry=root=>{
  root.updateMatrixWorld(true);
  const parts=[];let vertices=0;
  root.traverse(m=>{
   if(!m.isMesh)return;
   const a=m.geometry.getAttribute('position').array;
   assert(a.every(Number.isFinite));vertices+=a.length/3;
   parts.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),m.matrixWorld.toArray()]);
  });
  assert(vertices>600&&vertices<9500,id+': '+vertices);
  return JSON.stringify(parts);
 };
 const sig=geometry(model.root);assert.equal(sig,geometry(e.createIslandItemModel(id)));
 assert(!signatures.has(sig),id+' differs in geometry');signatures.add(sig);
}
for(const id of ids){assert.equal(cumulative.fishLog[id],1);assert.equal(cumulative.fishDonations[id],true);}
console.log('PASS fish 70 → 78: eight unique original 3D meshes and three-language observation cards; real seasonal casting, catch, donation, legacy inventory fill, and cumulative save/reopen.');

const existing=e.MUSEUM_ROOM_STATIONS.fish.filter(s=>!e.isSideFishBasin(s)&&!e.FISH_WAVE15_STATIONS.some(n=>n.id===s.id)&&!e.FISH_WAVE13_STATIONS.some(n=>n.id===s.id));
const newStations=e.FISH_WAVE13_STATIONS;
const stations=[...existing,...newStations];
assert.deepEqual([...new Set(newStations.flatMap(s=>s.ids))].sort(),[...ids].sort());
const queue=[e.MUSEUM_ENTRY],visited=new Set([JSON.stringify(e.MUSEUM_ENTRY)]);
for(let i=0;i<queue.length;i++)for(const [dx,dz] of [[.1,0],[-.1,0],[0,.1],[0,-.1]]){
 const p=e.museumStep(queue[i],dx,dz,stations),key=[p.x,p.z].map(v=>v.toFixed(2)).join(',');
 if(!visited.has(key)){visited.add(key);queue.push(p);}
}
for(const station of stations)assert(queue.some(p=>{
 const d=e.museumDistance(p,station);
 return d<=1.64&&e.museumStationFacesPlayer(station,p)&&stations.every(other=>station===other||!e.museumStationFacesPlayer(other,p)||e.museumDistance(p,other)>d+.02);
}),'Nearest accessible with all tanks donated: '+station.id);
assert.equal(stations.filter(s=>!e.FISH_WAVE14_STATIONS.some(n=>n.id===s.id)&&!e.FISH_WAVE15_STATIONS.some(n=>n.id===s.id)).length,16);
for(const [i,a] of stations.entries())for(const b of stations.slice(i+1))assert(Math.abs(a.x-b.x)>=1.49||Math.abs(a.z-b.z)>=.72,'tank glass supports need physical separation');
for(const [z,left,right] of [[1.1,2.36,5.64],[3.34,2.95,5.05],[5.05,2.16,5.84]])for(let x=left;x<=right;x+=.02)
 assert(e.museumCanStand({x,z},stations),'Wave9/10/11 browser path '+x+','+z);
for(let z=1.1;z<=6;z+=.05)assert(e.museumCanStand({x:4,z},stations),'Old center aisle must stay open');
assert(e.museumCanStand({x:2,z:6},stations));assert(e.museumCanStand({x:6,z:6},stations));
for(let x=2;x<=6;x+=.025)assert(e.museumCanStand({x,z:6},stations),'Old lateral lane stays open');
for(const station of newStations)assert(queue.some(p=>e.museumStationFacesPlayer(station,p)&&e.museumDistance(p,station)<1.1&&stations.every(other=>station===other||e.museumDistance(p,other)>e.museumDistance(p,station)+.02)),station.id+' is inspectable from aisle, not just wall side');

for(const station of newStations)for(const [i,id] of station.ids.entries()){
 const sample=e.buildSmallSpecimen(id,'fish',e.FISH_CATALOG[id].color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 sample.root.scale.setScalar(e.AQUARIUM_FISH_SCALE);
 const move=e.habitatMove('fish',id);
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
const nearest=(a,p)=>a.filter(s=>e.museumStationFacesPlayer(s,p)).sort((a,b)=>e.museumDistance(a,p)-e.museumDistance(b,p))[0]?.id;
for(const [x,z] of [[2,6],[2.38,6],[5.62,6],[6,6],[2,5.17],[6,5.17],[3.23,5.1],[4.77,5.1],[1.98,5.05],[6.02,5.05]]){
 assert.equal(nearest(stations,{x,z}),nearest(existing,{x,z}),'Legacy gallery interaction remains nearest even with all cases donated at '+x+','+z);
}
for(const s of newStations)assert(s.z+.3525<=7.05,'Museum aquarium cabinet rests completely on the floor');
console.log('PASS all old and new tanks reachable; 2,896 transformed-mesh aquarium frames including paused pose stay inside the glass.');


// Recalculate old pools independently from the pre-wave catalog subset, then
// compare actual production draws at every walkable natural bank on all presets.
const oldIds=e.FISH_IDS.filter(id=>!e.isWave13Fish(id)&&!e.isWave14Fish(id)&&!e.isWave15Fish(id)&&!e.isWave20Fish(id));
function oldPool(water,{season,hour,weather},habitat){
 return oldIds.filter(id=>{
  const f=e.FISH_CATALOG[id];
  return f.water===water&&e.isWave11Fish(id)===(habitat==='pond')&&e.isWave12Fish(id)===(habitat==='connected')&&
   {always:true,warm:['spring','summer'].includes(season),cold:['autumn','winter'].includes(season),day:hour>=6&&hour<18,night:hour<6||hour>=18,wet:weather==='rain'||weather==='snow'}[f.rule];
 });
}
for(const season of ['spring','summer','autumn','winter'])for(const hour of [0,5,6,12,17,18,22])for(const weather of ['clear','cloudy','rain','snow','storm']){
 const c={season,hour,weather};
 for(const water of ['river','sea'])for(const habitat of ['natural','pond','connected'])assert.deepEqual(e.fishInWater(water,c,habitat),oldPool(water,c,habitat));
}
let compared=0,newDraws=0;
for(const seed of ['ribbon-river','asahi-coast','clover-hill']){
 const state=e.createIsland({mode:'play',seed,name:'Island',playerName:'Test'},0),map=e.getIslandForState(state);
 for(const t of map.tiles){
  if(!e.canWalk(map,t))continue;
  for(const clockMinutes of [5*60,12*60,70*1440+12*60,210*1440+22*60]){
   const ready={...state,position:t,clockMinutes,inventory:{...state.inventory,rod:1}},spot=e.fishingSpot(ready);if(!spot)continue;
   const conditions=e.getConditions(ready),old=oldPool(spot.water,conditions,'natural'),connected=e.connectedFishingWater(map,spot);
   assert.notEqual(connected,e.shelteredFishingWater(map,spot),'accessible natural water belongs to exactly one type');
   for(const w of [.001,.50,.929,.93,.999]){
    const previousBonus=w>=.93&&connected?oldPool(spot.water,conditions,'connected'):[];
    const previous=previousBonus.length?previousBonus:old;
    const newBonus=w>=.93&&!connected?e.fishInWater(spot.water,conditions,'sheltered'):[];
    const pool=newBonus.length?newBonus:previous;
    for(const r of [.001,.25,.50,.75,.999]){
     const result=e.castLine(ready,1000,w,r);
     assert.equal(result?.fish,pool[Math.floor(r*pool.length)]);
     assert.equal(result?.biteAt,2400+Math.floor(w*1500));
     if(!newBonus.length){compared++;assert.equal(result.fish,previous[Math.floor(r*previous.length)]);}
     else {newDraws++;assert(e.isWave13Fish(result.fish));}
    }
   }
  }
 }
}
let dug;
for(const t of world.tiles){
 if(t.terrain!=='grass')continue;
 for(const [x,z] of [[t.x+1,t.z],[t.x-1,t.z],[t.x,t.z+1],[t.x,t.z-1]]){
  const state={...start,position:{x,z},inventory:{...start.inventory,rod:1}};
  if(!e.canWalk(world,state.position)||e.fishingSpot(state))continue;
  const result=e.applyIslandPondEdit(state,t,'dig');
  if(result.code==='dug'){dug=result.state;break;}
 }
 if(dug)break;
}
assert(dug&&e.fishingSpot(dug).habitat==='pond');
assert.equal(e.shelteredFishingWater(e.getIslandForState(dug),e.fishingSpot(dug)),false);
for(const w of [.01,.5,.93,.999])for(const r of [.01,.45,.99]){
 const old=oldPool('river',e.getConditions(dug),'pond');assert.equal(e.castLine(dug,1000,w,r).fish,old[Math.floor(r*old.length)]);
}
assert(compared>10000&&newDraws>100);
console.log('PASS 840 previous natural/connected/pond conditions; '+compared+' old draws unchanged and '+newDraws+' new sheltered draws only; constructed pond remains unchanged.');
