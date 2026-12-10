import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const modules=['engine','fossils','fossilCatalog','museum','museumLayout','museumSpecimenCards','museumHabitatLayouts','islandItemModel3d'];
const b=await build({stdin:{contents:modules.map(id=>"export * from '"+dir+id+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const originals=['fossil-ammonite','fossil-trilobite','fossil-shark-tooth','fossil-fern-imprint','fossil-vertebra','fossil-belemnite','fossil-crinoid','fossil-coral','fossil-mammoth-molar','fossil-dinosaur-track','fossil-bivalve','fossil-fish-imprint','fossil-ginkgo','fossil-petrified-wood','fossil-egg-fragment','fossil-echinoid','fossil-eurypterid','fossil-dragonfly-wing','fossil-gastropod'];
const additions=e.FOSSIL_WAVE_SEVEN_IDS;
assert.equal(additions.length,6);
assert.deepEqual(e.FOSSIL_IDS.slice(0,25),[...originals,...additions]);
const positions=[[1,2],[3,2],[5,2],[7,2],[4,4],[.95,3.65],[7.05,3.65],[.95,5.15],[2.55,5.15],[5.45,5.15],[7.05,5.15],[1.8,6.22],[6.2,6.22],[1.6,1.1],[4,1.1],[6,1.5],[2.4,3.1],[5.2,3.1],[4,2.7]];
assert.deepEqual(e.MUSEUM_SLOTS,originals.map((id,i)=>({id,x:positions[i][0],z:positions[i][1]})));
assert.deepEqual(e.MUSEUM_FOSSIL_TRAYS.slice(0,2).map(({id,x,z})=>({id,x,z})),[{id:"fossil-ocean-tray",x:3.06,z:6.4},{id:"fossil-imprint-tray",x:4.94,z:6.4}]);
assert.deepEqual(new Set(e.MUSEUM_FOSSIL_TRAYS.slice(0,2).flatMap(t=>t.ids.slice(0,3))),new Set(additions));
const queue=[e.MUSEUM_ENTRY],visited=new Set(),stations=e.MUSEUM_ROOM_STATIONS.fossil;
assert.equal(stations.length,19+e.MUSEUM_FOSSIL_TRAYS.length);
assert.deepEqual(new Set(stations.flatMap(s=>s.ids)),new Set(e.FOSSIL_IDS));
const dirs=[[.15,0],[-.15,0],[0,.15],[0,-.15]];
const pointKey=p=>p.x.toFixed(2)+','+p.z.toFixed(2);
visited.add(pointKey(e.MUSEUM_ENTRY));
for(const p of queue)for(const [dx,dz] of dirs){
 const next=e.museumStep(p,dx,dz,stations),k=pointKey(next);
 if(!visited.has(k)){visited.add(k);queue.push(next);}
}
for(const spot of stations)assert(queue.some(p=>{
 const d=e.museumDistance(p,spot);
 return d<=1.27&&e.museumCanStand(p,stations)&&stations.every(s=>s.id===spot.id||e.museumDistance(p,s)>d+.04);
}),spot.id+' is selectable by walking even with all stations fully occupied');
// The old hall supports a straight north approach even after adding trays.
for(const x of [3.23,3.28,3.31]){
 let p={x,z:5.62};
 assert(e.museumCanStand(p,stations),'old aisle entrance remains open');
 for(let n=0;n<26;n++)p=e.museumStep(p,0,-.09,stations);
 assert(p.z<3.29,'keep the old gastropod corridor open at x='+x);
}
const avail=new Map(),base=e.createIsland({seed:'fossil-wave7',name:'石層島',playerName:'調査員',mode:'play'},0);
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
 const card=e.specimenObservation(id);assert(card.detail.every(s=>s.length>10));assert(card.choices[card.correct].every(s=>s.length>5));
 assert.equal(e.islandItemModelPath(id),'models/gakuro-island/fossils/'+id+'.glb');
 const file=readFileSync('public/'+e.islandItemModelPath(id));bytes+=file.length;
 assert(file.length>2000&&file.length<160000,id+' stays lightweight');
 assert.equal(file.toString('ascii',0,4),'glTF');
 const json=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
 const hash=createHash('sha256'),binStart=28+file.readUInt32LE(12);
 let vertices=0;
 for(const mesh of json.meshes)for(const primitive of mesh.primitives){
  const attr=json.accessors[primitive.attributes.POSITION],view=json.bufferViews[attr.bufferView],offset=binStart+(view.byteOffset??0)+(attr.byteOffset??0);
  assert.equal(attr.componentType,5126);assert.equal(attr.type,'VEC3');vertices+=attr.count;
  assert(attr.min.every(Number.isFinite)&&attr.max.every(Number.isFinite));
  hash.update(file.subarray(offset,offset+attr.count*12));
 }
 assert(vertices>100&&vertices<7000,id+' has real bounded mesh geometry');
 const sig=hash.digest('hex');assert(!signatures.has(sig),id+' not a recolor');signatures.add(sig);
}
console.log('PASS six original new fossils, twenty-five total; all reachable via dig→appraise→donate; old slots and saves preserved; reachable new museum slots; real distinct lightweight geometry ('+bytes+' bytes).');
