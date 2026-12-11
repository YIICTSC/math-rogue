import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const sources=['engine','home','islandIndoorFurniture','islandIndoorFurnitureWaveTwentyThreeA','islandItemModel3d','islandRetailData','islandRetailActions','islandFurnitureFilters'];
const {outputFiles:[out]}=await build({
 stdin:{contents:["export {Box3} from 'three';",...sources.map(f=>`export * from './src/mini-games/gakuro-island/${f}';`)].join('\n'),resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const dir=await mkdtemp(join(tmpdir(),'gakuro-furniture-23a-'));
try{
 const file=join(dir,'furniture.mjs');await writeFile(file,out.contents);
 const m=await import(pathToFileURL(file).href);
 const wave=m.INDOOR_FURNITURE_WAVE_TWENTY_THREE_A,ids=Object.keys(wave);
 assert.equal(ids.length,36);
 assert.deepEqual(m.INDOOR_FURNITURE_IDS.slice(839,875),ids,'wave 23A must follow the complete old 839-model prefix');
 assert(m.HOME_ITEMS.length>=890);
 assert.deepEqual(['joinery','garden','chalet'].map(prefix=>ids.filter(id=>id.startsWith(prefix)).length),[12,12,12]);
 assert.deepEqual([0,1,2].map(stand=>ids.filter(id=>wave[id].stand===stand).length),[12,12,12]);
 for(const lang of [0,1,2])assert.equal(new Set(ids.map(id=>wave[id].names[lang])).size,36);
 const s=m.createIsland({seed:'ribbon-river',mode:'real',name:'Wave27 A',playerName:'Tester'},new Date(2026,11,10,11).valueOf());
 s.position=m.islandFacilityDoor(m.getIslandForState(s),'facility-furniture');
 s.coins=1000;
 const fp=new Set();
 for(const id of ids){
  const model=m.createIslandItemModel(id),box=new m.Box3().setFromObject(model);
  assert(model.children.length>=4,id);
  assert(box.min.y>=-.025&&box.max.y<=1.25&&Math.max(Math.abs(box.min.x),Math.abs(box.max.x),Math.abs(box.min.z),Math.abs(box.max.z))<.49,JSON.stringify({id,box}));
  const hash=createHash('sha256');
  for(const mesh of model.children){
   const v=mesh.geometry.attributes.position.array;
   hash.update(JSON.stringify([mesh.geometry.type,mesh.position.toArray(),mesh.rotation.toArray(),mesh.scale.toArray()]));
   hash.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));
  }
  const sig=hash.digest('hex');
  assert(!fp.has(sig),id+' cannot be a recolor of a wave model');fp.add(sig);
  const data=wave[id],slot=m.RETAIL_STANDS[data.stand],display=m.FURNITURE_DISPLAY[data.stand];
  assert.equal(display.filter(key=>key===id).length,1,id);
  for(const name of data.names){
   const first=m.furnitureBrowsePage(display,name,0);
   assert(Array.from({length:first.pageCount},(_,i)=>m.furnitureBrowsePage(display,name,i)).some(result=>result.items.includes(id)),name);
  }
  assert(!Object.hasOwn(m.ISLAND_RECIPES,id),id+' should remain retail-only');
  const quote=m.retailQuote(s,{kind:'furniture',item:id});
  assert.equal(quote.cost,data.coin,id);
  assert.equal(m.purchaseRetail(s,{x:slot.x,z:slot.z+2},quote).code,'far',id);
  const buy=m.purchaseRetail(s,{x:slot.x,z:slot.z+1},quote);assert.equal(buy.code,'bought',id);
  const after=m.readIslandSave(m.writeIslandSave(buy.next));
  assert.equal(after.coins,1000-data.coin,id);assert.equal(after.inventory[id],1,id);
  after.position=m.homeEntrance(after);
  const room=m.enterHome(after);assert(room);
  const place=m.placeHomeFurniture(after,room,id,0,1);assert.equal(place.code,'placed',id);
  const turn=m.rotateHomeFurniture(place.state,room,0,1);assert.equal(turn.code,'rotated',id);
  const resumed=m.readIslandSave(m.writeIslandSave(turn.state));
  assert.deepEqual(resumed.homeFurnishings,[{item:id,rotation:1,x:0,z:1}],id);
  assert.equal(m.removeHomeFurniture(resumed,room,0,1).state.inventory[id],1,id);
 }
 const legacy=JSON.parse(m.writeIslandSave(s));for(const id of ids)delete legacy.state.inventory[id];
 const migrated=m.readIslandSave(JSON.stringify(legacy));
 assert(ids.every(id=>migrated.inventory[id]===0),'legacy save migrates without granting or losing furniture');
 console.log('PASS Wave 23A: 36 authored color-independent shapes; bounds, 3-language search, purchases, placement, rotation and save reload.');
}finally{await rm(dir,{force:true,recursive:true});}
