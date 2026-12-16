import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','fossils','fossilCatalog','museum','islandFossilWave8Cards','islandItemModel3d'];
const b=await build({stdin:{contents:modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const additions=e.FOSSIL_WAVE_EIGHT_IDS;
assert.equal(additions.length,6);
assert.equal(e.FOSSIL_IDS.indexOf(additions[0]),25);
assert.deepEqual(e.FOSSIL_IDS.slice(25,31),additions);
assert.equal(new Set(e.FOSSIL_IDS).size,e.FOSSIL_IDS.length);
assert.equal(Object.keys(e.FOSSIL_WAVE8_OBSERVATIONS).length,6);
const avail=new Map(),base=e.createIsland({seed:'fossil-wave8',name:'石層島',playerName:'調査員',mode:'play'},0);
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
 const [feature,detail]=e.FOSSIL_WAVE8_OBSERVATIONS[id];assert(feature.every(s=>s.length>5));assert(detail.every(s=>s.length>10));
 assert.equal(e.islandItemModelPath(id),'models/gakuro-island/fossils/'+id+'.glb');
 const file=readFileSync('public/'+e.islandItemModelPath(id));bytes+=file.length;
 assert(file.length>2000&&file.length<160000,id+' stays lightweight');
 assert.equal(file.toString('ascii',0,4),'glTF');
 const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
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
assert(bytes<270000,'total exhibit payload stays under 270 kB');
console.log('PASS original six Wave 8 fossils preserve their 26–31 catalog positions, normal drill dig→appraise→donate→save, old missing slots supported, genuine bounded distinct meshes, '+bytes+' bytes.');
