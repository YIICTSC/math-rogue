import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'gakuro-indoor-furniture-'));
try{
 const files=['engine','home','islandIndoorFurnitureWaveSixteen','islandIndoorFurnitureWaveFifteen','islandIndoorFurnitureWaveFourteen','islandIndoorFurnitureWaveThirteen','islandIndoorFurnitureWaveTwelve','islandIndoorFurnitureWaveEleven','islandIndoorFurniture','islandRetailData','islandRetailActions','islandItemModel3d'];
 const bundle=await build({stdin:{contents:"export {Box3} from 'three';\n"+files.map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
 const file=join(dir,'check.mjs');await writeFile(file,bundle.outputFiles[0].contents);
 const m=await import(pathToFileURL(file).href);
 assert.equal(m.INDOOR_FURNITURE_IDS.length,255);
 assert.equal(m.HOME_ITEMS.length,270);
 assert.equal(new Set(m.HOME_ITEMS).size,270);
 assert.deepEqual(m.FURNITURE_DISPLAY.map(group=>group.length),[87,87,86]);
 assert.equal(new Set(m.FURNITURE_DISPLAY.flat()).size,260);
 for(const [catalog,themes,counts=[6,6,6,6]] of [
  [m.INDOOR_FURNITURE_WAVE_ELEVEN,['japanese','nordic','town','school']],
  [m.INDOOR_FURNITURE_WAVE_TWELVE,['coastal','rural','retro','school']],
  [m.INDOOR_FURNITURE_WAVE_THIRTEEN,['orbital','magic','nordic','japanese','fair'],[5,5,5,5,4]],
  [m.INDOOR_FURNITURE_WAVE_FOURTEEN,['market','studio','lodge','nature']],
  [m.INDOOR_FURNITURE_WAVE_FIFTEEN,['rail','textile','school','retro']],
  [m.INDOOR_FURNITURE_WAVE_SIXTEEN,['bookbind','mountain','ceramic','library']],
 ]){
  const newIds=Object.keys(catalog);
  assert.equal(newIds.length,24);
  assert.deepEqual(themes.map(theme=>newIds.filter(id=>id.startsWith(theme)).length),counts);
  assert.deepEqual([0,1,2].map(stand=>newIds.filter(id=>m.INDOOR_FURNITURE[id].stand===stand).length),[8,8,8]);
  for(const lang of [0,1,2])assert.equal(new Set(newIds.map(id=>m.INDOOR_FURNITURE[id].names[lang])).size,24);
 }
 const s=m.createIsland({seed:'ribbon-river',mode:'real',name:'Test',playerName:'Test'},new Date(2026,11,5,11).valueOf());
 s.position=m.islandFacilityDoor(m.getIslandForState(s),'facility-furniture');s.coins=1000;
 const fingerprints=new Set();
 for(const id of m.INDOOR_FURNITURE_IDS){
  const data=m.INDOOR_FURNITURE[id],quote=m.retailQuote(s,{kind:'furniture',item:id});
  assert(data.names.every(Boolean)&&quote.cost===data.coin&&s.inventory[id]===0,id);
  const p=m.RETAIL_STANDS[data.stand],pos={x:p.x,z:p.z+1};
  assert.equal(m.purchaseRetail(s,{x:p.x,z:p.z+2},quote).code,'far',id);
  const buy=m.purchaseRetail(s,pos,quote);
  assert.equal(buy.code,'bought',id);
  const after=m.readIslandSave(m.writeIslandSave(buy.next));
  assert.equal(after.inventory[id],1,id);assert.equal(after.coins,1000-data.coin,id);
  after.position=m.homeEntrance(after);const session=m.enterHome(after);assert(session);
  const placed=m.placeHomeFurniture(after,session,id,0,1);
  assert.equal(placed.code,'placed',id);assert.equal(placed.state.inventory[id],0,id);
  const rotated=m.rotateHomeFurniture(placed.state,session,0,1);
  assert.equal(rotated.code,'rotated',id);
  const reloaded=m.readIslandSave(m.writeIslandSave(rotated.state));
  assert.deepEqual(reloaded.homeFurnishings,[{item:id,rotation:1,x:0,z:1}],id);
  const removed=m.removeHomeFurniture(reloaded,session,0,1);
  assert.equal(removed.state.inventory[id],1,id);assert.equal(removed.state.homeFurnishings.length,0,id);
  const model=m.createIslandItemModel(id),bounds=new m.Box3().setFromObject(model);
  assert(model.children.length>=4,id);
  assert(bounds.min.y>=-.025&&bounds.max.y<=1.25&&Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x),Math.abs(bounds.min.z),Math.abs(bounds.max.z))<.49,JSON.stringify({id,bounds}));
  const fingerprint=model.children.map(o=>[o.geometry.type,[...o.geometry.attributes.position.array.slice(0,12)],o.position.toArray(),o.rotation.toArray()]);
  fingerprints.add(JSON.stringify(fingerprint));
 }
 assert.equal(fingerprints.size,255);
 const legacy=JSON.parse(m.writeIslandSave(s));
 for(const id of m.INDOOR_FURNITURE_IDS)delete legacy.state.inventory[id];
 const migrated=m.readIslandSave(JSON.stringify(legacy));assert(migrated);
 assert(m.INDOOR_FURNITURE_IDS.every(id=>migrated.inventory[id]===0));
 assert.equal(m.retailQuote(s,{kind:'furniture',item:'festivalBlossomVase'}),undefined);
 for(const id of Object.keys({...m.INDOOR_FURNITURE_WAVE_THIRTEEN,...m.INDOOR_FURNITURE_WAVE_FOURTEEN,...m.INDOOR_FURNITURE_WAVE_FIFTEEN,...m.INDOOR_FURNITURE_WAVE_SIXTEEN}))assert(!Object.hasOwn(m.ISLAND_RECIPES,id),id+' remains retail only');
 assert.deepEqual(m.ISLAND_RECIPES.bed.cost,{wood:4,stone:1});
 assert.deepEqual(m.ISLAND_RECIPES.studyDesk.cost,{wood:3,stone:1});
 console.log('PASS 255 distinct 3D models within room bounds; all 255 priced, purchased, placed, rotated, saved/reloaded and removed; legacy saves and keepsake restrictions retained');
}finally{await rm(dir,{recursive:true,force:true});}
