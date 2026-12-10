import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','insectCatalog','insects','museum','museumSpecimenCards','museumHabitatLayouts','museumHabitatModels','museumHabitatMotion','islandOriginalInsectModels','islandItemModel3d'];
const result=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const ids=e.INSECT_WAVE_EIGHT_IDS;
assert.equal(ids.length,8);
assert.equal(e.INSECT_IDS.filter(id=>!e.isWave9Insect(id)&&!e.isWave10Insect(id)&&!e.isWave11Insect(id)&&!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id)).length,40);
assert.equal(new Set(e.INSECT_IDS).size,e.INSECT_IDS.length);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Nature',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
const meshSigs=new Set(), availability=new Map();
const boundaryCases=[
 ['islandStonefly','spring',9,'cloudy',9,'spring','clear'],
 ['islandCraneFly','autumn',20,'cloudy',22,'autumn','cloudy'],
 ['islandGroundBeetle','autumn',20,'clear',20,'autumn','rain'],
 ['islandScorpionfly','spring',10,'cloudy',18,'spring','cloudy'],
 ['islandRobberFly','summer',12,'clear',12,'summer','cloudy'],
 ['islandSnakefly','spring',10,'clear',8,'spring','clear'],
 ['islandLeafBeetle','autumn',9,'cloudy',12,'autumn','cloudy'],
 ['islandStinkBug','autumn',11,'cloudy',11,'spring','cloudy'],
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
 for(let clockMinutes=0;clockMinutes<112*1440;clockMinutes+=60){
  const ready={...start,position:point,clockMinutes,inventory:{...start.inventory,net:1}};
  const spot=e.nearbyInsect(ready);
  if(spot&&!availability.has(spot.insect))availability.set(spot.insect,{ready,spot});
 }
}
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
 assert.equal(exhibition.wings.length,!def.winged?0:['islandStonefly','islandScorpionfly','islandSnakefly'].includes(id)?4:2);
 const preview=e.createIslandItemModel(id);
 const sig=signature(exhibition.root);
 assert.equal(signature(preview),sig,'Guide and museum share real model geometry');
 assert(!meshSigs.has(sig),id+' differs in geometry, not just color');meshSigs.add(sig);
}
// Compute actual transformed model bounds, not just nominal anchors.
for(const station of e.MUSEUM_ROOM_STATIONS.insect.filter(s=>s.ids.length>=7)){
 const boxes=station.ids.map((id,i)=>{
  const insect=e.buildSmallSpecimen(id,'insect',e.INSECTS[id].color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
  const anchor=e.habitatAnchor('insect',e.habitatMove('insect',id),station.ids.length,i);
  insect.root.scale.setScalar(e.insectCaseScale(station.ids.length));
  insect.root.position.set(anchor.x,anchor.y,anchor.z);insect.root.updateMatrixWorld(true);
  const box=new e.Box3().setFromObject(insect.root);
  assert(box.min.x>=-.333&&box.max.x<=.333&&box.min.z>=-.219&&box.max.z<=.219,station.id+' keeps '+id+' inside the glass');
  return box;
 });
 for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){
  const intersection=boxes[a].clone().intersect(boxes[b]);
  const size=intersection.getSize(new e.Vector3());
  assert(size.x<.005||size.z<.005,station.id+' keeps apart '+station.ids[a]+' and '+station.ids[b]);
 }
}
for(const id of e.INSECT_IDS.filter(id=>!e.isWave9Insect(id)&&!e.isWave10Insect(id)&&!e.isWave11Insect(id)&&!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id))){
 const hints=[0,1,2].map(lang=>e.insectSeasonHint(id,lang));
 if(ids.includes(id)){assert(hints.every(x=>x?.trim()));assert(new Set(hints).size===3);}
 else if(e.INSECT_WAVE_SEVEN_IDS.includes(id))assert(hints.every(x=>x?.trim()));
 else assert(hints.every(x=>x===undefined),'Prior entries omit, not render, an empty hint');
}
assert.equal(e.insectCaseScale(6),.47);
assert.deepEqual(e.habitatAnchor('insect','still',3,0),{x:-.144,z:-.040,y:.435});
console.log('PASS insects wave 8 (40 total, 8 new): real seasonal capture, net/cap/cooldown, museum donation, observations in 3 languages, old/new save and unique color-independent 3D meshes shared by guide and museum; densely stocked displays keep all meshes separate and inside the cases.');
