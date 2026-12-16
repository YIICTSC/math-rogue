import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','insectCatalog','insects','museum','museumLayout','museumSpecimenCards','museumHabitatLayouts','museumHabitatModels','museumHabitatMotion','islandOriginalInsectModels','islandItemModel3d'];
const result=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const ids=e.INSECT_WAVE_NINE_IDS;
assert.equal(ids.length,8);
assert.equal(e.INSECT_IDS.filter(id=>!e.isWave10Insect(id)&&!e.isWave11Insect(id)&&!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id)).length,48);
assert.equal(new Set(e.INSECT_IDS).size,e.INSECT_IDS.length);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Nature',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
assert(door,'real island museum doorway');
const meshSigs=new Set(), availability=new Map();
let heldLegacy=0, foundNew=0;
const boundaryCases=[
 [
  "islandBristletail",
  "spring",
  18,
  "cloudy",
  "spring",
  22,
  "cloudy"
 ],
 [
  "islandOilBeetle",
  "autumn",
  9,
  "cloudy",
  "autumn",
  12,
  "cloudy"
 ],
 [
  "islandAntCricket",
  "summer",
  7,
  "rain",
  "summer",
  7,
  "cloudy"
 ],
 [
  "islandFlowerChafer",
  "spring",
  14,
  "clear",
  "spring",
  17,
  "clear"
 ],
 [
  "islandClearwingMoth",
  "summer",
  16,
  "clear",
  "summer",
  18,
  "clear"
 ],
 [
  "islandSmallCopper",
  "autumn",
  9,
  "clear",
  "autumn",
  9,
  "cloudy"
 ],
 [
  "islandDarklingBeetle",
  "summer",
  19,
  "cloudy",
  "summer",
  22,
  "cloudy"
 ],
 [
  "islandLeafRoller",
  "spring",
  12,
  "clear",
  "summer",
  12,
  "clear"
 ]
];
for(const [id,season,hour,weather,endHour,endSeason,endWeather] of boundaryCases){
 const {habitat}=e.INSECTS[id],ctx={day:1,minute:0,season,hour,weather};
 assert(e.insectsFor(habitat,ctx).includes(id),id+' in season, weather and time');
 assert(!e.insectsFor(habitat,{...ctx,hour:endHour,season:endSeason,weather:endWeather}).includes(id),id+' outside its window');
 for(const wrong of ['rock','flower','tree'].filter(x=>x!==habitat))assert(!e.insectsFor(wrong,ctx).includes(id),id+' only correct habitat');
}
function signature(root){
 root.updateMatrixWorld(true);
 const box=new e.Box3().setFromObject(root),dims=box.getSize(new e.Vector3()).toArray();
 assert(!box.isEmpty()&&dims.every(x=>x>.028&&x<.6));
 let vertexes=0;const parts=[];
 root.traverse(m=>{
  if(!m.isMesh)return;
  const a=m.geometry.getAttribute('position').array;
  assert(a.every(Number.isFinite));vertexes+=a.length/3;
  parts.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),m.matrixWorld.toArray()]);
 });
 assert(vertexes>20&&vertexes<8000,'bounded real meshes');
 return JSON.stringify(parts);
}
for(const site of world.entities){
 if(!['rock','flower','tree'].includes(site.kind))continue;
 const point=[[-1,0],[1,0],[0,-1],[0,1],[0,0]].map(([dx,dz])=>({x:site.x+dx,z:site.z+dz})).find(p=>e.canWalk(world,p));
 if(!point)continue;
 for(let clockMinutes=0;clockMinutes<196*1440;clockMinutes+=60){
  const ready={...start,position:point,clockMinutes,inventory:{...start.inventory,net:1}};
  const spot=e.nearbyInsect(ready);
  if(!spot||e.isWave10Insect(spot.insect)||e.isWave11Insect(spot.insect)||e.isWave14Insect(spot.insect)||e.isWave15Insect(spot.insect)||e.isWave16Insect(spot.insect)||e.isWave17Insect(spot.insect)||e.isWave18Insect(spot.insect))continue;
  if(!availability.has(spot.insect))availability.set(spot.insect,{ready,spot});
  const source=world.entities.find(e=>e.id===spot.spotId),c=e.getConditions(ready);
  if(e.isWave9Insect(spot.insect)){foundNew++;continue;}
  const legacy=e.insectsFor(source.kind,c).filter(id=>!e.isWave9Insect(id)&&!e.isWave10Insect(id)&&!e.isWave11Insect(id)&&!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id)),k=(spot.x*31+spot.z*53+c.day)%legacy.length;
  assert.equal(spot.insect,legacy[k],"Old candidate pool and original deterministic draw preserved");
  heldLegacy++;
 }
}
assert(heldLegacy>100&&foundNew>10);
for(const id of e.INSECT_IDS.filter(id=>!e.isWave10Insect(id)&&!e.isWave11Insect(id)&&!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id)))assert(availability.has(id),id+" still obtainable through ordinary gameplay");
for(const id of ids){
 const entry=availability.get(id);assert(entry,id+' is reachable by normal nearby insect look-up at accessible terrain');
 const {ready,spot}=entry,def=e.INSECTS[id];
 assert.equal(start.inventory[id],0);
 assert.equal(e.catchInsect({...ready,inventory:{...ready.inventory,net:0}}).code,'need-net');
 assert.equal(e.catchInsect({...ready,inventory:{...ready.inventory,[id]:999}}).code,'full');
 const caught=e.catchInsect(ready);assert.equal(caught.code,'caught');assert.equal(caught.insect,id);
 assert.equal(caught.state.inventory[id],1);assert.equal(caught.state.insectLog[id],1);
 assert.equal(caught.state.insectDays[spot.spotId],e.getConditions(ready).day);
 assert.notEqual(e.nearbyInsect(caught.state)?.spotId,spot.spotId);
 const donated=e.donateHabitatSpecimen({...caught.state,position:door},'insect',id);
 assert.equal(donated.code,'donated');assert.equal(donated.state.inventory[id],0);assert.equal(donated.state.insectDonations[id],true);
 assert.equal(e.donateHabitatSpecimen(donated.state,'insect',id).code,'already-donated');
 const reopened=e.readIslandSave(e.writeIslandSave(donated.state));assert.equal(reopened.insectLog[id],1);assert.equal(reopened.insectDonations[id],true);
 assert(e.museumHabitatExhibits(reopened,'insect').some(exhibit=>exhibit.id===id&&exhibit.donated));
 const legacy=JSON.parse(e.writeIslandSave(donated.state));delete legacy.state.inventory[id];delete legacy.state.insectLog[id];delete legacy.state.insectDonations[id];
 const imported=e.readIslandSave(JSON.stringify(legacy));assert.equal(imported.inventory[id],0);assert.equal(imported.insectLog[id],undefined);assert.equal(imported.insectDonations[id],undefined);
 const card=e.specimenObservation(id);assert(card.detail.every(s=>s.length>10));assert(card.choices[card.correct].every(s=>s.length>5));
 const exhibition=e.buildSmallSpecimen(id,'insect',def.color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 assert.equal(exhibition.wings.length>0,def.winged);
 assert.equal(exhibition.wings.length,def.winged?4:0);
 const preview=e.createIslandItemModel(id);
 const sig=signature(exhibition.root);
 assert.equal(signature(preview),sig,'Guide and museum share real model geometry');
 assert(!meshSigs.has(sig),id+' differs in geometry, not just color');meshSigs.add(sig);
}
// Compute actual transformed model bounds, not just nominal anchors.
const stations=e.MUSEUM_ROOM_STATIONS.insect.filter(s=>!s.id.endsWith('-wave10')&&!s.id.endsWith('-wave11')&&!s.id.endsWith('-wave14')&&!s.id.endsWith('-wave15')&&!s.id.endsWith('-wave16')&&!s.id.endsWith('-wave17')&&!s.id.endsWith('-wave18'));
const newStations=stations.filter(s=>s.id.endsWith('-wave9'));
assert.deepEqual(newStations.map(s=>[s.id,s.ids.length]),[['rocks-wave9',3],['flowers-wave9',3],['trees-wave9',2]]);
assert.deepEqual(new Set(newStations.flatMap(s=>s.ids)),new Set(ids));
assert.equal(stations.filter(s=>!s.id.endsWith('-wave9')).flatMap(s=>s.ids).length,40);
assert(!stations.filter(s=>!s.id.endsWith('-wave9')).some(s=>s.ids.some(e.isWave9Insect)));
for(const station of stations){
 const boxes=station.ids.map((id,i)=>{
  const insect=e.buildSmallSpecimen(id,'insect',e.INSECTS[id].color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
  const move=e.habitatMove('insect',id);
  const anchor=e.habitatAnchor('insect',move,station.ids.length,i,id);
  insect.root.scale.setScalar(e.insectCaseScale(station.ids.length,move==='flutter'));
  insect.root.position.set(anchor.x,anchor.y,anchor.z);insect.root.updateMatrixWorld(true);
  const box=new e.Box3().setFromObject(insect.root);
  assert(box.min.x>=-.333&&box.max.x<=.333&&box.min.z>=-.219&&box.max.z<=.219,station.id+' keeps '+id+' inside the glass');
  return box;
 });
 for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){
  const intersection=boxes[a].clone().intersect(boxes[b]);
  const size=intersection.getSize(new e.Vector3());
  if(station.id.endsWith('-wave9')||station.ids.length>=7)assert(size.x<.005||size.z<.005,station.id+' keeps apart '+station.ids[a]+' and '+station.ids[b]);
 }
}
// Verify the old flying exhibit at the actual angles, not a flattened XZ shadow.
const flowers=stations.find(s=>s.id==='flowers');
const flowerModels=flowers.ids.map((id,i)=>{
 const move=e.habitatMove('insect',id),s=e.buildSmallSpecimen(id,'insect',e.INSECTS[id].color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 s.root.scale.setScalar(e.insectCaseScale(flowers.ids.length,move==='flutter'));
 return {s,move,anchor:e.habitatAnchor('insect',move,flowers.ids.length,i,id),box:new e.Box3()};
});
const crossing=new e.Box3(),dims=new e.Vector3();
for(let frame=-1;frame<=7200;frame++){
 for(const [i,{s,move,anchor,box}] of flowerModels.entries()){
  const p=e.habitatPose(move,Math.max(0,frame)/60,i,frame<0);
  s.root.position.set(anchor.x+p.dx,anchor.y+p.dy,anchor.z+p.dz);
  if(move==='flutter'){s.root.rotation.y=p.yaw-Math.PI/2;s.wings.forEach((w,j)=>w.rotation.z=(j===0?-1:1)*p.wing);}
  box.setFromObject(s.root,true);
 }
 for(let x=0;x<flowerModels.length;x++)for(let y=x+1;y<flowerModels.length;y++){
  crossing.copy(flowerModels[x].box).intersect(flowerModels[y].box).getSize(dims);
  assert(Math.min(dims.x,dims.y,dims.z)<.001,
   'Legacy flower case meshes do not touch in 3D: '+flowers.ids[x]+' / '+flowers.ids[y]+' frame '+frame);
 }
}
// Real collision math: keep a path from the existing entrance to every station.
const posKey=p=>p.x.toFixed(3)+','+p.z.toFixed(3);
const reachable=[e.MUSEUM_ENTRY],visited=new Set(reachable.map(posKey));
for(const p of reachable)for(const [dx,dz] of [[.18,0],[-.18,0],[0,.18],[0,-.18]]){
 const q=e.museumStep(p,dx,dz,stations),k=posKey(q);if(!visited.has(k)){visited.add(k);reachable.push(q);}
}
for(const s of stations)assert(reachable.some(p=>e.museumDistance(p,s)<=1.64),s.id+" reachable");
for(const id of e.INSECT_IDS.filter(id=>!e.isWave10Insect(id)&&!e.isWave11Insect(id)&&!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id))){
 const hints=[0,1,2].map(lang=>e.insectSeasonHint(id,lang));
 if(ids.includes(id)){assert(hints.every(x=>x?.trim()));assert(new Set(hints).size===3);}
 else if(e.INSECT_WAVE_SEVEN_IDS.includes(id)||e.INSECT_WAVE_EIGHT_IDS.includes(id))assert(hints.every(x=>x?.trim()));
 else assert(hints.every(x=>x===undefined),'Prior entries omit, not render, an empty hint');
}
assert.equal(e.insectCaseScale(6),.47);
assert.deepEqual(e.habitatAnchor('insect','still',3,0),{x:-.144,z:-.040,y:.435});
console.log('PASS insects wave 9 (48 total, 8 new): real seasonal capture, net/cap/cooldown, museum donation, observations in 3 languages, old/new save and unique color-independent 3D meshes shared by guide and museum; densely stocked displays keep all meshes separate and inside the cases.');
