import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','fossils','fossilCatalog','museum','islandFossilWave16Cards','islandItemModel3d','museumLayout','museumHabitatLayouts','museumSpecimenCards','islandFossilShelfTiers'];
const b=await build({stdin:{contents:modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const additions=e.FOSSIL_WAVE_SIXTEEN_IDS;
const legacy=e.FOSSIL_IDS.slice(0,37);
assert.equal(additions.length,7);
assert.equal(e.FOSSIL_IDS.length,80);
assert.deepEqual(e.FOSSIL_IDS.slice(73),additions);
assert.deepEqual(e.FOSSIL_IDS.slice(25,31),e.FOSSIL_WAVE_EIGHT_IDS);
assert.equal(new Set(e.FOSSIL_IDS).size,80);
assert.equal(Object.keys(e.FOSSIL_WAVE16_OBSERVATIONS).length,7);
const stands=e.MUSEUM_ROOM_STATIONS.fossil;
const positions=[
 [1,2],[3,2],[5,2],[7,2],[4,4],[.95,3.65],[7.05,3.65],[.95,5.15],[2.55,5.15],[5.45,5.15],[7.05,5.15],
 [1.8,6.22],[6.2,6.22],[1.6,1.1],[4,1.1],[6,1.5],[2.4,3.1],[5.2,3.1],[4,2.7],[3.06,6.4],[4.94,6.4],[4.7,5.6],[7.2,2.85],
];
assert.deepEqual(stands.map(s=>[s.x,s.z]),positions,'none of the original 23 stand coordinates change');
assert.deepEqual(new Set(stands.flatMap(s=>s.ids)),new Set(e.FOSSIL_IDS));
assert.equal(stands.flatMap(s=>s.ids).length,e.FOSSIL_IDS.length,'every specimen appears exactly once');
const first=t=>t.ids.slice(0,3);
assert.deepEqual(first(stands.at(-2)),['fossil-stromatolite','fossil-scale-tree-bark','fossil-coprolite']);
assert.deepEqual(first(stands.at(-1)),['fossil-conodont','fossil-blastoid','fossil-feather-imprint']);
const entranceTrays=stands.filter(t=>t.id==='fossil-ocean-tray'||t.id==='fossil-imprint-tray');
assert(entranceTrays.every(t=>t.ids.length===9&&t.ids.every(id=>!additions.includes(id))));
assert.deepEqual(entranceTrays.flatMap(t=>t.ids.slice(6)),e.FOSSIL_WAVE_ELEVEN_IDS);
assert.deepEqual(stands.at(-2).ids.slice(3,6),e.FOSSIL_WAVE_NINE_IDS.slice(3));
assert.deepEqual(stands.at(-1).ids.slice(3,6),e.FOSSIL_WAVE_NINE_IDS.slice(0,3));
// The new top tiers remain within the original walnut plinths and don't protrude into room walls.
for(const s of stands.slice(-2)){
 assert(s.x-.345>.4&&s.x+.345<7.6);
 assert(s.z-.325>.85&&s.z+.115<6.65);
}

for(let i=0;i<3;i++)assert.deepEqual(e.fossilShelfPose(6,i),e.fossilShelfPose(3,i),'original front-row world pose unchanged');
const {width,depth,top,z,thickness,supportX,supportWidth}=e.FOSSIL_TOP_SHELF;
const loadGlb=async id=>{
 const file=readFileSync('public/models/gakuro-island/fossils/'+id+'.glb');
 return (await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')).scene;
};
const cabinet=await loadGlb('museum-small-plinth'),cabinetBounds=new T.Box3().setFromObject(cabinet,true);
assert(cabinetBounds.min.x<=-.34&&cabinetBounds.max.x>=.34&&cabinetBounds.min.z<=-.32);
assert.deepEqual(stands.filter(t=>e.hasFossilShowcase(t.id)&&t.ids.some(id=>additions.includes(id))).map(t=>t.id),['fossil-fern-imprint','fossil-belemnite','fossil-mammoth-molar']);
assert.deepEqual([...e.MUSEUM_FOSSIL_SHOWCASE['fossil-fish-imprint'],...e.MUSEUM_FOSSIL_SHOWCASE['fossil-dinosaur-track']],e.FOSSIL_WAVE_THIRTEEN_IDS);
assert.equal(stands.filter(s=>s.ids.length===9).length,4,'all four nine-piece trays are unchanged');
assert.deepEqual([...e.MUSEUM_FOSSIL_SHOWCASE['fossil-dragonfly-wing'],...e.MUSEUM_FOSSIL_SHOWCASE['fossil-ginkgo']],e.FOSSIL_WAVE_FOURTEEN_IDS);
assert.deepEqual([...e.MUSEUM_FOSSIL_SHOWCASE['fossil-bivalve'],...e.MUSEUM_FOSSIL_SHOWCASE['fossil-petrified-wood']],e.FOSSIL_WAVE_FIFTEEN_IDS);
const backShelf=stands.find(s=>s.id==='fossil-petrified-wood');
assert(backShelf.z+e.FOSSIL_TOP_SHELF.z-e.FOSSIL_TOP_SHELF.depth*.5>.7,'rear shelf remains in front of the museum wall');
for(const base of Object.keys(e.MUSEUM_FOSSIL_SHOWCASE)){
 const s=stands.find(s=>s.id===base), oldPose=e.fossilShelfPose(1,0),original=await loadGlb(base);
 const displayed=e.fossilShelfPose(s.ids.length,0,true);assert.deepEqual(displayed,oldPose);
 assert.deepEqual(e.fossilStandTiers(s.ids.length,true),[e.FOSSIL_TOP_SHELF]);
 const size=new T.Box3().setFromObject(original).getSize(new T.Vector3());
 original.scale.setScalar(Math.min(1,.57/Math.max(size.x,size.z,.001)));
 original.position.set(displayed.x,displayed.y,displayed.z);
 const actual=new T.Box3().setFromObject(original,true);
 assert(actual.max.y<top-thickness-.05,'original specimen fully clears shelf vertically');
 assert(actual.min.x>-supportX+supportWidth*.5&&actual.max.x<supportX-supportWidth*.5,'shelf posts outside exact original GLB');
 assert.deepEqual(s.ids.slice(1),e.MUSEUM_FOSSIL_SHOWCASE[base]);
}
assert(width/2<.39&&z-depth/2>-.345,'top shelf fits original plinth footprint');
for(let i=0;i<6;i++)assert.deepEqual(e.fossilShelfPose(9,i),e.fossilShelfPose(6,i),'previous six models retain exact physical poses');
const h=.174/2;
assert(top-thickness>e.FOSSIL_HIGH_SHELF.top+.001+.20,'positive vertical gap above middle shelf specimens');
assert(supportX-supportWidth*.5>.219+.20*.5,'side supports never intersect existing middle row specimens');
assert(supportX+supportWidth*.5<width/2,'support feet stay inside deck');
for(let ix=6;ix<9;ix++){
 const p=e.fossilShelfPose(9,ix);
 assert(p.z-h>z-depth/2&&p.z+h<z+depth/2&&Math.abs(p.x)+h<width/2,'specimen stays on shelf');
 assert(p.y>top&&p.y+.174<.64,'model stays low on the third tier');
}

// Every geometry coordinate/tag remains the old collision layout; explicitly
// walk the previous gastropod corridor with each real step validity check.
let walker=e.MUSEUM_ENTRY;
const step=(dx,dz,n)=>{for(let i=0;i<n;i++){
 const before=walker;walker=e.museumStep(walker,dx,dz,stands);
 assert(Math.hypot(walker.x-before.x-dx,walker.z-before.z-dz)<1e-7,'original path open at '+JSON.stringify(before));
}};
step(0,-.05,6);step(-.05,0,14);step(0,-.05,49);step(.05,0,5);
const selected=stands.slice().sort((a,b)=>e.museumDistance(walker,a)-e.museumDistance(walker,b))[0];
assert.equal(selected.id,'fossil-gastropod','original route to gastropod remains nearest with full room');
assert(e.museumDistance(walker,selected)<=1.27);
// Condition names and active range exactly mirror the fossil station look-up in IslandMuseum.
const key=p=>Math.round(p.x*10)+','+Math.round(p.z*10);
const pending=[e.MUSEUM_ENTRY],seen=new Set(pending.map(key)),reachableNewTrays=new Set();
for(let i=0;i<pending.length;i++){
 const here=pending[i],nearest=stands.slice().sort((a,b)=>e.museumDistance(a,here)-e.museumDistance(b,here))[0];
 if(e.museumDistance(nearest,here)<=1.27&&nearest.ids.some(id=>additions.includes(id)))reachableNewTrays.add(nearest.id);
 for(const [x,z] of [[.1,0],[-.1,0],[0,.1],[0,-.1]]){
  const p=e.museumStep(here,x,z,stands),k=key(p);
  if(!seen.has(k)){seen.add(k);pending.push(p);}
 }
}
assert.deepEqual(reachableNewTrays,new Set(['fossil-belemnite','fossil-fern-imprint','fossil-mammoth-molar']));
const base=e.createIsland({seed:'fossil-wave16',name:'石層島',playerName:'調査員',mode:'play'},0);
const world=e.getIslandForState(base),hall=world.entities.find(p=>p.id==='hall'),door=e.islandFacilityDoor(world,'facility-museum');
const hallPos=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>e.canWalk(world,p));
const at=(s,p)=>({...s,position:{x:p.x,z:p.z}});
function hash(text){
 let h=2166136261;
 for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 h=Math.imul(h^(h>>>16),0x85ebca6b);
 return (h^(h>>>13))>>>0;
}
const avail=new Map();let originalRolls=0,newRolls=0,previousLayer=0,previousStratum=0,previousShallow=0,previousPaleLayer=0,previousChalkLayer=0,previousCenozoicLayer=0;
for(let day=0;day<300;day++){
 let state={...base,clockMinutes:day*1440+510,inventory:{...base.inventory,shovel:1}};
 for(const site of e.fossilSites(state)){
  assert(e.canWalk(world,site));const dig=e.digFossil(at(state,site),site.id);assert.equal(dig.code,'dug');
  assert.equal(e.digFossil(dig.state,site.id).code,'already-dug');
  const pre=e.readIslandSave(e.writeIslandSave(at(dig.state,hallPos)));
  const identified=e.identifyFossil(pre);assert.equal(identified.code,'identified');
  assert.equal(identified.fossil,pre.fossilQueue[0]);
  const id=identified.fossil,key=base.seed+':fossil:'+e.getConditions(state).day+':'+site.id;
  if(hash(key+':layer')%7===0){assert.equal(id,e.FOSSIL_WAVE_TEN_IDS[hash(key)%6]);previousLayer++;}
  else if(hash(key+':stratum-eleven')%8===0){assert.equal(id,e.FOSSIL_WAVE_ELEVEN_IDS[hash(key)%6]);previousStratum++;}
  else if(hash(key+':stratum-twelve')%9===0){assert.equal(id,e.FOSSIL_WAVE_TWELVE_IDS[hash(key)%6]);previousShallow++;}
  else if(hash(key+':stratum-thirteen')%9===0){assert.equal(id,e.FOSSIL_WAVE_THIRTEEN_IDS[hash(key)%6]);previousPaleLayer++;}
  else if(hash(key+':stratum-fourteen')%10===0){assert.equal(id,e.FOSSIL_WAVE_FOURTEEN_IDS[hash(key)%6]);previousChalkLayer++;}
  else if(hash(key+':stratum-fifteen')%10===0){assert.equal(id,e.FOSSIL_WAVE_FIFTEEN_IDS[hash(key)%6]);previousCenozoicLayer++;}
  else if(hash(key+':stratum-sixteen')%8===0){assert.equal(id,additions[hash(key)%7]);newRolls++;}
  else{assert.equal(id,legacy[hash(key)%legacy.length]);originalRolls++;}
  if(additions.includes(id)&&!avail.has(id))avail.set(id,{identified,pre});
  state=identified.state;
 }
}
assert(originalRolls>195&&newRolls>25&&newRolls<90&&previousLayer>40&&previousStratum>30&&previousShallow>30&&previousPaleLayer>30&&previousChalkLayer>30&&previousCenozoicLayer>30);
const signatures=new Set();
let bytes=0;
for(const id of additions){
 assert(avail.has(id),id+' physically reachable through normal digging and identification');
 const {identified,pre}=avail.get(id);
 assert.equal(e.identifyFossil({...pre,inventory:{...pre.inventory,[id]:999}}).code,'full');
 assert.equal(identified.state.fossilLog[id],1);assert.equal(identified.state.inventory[id],1);
 const donated=e.donateFossil(at(identified.state,door),id);assert.equal(donated.code,'donated');
 assert.equal(donated.state.inventory[id],0);assert.equal(e.donateFossil(donated.state,id).code,'already-donated');
 const reopened=e.readIslandSave(e.writeIslandSave(donated.state));assert.equal(reopened.fossilDonations[id],true);
 assert.equal(reopened.fossilLog[id],1);
 const legacy=JSON.parse(e.writeIslandSave(donated.state));delete legacy.state.inventory[id];delete legacy.state.fossilLog[id];delete legacy.state.fossilDonations[id];
 const imported=e.readIslandSave(JSON.stringify(legacy));assert.equal(imported.inventory[id],0);assert.equal(imported.fossilLog[id],undefined);assert.equal(imported.fossilDonations[id],undefined);
 const [feature,detail]=e.FOSSIL_WAVE16_OBSERVATIONS[id];assert(feature.every(s=>s.length>5));assert(detail.every(s=>s.length>10));
 const card=e.specimenObservation(id);assert.deepEqual(card.choices[card.correct],feature);assert.deepEqual(card.detail,detail);
 assert.equal(e.islandItemModelPath(id),'models/gakuro-island/fossils/'+id+'.glb');
 const file=readFileSync('public/'+e.islandItemModelPath(id));bytes+=file.length;
 assert(file.length>2000&&file.length<160000,id+' stays lightweight');
 assert.equal(file.toString('ascii',0,4),'glTF');
 const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
 if(id==='fossil-amber-flower')assert(json.materials.some(m=>m.alphaMode==='BLEND')&&json.materials.some(m=>!m.alphaMode),'independent transparent resin and opaque flower');
 const hash=createHash('sha256'),binStart=28+file.readUInt32LE(12);
 let vertices=0;
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const mesh of json.meshes)for(const primitive of mesh.primitives){
  const attr=json.accessors[primitive.attributes.POSITION],view=json.bufferViews[attr.bufferView],offset=binStart+(view.byteOffset??0)+(attr.byteOffset??0);
  assert.equal(attr.componentType,5126);assert.equal(attr.type,'VEC3');vertices+=attr.count;
  assert(attr.min.every(Number.isFinite)&&attr.max.every(Number.isFinite));
  assert(attr.count*12<=view.byteLength,'complete position stream');
  // Traverse each actual vertex to check the shape, not only metadata.
  const meshIndex=json.meshes.indexOf(mesh),node=json.nodes.find(n=>n.mesh===meshIndex);
  for(let v=0;v<attr.count;v++)for(let a=0;a<3;a++){
   const x=file.readFloatLE(offset+v*12+a*4)+(node?.translation?.[a]??node?.matrix?.[12+a]??0);
   assert(Number.isFinite(x),id+' finite real vertex');
   min[a]=Math.min(min[a],x);max[a]=Math.max(max[a],x);
  }
  hash.update(file.subarray(offset,offset+attr.count*12));
 }
 assert(vertices>100&&vertices<7000,id+' has real bounded mesh geometry');
 assert(Math.abs(min[1])<.00001,id+' rests exactly on stand');
 assert(min[0]>=-.47&&max[0]<=.47&&min[2]>=-.47&&max[2]<=.47&&max[1]<=.50,id+' fits the exhibit roots');
 assert(max.every((v,i)=>v-min[i]>.075),id+' is genuinely 3D');
 const station=stands.find(s=>s.ids.includes(id)),index=station.ids.indexOf(id),pose=e.fossilShelfPose(station.ids.length,index,true);
 assert(index>=1&&pose.uniformLimit!==null);
 const scale=pose.uniformLimit/Math.max(...max.map((v,i)=>v-min[i]));
 assert(pose.z+min[2]*scale>z-depth/2&&pose.z+max[2]*scale<z+depth/2);
 assert(pose.x+min[0]*scale>-width/2&&pose.x+max[0]*scale<width/2);
 assert(pose.y+min[1]*scale>top);
 const sig=hash.digest('hex');assert(!signatures.has(sig),id+' not a recolor');signatures.add(sig);
}
assert(bytes<270000,'total exhibit payload stays under 270 kB');
console.log('PASS seven Wave 16 fossils / 80 total, safe reachable original cases, unchanged old poses, '+originalRolls+' preserved old digs and '+previousLayer+' preserved Wave 10 digs and '+previousStratum+' preserved Wave 11 digs and '+previousShallow+' preserved Wave 12 digs and '+previousPaleLayer+' preserved Wave 13 digs and '+previousChalkLayer+' preserved Wave 14 digs and '+previousCenozoicLayer+' preserved Wave 15 digs, '+newRolls+' new digs, ordinary appraise→donate→save, distinct GLBs '+bytes+' bytes.');
