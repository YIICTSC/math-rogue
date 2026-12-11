import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const {outputFiles:[module]}=await build({stdin:{contents:[
 'islandOutdoorThemeCatalog','islandOutdoorThemeWaveTenB','islandOutdoorScene3d','islandOutdoorTopology','islandOutdoorHistory','islandOutdoorVisual','islandOutdoorEdit','engine'
].map(n=>`export * from './src/mini-games/gakuro-island/${n}';`).join('\n')+"\nexport * from 'three';",resolveDir:process.cwd()},
 define:{'import.meta.env':'{}'},bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(module.text).toString('base64'));
const ids=Object.keys(m.OUTDOOR_THEME_WAVE_TEN_B),digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
assert.equal(ids.length,20);
const catalog=Object.entries(m.OUTDOOR_THEME_FIXTURES),costs=Object.entries(m.OUTDOOR_FIXTURE_COSTS);
assert.equal(digest(catalog.slice(0,100)),'4056582d55bcb75d6d652f01469915ef0f9d7f31d3764b781636860cb8b22be9','all old 100 themes retain original order, material prices, color, authored geometry and localization');
assert.equal(digest([...costs.slice(0,100),...costs.slice(-5)]),'3b4c63e9690e49d3dfa8808c86c11e8272e4a00ad77193c0f860a3993af198a2','all old 105 terrain/prop IDs and materials retain exact order and values');
assert.deepEqual(m.OUTDOOR_THEME_IDS.filter(id=>ids.includes(id)),ids);
const shape=row=>JSON.stringify(row.boxes.map(v=>v.slice(0,6)).sort());
const signatures=new Set(catalog.filter(([id])=>!ids.includes(id)).map(([,v])=>shape(v)));
const categories=new Map();
for(let lang=0;lang<3;lang++)assert.equal(new Set(ids.map(id=>m.OUTDOOR_THEME_WAVE_TEN_B[id].name[lang])).size,20);
for(const id of ids){
 const v=m.OUTDOOR_THEME_WAVE_TEN_B[id],category=v.name[0].split(' · ')[0];
 categories.set(category,(categories.get(category)??0)+1);
 assert.equal(m.OUTDOOR_THEME_FIXTURES[id],v);
 assert(m.isOutdoorThemeFixture(id)&&m.isIslandOutdoorFixtureId(id));
 assert.deepEqual(m.OUTDOOR_FIXTURE_COSTS[id],v.cost);
 assert(v.cost.wood>0&&v.cost.stone>0);
 assert(!signatures.has(shape(v)),id+' unique three-dimensional silhouette');signatures.add(shape(v));
 assert(v.boxes.length>=9&&v.boxes.length<=50);
 for(const [x,y,z,w,h,d,ink] of v.boxes){
  assert([x,y,z,w,h,d].every(Number.isFinite));
  assert(Math.abs(x)+w/2<=.5&&Math.abs(z)+d/2<=.5,id+' one tile');
  assert(y>=h/2-.001&&y+h/2<1.24&&w>0&&h>0&&d>0&&/^#[a-f0-9]{6}$/.test(ink),id);
 }
 const fixture={x:1,z:1,fixture:id,rotation:1};
 let paints=0;const paintInk=new Set();
 m.drawOutdoorFixture2d({save(){},translate(){},rotate(){},scale(){},restore(){},set fillStyle(c){paintInk.add(c);},fillRect(){paints++;}},fixture,0,0,20,false);
 assert.equal(paints,v.boxes.length,'same authored silhouettes in 2D');
 assert(paintInk.size>=4);
}
assert.deepEqual([...categories],[['広場',4],['遊園地',4],['学校',4],['駅',4],['観光',4]]);

const made=m.createIsland({seed:'bridge-save-6',name:'広場の島',playerName:'旅人',mode:'play'},0);
const world=m.getIslandForState(made),key=p=>p.x+','+p.z,rowAt=(s,p)=>s.outdoorFixtures?.find(q=>key(p)===key(q));
const funded={...made,energy:52,inventory:{...made.inventory,wood:120,stone:120}};
const outdoor=m.islandOutdoorContext(funded);
for(const facility of ['facility-museum','facility-library','facility-post']){
 const door=m.islandFacilityDoor(world,facility);
 assert(door&&outdoor.protectedKeys.has(key(door)),facility+' real entrance remains reserved');
 assert.equal(m.islandOutdoorSiteIssue(outdoor,door,[],{x:door.x,z:door.z+1}),'invalid-tile');
}
function place(s,id){
 for(const p of world.tiles)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  if(p.terrain!=='grass'||rowAt(s,p))continue;
  const at={...s,position:{x:p.x+dx,z:p.z+dz}};
  if(!m.canStepIslandSurface(at,at.position,p))continue;
  const action={kind:'place',fixture:id,point:{x:p.x,z:p.z}},placed=m.applyIslandOutdoorEdit(at,action);
  if(placed.code==='placed')return {at,action,placed};
 }
 throw Error('No permitted tile for '+id);
}
const old=place(funded,'low-fence'),savedOld=m.readIslandSave(m.writeIslandSave(old.placed.state));
assert(savedOld);
for(const batch of [ids.slice(0,10),ids.slice(10)]){
 let island=savedOld;
 for(const id of batch){
  const {at,action,placed}=place(island,id),cost=m.OUTDOOR_FIXTURE_COSTS[id],point=action.point;
  assert.deepEqual(placed.state.inventory,{...at.inventory,wood:at.inventory.wood-cost.wood,stone:at.inventory.stone-cost.stone});
  assert.equal(placed.state.energy,at.energy-m.ISLAND_OUTDOOR_EDIT_ENERGY);
  assert(m.canStepIslandSurface(at,at.position,point));
  assert(!m.canStepIslandSurface(placed.state,at.position,point));
  assert(m.wouldPreserveIslandOutdoorFixtures(placed.state));
  const history=m.createIslandOutdoorHistory(),receipt=m.editIslandOutdoor(at,history,action);
  assert.equal(receipt.code,'placed');
  assert.deepEqual(receipt.history.past[0].paid,{...cost,energy:m.ISLAND_OUTDOOR_EDIT_ENERGY});
  const undo=m.undoIslandOutdoor(receipt.state,receipt.history);
  assert.equal(undo.code,'undone');
  assert.deepEqual(undo.state.inventory,at.inventory);
  const redo=m.redoIslandOutdoor(undo.state,undo.history);
  assert.equal(redo.code,'redone');
  assert.deepEqual(redo.state.inventory,placed.state.inventory);
  const poor={...at,inventory:{...at.inventory,wood:0,stone:0}},denied=m.applyIslandOutdoorEdit(poor,action);
  assert.equal(denied.code,'need-material');assert.equal(denied.state,poor);
  const rotated=m.applyIslandOutdoorEdit(placed.state,{kind:'rotate',point});
  assert.equal(rotated.code,'rotated');assert.equal(rotated.state.inventory,placed.state.inventory);
  island=m.readIslandSave(m.writeIslandSave(rotated.state));assert(island);
  assert.deepEqual(rowAt(island,point),{...point,fixture:id,rotation:1});
  assert.deepEqual(rowAt(island,old.action.point),rowAt(savedOld,old.action.point),'legacy prop survived reload');
 }
 assert.equal(island.outdoorFixtures.length,1+batch.length);
}

const rendered=new Set();
for(const low of [false,true]){
 const scene=new m.Scene(),host={dataset:{}},grid={width:3,height:3,tiles:repeatGrid()};
 const view=m.createOutdoorFixturesView(scene,host,grid,low);
 for(const id of ids)for(const rotation of [0,1,2,3]){
  const fixture={x:1,z:1,fixture:id,rotation},v=m.OUTDOOR_THEME_FIXTURES[id];
  view.update([fixture]);
  const mesh=scene.children.find(o=>o.isInstancedMesh&&o.material.vertexColors);
  assert(mesh&&mesh.count===1,id);
  const position=mesh.geometry.getAttribute('position');
  assert.equal(position.count,v.boxes.length*36);
  if(rotation===0&&low)rendered.add(digest([...position.array]));
  const pose=new m.Matrix4();mesh.getMatrixAt(0,pose);mesh.geometry.computeBoundingBox();
  const bounds=mesh.geometry.boundingBox.clone().applyMatrix4(pose);
  assert(bounds.min.x>=.5&&bounds.max.x<=1.5&&bounds.min.z>=.5&&bounds.max.z<=1.5&&bounds.max.y<1.3,id+' stays in one world tile at every orientation');
  assert.equal(host.dataset.islandOutdoorThemed,id);
  assert.equal(host.dataset.islandOutdoorDraws,low?'1':'2');
 }
 view.dispose();
 assert.equal(scene.children.length,0);
}
function repeatGrid(){return Array.from({length:9},()=>({terrain:'grass'}));}
assert.equal(rendered.size,20);
assert.equal(m.MAX_ISLAND_OUTDOOR_FIXTURES,12);
console.log('PASS 20 Wave Ten B outdoor fixtures; exact existing 100 shapes and 105 legacy prices; real 4-angle lightweight/normal production meshes, route and entrance protection, placement/cost/undo/redo/rotation and save/reload.');
