import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir='./src/mini-games/gakuro-island/';
const files=['engine','home','islandIndoorFurniture','islandIndoorFurnitureWaveTwentyOneC','islandRetailData','islandRetailActions','islandFurnitureFilters','islandItemModel3d'];
const js=await build({stdin:{contents:"export {Box3} from 'three';\n"+files.map(f=>`export * from '${dir}${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const tmp=await mkdtemp(join(process.cwd(),'.furniture-wave-21c-')), path=join(tmp,'fixture.mjs');
let m;
try{await writeFile(path,js.outputFiles[0].contents);m=await import(pathToFileURL(path).href);}
finally{await rm(tmp,{recursive:true,force:true});}
const catalog=m.INDOOR_FURNITURE_WAVE_TWENTY_ONE_C,ids=Object.keys(catalog);
const old=m.INDOOR_FURNITURE_IDS.slice(0,609),oldRetail=new Set([...old,'bench','lantern','studyDesk','bed','diningTable']);
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
// Exact Wave24 baseline's IDs, all metadata and ordering before the extension.
assert.equal(hash(old.map(id=>[id,m.INDOOR_FURNITURE[id]])),'ad8108063ae47d8ec89b4b3cf2c2d1696f707a481bdd7ead68c28e7273363547');
assert.equal(hash(m.FURNITURE_DISPLAY.map(g=>g.filter(id=>oldRetail.has(id)))),'920e9459da0144c5ac19952f8efac803e319c49b2dbed2e7d018e2c711566810');
assert.equal(ids.length,32);assert.equal(new Set([...old,...ids]).size,641);
assert(m.HOME_ITEMS.length>=656);
assert(ids.every(id=>m.HOME_ITEMS.includes(id)));
assert.equal(hash(m.HOME_ITEMS.slice(0,624)),'036d35e2afa941db9baba77b4f039598a97d631091ad2c8bd695644206140fac');
assert.deepEqual(['nordic','antique'].map(k=>ids.filter(id=>id.startsWith(k)).length),[16,16]);
assert.deepEqual([0,1,2].map(k=>ids.filter(id=>catalog[id].stand===k).length),[11,11,10]);
assert.equal(new Set(m.FURNITURE_DISPLAY.flat()).size,m.FURNITURE_DISPLAY.flat().length);
for(const lang of [0,1,2])assert.equal(new Set(ids.map(id=>catalog[id].names[lang])).size,32);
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
const oldShapes=new Set(m.HOME_ITEMS.filter(id=>!ids.includes(id)).flatMap(id=>{const model=m.createIslandItemModel(id);return model?[modelHash(model,id)]:[];}));
const newShapes=new Set();
const fresh=m.createIsland({seed:'ribbon-river',mode:'real',name:'試験島',playerName:'検査'},new Date(2026,6,5,11).valueOf());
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
 const replaced=m.placeHomeFurniture(removed.state,session,id,1,1);assert.equal(replaced.code,'placed');
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(replaced.state)).homeFurnishings,[{item:id,x:1,z:1,rotation:0}]);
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
console.log('PASS 32 original Nordic winter and late-autumn antiques / 656 with lane C; old 624 home items, 609 catalog prices and old displays unchanged; 96 localized searches and 32 purchases, rotations, reloads and removals with unique geometry.');
