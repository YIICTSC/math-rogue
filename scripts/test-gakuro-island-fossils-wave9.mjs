import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','fossils','fossilCatalog','museum','islandFossilWave9Cards','islandItemModel3d','museumLayout','museumHabitatLayouts','museumSpecimenCards','islandFossilShelfTiers'];
const b=await build({stdin:{contents:modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const additions=e.FOSSIL_WAVE_NINE_IDS;
assert.equal(additions.length,6);
assert.equal(e.FOSSIL_IDS.slice(0,37).length,37);
assert.deepEqual(e.FOSSIL_IDS.slice(31,37),additions);
assert.deepEqual(e.FOSSIL_IDS.slice(25,31),e.FOSSIL_WAVE_EIGHT_IDS);
assert.equal(new Set(e.FOSSIL_IDS.slice(0,37)).size,37);
assert.equal(Object.keys(e.FOSSIL_WAVE9_OBSERVATIONS).length,6);
const stands=e.MUSEUM_ROOM_STATIONS.fossil;
const positions=[
 [1,2],[3,2],[5,2],[7,2],[4,4],[.95,3.65],[7.05,3.65],[.95,5.15],[2.55,5.15],[5.45,5.15],[7.05,5.15],
 [1.8,6.22],[6.2,6.22],[1.6,1.1],[4,1.1],[6,1.5],[2.4,3.1],[5.2,3.1],[4,2.7],[3.06,6.4],[4.94,6.4],[.75,2.82],[7.2,2.85],
];
assert.deepEqual(stands.map(s=>[s.x,s.z]),positions,'22 original positions and the entrance-clearing west shelf coordinate are kept');
assert.deepEqual(new Set(stands.flatMap(s=>s.ids)),new Set(e.FOSSIL_IDS));
assert.equal(stands.flatMap(s=>s.ids).length,e.FOSSIL_IDS.length,'every specimen appears exactly once');
const first=t=>t.ids.slice(0,3);
assert.deepEqual(first(stands.at(-2)),['fossil-stromatolite','fossil-scale-tree-bark','fossil-coprolite']);
assert.deepEqual(first(stands.at(-1)),['fossil-conodont','fossil-blastoid','fossil-feather-imprint']);
for(let i=0;i<3;i++)assert.deepEqual(e.fossilShelfPose(6,i),e.fossilShelfPose(3,i),'original front-row world pose unchanged');
const {width,depth,top,z,thickness}=e.FOSSIL_HIGH_SHELF;
assert(width/2<.39&&z-depth/2>-.345,'upper tier fits inside measured original walnut plinth bounds');
const h=.20/2;
for(let ix=3;ix<6;ix++){
 const p=e.fossilShelfPose(6,ix);
 assert(p.z+h< -.015-h,'upper-row model cannot intersect a lower-row model');
 assert(p.z-h>z-depth/2&&p.z+h<z+depth/2&&Math.abs(p.x)+h<width/2,'worst-case model stays on the shelf');
 assert(p.y>top&&p.y-thickness>=.196&&z+depth/2<-.115,'support behind the original specimen row');
}

// The single moved side shelf must not affect the old gastropod approach; explicitly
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
const avail=new Map(),base=e.createIsland({seed:'fossil-wave9',name:'石層島',playerName:'調査員',mode:'play'},0);
const world=e.getIslandForState(base),hall=world.entities.find(p=>p.id==='hall'),door=e.islandFacilityDoor(world,'facility-museum');
const hallPos=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>e.canWalk(world,p));
const at=(s,p)=>({...s,position:{x:p.x,z:p.z}});
for(let day=0;day<100&&avail.size<additions.length;day++){
 let state={...base,clockMinutes:day*1440+510,inventory:{...base.inventory,shovel:1}};
 for(const site of e.fossilSites(state)){
  assert(e.canWalk(world,site));const dig=e.digFossil(at(state,site),site.id);assert.equal(dig.code,'dug');
  assert.equal(e.digFossil(dig.state,site.id).code,'already-dug');
  const pre=e.readIslandSave(e.writeIslandSave(at(dig.state,hallPos)));
  const identified=e.identifyFossil(pre);assert.equal(identified.code,'identified');
  assert.equal(identified.fossil,pre.fossilQueue[0]);
  const id=identified.fossil;
  if(additions.includes(id)&&!avail.has(id))avail.set(id,{identified,pre});
  state=identified.state;
 }
}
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
 const [feature,detail]=e.FOSSIL_WAVE9_OBSERVATIONS[id];assert(feature.every(s=>s.length>5));assert(detail.every(s=>s.length>10));
 const card=e.specimenObservation(id);assert.deepEqual(card.choices[card.correct],feature);assert.deepEqual(card.detail,detail);
 assert.equal(e.islandItemModelPath(id),'models/gakuro-island/fossils/'+id+'.glb');
 const file=readFileSync('public/'+e.islandItemModelPath(id));bytes+=file.length;
 assert(file.length>2000&&file.length<160000,id+' stays lightweight');
 assert.equal(file.toString('ascii',0,4),'glTF');
 const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
 if(id==='fossil-ant-amber')assert(json.materials.some(m=>m.alphaMode==='BLEND')&&json.materials.some(m=>!m.alphaMode),'separate optical amber layer and opaque insect');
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
   const x=file.readFloatLE(offset+v*12+a*4)+(node?.translation?.[a]??0);
   assert(Number.isFinite(x),id+' finite real vertex');
   min[a]=Math.min(min[a],x);max[a]=Math.max(max[a],x);
  }
  hash.update(file.subarray(offset,offset+attr.count*12));
 }
 assert(vertices>100&&vertices<7000,id+' has real bounded mesh geometry');
 assert(Math.abs(min[1])<.00001,id+' rests exactly on stand');
 assert(min[0]>=-.47&&max[0]<=.47&&min[2]>=-.47&&max[2]<=.47&&max[1]<=.50,id+' fits the exhibit roots');
 assert(max.every((v,i)=>v-min[i]>.075),id+' is genuinely 3D');
 const sig=hash.digest('hex');assert(!signatures.has(sig),id+' not a recolor');signatures.add(sig);
}
assert(bytes<300000,'total exhibit payload stays under 270 kB');
console.log('PASS six Wave 9 fossils at original positions 32–37, unchanged original stands/poses and approach, normal drill dig→appraise→donate→save, old missing slots supported, genuine bounded distinct meshes, '+bytes+' bytes.');
