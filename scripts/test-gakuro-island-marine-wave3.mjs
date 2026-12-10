import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','seaCatalog','diving','museum','museumLayout','museumSpecimenCards','museumHabitatLayouts','museumHabitatMotion','museumHabitatModels','islandItemModel3d'];
const result=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const ids=[...e.ORIGINAL_SEA_IDS,...e.SEA_WAVE8_IDS];
assert.equal(e.SEA_IDS.filter(id=>!e.isSeaWave9(id)&&!e.isSeaWave10(id)&&!e.isSeaWave11(id)).length,24);
assert.equal(new Set(ids).size,16);
assert.deepEqual(e.MUSEUM_ROOM_STATIONS.sea.flatMap(x=>x.ids).sort(),e.SEA_IDS.slice().sort());
// Added walkaround tanks must not block the original short paths to either
// back tank. This is the discrete Arrow key input used in the museum UI.
const seaGallery=e.MUSEUM_ROOM_STATIONS.sea;
for(const station of seaGallery.filter(s=>s.ids.some(id=>e.isSeaWave8(id)))){
 assert.equal(station.ids.length,6);
 assert.equal(station.ids.filter(id=>e.isSeaWave8(id)).length,2);
 for(let i=0;i<4;i++)assert.deepEqual(e.habitatAnchor('sea','still',6,i),e.habitatAnchor('sea','still',4,i));
 const [left,right]=[4,5].map(i=>e.habitatAnchor('sea','still',6,i));
 const legacyFront=Math.max(...[0,1,2,3].map(i=>e.habitatAnchor('sea','still',4,i).z));
 // The new front row remains separate without requiring its meshes to cross the glass.
 assert(right.x-left.x>.4&&left.z===right.z&&left.z-legacyFront>=.06);
}
const seasonalRules={
 islandLimpet:()=>true,islandRockBarnacle:(warm,day)=>!warm&&day,
 islandRazorClam:(warm,day)=>warm&&day,islandSandDollar:warm=>warm,
 islandKelp:warm=>!warm,islandSeaGrapes:(warm,day)=>warm&&day,
 islandSeaSlug:(_warm,day)=>!day,islandSeaFan:(warm,day)=>warm&&!day,
};
for(const season of ['spring','summer','autumn','winter'])for(const hour of [0,5,6,12,17,18,23]){
 const pool=e.seaSpecies({season,hour,day:1,minute:0,weather:'clear'});
 for(const [id,allowed] of Object.entries(seasonalRules))assert.equal(pool.includes(id),allowed(season==='spring'||season==='summer',hour>=6&&hour<18),id+' day/season boundary');
}
for(const [side,backId] of [[-1,'shore'],[1,'sea-floor']]){
 let p=e.museumStep(e.MUSEUM_ENTRY,side,0,seaGallery);
 assert(Math.abs(p.x-4-side)<1e-5);
 for(let i=0;i<3;i++)p=e.museumStep(p,0,-1,seaGallery);
 const display=seaGallery.find(s=>s.id===backId);
 assert(e.museumDistance(p,display)<=1.64,backId+' remains reachable via its original inspection route');
}
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'Sea',playerName:'Test'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
const found=new Map(),seenGeometry=new Set();
for(const t of world.tiles){
 if(found.size===ids.length)break;
 const startAt={...start,position:{x:t.x,z:t.z}},dive=e.beginDive(startAt);
 if(!dive)continue;
 const targets=e.seaSpots(startAt,dive).filter(spot=>!spot.collection);
 const queue=[dive],seen=new Set([dive.position.x+','+dive.position.z]);
 for(const next of queue)for(const [dx,dz] of [[0,-1],[0,1],[1,0],[-1,0]]){
  const dest=e.moveDive(startAt,next,dx,dz),key=dest.position.x+','+dest.position.z;
  if(!seen.has(key)){seen.add(key);queue.push(dest);}
 }
 for(let clockMinutes=0;clockMinutes<28*1440&&found.size<ids.length;clockMinutes+=360){
  const thus={...startAt,clockMinutes};
  for(const target of targets){
   const session=queue.find(d=>d.position.x===target.x&&d.position.z===target.z);
   assert(session,'every declared collection spot is physically reachable by swimming');
   const submerged=e.submergeDive(thus,session,1000),hit=e.collectDive(thus,submerged,1520);
   assert.equal(hit.code,'collected');
   if(ids.includes(hit.catch)&&!found.has(hit.catch))found.set(hit.catch,{thus,submerged,hit});
  }
 }
}
for(const id of ids){
 const source=found.get(id);assert(source,id+' is obtainable from normal shore, swim and dive flow');
 const {thus,submerged,hit}=source;
 assert(e.seaSpecies(e.getConditions(thus)).includes(id));assert.equal(start.inventory[id],0);
 assert.equal(e.collectDive(thus,submerged,1200).code,'searching');
 assert.equal(hit.state.inventory[id],1);assert.equal(hit.state.seaLog[id],1);
 assert.equal(e.collectDive(hit.state,submerged,1520).code,'collected-today');
 assert.equal(e.collectDive({...thus,inventory:{...thus.inventory,[id]:999}},submerged,1520).code,'full');
 const donated=e.donateHabitatSpecimen({...hit.state,position:door},'sea',id);
 assert.equal(donated.code,'donated');assert.equal(donated.state.inventory[id],0);
 assert.equal(e.donateHabitatSpecimen(donated.state,'sea',id).code,'already-donated');
 const reread=e.readIslandSave(e.writeIslandSave(donated.state));
 assert.equal(reread.seaLog[id],1);assert.equal(reread.seaDonations[id],true);
 const legacy=JSON.parse(e.writeIslandSave(donated.state));delete legacy.state.inventory[id];delete legacy.state.seaLog[id];delete legacy.state.seaDonations[id];
 const migrated=e.readIslandSave(JSON.stringify(legacy));
 assert.equal(migrated.inventory[id],0);assert.equal(migrated.seaDonations[id],undefined);assert.equal(migrated.seaLog[id],undefined);
 assert(e.museumHabitatExhibits(reread,'sea').some(x=>x.id===id&&x.donated));
 const card=e.specimenObservation(id);assert(card.detail.every(s=>s.length>10));assert(card.choices[card.correct].every(s=>s.length>5));
 function shapeSignature(root){
  let verts=0;const sig=[];
  root.updateMatrixWorld(true);
  assert(new e.Box3().setFromObject(root).getSize(new e.Vector3()).toArray().every(x=>x>.03&&x<.42));
  root.traverse(m=>{if(!m.isMesh)return;
   const a=m.geometry.getAttribute('position').array;assert(a.every(Number.isFinite));verts+=a.length/3;
   sig.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),m.matrixWorld.toArray()]);
  });
  assert(verts>100&&verts<6000);
  return JSON.stringify(sig);
 }
 const exhibit=e.buildSmallSpecimen(id,'sea',e.SEA_CATALOG[id].color,g=>g,c=>new e.MeshBasicMaterial({color:c}));
 const signature=shapeSignature(exhibit.root);
 assert.equal(signature,shapeSignature(e.createIslandItemModel(id)));
 assert(!seenGeometry.has(signature),id+' differs geometrically, not just recolor');seenGeometry.add(signature);
}
console.log('PASS 16 original marine catches across two waves: real dive traversal, availability, limits, donation, reload, old save migration, observation cards and unique inventory/museum 3D meshes.');
