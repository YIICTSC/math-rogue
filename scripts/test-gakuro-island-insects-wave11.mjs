import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','insectCatalog','insects','museum','museumLayout','museumSpecimenCards','museumHabitatLayouts','museumHabitatModels','museumHabitatMotion','islandOriginalInsectModels','islandItemModel3d'];
const result=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const ids=e.INSECT_WAVE_ELEVEN_IDS;
assert.equal(ids.length,8);
assert.equal(e.INSECT_IDS.filter(id=>!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id)).length,64);
assert.equal(new Set(e.INSECT_IDS).size,e.INSECT_IDS.length);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Nature',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
assert(door,'real island museum doorway');
const meshSigs=new Set(), availability=new Map();
let heldLegacy=0, heldWave9=0, heldWave10=0, foundNew=0;
const boundaryCases=[
 ["islandWoodTermite","spring",9,"rain","spring",11,"rain"],
 ["islandPygmyGrasshopper","autumn",8,"cloudy","autumn",10,"cloudy"],
 ["islandBombardier","summer",21,"rain","summer",23,"rain"],
 ["islandCarpenterBee","summer",13,"clear","summer",15,"clear"],
 ["islandTailedBlue","spring",12,"clear","spring",15,"clear"],
 ["islandFlowerBug","summer",9,"cloudy","summer",12,"cloudy"],
 ["islandSpittlebug","autumn",9,"rain","autumn",11,"rain"],
 ["islandLeafInsect","summer",21,"cloudy","summer",23,"cloudy"],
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
  if(!spot||e.isWave14Insect(spot.insect)||e.isWave15Insect(spot.insect)||e.isWave16Insect(spot.insect)||e.isWave17Insect(spot.insect)||e.isWave18Insect(spot.insect))continue;
  if(!availability.has(spot.insect))availability.set(spot.insect,{ready,spot});
  const source=world.entities.find(e=>e.id===spot.spotId),c=e.getConditions(ready);
  const all=e.insectsFor(source.kind,c),legacy=all.filter(id=>!e.isWave9Insect(id)&&!e.isWave10Insect(id)&&!e.isWave11Insect(id)&&!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id)),wave9=all.filter(e.isWave9Insect),wave10=all.filter(e.isWave10Insect);
  const phase=spot.x*17+spot.z*29+c.day,rank=spot.x*31+spot.z*53+c.day;
  const keepWave9=wave9.length>0&&(!legacy.length||(phase&3)===0);
  const keepWave10=wave10.length>0&&(!legacy.length&&!wave9.length||!keepWave9&&(phase&7)===2);
  if(e.isWave11Insect(spot.insect)){
   assert(!keepWave9&&!keepWave10&&(!legacy.length&&!wave9.length&&!wave10.length||(phase&15)===6),"latest cannot consume an earlier expansion slot");
   foundNew++;continue;
  }
  if(keepWave10){assert.equal(spot.insect,wave10[Math.floor(rank/8)%wave10.length]);heldWave10++;continue;}
  if(keepWave9){assert.equal(spot.insect,wave9[Math.floor(rank/4)%wave9.length]);heldWave9++;continue;}
  assert.equal(spot.insect,legacy[rank%legacy.length]);
  heldLegacy++;
 }
}
assert(heldLegacy>100&&heldWave9>10&&heldWave10>10&&foundNew>10);
for(const id of e.INSECT_IDS.filter(id=>!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id)))assert(availability.has(id),id+" still obtainable through ordinary gameplay");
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
 assert.equal(exhibition.wings.length,def.winged?2:0);
 const preview=e.createIslandItemModel(id);
 const sig=signature(exhibition.root);
 assert.equal(signature(preview),sig,'Guide and museum share real model geometry');
 assert(!meshSigs.has(sig),id+' differs in geometry, not just color');meshSigs.add(sig);
}
// Keep 15 independently reachable stations, without adding to the prior 12 shelves.
const stations=e.MUSEUM_ROOM_STATIONS.insect.filter(s=>!s.id.endsWith('-wave14')&&!s.id.endsWith('-wave15')&&!s.id.endsWith('-wave16')&&!s.id.endsWith('-wave17')&&!s.id.endsWith('-wave18'));
const newStations=stations.filter(s=>s.id.endsWith('-wave11'));
assert.deepEqual(newStations.map(s=>[s.id,s.ids.length]),[['rocks-wave11',3],['flowers-wave11',3],['trees-wave11',2]]);
assert.deepEqual(new Set(newStations.flatMap(s=>s.ids)),new Set(ids));
assert.equal(stations.filter(s=>!s.id.endsWith('-wave11')).flatMap(s=>s.ids).length,56);
assert(!stations.filter(s=>!s.id.endsWith('-wave11')).some(s=>s.ids.some(e.isWave11Insect)));
assert.equal(e.habitatMove('insect','islandTailedBlue'),'flutter');
const paint=new e.MeshBasicMaterial(),limits={x:.333,z:.219,low:.421,high:.720};
for(const station of newStations){
 const boxes=station.ids.map((id,i)=>{
  const specimen=e.buildSmallSpecimen(id,'insect',e.INSECTS[id].color,g=>g,()=>paint), move=e.habitatMove('insect',id);
  const {x,y,z}=e.habitatAnchor('insect',move,station.ids.length,i,id),flutter=move==='flutter';
  specimen.root.scale.setScalar(e.insectCaseScale(station.ids.length,flutter));
  const exact=new e.Box3(),sweep=new e.Box3();
  for(let frame=-1;frame<=(flutter?720:0);frame++){
   const pose=e.habitatPose(move,frame/60,i,frame===-1);
   specimen.root.position.set(x+pose.dx,y+pose.dy,z+pose.dz);
   if(flutter){
    specimen.root.rotation.y=pose.yaw-Math.PI/2;
    specimen.wings.forEach((w,j)=>{w.rotation.z=(j===0?-1:1)*pose.wing;});
   }
   sweep.union(exact.setFromObject(specimen.root,true));
  }
  assert(sweep.min.x>=-limits.x&&sweep.max.x<=limits.x&&sweep.min.z>=-limits.z&&sweep.max.z<=limits.z&&sweep.min.y>=limits.low&&sweep.max.y<=limits.high,id+' actual model remains in the glass');
  return {sweep,flutter};
 });
 for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++){
  const size=boxes[a].sweep.clone().intersect(boxes[b].sweep).getSize(new e.Vector3());
  assert(boxes[a].flutter||boxes[b].flutter?size.y===0:size.x<.005||size.z<.005,station.id+' keeps apart '+station.ids[a]+' and '+station.ids[b]);
 }
}
paint.dispose();
// Real collision math: keep a path from the existing entrance to every station.
const posKey=p=>p.x.toFixed(3)+','+p.z.toFixed(3);
const reachable=[e.MUSEUM_ENTRY],visited=new Set(reachable.map(posKey));
for(const p of reachable)for(const [dx,dz] of [[.18,0],[-.18,0],[0,.18],[0,-.18]]){
 const q=e.museumStep(p,dx,dz,stations),k=posKey(q);if(!visited.has(k)){visited.add(k);reachable.push(q);}
}
for(const s of stations)assert(reachable.some(p=>e.museumDistance(p,s)<=1.64),s.id+" reachable");
for(const id of e.INSECT_IDS.filter(id=>!e.isWave14Insect(id)&&!e.isWave15Insect(id)&&!e.isWave16Insect(id)&&!e.isWave17Insect(id)&&!e.isWave18Insect(id))){
 const hints=[0,1,2].map(lang=>e.insectSeasonHint(id,lang));
 if(ids.includes(id)){assert(hints.every(x=>x?.trim()));assert(new Set(hints).size===3);}
 else if(e.INSECT_WAVE_SEVEN_IDS.includes(id)||e.INSECT_WAVE_EIGHT_IDS.includes(id)||e.INSECT_WAVE_NINE_IDS.includes(id)||e.INSECT_WAVE_TEN_IDS.includes(id))assert(hints.every(x=>x?.trim()));
 else assert(hints.every(x=>x===undefined),'Prior entries omit, not render, an empty hint');
}
assert.equal(e.insectCaseScale(6),.47);
assert.deepEqual(e.habitatAnchor('insect','still',3,0),{x:-.144,z:-.040,y:.435});
console.log('PASS insects wave 11 (64 total, 8 new): real seasonal capture, net/cap/cooldown, museum donation, observations in 3 languages, old/new save and unique color-independent 3D meshes shared by guide and museum; densely stocked displays keep all meshes separate and inside the cases.');
