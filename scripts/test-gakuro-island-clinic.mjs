import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandClinic.ts';
export * from './src/mini-games/gakuro-island/islandDesignStudio.ts';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
for(const seed of ['ribbon-river','sunrise-mile','clover-shores'])for(const mode of ['real','play']){
 const time=new Date(2026,11,5,11).valueOf(),s=e.createIslandWithFacilityPlan({seed,mode,name:'Island',playerName:'Tester'},time),w=e.getIslandForState(s);
 const hall=w.entities.find(v=>v.id==='hall'),{x,z}=w.tiles.find(v=>e.canWalk(w,v)&&Math.abs(v.x-hall.x)+Math.abs(v.z-hall.z)===1);
 const initial={...s,position:{x,z}};
 assert.equal(e.islandFacilityDoor(w,e.CLINIC),undefined);
 const plots=e.listConstructionParcels(initial,e.CLINIC);
 assert.equal(e.prepareFacilityConstruction(initial,e.constructionChoice(initial,e.CLINIC,plots[0].lot)).code,'locked');
 const ready={...initial,gathered:Object.fromEntries(w.entities.filter(v=>v.item).slice(0,6).map(v=>[v.id,1])),recipeJournal:{version:1,made:e.DISH_IDS.slice(0,6)}};
 const built=plots.map(({lot})=>e.prepareFacilityConstruction(ready,e.constructionChoice(ready,e.CLINIC,lot))).find(v=>v.code==='built');
 assert(built&&built.route.length>1,seed+'/'+mode);
 for(let i=1;i<built.route.length;i++)assert(e.canStepIslandSurface(built.next,built.route[i-1],built.route[i]));
 const load=e.readIslandSave(e.writeIslandSave(built.next));assert(load);
 const map=e.getIslandForState(load);
 assert.equal(e.islandFacilityAt(map,built.door),e.CLINIC);
 assert.deepEqual(e.islandFacilityDoor(map,e.CLINIC),built.door);
 for(const key of ['coins','energy','inventory','position','bank','wardrobe'])assert.deepEqual(load[key],ready[key],key);
}
const dbData=new Map(),db={getItem:k=>dbData.get(k)??null,setItem:(k,v)=>dbData.set(k,v)},id={mode:'real',seed:'ribbon-river',createdAt:17};
assert.equal(e.nearClinicDesk(22),false);assert.equal(e.nearClinicDesk(12),true);
assert.equal(e.nextClinicRound(0,'circle'),0);assert.equal(e.nextClinicRound(0,'leaf'),1);
assert.equal(e.nextClinicRound(1,'triangle'),2);assert.equal(e.nextClinicRound(2,'star'),3);assert.equal(e.nextClinicRound(3,'star'),3);
assert.equal(e.saveClinicSticker(id,{...db,setItem(){throw Error('quota');}}),false);
assert.equal(e.clinicHasSticker(id,db),false);assert.equal(e.saveClinicSticker(id,db),true);
assert.equal(e.clinicHasSticker({...id,mode:'play'},db),false);
assert.equal(e.saveClinicSticker(id,{...db,setItem(){throw Error('Already recorded');}}),true);
console.log('PASS true clinic lot build, six authored-world sizes/modes, route preservation, saved door ID, clinic play and isolated sticker idempotence.');
