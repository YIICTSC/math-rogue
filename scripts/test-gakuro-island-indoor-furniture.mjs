import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'gakuro-indoor-furniture-'));
try{
 const files=['engine','home','islandIndoorFurnitureWaveTwentyTwoA','islandIndoorFurnitureWaveTwentyOneA','islandIndoorFurnitureWaveTwentyA','islandIndoorFurnitureWaveNineteenA','islandIndoorFurnitureWaveEighteenA','islandIndoorFurnitureWaveSeventeenA','islandIndoorFurnitureWaveSixteen','islandIndoorFurnitureWaveFifteen','islandIndoorFurnitureWaveFourteen','islandIndoorFurnitureWaveThirteen','islandIndoorFurnitureWaveTwelve','islandIndoorFurnitureWaveEleven','islandIndoorFurniture','islandRetailData','islandRetailActions','islandItemModel3d'];
 const bundle=await build({stdin:{contents:"export {Box3} from 'three';\n"+files.map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
 const file=join(dir,'check.mjs');await writeFile(file,bundle.outputFiles[0].contents);
 const m=await import(pathToFileURL(file).href);
 const ids=m.INDOOR_FURNITURE_IDS, a=Object.keys(m.INDOOR_FURNITURE_WAVE_SEVENTEEN_A);
 assert.equal(a.length,32);
 assert.deepEqual(ids.slice(255,255+a.length),a,'Wave 17A follows all 255 earlier authored models');
 const waveA22=m.INDOOR_FURNITURE_WAVE_EIGHTEEN_A, idsA22=Object.keys(waveA22);
 assert.equal(idsA22.length,32);
 assert.deepEqual(ids.slice(314,346),idsA22,'Wave 18A follows all 314 earlier authored models');
 assert.deepEqual(['bistro','osteria','mercado','quan'].map(theme=>idsA22.filter(id=>id.startsWith(theme)).length),[8,8,8,8]);
 assert.deepEqual([0,1,2].map(stand=>idsA22.filter(id=>waveA22[id].stand===stand).length),[11,11,10]);
 for(const lang of [0,1,2])assert.equal(new Set(idsA22.map(id=>waveA22[id].names[lang])).size,32);
 for(const id of idsA22)assert(!Object.hasOwn(m.ISLAND_RECIPES,id),id+' remains retail only');
 const waveA23=m.INDOOR_FURNITURE_WAVE_NINETEEN_A, idsA23=Object.keys(waveA23);
 assert.equal(idsA23.length,32);
 assert.deepEqual(ids.slice(409,441),idsA23,'Wave 19A follows all 409 earlier authored models');
 assert.deepEqual(['inn','onsen','night','shoreStay'].map(theme=>idsA23.filter(id=>id.startsWith(theme)).length),[8,8,8,8]);
 assert.deepEqual([0,1,2].map(stand=>idsA23.filter(id=>waveA23[id].stand===stand).length),[11,11,10]);
 for(const lang of [0,1,2])assert.equal(new Set(idsA23.map(id=>waveA23[id].names[lang])).size,32);
 for(const id of idsA23)assert(!Object.hasOwn(m.ISLAND_RECIPES,id),id+' remains retail only');
 const waveA24=m.INDOOR_FURNITURE_WAVE_TWENTY_A, idsA24=Object.keys(waveA24);
 const precedingModels=509;
 assert.equal(idsA24.length,32);
 assert.deepEqual(ids.slice(precedingModels,precedingModels+idsA24.length),idsA24,'Wave 20A follows all earlier authored models');
 assert.deepEqual(['resortBreeze','resortGear','resortSuite','resortTerrace'].map(theme=>idsA24.filter(id=>id.startsWith(theme)).length),[8,8,8,8]);
 assert.deepEqual([0,1,2].map(stand=>idsA24.filter(id=>waveA24[id].stand===stand).length),[11,11,10]);
 for(const lang of [0,1,2])assert.equal(new Set(idsA24.map(id=>waveA24[id].names[lang])).size,32);
 for(const id of idsA24)assert(!Object.hasOwn(m.ISLAND_RECIPES,id),id+' remains retail only');
 const waveA25=m.INDOOR_FURNITURE_WAVE_TWENTY_ONE_A, idsA25=Object.keys(waveA25);
 const wave25PrecedingModels=609;
 assert.equal(idsA25.length,32);
 assert.deepEqual(ids.slice(wave25PrecedingModels,wave25PrecedingModels+idsA25.length),idsA25,'Wave 21A follows all earlier authored models');
 assert.deepEqual(['hybrid','homeread','entry','urban'].map(theme=>idsA25.filter(id=>id.startsWith(theme)).length),[8,8,8,8]);
 assert.deepEqual([0,1,2].map(stand=>idsA25.filter(id=>waveA25[id].stand===stand).length),[11,11,10]);
 for(const lang of [0,1,2])assert.equal(new Set(idsA25.map(id=>waveA25[id].names[lang])).size,32);
 for(const id of idsA25)assert(!Object.hasOwn(m.ISLAND_RECIPES,id),id+' remains retail only');
 const waveA26=m.INDOOR_FURNITURE_WAVE_TWENTY_TWO_A, idsA26=Object.keys(waveA26);
 const wave26PrecedingModels=709;
 assert.equal(idsA26.length,32);
 assert.deepEqual(ids.slice(wave26PrecedingModels,wave26PrecedingModels+idsA26.length),idsA26,'Wave 22A follows all earlier authored models');
 assert.deepEqual(['canopy','milling','hearth','mud'].map(theme=>idsA26.filter(id=>id.startsWith(theme)).length),[8,8,8,8]);
 assert.deepEqual([0,1,2].map(stand=>idsA26.filter(id=>waveA26[id].stand===stand).length),[11,11,10]);
 for(const lang of [0,1,2])assert.equal(new Set(idsA26.map(id=>waveA26[id].names[lang])).size,32);
 for(const id of idsA26)assert(!Object.hasOwn(m.ISLAND_RECIPES,id),id+' remains retail only');
 assert(ids.length>=wave26PrecedingModels+idsA26.length);
 assert.equal(m.HOME_ITEMS.length,ids.length+15);
 assert.equal(m.HOME_ITEMS.length,1000);
 assert.equal(new Set(m.HOME_ITEMS).size,m.HOME_ITEMS.length);
 assert.deepEqual(m.FURNITURE_DISPLAY.map(group=>group.length),[2,2,1].map((base,stand)=>base+ids.filter(id=>m.INDOOR_FURNITURE[id].stand===stand).length));
 assert.equal(new Set(m.FURNITURE_DISPLAY.flat()).size,ids.length+5);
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
  const fingerprint=createHash('sha256'); // Excludes materials: a recolor cannot count as another shape.
  for(const mesh of model.children){
   const vertex=mesh.geometry.attributes.position.array;
   fingerprint.update(JSON.stringify([mesh.geometry.type,mesh.position.toArray(),mesh.rotation.toArray(),mesh.scale.toArray()]));
   fingerprint.update(Buffer.from(vertex.buffer,vertex.byteOffset,vertex.byteLength));
  }
  assert(!fingerprints.has(fingerprint.copy().digest('hex')),id+' duplicates another furniture model without color');
  fingerprints.add(fingerprint.digest('hex'));
 }
 assert.equal(fingerprints.size,ids.length);
 const legacy=JSON.parse(m.writeIslandSave(s));
 for(const id of m.INDOOR_FURNITURE_IDS)delete legacy.state.inventory[id];
 const migrated=m.readIslandSave(JSON.stringify(legacy));assert(migrated);
 assert(m.INDOOR_FURNITURE_IDS.every(id=>migrated.inventory[id]===0));
 assert.equal(m.retailQuote(s,{kind:'furniture',item:'festivalBlossomVase'}),undefined);
 for(const id of Object.keys({...m.INDOOR_FURNITURE_WAVE_THIRTEEN,...m.INDOOR_FURNITURE_WAVE_FOURTEEN,...m.INDOOR_FURNITURE_WAVE_FIFTEEN,...m.INDOOR_FURNITURE_WAVE_SIXTEEN}))assert(!Object.hasOwn(m.ISLAND_RECIPES,id),id+' remains retail only');
 assert.deepEqual(m.ISLAND_RECIPES.bed.cost,{wood:4,stone:1});
 assert.deepEqual(m.ISLAND_RECIPES.studyDesk.cost,{wood:3,stone:1});
 const waveA=m.INDOOR_FURNITURE_WAVE_SEVENTEEN_A;
 assert.deepEqual(['nordic','washitsu','flat','child'].map(theme=>a.filter(id=>id.startsWith(theme)).length),[8,8,8,8]);
 assert.deepEqual([0,1,2].map(stand=>a.filter(id=>waveA[id].stand===stand).length),[11,11,10]);
 for(const lang of [0,1,2])assert.equal(new Set(a.map(id=>waveA[id].names[lang])).size,32);
 for(const id of a)assert(!Object.hasOwn(m.ISLAND_RECIPES,id),id+' remains retail only');
 console.log(`PASS ${ids.length} distinct 3D models within room bounds; all priced, purchased, placed, rotated, saved/reloaded and removed; legacy saves, 32 Wave 17A household pieces, 32 Wave 18A dining furnishings, 32 Wave 19A hospitality furnishings, 32 Wave 20A sea-resort furnishings, 32 Wave 21A occupied-home furnishings, 32 Wave 22A forest cabin furnishings, and keepsake restrictions retained`);
}finally{await rm(dir,{recursive:true,force:true});}
