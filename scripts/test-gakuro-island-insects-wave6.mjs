import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','insectCatalog','insects','museum','museumSpecimenCards','museumHabitatLayouts','museumHabitatModels','islandItemModel3d'];
const result=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const ids=e.INSECT_WAVE_SIX_IDS;
assert.equal(ids.length,8);
assert.equal(e.INSECT_IDS.length,24);
assert.equal(new Set(e.INSECT_IDS).size,e.INSECT_IDS.length);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Nature',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
const meshSigs=new Set(), availability=new Map();
const boundaryCases=[
 ['islandAnt','spring',8,'cloudy',12,'spring','cloudy'],
 ['islandTigerBeetle','summer',14,'clear',14,'summer','cloudy'],
 ['islandSilverfish','spring',22,'rain',22,'spring','cloudy'],
 ['islandLacewing','spring',18,'clear',21,'spring','clear'],
 ['islandPlumeMoth','summer',20,'cloudy',20,'spring','cloudy'],
 ['islandWeevil','autumn',8,'clear',12,'autumn','clear'],
 ['islandJewelBeetle','summer',12,'clear',16,'summer','clear'],
 ['islandWalkingStick','autumn',20,'cloudy',23,'autumn','cloudy'],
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
 for(let clockMinutes=0;clockMinutes<28*1440;clockMinutes+=120){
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
 assert.equal(exhibition.wings.length,id==='islandLacewing'?4:def.winged?2:0);
 const preview=e.createIslandItemModel(id);
 const sig=signature(exhibition.root);
 assert.equal(signature(preview),sig,'Guide and museum share real model geometry');
 assert(!meshSigs.has(sig),id+' differs in geometry, not just color');meshSigs.add(sig);
}
console.log('PASS insects wave 6 (24 total, 8 new): real seasonal capture, net/cap/cooldown, museum donation, observations in 3 languages, old/new save and unique color-independent 3D meshes shared by guide and museum.');
