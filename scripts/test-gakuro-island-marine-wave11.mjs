import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const dir='./src/mini-games/gakuro-island/';
const mods=['engine','seaCatalog','diving','museum','museumLayout','museumHabitatLayouts','islandSeaWave11Cards','museumHabitatMotion','museumHabitatModels','islandItemModel3d'];
const {outputFiles}=await build({stdin:{contents:"export * from 'three';\n"+mods.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const ids=e.SEA_WAVE11_IDS;
assert.equal(e.SEA_IDS.length,50);assert.equal(ids.length,12);assert.equal(new Set(ids).size,12);
const oldStations=e.MUSEUM_ROOM_STATIONS.sea.filter(s=>!s.ids.some(e.isSeaWave11)),stations=[...oldStations,...e.SEA_WAVE11_STATIONS];
assert.equal(oldStations.length,8);assert.equal(stations.length,12);
assert.deepEqual(stations.flatMap(s=>s.ids).sort(),e.SEA_IDS.slice().sort());
for(const [i,a] of stations.entries())for(const b of stations.slice(i+1)){
 assert(Math.abs(a.x-b.x)>=1.49||Math.abs(a.z-b.z)>=.72,'actual cabinet boxes remain disjoint');
}
const dirs=[[0,-1],[1,0],[0,1],[-1,0]],key=p=>p.x+','+p.z;
const queue=[e.MUSEUM_ENTRY],seen=new Set([key(e.MUSEUM_ENTRY)]);
for(const p of queue)for(const [dx,dz] of dirs){
 const n=e.museumStep(p,dx*.1,dz*.1,stations),signature=n.x.toFixed(2)+','+n.z.toFixed(2);
 if(!seen.has(signature)){seen.add(signature);queue.push(n);}
}
for(const s of stations)assert(queue.some(p=>{
 const d=e.museumDistance(p,s);
 return d<=1.64&&stations.every(b=>b===s||e.museumDistance(p,b)>d+.02);
}),s.id+' is nearest from a reachable point with all exhibits donated');
for(const x of [3,4,5])for(let z=2.86;z<6.01;z+=.05)assert(e.museumCanStand({x,z},stations),'existing central/side aisle');
const start=e.createIsland({mode:'play',seed:'ribbon-river',name:'海の島',playerName:'テスト'},0),world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
const hash=text=>{let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 h=Math.imul(h^(h>>>16),0x85ebca6b);return (h^(h>>>13))>>>0;};
const found=new Map(),provenOld=new Set(),provenNew=new Set();
for(const t of world.tiles){
 if(found.size===ids.length&&provenOld.size>=2000&&provenNew.size>=300)break;
 const state={...start,position:{x:t.x,z:t.z}},dive=e.beginDive(state);
 if(!dive)continue;
 const swimmers=[dive],inWater=new Map([[key(dive.position),dive]]);
 for(const d of swimmers)for(const [dx,dz] of dirs){
  const s=e.moveDive(state,d,dx,dz),k=key(s.position);
  if(!inWater.has(k)){inWater.set(k,s);swimmers.push(s);}
 }
 const mandatedOld=[...inWater.keys()].filter(id=>hash(state.seed+':seabed:'+id)%100<38);
 if(!mandatedOld.length)mandatedOld.push(key(dive.position));
 const full=e.seaSpots(state,dive),old=full.filter(s=>!s.collection),extra=full.filter(s=>s.collection==='wave11');
 assert.deepEqual(old.map(s=>s.id),mandatedOld,'all original bubbles, including fallback, keep their positions and order');
 for(const p of extra){
  assert(!mandatedOld.includes(p.id));assert(inWater.has(p.id));
  assert.equal(e.getTile(world,p.x,p.z).terrain,'sea');
  assert(Math.abs(p.x-t.x)+Math.abs(p.z-t.z)<=5);
 }
 for(let i=0;i<125*4;i++){
  const before={...state,clockMinutes:i*360},conditions=e.getConditions(before),pool=e.seaSpecies(conditions);
  const wave10=pool.filter(e.isSeaWave10),wave9=pool.filter(e.isSeaWave9);
  const legacy=pool.filter(id=>!e.isSeaWave9(id)&&!e.isSeaWave10(id)&&!e.isSeaWave11(id));
  const detail=pool.filter(e.isSeaWave11);assert(detail.includes('islandPacificOyster'));
  for(const p of full){
   const roll=state.seed+':sea:'+p.id+':'+conditions.day+':'+Math.floor(conditions.hour/6);
   const traces=p.collection?provenNew:provenOld;
   if(traces.has(roll))continue;
   traces.add(roll);
   const under=e.submergeDive(before,inWater.get(p.id),1000),caught=e.collectDive(before,under,1580);
   assert.equal(caught.code,'collected');
   const expected=p.collection?detail[hash(roll+':seabed-detail')%detail.length]:
    wave10.length&&hash(roll+':reef-window')%100<11?wave10[hash(roll+':reef-specimen')%wave10.length]:
    wave9.length&&hash(roll+':new-shoal')%100<13?wave9[hash(roll+':new-specimen')%wave9.length]:legacy[hash(roll)%legacy.length];
   assert.equal(caught.catch,expected);
   if(p.collection&&!found.has(caught.catch))found.set(caught.catch,{before,under,caught});
  }
 }
}
assert(provenOld.size>=2000&&provenNew.size>=300);
assert.equal(found.size,12);
const mats=new Map(),paint=c=>mats.get(c)??mats.set(c,new e.MeshBasicMaterial({color:c})).get(c),signatures=new Set();
for(const station of e.SEA_WAVE11_STATIONS){
 const bounds=[];
 for(const [i,id] of station.ids.entries()){
  const {before,under,caught}=found.get(id);
  assert.equal(e.collectDive(before,under,1300).code,'searching');
  assert.equal(e.collectDive(before,under,4800).code,'surfaced');
  assert.equal(e.collectDive(caught.state,under,1580).code,'collected-today');
  assert.equal(caught.state.inventory[id],1);assert.equal(caught.state.seaLog[id],1);
  assert.deepEqual(caught.state.position,before.position);
  const donation=e.donateHabitatSpecimen({...caught.state,position:door},'sea',id);assert.equal(donation.code,'donated');
  const read=e.readIslandSave(e.writeIslandSave(donation.state));
  assert.equal(read.seaDonations[id],true);assert.equal(read.seaLog[id],1);assert.equal(read.inventory[id],0);
  const legacy=JSON.parse(e.writeIslandSave(start));delete legacy.state.inventory[id];
  assert.equal(e.readIslandSave(JSON.stringify(legacy)).inventory[id],0);
  assert(e.SEA_WAVE11_OBSERVATIONS[id].every(t=>t.length===3&&t.every(s=>s.length>5)));
  const model=e.buildSmallSpecimen(id,'sea',e.SEA_CATALOG[id].color,g=>g,paint).root;
  const geometry=root=>{
   let vertexes=0;const geom=[];root.updateMatrixWorld(true);
   root.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const a=mesh.geometry.getAttribute('position').array;assert(a.every(Number.isFinite));vertexes+=a.length/3;
   geom.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),mesh.matrixWorld.toArray()]);
   });
   assert(vertexes>=300&&vertexes<=9000,id+' bounded real model '+vertexes);
   return JSON.stringify(geom);
  };
  const signature=geometry(model);
  assert.equal(signature,geometry(e.createIslandItemModel(id)),id+' matches the guide preview');
  assert(!signatures.has(signature));signatures.add(signature);
  const box=new e.Box3().setFromObject(model,true);assert(box.getSize(new e.Vector3()).toArray().every(v=>v>.035));
  const anchor=e.habitatAnchor('sea','still',station.ids.length,i,id);
  model.position.set(anchor.x,e.AQUARIUM_SAND_Y-box.min.y,anchor.z);
  const b=new e.Box3().setFromObject(model,true);bounds.push(b);
  assert(b.min.x>=-.621&&b.max.x<=.621&&b.min.z>=-.265&&b.max.z<=.265&&b.min.y>=.344&&b.max.y<=.834,id+' fitted and fully submerged');
 }
 for(let i=0;i<bounds.length-1;i++)assert(bounds[i].max.x+.005<bounds[i+1].min.x,'no neighboring mesh overlap in '+station.id);
}
console.log('PASS sea target 50/50: 12 normal underwater catches/donations/saves, '+provenOld.size+' old rolls unchanged, '+provenNew.size+' independent new rolls, original meshes and all 12 tank approaches.');
