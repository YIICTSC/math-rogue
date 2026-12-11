import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';

const sources=['islandFurnitureFilters','IslandFurnitureBrowse','islandRetailData','islandRetailActions','engine','home'];
const {outputFiles:[bundle]}=await build({stdin:{contents:[
 ...sources.map(name=>`export * from './src/mini-games/gakuro-island/${name}';`),
 "export {createElement} from 'react';export {renderToStaticMarkup} from 'react-dom/server';",
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic'});
const dir=await mkdtemp(join(tmpdir(),'island-furniture-browse-')),file=join(dir,'browse.cjs');
let m;
try{await writeFile(file,bundle.contents);m=createRequire(import.meta.url)(file);}
finally{await rm(dir,{recursive:true,force:true});}
const {normalizeFurnitureQuery, furnitureBrowseMatches, furnitureBrowseSlice, furnitureBrowsePage}=m;
// Exact behavior before the memo split: parse the input and scan each display on every page change.
const norm=v=>v.normalize('NFKC').toLowerCase().normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC')
 .replace(/[\u30a1-\u30f6]/g,k=>String.fromCharCode(k.charCodeAt(0)-0x60))
 .replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
const labels=new Map(Object.entries(m.RETAIL_FURNITURE).map(([id,{names}])=>[id,names.map(n=>norm(n).replaceAll(' ',''))]));
function legacy(display,query,index){
 const tokens=norm(query.slice(0,80)).split(' ').filter(Boolean);
 const matches=tokens.length?display.filter(id=>tokens.every(token=>labels.get(id)?.some(name=>name.includes(token)))):display;
 const total=matches.length,pageCount=Math.max(1,Math.ceil(total/12));
 const page=Math.max(0,Math.min(pageCount-1,Number.isFinite(index)?Math.trunc(index):0));
 return {items:matches.slice(page*12,(page+1)*12),total,pageCount,page};
}
assert.equal(m.HOME_ITEMS.length,1000);
assert.equal(new Set(m.FURNITURE_DISPLAY.flat()).size,990);
assert.equal(m.FURNITURE_DISPLAY.length,3);
const now=new Date(2026,11,5,11).valueOf();
const fresh=m.createIsland({seed:'ribbon-river',mode:'real',name:'島',playerName:'検査'},now);
fresh.position=m.islandFacilityDoor(m.getIslandForState(fresh),'facility-furniture');fresh.coins=20000;
const before=m.writeIslandSave(fresh);
let totalReadsOld=0,totalReadsNew=0,controls=0;
for(const [i,display] of m.FURNITURE_DISPLAY.entries()){
 assert(display.length>=290);
 const sample=[display[0],display[12],display.at(-1)];
 const queries=['','　','a','の','ﾊﾟﾝ','ｃａｆÉ','しでん 集電','TRAM ＣＵＲＲＥＮＴ—collector','not found','エ'.repeat(85),
  ...sample.flatMap(id=>m.RETAIL_FURNITURE[id].names)];
 for(const query of queries){
  assert.equal(normalizeFurnitureQuery(query),norm(query));
  const matches=furnitureBrowseMatches(display,query),pages=furnitureBrowseSlice(matches,0).pageCount;
  if(!norm(query.slice(0,80)))assert.equal(matches,display,'unfiltered listing needs no copy');
  for(const index of [-7,NaN,Infinity,.3,1.9,pages+7,...Array.from({length:pages},(_,p)=>p)]){
   const old=legacy(display,query,index);
   assert.deepEqual(furnitureBrowseSlice(matches,index),old,[i,query,index].join(':'));
   assert.deepEqual(furnitureBrowsePage(display,query,index),old,i+': compatibility wrapper');
   controls++;
  }
 }
 // Count catalogue rows visited rather than comparing noisy wall-clock times.
 const rows=(array,sample)=>new Proxy(array,{get(t,k,r){
  if(typeof k==='string'&&/^\d+$/.test(k))sample();return Reflect.get(t,k,r);
 }});
 let oldReads=0,newReads=0;
 const oldRows=rows(display,()=>oldReads++),newRows=rows(display,()=>newReads++);
 const matches=furnitureBrowseMatches(newRows,'a'),total=furnitureBrowseSlice(matches,0).pageCount;
 assert(total>2);
 for(let p=0;p<total;p++){
  assert.deepEqual(furnitureBrowseSlice(matches,p),furnitureBrowsePage(oldRows,'a',p));
 }
 assert.equal(oldReads,display.length*total);
 assert.equal(newReads,display.length);
 assert.equal(m.writeIslandSave(fresh),before,'browsing must not modify inventory or coins');
 totalReadsOld+=oldReads;totalReadsNew+=newReads;
 for(const id of [sample[0],sample[2]]){
  const quote=m.retailQuote(fresh,{kind:'furniture',item:id});
  assert.equal(quote.cost,m.RETAIL_FURNITURE[id].coin);
  const {x,z}=m.RETAIL_STANDS[i],bought=m.purchaseRetail(fresh,{x,z:z+1},quote);
  assert.equal(bought.code,'bought');
  assert.equal(m.purchaseRetail(fresh,{x,z:z+2},quote).code,'far');
  bought.next.position=m.homeEntrance(bought.next);
  const home=m.enterHome(bought.next);
  const placed=m.placeHomeFurniture(bought.next,home,id,0,1);assert.equal(placed.code,'placed');
  const rotated=m.rotateHomeFurniture(placed.state,home,0,1);assert.equal(rotated.code,'rotated');
  const saved=m.readIslandSave(m.writeIslandSave(rotated.state));
  assert.equal(saved.coins,20000-quote.cost);
  assert.deepEqual(saved.homeFurnishings,[{item:id,x:0,z:1,rotation:1}]);
 }
}
console.log('PASS 1,000 furniture / 990 retail SKUs, '+controls+' legacy equivalence checks, all six endpoint purchases and save/reload. Fully browsing all three broad queries: '+totalReadsOld+'→'+totalReadsNew+' catalogue row reads.');
