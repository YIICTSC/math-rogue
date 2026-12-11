import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

// Default is the release candidate contract. --baseline independently checks Wave27 fdf5335.
assert(process.argv.slice(2).every(a=>a==='--baseline'),'usage: node scripts/test-gakuro-island-catalog-milestones.mjs [--baseline]');
const baseline=process.argv.includes('--baseline');
const modules='engine home islandIndoorFurniture islandRetailData islandRetailActions islandFestivalFurniture islandClothesData islandClothesActions islandClothesFilters islandGarmentLook islandTailorData islandOutdoorTopology islandOutdoorThemeCatalog islandInstruments islandFieldToolCatalog islandHomeFinishCatalog fishCatalog insectCatalog seaCatalog fossilCatalog flowerGardenData farmCatalog orchardData friendshipCatalog islandResidentProgression islandItemModel3d islandFacilityConstructionActions'.split(' ');
const dir='./src/mini-games/gakuro-island/';
const js=await build({stdin:{contents:modules.map(f=>`export * from '${dir}${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const tmp=await mkdtemp(join(process.cwd(),'.island-catalog-milestone-')), file=join(tmp,'test.mjs');
let m;
try{await writeFile(file,js.outputFiles[0].contents);m=await import(pathToFileURL(file).href);}
finally{await rm(tmp,{recursive:true,force:true});}
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const ids=(items,n,label)=>{
 assert.equal(items.length,n,label+' count');assert.equal(new Set(items).size,n,label+' unique IDs');
};
const disjoint=(a,b,label)=>assert.deepEqual(a.filter(id=>b.includes(id)),[],label);
const sold=m.FURNITURE_DISPLAY.flat();
const festival=m.FESTIVAL_FURNITURE_IDS;
ids(m.HOME_ITEMS,1000,'placeable indoors');ids(m.INDOOR_FURNITURE_IDS,985,'indoor catalog expansion');
ids(sold,990,'furniture store');ids(festival,10,'festival gifts excluded from store');
disjoint(sold,festival,'do not double count souvenirs as goods');
assert.deepEqual(new Set(m.HOME_ITEMS),new Set([...sold,...festival]));
assert(Object.keys(m.RETAIL_FURNITURE).every(id=>sold.includes(id)));
assert(sold.every(id=>m.RETAIL_FURNITURE[id].coin>0));
assert(festival.every(id=>m.ISLAND_ITEMS[id].price===0));
const signatures=new Map(),special=[];
for(const id of m.HOME_ITEMS){
 const group=m.createIslandItemModel(id);
 // These four base models are authored separately in IslandHomeView, not the inventory helper.
 if(!group){special.push(id);continue;}
 group.updateMatrixWorld(true);const parts=[];
 group.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const a=mesh.geometry.attributes.position.array;
  parts.push(JSON.stringify([createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex'),
   mesh.matrixWorld.toArray().map(x=>Math.round(x*1e5)/1e5)]));
 });
 assert(parts.length,id+' renderable');
 const signature=hash(parts.sort());
 assert(!signatures.has(signature),`${id} has the same color-independent shape as ${signatures.get(signature)}`);
 signatures.set(signature,id);
}
assert.deepEqual(special,['bench','lantern','studyDesk','bed']);
assert.equal(signatures.size,996);
ids(m.LOOK_IDS,baseline?423:500,'clothes shop paid products');
ids(m.ISLAND_GARMENT_LOOKS,baseline?412:489,'replacement garment subset');
assert(m.ISLAND_GARMENT_LOOKS.every(id=>Object.hasOwn(m.LOOKS,id)));
const readingFixIds=new Set(['harborSignalSmockSemaphoreClip','harborSignalSmockLanyardWhistle','harborSignalSmockCueCardCase','harborSignalSmockGafferRoll']);
const oldLookRows=m.LOOK_IDS.slice(0,423).map(id=>{
 const row=m.LOOKS[id];
 // One shared kana typo in a cut label is corrected in Wave28, affecting four SKUs.
 const correctPrefix='みなとの しんごうがかり スモック（';
 if(!readingFixIds.has(id)||!row.names[2].startsWith(correctPrefix))return [id,row];
 return [id,{...row,names:[row.names[0],row.names[1],row.names[2].replace(correctPrefix,'みなとの ごうずがかり スモック（')]}];
});
assert.equal(hash(oldLookRows),'206de8b7ae952bb537255f36d09a08cbeb46bf2eea64fb60722858a5e4efb8c4','keep baseline clothing data/order');
assert.equal(hash(m.ISLAND_GARMENT_LOOKS.slice(0,412)),'23923df9a52c325ea866db503590e5fbc1b1328ad82cd0291030ec6ebb2ea690','keep baseline garment order');
assert.deepEqual(m.LOOK_IDS.filter(id=>!m.ISLAND_GARMENT_LOOKS.includes(id)),
 ['satchel','apron','pouch','orbitHarness','orchardBelt','midwayBow','retroCamera','reedWovenBag','parcelTube','fieldBinos','bakeryMitts']);
ids(Object.keys(m.SCARVES),7,'separate scarf fitter');
disjoint(Object.keys(m.SCARVES),m.LOOK_IDS,'do not count scarves as clothing-shop goods');
const added=m.LOOK_IDS.slice(423);
assert.equal(added.length,baseline?0:77);
assert.deepEqual(new Set(added),new Set(m.ISLAND_GARMENT_LOOKS.slice(412)),'every new SKU is a replacement garment');
assert(m.LOOK_IDS.every(id=>m.LOOKS[id].price>0&&m.LOOKS[id].names.length===3));
for(const lang of [0,1,2]){
 assert.equal(new Set(m.LOOK_IDS.map(id=>m.LOOKS[id].names[lang])).size,m.LOOK_IDS.length,`duplicate locale ${lang} title`);
}
const time=new Date(2026,3,5,11).valueOf(),site=m.CLOTHES,mirror={x:3,z:2};
const s0=m.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Tester',avatar:'magic-minato'},time);
ids(m.getIslandResidentIds(s0),6,'interactive fresh save starters, not the launch roster');
const world=m.getIslandForState(s0),hall=world.entities.find(v=>v.id==='hall');
const {x,z}=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
const ready={...s0,position:{x,z},coins:20000,gathered:Object.fromEntries(world.entities.filter(v=>v.item).slice(0,5).map(v=>[v.id,1])),
 recipeJournal:{version:1,made:m.DISH_IDS.slice(0,2)}};
const built=m.listConstructionParcels(ready,site).map(({lot})=>m.prepareFacilityConstruction(ready,m.constructionChoice(ready,site,lot))).find(v=>v.code==='built');
assert(built,'a new save can unlock the real outfitters');
let s={...built.next,position:built.door};
for(const id of ['satchel',...added]){
 const q=m.clothesQuote(s,id),result=m.confirmClothes(s,mirror,q);
 assert.equal(result.code,'bought',id+' actual purchase');
 assert.equal(result.next.coins,s.coins-q.price,id+' actual coin debit');
 s=m.readIslandSave(m.writeIslandSave(result.next));assert.equal(s.clothesWardrobe.wear,id);
 for(const name of m.LOOKS[id].names)assert(m.filterIslandClothes(name).includes(id),id+' search '+name);
}
assert.deepEqual(s.clothesWardrobe.owned,['satchel',...added]);
const floors=m.homeFinishesFor('floor').map(x=>x.id),walls=m.homeFinishesFor('wall').map(x=>x.id);
ids(walls,100,'wallpapers');ids(floors,100,'floor finishes');disjoint(walls,floors,'separate surfaces');
ids(Object.keys(m.OUTDOOR_FIXTURE_COSTS),300,'outdoor fixtures');ids(m.OUTDOOR_THEME_IDS,295,'themed outdoor fixtures');
disjoint(m.HOME_ITEMS,Object.keys(m.OUTDOOR_FIXTURE_COSTS),'keep indoors and outdoors separate');
const starterTools=['lantern','wateringCan','shovel','net','rod'];
ids(m.FIELD_TOOL_IDS,50,'specialized field tools');
disjoint(starterTools,m.FIELD_TOOL_IDS,'five basic convenience tools are a separate category');
assert([...starterTools,...m.FIELD_TOOL_IDS].every(id=>m.ISLAND_RECIPES[id]?.output===id),'all are actually craftable');
ids(m.INSTRUMENTS.map(x=>x.id),30,'instrument studio choices (not retail items)');
ids(m.GARDEN_KINDS,63,'garden flowers');ids(m.GARDEN_SHRUB_IDS,4,'flowering shrubs');
ids(m.CROP_IDS,9,'crops');ids(m.FRUITS,4,'orchard fruits');
ids([...m.GARDEN_KINDS,...m.GARDEN_SHRUB_IDS,...m.CROP_IDS,...m.FRUITS],80,'cultivable plants (without color variants)');
ids(m.DISH_IDS,250,'cookable meals');ids(m.KITCHEN_DISH_IDS,219,'kitchen');ids(m.BAKERY_DISH_IDS,31,'bakery');
assert.deepEqual(new Set(m.DISH_IDS),new Set([...m.KITCHEN_DISH_IDS,...m.BAKERY_DISH_IDS]));
ids(m.FOSSIL_IDS,80,'fossils');ids(m.FISH_IDS,100,'fish');ids(m.INSECT_IDS,100,'insects');ids(m.SEA_IDS,50,'marine life');
ids([...m.FOSSIL_IDS,...m.FISH_IDS,...m.INSECT_IDS,...m.SEA_IDS],330,'museum ID families are separate');
ids(m.RESIDENT_IDS,60,'launch roster');assert.equal(150-m.RESIDENT_IDS.length,90,'minimum still needed for future roster');
console.log(`PASS Island catalog ${baseline?'baseline':'candidate'}: 1000/990 furniture, ${m.LOOK_IDS.length}/${m.ISLAND_GARMENT_LOOKS.length} paid outfits/replacements, 100/100 finishes, 300 outdoor, 50 field tools (+5 basic), 30 studio instruments, 80 plants, 250 meals, 80/100/100/50 museum, 60 residents (6 at start, ≥90 more for future 150+).`);
