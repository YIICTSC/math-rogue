import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const dir='./src/mini-games/gakuro-island/';
const files=['engine','home','islandIndoorFurniture','islandIndoorFurnitureWaveSeventeenB','islandRetailData','islandRetailActions','islandFurnitureFilters','islandItemModel3d'];
const js=await build({stdin:{contents:"export {Box3} from 'three';\n"+files.map(f=>`export * from '${dir}${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'));
const catalog=m.INDOOR_FURNITURE_WAVE_SEVENTEEN_B,ids=Object.keys(catalog);
const old=m.INDOOR_FURNITURE_IDS.slice(0,255),oldRetail=new Set([...old,'bench','lantern','studyDesk','bed','diningTable']);
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
// Exact Wave20 release's IDs, all metadata and ordering before the extension.
assert.equal(hash(old.map(id=>[id,m.INDOOR_FURNITURE[id]])),'62f5c7ab0b202503f93e0cb761ec3652081f780759b4563c855273b9e4206440');
assert.equal(hash(m.FURNITURE_DISPLAY.map(g=>g.filter(id=>oldRetail.has(id)))),'dedfa5e68060c477ea53f249390ee97f2cd57b790f2a74f5d484711526951ed7');
assert.equal(ids.length,27);assert.equal(new Set([...old,...ids]).size,282);
assert.deepEqual(['coastDwelling','farmsteadKitchen','microFlat'].map(k=>ids.filter(id=>id.startsWith(k)).length),[9,9,9]);
assert.deepEqual([0,1,2].map(k=>ids.filter(id=>catalog[id].stand===k).length),[9,9,9]);
assert.equal(new Set(m.FURNITURE_DISPLAY.flat()).size,m.FURNITURE_DISPLAY.flat().length);
for(const lang of [0,1,2])assert.equal(new Set(ids.map(id=>catalog[id].names[lang])).size,27);
function modelHash(model,id,bounded=false){
 assert(model,id+' has a real 3D model');model.updateMatrixWorld(true);
 const parts=[];let vertices=0;
 model.traverse(piece=>{
  if(!piece.isMesh)return;
  const a=piece.geometry.attributes.position.array;
  if(bounded)assert(a.every(Number.isFinite),id+' has only finite vertex positions');
  vertices+=a.length/3;
  const geometry=createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
  parts.push(JSON.stringify([geometry,piece.matrixWorld.toArray().map(x=>Math.round(x*100000)/100000)]));
 });
 if(bounded)assert(parts.length>=5&&parts.length<=45&&vertices>200&&vertices<20000,id+' model budget '+[parts.length,vertices]);
 // A reordered, renamed or recolored mesh has the same hash.
 return hash(parts.sort());
}
const oldShapes=new Set(old.map(id=>modelHash(m.createIslandItemModel(id),id)));
const newShapes=new Set();
const fresh=m.createIsland({seed:'ribbon-river',mode:'real',name:'試験島',playerName:'検査'},Date.parse('2026-07-05T11:00:00+09:00'));
fresh.position=m.islandFacilityDoor(m.getIslandForState(fresh),'facility-furniture');fresh.coins=2000;
for(const id of ids){
 const data=catalog[id],group=m.FURNITURE_DISPLAY[data.stand];
 assert.equal(group.filter(k=>k===id).length,1,id);assert(!Object.hasOwn(m.ISLAND_RECIPES,id));
 for(const name of data.names){
  const q=name.replace(/ /g,'　'),matches=[];
  for(let page=0;page<m.furnitureBrowsePage(group,q,0).pageCount;page++)matches.push(...m.furnitureBrowsePage(group,q,page).items);
  assert(matches.includes(id),id+' can be found in each locale: '+name);
 }
 const quote=m.retailQuote(fresh,{kind:'furniture',item:id});assert.equal(quote?.cost,data.coin,id);
 const stand=m.RETAIL_STANDS[data.stand],near={x:stand.x,z:stand.z+1};
 assert.equal(m.purchaseRetail(fresh,{x:stand.x,z:stand.z+2},quote).code,'far');
 const bought=m.purchaseRetail(fresh,near,quote);
 assert.equal(bought.code,'bought');assert.equal(bought.next.coins,2000-data.coin);assert.equal(bought.next.inventory[id],1);
 bought.next.position=m.homeEntrance(bought.next);
 const session=m.enterHome(bought.next);assert(session);
 const placed=m.placeHomeFurniture(bought.next,session,id,0,1);assert.equal(placed.code,'placed');
 const rotated=m.rotateHomeFurniture(placed.state,session,0,1);assert.equal(rotated.code,'rotated');
 const saved=m.readIslandSave(m.writeIslandSave(rotated.state));
 assert.deepEqual(saved.homeFurnishings,[{item:id,x:0,z:1,rotation:1}],id);assert.equal(saved.inventory[id],0);
 const removed=m.removeHomeFurniture(saved,session,0,1);
 assert.equal(removed.code,'removed');assert.equal(removed.state.inventory[id],1);assert.equal(removed.state.homeFurnishings.length,0);
 const model=m.createIslandItemModel(id),shape=modelHash(model,id,true);
 assert(!oldShapes.has(shape)&&!newShapes.has(shape),id+' has its own color-independent geometry');
 newShapes.add(shape);
 const {min,max}=new m.Box3().setFromObject(model,true);
 assert(min.y>=-.025&&max.y<=1.25&&Math.max(Math.abs(min.x),Math.abs(max.x),Math.abs(min.z),Math.abs(max.z))<.49,JSON.stringify({id,min,max}));
}
const legacy=JSON.parse(m.writeIslandSave(fresh));
for(const id of ids)delete legacy.state.inventory[id];
legacy.state.inventory.libraryParcelScale=2;legacy.state.homeFurnishings=[{item:'tatamiChair',x:0,z:1,rotation:3}];
const restored=m.readIslandSave(JSON.stringify(legacy));
assert(ids.every(id=>restored.inventory[id]===0));assert.equal(restored.inventory.libraryParcelScale,2);
assert.deepEqual(restored.homeFurnishings,[{item:'tatamiChair',x:0,z:1,rotation:3}]);
console.log('PASS 27 unique indoor 3D models with 255 old prices/order preserved; 81 localized lookups, 27 purchases/placements/rotations/reloads/removals and legacy migration.');
