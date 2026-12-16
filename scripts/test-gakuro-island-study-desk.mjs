import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const data=process.env.STUDY_DESK_TEST_GLB
 ?Buffer.from(process.env.STUDY_DESK_TEST_GLB,'base64')
 :await readFile('public/models/gakuro-island/housing/island-home-study-desk.glb');
assert.equal(data.length,38032);
assert.equal(createHash('sha256').update(data).digest('hex'),'b99557a304344819026711ea304fcbde59943a634304d8e5ee2a4acbe4ac38f0');
const code=[
 'export * from "./src/mini-games/gakuro-island/engine";',
 'export * from "./src/mini-games/gakuro-island/home";',
 'export * from "./src/mini-games/gakuro-island/islandHomeStudyDesk";',
 'export * as T from "three";',
 'export {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";',
].join('\n');
const compiled=await build({stdin:{contents:code,resolveDir:process.cwd(),sourcefile:'study-desk-test.ts'},
 bundle:true,platform:'node',format:'esm',write:false,define:{'import.meta.env':'{}'}});
const e=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));

const start=e.createIsland({seed:'ribbon-river',name:'テスト',playerName:'テスト',mode:'real'});
const legacy=JSON.parse(e.writeIslandSave(start));
legacy.state.homeFurnishings=[{item:'bench',x:2,z:3,rotation:0},{item:'lantern',x:5,z:2,rotation:1}];
delete legacy.state.inventory.studyDesk;
const state=e.readIslandSave(JSON.stringify(legacy));
assert(state);
assert.equal(state.inventory.studyDesk,0);
assert.deepEqual(state.homeFurnishings,legacy.state.homeFurnishings);
const world=e.getIsland(state.seed),hall=world.entities.find(o=>o.id==='hall'),shop=world.entities.find(o=>o.id==='shop');
state.inventory.wood=3;state.inventory.stone=1;state.position={x:hall.x,z:hall.z};
const made=e.craftItem(state,'studyDesk');
assert.equal(made.code,'crafted');assert.equal(made.state.inventory.studyDesk,1);
assert.equal(made.state.inventory.wood,0);assert.equal(made.state.inventory.stone,0);
assert.equal(made.state.coins,state.coins);assert.equal(state.inventory.wood,3);
const market={...made.state,position:{x:shop.x,z:shop.z}};
assert.equal(e.sellItem(market,'studyDesk').state,market);
const outside={...made.state,position:e.homeEntrance(made.state)},session=e.enterHome(outside);
assert(session);
const blocked=e.placeHomeFurniture(outside,session,'studyDesk',3,5);
assert.equal(blocked.code,'blocked-door');assert.equal(blocked.state,outside);
const placed=e.placeHomeFurniture(outside,session,'studyDesk',1,2);
assert.equal(placed.code,'placed');assert.equal(placed.state.inventory.studyDesk,0);
assert.equal(placed.state.energy,state.energy); // the existing UI applies commitPaid
assert.deepEqual(e.homeFurnitureCells(placed.furniture),[{x:1,z:2}]);
const rotated=e.rotateHomeFurniture(placed.state,session,1,2);
assert.equal(rotated.code,'rotated');assert.equal(rotated.furniture.rotation,1);
assert.deepEqual(e.homeFurnitureCells(rotated.furniture),[{x:1,z:2}]);
const restored=e.readIslandSave(e.writeIslandSave(rotated.state));
assert.equal(restored.inventory.studyDesk,0);
assert.deepEqual(restored.homeFurnishings,[...legacy.state.homeFurnishings,rotated.furniture]);
const removed=e.removeHomeFurniture(restored,session,1,2);
assert.equal(removed.code,'removed');assert.equal(removed.state.inventory.studyDesk,1);
assert.deepEqual(removed.state.homeFurnishings,legacy.state.homeFurnishings);

globalThis.ProgressEvent ??= class {constructor(type,meta={}){this.type=type;Object.assign(this,meta);}};
const gltf=await new e.GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
assert(e.isStudyDeskModel(gltf.scene));
const disposed=new Set();
gltf.scene.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>disposed.add(o.geometry));});
let requests=0, ready=0,resolve;
const loader=e.createHomeStudyDeskAsset(()=>ready++,()=>{requests++;return new Promise(r=>{resolve=r;});});
assert.equal(loader.clone(),undefined);
loader.request();loader.request();assert.equal(requests,1);
resolve(gltf);await Promise.resolve();
assert.equal(ready,1);
const a=loader.clone(),b=loader.clone();
assert(a&&b&&a!==b);
assert.equal(a.getObjectByName('desk_honey').geometry,b.getObjectByName('desk_honey').geometry);
loader.dispose();assert.equal(disposed.size,4);assert.equal(loader.clone(),undefined);
const gone=await new e.GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
let late=false;
gone.scene.getObjectByName('desk_honey').geometry.addEventListener('dispose',()=>late=true);
const pending=e.createHomeStudyDeskAsset(()=>assert.fail('late asset must never attach'),()=>Promise.resolve(gone));
pending.request();pending.dispose();await Promise.resolve();assert(late);
const missing=e.createHomeStudyDeskAsset(()=>assert.fail('failed asset must not attach'),()=>Promise.reject(Error('404')));
missing.request();await Promise.resolve();assert.equal(missing.clone(),undefined);missing.dispose();
console.log('PASS study desk: v1 legacy migration, craft, energy/coins contract, one-tile placement, doorway, rotate/return, existing furniture, actual GLB, cache, failed and delayed load');
