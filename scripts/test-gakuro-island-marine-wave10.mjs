import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const dir='./src/mini-games/gakuro-island/';
const modules=['engine','seaCatalog','diving','museum','museumLayout','museumSpecimenCards','museumHabitatLayouts','museumHabitatMotion','museumHabitatModels','islandItemModel3d'];
const result=await build({stdin:{contents:"export * from 'three';\n"+modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const ids=e.SEA_WAVE10_IDS, stations=e.MUSEUM_ROOM_STATIONS.sea;
assert.equal(e.SEA_IDS.filter(id=>!e.isSeaWave11(id)).length,38);assert.equal(ids.length,8);assert.equal(new Set(ids).size,8);
assert.deepEqual(stations.flatMap(s=>s.ids).sort(),e.SEA_IDS.slice().sort());
assert.deepEqual(stations.slice(0,6).map(({id,x,z,span})=>[id,x,z,span]),[
 ['shore',2.05,2.2,.91],['sea-floor',5.95,2.2,.91],['tidal-margins',1.55,4.18,.91],['rocky-reef',6.45,4.18,.91],['inshore-shells',1,5.89,.68],['seabed-forms',7,5.89,.68]]);
assert(stations.slice(0,4).every(s=>s.ids.length===6&&!s.ids.some(e.isSeaWave9)));
assert(stations.slice(4,6).every(s=>s.ids.length===3&&s.ids.every(e.isSeaWave9)));
assert(stations.slice(6,8).every(s=>s.ids.length===4&&s.ids.every(e.isSeaWave10)));
for(const [i,a] of stations.entries())for(const b of stations.slice(i+1)){
 assert(Math.abs(a.x-b.x)>=1.49||Math.abs(a.z-b.z)>=.72,'actual cabinet boxes remain disjoint');
}
const directions=[[1,0],[-1,0],[0,1],[0,-1]], xy=p=>[p.x,p.z], key=p=>xy(p).join(',');
const queue=[e.MUSEUM_ENTRY],seen=new Set([key(e.MUSEUM_ENTRY)]);
for(const p of queue)for(const [dx,dz] of directions){
 const n=e.museumStep(p,dx,dz,stations),id=xy(n).map(v=>v.toFixed(3)).join(',');
 if(!seen.has(id)){seen.add(id);queue.push(n);}
}
for(const station of stations)assert(queue.some(p=>{
 const distance=e.museumDistance(p,station);
 return distance<=1.64&&stations.every(other=>other===station||e.museumDistance(p,other)>distance+.02);
}),'Player can make '+station.id+' the nearest inspectable exhibit with all tanks donated');
for(const [side,back] of [[-1,'shore'],[1,'sea-floor']]){
 let p=e.museumStep(e.MUSEUM_ENTRY,side,0,stations);
 assert(Math.abs(p.x-4-side)<1e-8&&Math.abs(p.z-6)<1e-8);
 for(let i=0;i<3;i++)p=e.museumStep(p,0,-1,stations);
 assert(e.museumDistance(p,stations.find(x=>x.id===back))<=1.64,'prior x3/x5 aisle preserved');
}

const expected={
 islandCowrie:warm=>warm,islandPeanutWorm:(warm,day)=>!warm&&!day,islandSlipperLobster:(warm,day)=>warm&&!day,
 islandSeaFirefly:(_,day)=>!day,islandWakame:(warm,day)=>!warm&&day,islandEelgrass:(_,day)=>day,
 islandNautilus:(warm,day)=>warm&&!day,islandBrittleStar:warm=>!warm,
};
for(const season of ['spring','summer','autumn','winter'])for(const hour of [0,5,6,12,17,18,23]){
 const pool=e.seaSpecies({season,hour,day:1,minute:0,weather:'clear'});
 for(const [id,rule] of Object.entries(expected))assert.equal(pool.includes(id),rule(season==='spring'||season==='summer',hour>=6&&hour<18),id);
}
const start=e.createIsland({mode:'real',seed:'ribbon-river',name:'海の島',playerName:'テスト'},0);
const world=e.getIslandForState(start),door=e.islandFacilityDoor(world,'facility-museum');
const hash=text=>{let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 h=Math.imul(h^(h>>>16),0x85ebca6b);return (h^(h>>>13))>>>0;};
const found=new Map(), rollSeen=new Set();let oldSpots=0,newSpots=0;
for(const t of world.tiles){
 if(found.size===ids.length&&rollSeen.size>=1000)break;
 const state={...start,position:{x:t.x,z:t.z}},dive=e.beginDive(state);
 if(!dive)continue;
 const swimmers=[dive],sKeys=new Set([key(dive.position)]);
 for(const session of swimmers)for(const [dx,dz] of directions){
  const q=e.moveDive(state,session,dx,dz),k=key(q.position);
  if(!sKeys.has(k)){sKeys.add(k);swimmers.push(q);}
 }
 for(let i=0;i<125*4;i++){
  const before={...state,clockMinutes:i*360},conditions=e.getConditions(before);
  const pool=e.seaSpecies(conditions),legacy=pool.filter(id=>!e.isSeaWave9(id)&&!e.isSeaWave10(id)&&!e.isSeaWave11(id));
  const wave9=pool.filter(e.isSeaWave9),additions=pool.filter(e.isSeaWave10);
  for(const spot of e.seaSpots(before,dive).filter(spot=>!spot.collection)){
   const roll=state.seed+':sea:'+key(spot)+':'+conditions.day+':'+Math.floor(conditions.hour/6);
   if(rollSeen.has(roll))continue;
   rollSeen.add(roll);
   const swimming=swimmers.find(s=>key(s.position)===key(spot));assert(swimming);
   const under=e.submergeDive(before,swimming,1000), caught=e.collectDive(before,under,1580);
   assert.equal(caught.code,'collected');
   if(additions.length&&hash(roll+':reef-window')%100<11){
    newSpots++;assert.equal(caught.catch,additions[hash(roll+':reef-specimen')%additions.length]);
    if(!found.has(caught.catch))found.set(caught.catch,{before,under,caught});
   }else{
    oldSpots++;
    const expected=wave9.length&&hash(roll+':new-shoal')%100<13?wave9[hash(roll+':new-specimen')%wave9.length]:legacy[hash(roll)%legacy.length];
    assert.equal(caught.catch,expected,'original deterministic choice preserved');
   }
  }
  if(found.size===ids.length&&rollSeen.size>=1000)break;
 }
}
assert(rollSeen.size>=1000);assert(newSpots/rollSeen.size>.075&&newSpots/rollSeen.size<.145);
const materials=new Map(),paint=c=>materials.get(c)??materials.set(c,new e.MeshBasicMaterial({color:c})).get(c);
const seenGeometry=new Set(), meshBounds=new Map();
function geometry(root){
 root.updateMatrixWorld(true);const sig=[];
 root.traverse(mesh=>{if(!mesh.isMesh)return;
  const a=mesh.geometry.getAttribute('position').array;
  assert(a.every(Number.isFinite));
  sig.push([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),mesh.matrixWorld.toArray()]);
 });
 return JSON.stringify(sig);
}
for(const id of ids){
 const f=found.get(id);assert(f,id+' reachable through real swimming');
 const {before,under,caught}=f;
 assert.equal(e.collectDive(before,under,1300).code,'searching');
 assert.equal(e.collectDive(caught.state,under,1580).code,'collected-today');
 assert.equal(caught.state.seaLog[id],1);assert.equal(caught.state.inventory[id],1);
 assert.deepEqual(caught.state.position,before.position);
 assert.equal(e.donateHabitatSpecimen({...caught.state,position:door},'sea',id).code,'donated');
 const legacy=JSON.parse(e.writeIslandSave(start));
 for(const j of ids){delete legacy.state.inventory[j];delete legacy.state.seaLog[j];delete legacy.state.seaDonations[j];}
 const reread=e.readIslandSave(JSON.stringify(legacy));assert.equal(reread.inventory[id],0);assert.equal(reread.seaDonations[id],undefined);assert.equal(reread.seaLog[id],undefined);
 const saved=e.readIslandSave(e.writeIslandSave(e.donateHabitatSpecimen({...caught.state,position:door},'sea',id).state));
 assert.equal(saved.seaDonations[id],true);assert.equal(saved.seaLog[id],1);assert.equal(saved.inventory[id],0);
 assert.equal(e.donateHabitatSpecimen(saved,'sea',id).code,'already-donated');
 const card=e.specimenObservation(id);assert(card.detail.every(s=>s.length>10));assert(card.choices[card.correct].every(s=>s.length>5));
 for(const label of e.SEA_CATALOG[id].names)assert(label.length>=3);
 const specimen=e.buildSmallSpecimen(id,'sea',e.SEA_CATALOG[id].color,g=>g,paint).root;
 const signature=geometry(specimen);
 assert.equal(signature,geometry(e.createIslandItemModel(id)),'inventory and museum share actual geometry');
 assert(!seenGeometry.has(signature),id+' uses original geometry');seenGeometry.add(signature);
 const station=stations.find(s=>s.ids.includes(id)),i=station.ids.indexOf(id);
 const anchor=e.habitatAnchor('sea','still',station.ids.length,i,id);
 const bound=new e.Box3().setFromObject(specimen,true);
 specimen.position.set(anchor.x,e.AQUARIUM_SAND_Y-bound.min.y,anchor.z);
 const b=new e.Box3().setFromObject(specimen,true);meshBounds.set(id,b);
 assert(b.min.x>=-.621&&b.max.x<=.621&&b.min.z>=-.265&&b.max.z<=.265&&b.min.y>=.344&&b.max.y<=.834,id+' fits actual aquarium');
}
for(const station of stations.slice(6,8)){
 const bounds=station.ids.map(id=>meshBounds.get(id));
 for(let i=0;i<bounds.length-1;i++)assert(bounds[i].max.x+.005<bounds[i+1].min.x,'neighbors do not intersect in '+station.id);
}
console.log('PASS marine wave 10, eight new / 38 total: '+oldSpots+' unchanged legacy rolls, '+newSpots+' independent new rolls, eight normal captures/flags/save migrations, all eight physical aquarium sections and original model meshes.');
