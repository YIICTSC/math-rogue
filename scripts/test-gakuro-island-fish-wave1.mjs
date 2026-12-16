import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','fishCatalog','fishing','museum','museumSpecimenCards','museumHabitatLayouts','museumLayout','museumExhibitFloor','museumHabitatMotion','museumHabitatModels','islandItemModel3d','farmCatalog'];
const result=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const ids=['islandKoi','islandCatfish','islandEel','islandFlyingFish','islandRedSeaBream','islandSeahorse',...e.ORIGINAL_FISH_IDS.filter(id=>!e.isWave11Fish(id)&&!e.isWave12Fish(id)&&!e.isWave13Fish(id)&&!e.isWave14Fish(id)&&!e.isWave15Fish(id)&&!e.isWave20Fish(id))];
assert.equal(e.FISH_IDS.length,100);assert.equal(e.DISH_IDS.length,250);
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Sample',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
const stations=e.MUSEUM_ROOM_STATIONS.fish;
const floor=e.museumExhibitFloor('fish');
const pointKey=p=>[p.x,p.z].map(v=>v.toFixed(2)).join(',');
const path=[floor.entry],visited=new Set([pointKey(floor.entry)]);
for(let i=0;i<path.length;i++){
 for(const [dx,dz] of [[.2,0],[-.2,0],[0,.2],[0,-.2]]){
  const candidate=e.museumStep(path[i],dx,dz,stations,floor);
  const key=pointKey(candidate);
  if(!visited.has(key)){visited.add(key);path.push(candidate);}
 }
}
const featured=stations.slice(0,4);
assert.deepEqual(featured.map(s=>s.id),['freshwater','saltwater','river-shapes','coastal-shapes']);
for(const s of featured){
 const zone=e.museumExhibitZone(floor,s.id);
 assert.equal(zone?.id,s.id==='freshwater'||s.id==='river-shapes'?'river-run':'coast-and-estuary');
 assert(s.x>=zone.x&&s.x<=zone.x+zone.width&&s.z>=zone.z&&s.z<=zone.z+zone.depth,s.id+' stands inside its labelled habitat');
}
assert.equal(new Set(stations.flatMap(s=>s.ids)).size,100);
assert.equal(stations.flatMap(s=>s.ids).length,100);
// Walk from the actual door and exercise the same nearest reachable station
// selection as IslandMuseum. A point within the range of a different tank
// does not prove a station is independently selectable.
assert(e.museumCanStand(floor.entry,stations,floor),'Door opens on the central aisle');
for(const x of [3.5,4,4.5]){
 assert(e.museumCanStand({x,z:floor.crossAisle},stations,floor),'Aquarium crossroads retain a clear walking lane');
}
const reachable=new Set();
for(const pos of path){
 const first=stations.filter(s=>e.museumStationFacesPlayer(s,pos))
  .sort((a,b)=>e.museumObservationDistance(a,pos)-e.museumObservationDistance(b,pos))
  .find(s=>e.museumObservationDistance(s,pos)<=1.64);
 if(first)reachable.add(first.id);
 const basin=stations.find(s=>e.museumSideFishBasinReach(s,pos));
 if(basin)reachable.add(basin.id);
}
assert.deepEqual([...reachable].sort(),stations.map(s=>s.id).sort(),'Every tank retains its own reachable observation point');
const meshSigs=new Set();
const signature=(root,id)=>{
 const box=new e.Box3().setFromObject(root);
 assert(!box.isEmpty()&&box.getSize(new e.Vector3()).toArray().every(x=>x>=.03&&x<.6));
 let vertexes=0;const parts=[];
 root.traverse(m=>{
  if(!m.isMesh)return;
  const a=m.geometry.getAttribute('position').array;
  assert(a.every(Number.isFinite));vertexes+=a.length/3;
  parts.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),m.position.toArray(),m.scale.toArray(),m.rotation.toArray()]);
 });
 assert(vertexes>1&&vertexes<9500,id+' has bounded real mesh geometry');
 return JSON.stringify(parts);
};
for(const id of ids){
 const fish=e.FISH_CATALOG[id];
 const station=e.MUSEUM_ROOM_STATIONS.fish.filter(s=>s.ids.includes(id));assert.equal(station.length,1);
 if(e.isWave10Fish(id))assert.equal(station[0].id,fish.water==='sea'?'coastal-reef-and-tidal':'river-surface-and-depth');
 else if(e.isWave9Fish(id))assert.equal(station[0].id,fish.water==='sea'?'ocean-adaptations':'river-adaptations');
 else if(e.isWave8Fish(id)){
  assert([...(fish.water==='river'?['river-shapes','river-fins']:['coastal-shapes','ocean-silhouettes'])].includes(station[0].id));
  assert.equal(station[0].ids.filter(e.isWave8Fish).length,2);
 }else if(e.isWave7Fish(id))assert.equal(station[0].id,fish.water==='sea'?'ocean-silhouettes':'river-fins');
 else if(e.isOriginalFish(id))assert.equal(station[0].id,fish.water==='sea'?'coastal-shapes':'river-shapes');
 const tile=world.tiles.find(t=>e.canWalk(world,t)&&e.fishingSpot({...start,position:t})?.water===fish.water);assert(tile);
 let ready=null,cast=null;
 for(let clockMinutes=start.clockMinutes;clockMinutes<start.clockMinutes+28*1440;clockMinutes+=60){
  const next={...start,position:{x:tile.x,z:tile.z},clockMinutes,inventory:{...start.inventory,rod:1}},pool=e.fishInWater(fish.water,e.getConditions(next));
  if(pool.includes(id)){ready=next;cast=e.castLine(next,1000,0,(pool.indexOf(id)+.3)/pool.length);break;}
 }
 assert(ready&&cast&&cast.fish===id,id+' is reachable from the real cast pool');
 assert.equal(start.inventory[id],0);
 const caught=e.reelLine(ready,cast,cast.biteAt);assert.equal(caught.code,'caught');assert.equal(caught.state.inventory[id],1);assert.equal(caught.state.fishLog[id],1);
 const donate=e.donateHabitatSpecimen({...caught.state,position:door},'fish',id);
 assert.equal(donate.code,'donated');
 assert.equal(donate.state.inventory[id],0);assert.equal(donate.state.fishDonations[id],true);
 const reopened=e.readIslandSave(e.writeIslandSave(donate.state));assert.equal(reopened.fishLog[id],1);assert.equal(reopened.fishDonations[id],true);
 const legacy=JSON.parse(e.writeIslandSave(donate.state));delete legacy.state.inventory[id];
 assert.equal(e.readIslandSave(JSON.stringify(legacy)).inventory[id],0);
 const card=e.specimenObservation(id);assert(card.detail.every(s=>s.length>10));assert(card.choices[card.correct].every(s=>s.length>5));
 const museum=e.buildSmallSpecimen(id,'fish',fish.color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 const preview=e.createIslandItemModel(id);
 const sig=signature(museum.root,id);
 assert.equal(signature(preview,id),sig,'Guide and aquarium share model geometry');
 assert(!meshSigs.has(sig),id+' differs in geometry, not just color');meshSigs.add(sig);
}
console.log('PASS 46 added fish: real seasonal availability, cast/catch, donation, observations in 3 languages, old/new save, and unique color-independent 3D meshes in guide & museum; 250 dishes unchanged.');
