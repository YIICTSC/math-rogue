import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';

const sources=['islandFurnitureFilters','IslandFurnitureBrowse','islandRetailData','islandRetailActions','engine'];
const {outputFiles:[bundle]}=await build({stdin:{contents:[
 ...sources.map(name=>`export * from './src/mini-games/gakuro-island/${name}';`),
 "export {createElement} from 'react';export {renderToStaticMarkup} from 'react-dom/server';",
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic'});
const dir=await mkdtemp(join(tmpdir(),'island-furniture-browse-')),file=join(dir,'browse.cjs');
let m;
try{await writeFile(file,bundle.contents);m=createRequire(import.meta.url)(file);}
finally{await rm(dir,{recursive:true,force:true});}
const page=m.furnitureBrowsePage;
assert.equal(m.FURNITURE_BROWSE_PAGE_SIZE,12);
assert.equal(m.normalizeFurnitureQuery(' ＣＡＦÉ　ﾊﾟﾝ ／ ダイヤル  '),'cafe ぱん だいやる');
assert.equal(m.normalizeFurnitureQuery('ベッド　イス　ガラス'),'べっど いす がらす');
assert.notEqual(m.normalizeFurnitureQuery('タマゴ'),m.normalizeFurnitureQuery('たまこ'));

let checked=0;
for(const display of m.FURNITURE_DISPLAY){
 const original=display.slice(),first=page(display,'',0);
 const all=Array.from({length:first.pageCount},(_,i)=>page(display,'',i).items).flat();
 assert.deepEqual(all,original,'paging visits every item once, in storefront order');
 assert.equal(first.total,display.length);
 assert.equal(first.items.length,Math.min(12,display.length));
 assert(page(display,'',-5).page===0);
 assert(page(display,'',1e10).page===first.pageCount-1);
 assert(page(display,'',Infinity).page===0);
 for(const id of display){
  for(const label of m.RETAIL_FURNITURE[id].names){
   const matches=page(display,label,0);
   const all=Array.from({length:matches.pageCount},(_,i)=>page(display,label,i).items).flat();
   assert(all.includes(id),`${id}: ${label}`);
   assert(all.every(x=>display.includes(x)),'pure matching cannot expose a different stand');
  }
  checked++;
 }
 assert.deepEqual(display,original,'never mutate the retail order');
}
const first=m.FURNITURE_DISPLAY[0],second=m.FURNITURE_DISPLAY[1];
assert(page(first,'台車',0).items.includes('railBogieCutaway'),'kanji');
assert(page(first,'レールボギー',0).total===0,'unknown alias without exact localized name');
assert(page(second,'シデンノシュウデンアーム',0).items.includes('railTramCollector'),'continuous katakana and easy-Japanese alias');
assert(page(second,'しでん 集電',0).items.includes('railTramCollector'),'mixed Japanese and reading');
assert(page(second,'TRAM ＣＵＲＲＥＮＴ—collector',0).items.includes('railTramCollector'),'case, width and punctuation');
assert(!page(first,'tram current collector',0).items.includes('railTramCollector'),'no cross-stand buying');
assert(!m.FURNITURE_DISPLAY.some(ids=>page(ids,'festivalBlossomVase',0).total>0),'keepsakes and internal IDs are not added to the shop');
assert.deepEqual(page(first,'xxxxxxxx-no-such-item',19),{items:[],total:0,pageCount:1,page:0});
assert(page([], 'chair', -2).total===0);

// Render the same component with each localized input and paging control.
for(const [lang,label] of ['この売り場の家具を検索','Search furniture at this display','この うりばの かぐを さがす'].entries()){
 const markup=m.renderToStaticMarkup(m.createElement(m.IslandFurnitureBrowse,{
  display:first,chosen:first[0],lang,disabled:false,onSelect(){},onSearchFocus(){},
 }));
 assert(markup.includes(label));
 assert(markup.includes('type="search"'));assert(markup.includes('enterKeyHint="search"')||markup.includes('enterkeyhint="search"'));
 assert(markup.includes('data-retail-furniture-search'));
 assert(markup.includes('data-retail-furniture-next')&&markup.includes('data-retail-furniture-prev'));
 assert.equal(markup.match(/data-retail-furniture="/g).length,12);
 assert(markup.includes('data-retail-furniture="bench" aria-pressed="true"'));
}
const s=m.createIsland({seed:'ribbon-river',mode:'real',name:'Test',playerName:'Test'},new Date(2026,11,5,11).valueOf());
const world=m.getIslandForState(s);
s.position=m.islandFacilityDoor(world,'facility-furniture');s.coins=1000;
const sku='railTramCollector',action={kind:'furniture',item:sku},before=m.writeIslandSave(s);
const quote=m.retailQuote(s,action);assert.equal(quote.cost,m.RETAIL_FURNITURE[sku].coin);
page(second,'しゅうでん',0);page(second,'',7);page(first,'nothing here',0);
assert.equal(m.writeIslandSave(s),before);
assert.deepEqual(m.retailQuote(s,action),quote);
assert.equal(m.purchaseRetail(s,{x:1,z:2},quote).code,'far','filter does not bypass the proper display');
const purchased=m.purchaseRetail(s,{x:3,z:2},quote);
assert.equal(purchased.code,'bought');
const restored=m.readIslandSave(m.writeIslandSave(purchased.next));
assert.equal(restored.inventory[sku],1);
assert.equal(restored.coins,1000-quote.cost);
console.log(`PASS ${checked} retail SKUs across three displays and languages; normalized search, paging, localized markup and unchanged retail/save gates.`);
