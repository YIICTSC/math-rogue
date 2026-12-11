import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const {outputFiles:[bundle]}=await build({stdin:{contents:`
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {IslandCraftLookIcon} from './src/mini-games/gakuro-island/IslandCraftLookIcon';
export const renderIcon=id=>renderToStaticMarkup(createElement(IslandCraftLookIcon,{id}));
export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export {SkinnedMesh,Box3,Vector3} from 'three';
export * from './src/three/islandGarmentParts';
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandClothesData';
export * from './src/mini-games/gakuro-island/islandClothesActions';
export * from './src/mini-games/gakuro-island/islandGarmentLook';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveTwenty';
export {ISLAND_HEROES} from './src/mini-games/gakuro-island/islandHeroes';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
export {default as partRoles} from './src/three/wardrobeParts.json';
`,resolveDir:process.cwd()},bundle:true,banner:{js:"import {createRequire} from 'node:module'; const require=createRequire(process.cwd()+'/island-proof.cjs');"},jsx:'automatic',define:{'import.meta.env':'{}'},write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.text).toString('base64'));
globalThis.self??=globalThis;

const ids=m.ISLAND_TAILORED_WAVE_TWENTY_IDS, wave=m.ISLAND_TAILORED_WAVE_TWENTY;
const established=m.ISLAND_GARMENT_LOOKS.slice(0,412);
assert(established.every(id=>!(id in wave)));
assert(ids.every(id=>m.ISLAND_GARMENT_LOOKS.includes(id)));
const all=[...established,...ids];
assert.equal(ids.length,17);
assert.equal(m.ISLAND_HEROES.length,26);
assert.equal(all.length,429);
assert(m.LOOK_IDS.length>=440);
assert.equal(new Set(ids.map(id=>wave[id].cut)).size,5);
assert.equal(new Set(ids.map(id=>wave[id].feature)).size,5);
assert.equal(new Set(ids.map(id=>wave[id].cut+':'+wave[id].feature)).size,17);
for(let i=0;i<3;i++)assert.equal(new Set(ids.map(id=>wave[id].names[i])).size,17);
const iconShapes=new Set();
for(const id of ids){
 const html=m.renderIcon(id);
 assert(html.includes('data-tailored-wave="20"'),id);
 const paths=[...html.matchAll(/<path data-tailored-(?:body|seam|detail)="[^"]*" d="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(paths.length,3,id);
 const sig=paths.join('|');assert(!iconShapes.has(sig),id);iconShapes.add(sig);
}

const assets=process.env.ISLAND_WARDROBE_ASSETS??'public/models/sports-wardrobe';
const historical=createHash('sha256');
const role=(g,i)=>m.partRoles[String(Math.round(g.getAttribute('_part').getX(i)))];
let checked=0;
for(const {id} of m.ISLAND_HEROES){
 const raw=await readFile(`${assets}/${id}.glb`);
 const {scene}=await new m.GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
 let body;scene.traverse(o=>{if(o instanceof m.SkinnedMesh&&o.geometry.getAttribute('_part'))body=o;});
 assert(body,id);
 m.applyIslandGarment(scene);
 const origPositions=body.geometry.getAttribute('position'),originalIndex=Array.from(body.geometry.index.array);
 const roles=()=>new Set(Array.from(body.geometry.index.array).map(i=>role(body.geometry,i)));
 const original=roles(),identity=['face','eyes','hands','hair_cap'].filter(k=>original.has(k));
 assert(identity.includes('face')&&identity.includes('hands')&&identity.includes('hair_cap'),id);
 const shapeDigests=new Set();
 for(const look of all){
  m.applyIslandGarment(scene,look);
  const replacement=body.children.filter(o=>o.userData.islandGarment);
  assert.equal(replacement.length,1,id+look);
  const [piece]=replacement,after=roles();
  assert.equal(piece.skeleton,body.skeleton,look);
  assert.equal(body.geometry.getAttribute('position'),origPositions,look);
  assert(identity.every(k=>after.has(k)),id+': identity parts');
  assert(['shirt','sleeves','waist','shirt_front','tie','lapels','cuffs','coat_tails'].every(k=>!after.has(k)),id+': authored shirt still present');
  const pos=piece.geometry.getAttribute('position');
  const hash=createHash('sha256').update(Buffer.from(pos.array.buffer,pos.array.byteOffset,pos.array.byteLength)).digest('hex');
  assert(!shapeDigests.has(hash),id+': duplicate shape '+look);
  shapeDigests.add(hash);
  if(!ids.includes(look))historical.update(id+'|'+look+'|'+hash+'\n');
  else{
   const skin=piece.geometry.getAttribute('skinIndex'),weight=piece.geometry.getAttribute('skinWeight');
   const extent=new m.Box3().setFromBufferAttribute(pos).getSize(new m.Vector3());
   assert([extent.x,extent.y,extent.z].every(x=>Number.isFinite(x)&&x>0&&x<2),look);
   assert(pos.count>300&&pos.count<16000,look);
   for(let i=0;i<weight.count;i++){
    assert(Math.abs(weight.getX(i)+weight.getY(i)+weight.getZ(i)+weight.getW(i)-1)<.002,id+look);
    assert(skin.getX(i)>=0&&skin.getX(i)<body.skeleton.bones.length,id+look);
   }
  }
  checked++;
 }
 m.applyIslandGarment(scene);
 assert.deepEqual(Array.from(body.geometry.index.array),originalIndex,id);
 assert(!body.children.some(o=>o.userData.islandGarment),id);
 m.disposeIslandGarment(scene);
}
assert.equal(historical.digest('hex'),'49a4dab8c965859f919dadf10029ec621ad1296b6b3eef3aff11fb7d411bd8e2','all established geometry across the 26 protagonist GLBs');
assert.equal(checked,26*(412+17));
console.log(`PASS ${checked} exact garment replacements; old 412 identical and all 17 new look shapes distinct.`);

const mirror={x:3,z:2};
for(const month of [3,6,9,11]){
 const now=new Date(2026,month,5,11).valueOf();
 const origin=m.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Tester',avatar:'magic-minato'},now);
 const world=m.getIslandForState(origin),hall=world.entities.find(v=>v.id==='hall');
 const {x,z}=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const start={...origin,position:{x,z},
  coins:100+ids.reduce((n,id)=>n+m.LOOKS[id].price,0),
  gathered:Object.fromEntries(world.entities.filter(v=>v.item).slice(0,5).map(v=>[v.id,1])),
  recipeJournal:{version:1,made:m.DISH_IDS.slice(0,2)}};
 const plots=m.listConstructionParcels(start,m.CLOTHES);
 const built=plots.map(({lot})=>m.prepareFacilityConstruction(start,m.constructionChoice(start,m.CLOTHES,lot))).find(v=>v.code==='built');
 assert(built&&built.route.length>1);
 let state={...built.next,position:built.door};
 for(const id of ids){
  const q=m.clothesQuote(state,id);
  assert.equal(q.price,wave[id].price,id);
  const bought=m.confirmClothes(state,mirror,q);
  assert.equal(bought.code,'bought',id);
  assert.equal(bought.next.coins,state.coins-q.price,id);
  state=m.readIslandSave(m.writeIslandSave(bought.next));
  assert.equal(state.clothesWardrobe.wear,id);
  assert.equal(m.confirmClothes(state,mirror,q).code,'stale');
  const removed=m.confirmClothes(state,mirror,m.clothesQuote(state,'none'));
  assert.equal(removed.code,'removed');
  const rewear=m.confirmClothes(removed.next,mirror,m.clothesQuote(removed.next,id));
  assert.equal(rewear.code,'equipped');
  assert.equal(rewear.next.coins,state.coins);
  state=m.readIslandSave(m.writeIslandSave(rewear.next));
  assert.equal(state.clothesWardrobe.wear,id);
 }
 assert.deepEqual(state.clothesWardrobe.owned,[...ids]);
}
console.log('PASS JA/EN/reading labels, 17 distinct shop icons, and exact purchases/ownership/re-equip/save in four seasons.');
