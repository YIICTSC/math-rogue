import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[module]}=await build({stdin:{contents:[
 'islandOutdoorThemeCatalog','islandOutdoorTopology','islandOutdoorVisual','islandOutdoorEdit','engine'
].map(name=>`export * from './src/mini-games/gakuro-island/${name}';`).join('\n'),resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(module.text).toString('base64'));
assert.equal(m.OUTDOOR_THEME_IDS.length,26);
assert.equal(Object.keys(m.OUTDOOR_FIXTURE_COSTS).length,31);
const silhouettes=new Set();
for(const id of m.OUTDOOR_THEME_IDS){
 const row=m.OUTDOOR_THEME_FIXTURES[id];assert(m.isIslandOutdoorFixtureId(id));
 assert(row.name.every(v=>v.length>0)&&row.boxes.length>=6);
 assert(row.cost.wood>=0&&row.cost.stone>=0);
 const key=row.boxes.map(box=>box.slice(0,6).join(',')).sort().join(';');
 silhouettes.add(key);
 for(const [x,y,z,w,h,d,color] of row.boxes){
  assert(Math.abs(x)+w/2<=.5&&Math.abs(z)+d/2<=.5,id+' one tile');
  assert(y>=h/2-.001&&y+h/2<1.3&&w>0&&h>0&&d>0&&/^#[a-f0-9]{6}$/.test(color));
 }
 const fixture={x:1,z:1,fixture:id,rotation:1};
 const world={width:3,height:3,tiles:Array.from({length:9},()=>({terrain:'grass'}))};
 assert.equal(m.outdoorVisualFixtures(world,[fixture])[0],fixture);
 let paints=0;
 m.drawOutdoorFixture2d({save(){},translate(){},rotate(){},scale(){},restore(){},fillRect(){paints++;}},fixture,0,0,20,false);
 assert.equal(paints,row.boxes.length,id+' fallback has its own authored layers');
}
assert.equal(silhouettes.size,26,'Not color swaps');
console.log('PASS twenty-six unique outdoor meshes and 2D layer sets, every part bounded to its existing collision tile');
const newest=['shore-sail-sculpture','fairground-teacup-statue','schoolyard-chalkboard','field-straw-scarecrow','garden-arch-stone-lantern','ridge-weather-monitor'];
const key=p=>p.x+','+p.z;
const rowAt=(state,p)=>state.outdoorFixtures?.find(f=>key(f)===key(p));
const apply=m.applyIslandOutdoorEdit;
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const initial=m.createIsland({seed:'bridge-save-6',name:'屋外の島',playerName:'旅人',mode:'play'},0);
const world=m.getIslandForState(initial);
function legal(s,id){
 for(const p of world.tiles)for(const [dx,dz] of dirs){
  if(p.terrain!=='grass'||rowAt(s,p))continue;
  const at={...s,position:{x:p.x+dx,z:p.z+dz}};
  const action={kind:'place',point:{x:p.x,z:p.z},fixture:id};
  const placed=apply(at,action);
  if(placed.code==='placed')return {at,placed,action,p:action.point};
 }
 throw Error('No legal placement for '+id);
}
const bank={...initial,energy:20,inventory:{...initial.inventory,wood:55,stone:55}};
const oldFixture=legal(bank,'low-fence');
const oldSave=m.readIslandSave(m.writeIslandSave(oldFixture.placed.state));
const preserved=rowAt(oldSave,oldFixture.p);
assert.equal(preserved.fixture,'low-fence');
let running=oldSave;
for(const id of newest){
 const {at,placed,action,p}=legal(running,id),cost=m.OUTDOOR_FIXTURE_COSTS[id];
 assert.deepEqual(placed.state.inventory,{...at.inventory,wood:at.inventory.wood-cost.wood,stone:at.inventory.stone-cost.stone});
 assert.equal(placed.state.energy,at.energy-m.ISLAND_OUTDOOR_EDIT_ENERGY);
 const rejected=apply({...at,inventory:{...at.inventory,wood:0,stone:0}},action);
 assert.equal(rejected.code,'need-material');
 const rotated=apply(placed.state,{kind:'rotate',point:p});
 assert.equal(rotated.code,'rotated');
 assert.equal(rotated.state.energy,placed.state.energy-m.ISLAND_OUTDOOR_EDIT_ENERGY);
 assert.strictEqual(rotated.state.inventory,placed.state.inventory);
 running=m.readIslandSave(m.writeIslandSave(rotated.state));
 assert.deepEqual(rowAt(running,p),{...p,fixture:id,rotation:1});
 assert.deepEqual(rowAt(running,oldFixture.p),preserved);
 const toggle=apply(running,{kind:'toggle-light',point:p});assert.equal(toggle.code,'not-lantern');assert.strictEqual(toggle.state,running);
}
assert.equal(running.outdoorFixtures.length,7);
assert.deepEqual(new Set(running.outdoorFixtures.map(f=>f.fixture)),new Set(['low-fence',...newest]));
console.log('PASS six new outdoor fixtures in actual build/save logic: cost, placement, rotate, reopen; old fence retained');
