import assert from 'node:assert/strict';
import {build} from 'esbuild';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
import {CALLINGS,ORIGINS} from '${dir}/content';
import {startAdventure,defaultCharacter,advance,maxHp,maxFocus} from '${dir}/state';
import {adventureTransition as go} from '${dir}/engine';
import {validHomestead,homesteadStep,HOMESTEAD_SITES,HOMESTEAD_RESOURCES,fieldXY,fieldCell,homesteadExpansion,homesteadTaxDue,homesteadStorageView,homesteadNearbyStorage,homesteadCarried,HOMESTEAD_STORAGE_GOODS,homesteadKitchenView,homesteadNearbyKitchen,homesteadMealCost,homesteadMealYield,homesteadMealKnown,homesteadCanMeal,homesteadHenView,homesteadHenFacilities,homesteadHenActors,homesteadHenFixtureLocked,homesteadFurnitureLayers} from '${dir}/homestead';
import {MEAL_IDS,mealRecipe,mealEffect} from '${dir}/provisions';
import {loadAdventures,saveAdventure} from '${dir}/save';
import {yardSide,yardRooms,cellAt,structurePiece,owner,edgeId} from '${dir}/plot';
export {CALLINGS,ORIGINS,loadAdventures,saveAdventure,startAdventure,defaultCharacter,go,advance,maxHp,maxFocus,validHomestead,homesteadStep,HOMESTEAD_SITES,HOMESTEAD_RESOURCES,fieldXY,fieldCell,homesteadExpansion,homesteadTaxDue,homesteadStorageView,homesteadNearbyStorage,homesteadCarried,HOMESTEAD_STORAGE_GOODS,homesteadKitchenView,homesteadNearbyKitchen,homesteadMealCost,homesteadMealYield,homesteadMealKnown,homesteadCanMeal,homesteadHenView,homesteadHenFacilities,homesteadHenActors,homesteadHenFixtureLocked,homesteadFurnitureLayers,MEAL_IDS,mealRecipe,mealEffect,yardSide,yardRooms,cellAt,structurePiece,owner,edgeId};
`},bundle:true,write:false,platform:'node',resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],format:'esm',loader:{'.css':'empty','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl'},define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}'}});
const {CALLINGS,ORIGINS,loadAdventures,saveAdventure,startAdventure,defaultCharacter,go,advance,maxHp,maxFocus,validHomestead,homesteadStep,HOMESTEAD_SITES,HOMESTEAD_RESOURCES,fieldXY,fieldCell,homesteadExpansion,homesteadTaxDue,homesteadStorageView,homesteadNearbyStorage,homesteadCarried,HOMESTEAD_STORAGE_GOODS,homesteadKitchenView,homesteadNearbyKitchen,homesteadMealCost,homesteadMealYield,homesteadMealKnown,homesteadCanMeal,homesteadHenView,homesteadHenFacilities,homesteadHenActors,homesteadHenFixtureLocked,homesteadFurnitureLayers,MEAL_IDS,mealRecipe,mealEffect,yardSide,yardRooms,cellAt,structurePiece,owner,edgeId}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const distance=(a,b)=>{const p=fieldXY(a),q=fieldXY(b);return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)};
let s=startAdventure({...defaultCharacter(),name:'Hana',fieldRules:{weather:false,tactical:false,safeWalk:true}},'homestead','homestead');
let operations=0;const storage=new Map();globalThis.window={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};assert.equal(saveAdventure(s,null),'saved');
const act=(operation,extra={})=>{const a={type:'homestead',operation,revision:s.revision,...extra};const n=go(s,a);assert.notEqual(n,s,'Rejected '+JSON.stringify(a)+' '+s.homestead.stage);assert(validHomestead(n),'Invalid homestead after '+operation);assert.equal(saveAdventure(n,s.revision),'saved','Save failed '+operation);assert.deepEqual(loadAdventures()[0],n);s=n;operations++};
const reject=(operation,extra={})=>assert.equal(go(s,{type:'homestead',operation,revision:s.revision,...extra}),s);
const walk=(target,dist=1)=>{const h=s.homestead,queue=[[h.cell,[]]],seen=new Set([h.cell]);while(queue.length){const [cell,ds]=queue.shift();if(distance(cell,target)<=dist){for(const direction of ds)act('step',{direction});return}for(let direction=0;direction<4;direction++){const b=homesteadStep({...h,cell},direction);if(b<0||seen.has(b))continue;seen.add(b);queue.push([b,[...ds,direction]]);}}throw Error('No path '+h.cell+' to '+target)};
assert(validHomestead(s));assert.equal(s.homestead.stage,'walk');assert.equal(go(s,{type:'travel',direction:0}),s);reject('tax',{quote:2});reject('harvest',{resource:HOMESTEAD_RESOURCES[0].id});reject('step',{revision:s.revision+1,direction:0});
act('step',{direction:0});
const wood=s.goods.timber;
for(const r of [...HOMESTEAD_RESOURCES.filter(r=>r.kind==='wood').slice(0,4),HOMESTEAD_RESOURCES.find(r=>r.kind==='fruit'),HOMESTEAD_RESOURCES.find(r=>r.kind==='mushroom')]){walk(r.cell);act('harvest',{resource:r.id});reject('harvest',{resource:r.id});}
assert.equal(s.goods.timber,wood+20);assert.equal(s.homestead.stage,'camp');
for(const [operation,site] of [['camp','camp'],['cook','camp'],['bedroll','bedroll'],['rest','bedroll'],['water','spring'],['combat','foe']]){walk(HOMESTEAD_SITES[site]);act(operation);}
assert(s.delve?.encounter?.enemies.length);for(let i=0;i<90&&s.delve;i++){const n=go(s,{type:'auto-combat',target:0});assert.notEqual(n,s,'combat turn rejected');assert.equal(saveAdventure(n,s.revision),'saved','combat save');s=n;}assert.equal(s.homestead.stage,'floor');assert(validHomestead(s));
walk(HOMESTEAD_SITES.build);for(const op of ['floor','walls','door','furnish'])act(op);
assert(yardRooms(s.homestead.yard).some(r=>r.cells.length===4&&r.roofHeight!==null));walk(HOMESTEAD_SITES.post);act('deed');assert.equal(homesteadTaxDue(s),2);reject('tax',{quote:1});const gold=s.gold;act('tax',{quote:2});assert.equal(s.gold,gold-2);
walk(HOMESTEAD_SITES.road,0);act('exit');assert.equal(s.homestead.stage,'complete');assert(!s.homestead.active);act('enter');assert(s.homestead.active);walk(HOMESTEAD_SITES.post);
const old=structuredClone(s.homestead.yard),graduated=structuredClone(s);
reject('lay-floor',{cell:HOMESTEAD_SITES.post});
// Model only: independently audit the deed expansion price/shape with a funded state,
// rather than burdening a fresh browser tutorial with repeating weekly income.
s.gold=1000;s.goods.timber=100;
for(const side of [7,9,11,13,15]){const q=homesteadExpansion(s.homestead);assert.equal(q.side,side);const arrears=structuredClone(s);arrears.time+=7*24;arrears.lastMealAt=arrears.time;arrears.frontier.hydration=arrears.time;assert(homesteadTaxDue(arrears)>0);assert.equal(go(arrears,{type:'homestead',operation:'expand',target:side,quote:q.gold,revision:arrears.revision}),arrears);reject('expand',{target:side,quote:q.gold-1});const g=s.gold,w=s.goods.timber;act('expand',{target:side,quote:q.gold});assert.equal(yardSide(s.homestead.yard.plot),side);assert.equal(s.gold,g-q.gold);assert.equal(s.goods.timber,w-q.timber);assert.deepEqual(s.homestead.yard.plot.slice(0,25),old.plot);assert.deepEqual(s.homestead.yard.walls,old.walls);}
assert.equal(homesteadExpansion(s.homestead),null);
walk(HOMESTEAD_RESOURCES[0].cell);reject('lay-floor',{cell:HOMESTEAD_RESOURCES[0].cell});reject('lay-bed',{cell:HOMESTEAD_RESOURCES[0].cell});
walk(fieldCell(14,14),1);act('lay-floor',{cell:fieldCell(14,14)});assert.equal(s.homestead.yard.plot[cellAt(14,14,15)][0],0);
walk(HOMESTEAD_SITES.post);s.time+=7*24;s.frontier.hydration=s.time;s.lastMealAt=s.time;assert(homesteadTaxDue(s)>0);const due=homesteadTaxDue(s);const g=s.gold;const poor=structuredClone(s);poor.gold=0;assert.equal(go(poor,{type:'homestead',operation:'tax',quote:due,revision:poor.revision}),poor);act('tax',{quote:due});assert.equal(s.gold,g-due);assert.equal(homesteadTaxDue(s),0);
s.gold=0;s.homestead.taxNextDay=s.homestead.deedDay;const debt=homesteadTaxDue(s);const regrown=HOMESTEAD_RESOURCES[0];walk(regrown.cell);const woodBefore=s.goods.timber;act('harvest',{resource:regrown.id});assert.equal(s.goods.timber,woodBefore+5);walk(HOMESTEAD_SITES.road,0);act('exit');const persisted=structuredClone(s.homestead.yard);act('enter');assert.equal(homesteadTaxDue(s),debt);assert.deepEqual(s.homestead.yard,persisted);walk(HOMESTEAD_SITES.post);const spare=s.goods.timber;act('sell-timber');assert.equal(s.gold,3);assert.equal(s.goods.timber,spare-3);assert.equal(homesteadTaxDue(s),debt);
const malformed=structuredClone(s);malformed.homestead.regrowth.fake=1;assert(!validHomestead(malformed));const conflicted=structuredClone(s);conflicted.tutorial={stage:'walk',cell:12,direction:2};assert(!validHomestead(conflicted));const oldSave=startAdventure({...defaultCharacter(),name:'Legacy'},'old',true);assert(!oldSave.homestead&&validHomestead(oldSave));
console.log('Homestead model successfully completed real harvest/camp/cooking/rest/combat/house/deed/tax/return, 5→15, stable original house, distant annex, weekly tax; '+operations+' accepted actions');

let variants=0;
for(const calling of Object.keys(CALLINGS))for(const origin of Object.keys(ORIGINS)){
 const fresh=startAdventure({...defaultCharacter(),name:'Variant',calling,origin,fieldRules:{weather:false,tactical:false,safeWalk:true}},'variant','homestead');
 // Validate real progression from new state without preloading any reward or resource.
 let v=fresh;
 const run=(operation,opts={})=>{const n=go(v,{type:'homestead',operation,revision:v.revision,...opts});if(n===v)throw new Error(calling+' '+origin+' rejected '+operation);assert(validHomestead(n));v=n;};
 const travel=(target,dist=1)=>{const h=v.homestead,queue=[[h.cell,[]]],seen=new Set([h.cell]);while(queue.length){const [cell,ds]=queue.shift();if(distance(cell,target)<=dist){for(const direction of ds)run('step',{direction});return}for(let direction=0;direction<4;direction++){const n=homesteadStep({...h,cell},direction);if(n<0||seen.has(n))continue;seen.add(n);queue.push([n,[...ds,direction]]);}}throw Error('No path')};
 run('step',{direction:0});
 for(const r of [...HOMESTEAD_RESOURCES.filter(r=>r.kind==='wood').slice(0,4),HOMESTEAD_RESOURCES.find(r=>r.kind==='fruit'),HOMESTEAD_RESOURCES.find(r=>r.kind==='mushroom')]){travel(r.cell);run('harvest',{resource:r.id});}
 for(const [op,site] of [['camp','camp'],['cook','camp'],['bedroll','bedroll'],['rest','bedroll'],['water','spring'],['combat','foe']]){travel(HOMESTEAD_SITES[site]);run(op);}
 for(let i=0;i<90&&v.delve;i++){const n=go(v,{type:'auto-combat',target:0});assert.notEqual(n,v);v=n;}
 assert.equal(v.homestead.stage,'floor',calling+' '+origin+' fails combat');
 travel(HOMESTEAD_SITES.build);for(const op of ['floor','walls','door','furnish'])run(op);
 travel(HOMESTEAD_SITES.post);run('deed');run('tax',{quote:homesteadTaxDue(v)});
 travel(HOMESTEAD_SITES.road,0);run('exit');assert.equal(v.homestead.stage,'complete');variants++;
}
console.log('Fresh character origins/callings proven:',variants);


// W134: funded model after legitimate graduation and expansion; independently
// exercise all shared material costs and each orientation with exact storage.
s.goods.timber=100;s.goods.ore=100;
const first=fieldCell(10,10),second=fieldCell(11,10),third=fieldCell(10,11);
for(const [cell,material] of [[first,1],[second,2],[third,1]]){
 walk(cell,0);const before=s.goods.ore,piece=structurePiece(material,0);
 act('place-piece',{cell,piece});assert.equal(s.goods.ore,before-(material===2?2:1));reject('place-piece',{cell,piece});
}
walk(fieldCell(10,9),0);
const before=s.goods.timber;act('place-piece',{cell:first,piece:10000188});
assert.equal(s.goods.timber,before-3);
assert.equal(owner(s.homestead.yard.plot,cellAt(11,10,15)),cellAt(10,10,15));
reject('rotate-piece',{cell:first,direction:1,expected:10000189});
act('rotate-piece',{cell:first,direction:1,expected:10000188});assert.equal(s.goods.timber,before-3);
assert.equal(owner(s.homestead.yard.plot,cellAt(10,11,15)),cellAt(10,10,15));
reject('step',{direction:2});
act('remove-piece',{cell:first});assert.equal(s.goods.timber,before);
reject('place-piece',{cell:first,piece:999});
act('place-piece',{cell:first,piece:10000128+3});assert.equal(s.goods.timber,before-2);
act('remove-piece',{cell:first});assert.equal(s.goods.timber,before);
const ore=s.goods.ore;act('wall-place',{cell:first,edge:1,material:2});assert.equal(s.goods.ore,ore-2);
act('wall-remove',{cell:first,edge:1});assert.equal(s.goods.ore,ore);
walk(fieldCell(6,4),0);reject('place-piece',{cell:fieldCell(6,3),piece:4});reject('wall-place',{cell:fieldCell(6,4),edge:-5,material:1});
const wrong=structuredClone(s);wrong.homestead.yard.plot[cellAt(6,3,15)]=[4];assert(!validHomestead(wrong));
walk(fieldCell(11,3),0);act('exit');act('enter');assert.deepEqual(s.homestead.yard.plot[cellAt(10,10,15)],[4]);
console.log('W134 advanced material/furniture footprints, costs, orientation, collision, reserved road, travel, exact save: PASS');

// Enumerate the W134 and W136 exposed items with fixed expected costs and two-cell widths
// independently of the shared orientation helper.
walk(fieldCell(10,9),0);
const furniture=[[32,2,1],[10000004,2,1],[10000036,3,2],[10000032,2,1],[10000128,2,1],[10000184,3,2],[10000196,2,1],[10000216,2,1],[10000188,3,2],[10000112,2,1],[10000192,2,1],[10000152,2,1],[10000148,3,2]];
let placements=0;
for(const [id,cost,span] of furniture)for(let facing=0;facing<4;facing++){
 const timber=s.goods.timber;act('place-piece',{cell:first,piece:id+facing});assert.equal(s.goods.timber,timber-cost);
 const index=cellAt(10,10,15);assert.equal(owner(s.homestead.yard.plot,index),index);
 if(span===2)assert.equal(owner(s.homestead.yard.plot,facing%2?cellAt(10,11,15):cellAt(11,10,15)),index);
 const layer=homesteadFurnitureLayers(s.homestead).find(v=>v.cell===first);
 assert.deepEqual(layer,{cell:first,depthCell:span===2?(facing%2?fieldCell(10,11):fieldCell(11,10)):first,piece:id+facing});

 reject('place-piece',{cell:first,piece:id+facing});reject('step',{direction:2});
 act('remove-piece',{cell:first});assert.equal(s.goods.timber,timber);assert.equal(owner(s.homestead.yard.plot,index),-1);placements++;
}
const invalidStock=structuredClone(s);invalidStock.goods.timber=0;
assert.equal(go(invalidStock,{type:'homestead',operation:'place-piece',cell:first,piece:10000188,revision:invalidStock.revision}),invalidStock);
reject('place-piece',{cell:fieldCell(0,0),piece:0});
console.log('W134/W136/W138 catalog independent 13 × 4 placements, all cost and collision / reclaim receipts:',placements);

// Corrupted newly introduced fields cannot pass the homestead save validator.
const invalidFurniture=structuredClone(s);
invalidFurniture.homestead.yard.plot[cellAt(6,3,15)]=[0,32];assert(!validHomestead(invalidFurniture));
const invalidWall=structuredClone(s);invalidWall.homestead.yard.walls[edgeId(cellAt(7,4,15),-5,15)]={material:1,kind:'wall'};
assert(!validHomestead(invalidWall));
const invalidEmptyFloor=structuredClone(s);invalidEmptyFloor.homestead.yard.plot[cellAt(12,12,15)]=[32];assert(!validHomestead(invalidEmptyFloor));
console.log('W134 rejects malformed new furnishings/walls on road or missing floors');

// W135: independent physical storage model, with all quantity and preservation
// assertions tied to the exact carried + furniture-local original quantities.
const chest=10000128,cabinet=10000032;
const transfer=(deposit,cell,expected,good,amount)=>act(deposit?'storage-deposit':'storage-withdraw',{cell,expected,good,amount});
const deny=(deposit,cell,expected,good,amount)=>reject(deposit?'storage-deposit':'storage-withdraw',{cell,expected,good,amount});
const total=(good,cell)=>homesteadCarried(s,good)+(s.homestead.storage?.[cell]?.[good]??0);
const a=fieldCell(10,10),b=fieldCell(11,10);
walk(fieldCell(10,9),0);act('place-piece',{cell:a,piece:chest});
assert.equal(homesteadStorageView(s,a).capacity,16);
assert.deepEqual(homesteadNearbyStorage(s).map(v=>v.cell),[a]);
const originalWood=total('timber',a),beforeStock=structuredClone(s);
transfer(true,a,chest,'timber',16);
assert.equal(s.homestead.storage[a].timber,16);
assert.equal(total('timber',a),originalWood);
for(const k of ['time','gold','workshop','lastMealAt','hp','focus','fatigue','frontier','businessAccounts'])assert.deepEqual(s[k],beforeStock[k],k+' unchanged by transfer');
assert.equal(s.homestead.taxNextDay,beforeStock.homestead.taxNextDay);
assert.equal(s.homestead.taxPaid,beforeStock.homestead.taxPaid);
assert.equal(homesteadStorageView(s,a).free,0);
for(const bad of [0,-1,1.5,NaN,Infinity,17,1_000_000,undefined,'1'])deny(true,a,chest,'timber',bad);
deny(true,a,chest,'timber',1);deny(false,a,chest,'timber',17);deny(false,a,chest,'ore',1);deny(false,a,chest,'unknown',1);
deny(false,a,chest+1,'timber',1);
reject('storage-withdraw',{cell:a,expected:chest,good:'timber',amount:1,revision:s.revision-1});
reject('remove-piece',{cell:a});
act('rotate-piece',{cell:a,direction:3,expected:chest});assert.equal(s.homestead.storage[a].timber,16);
deny(false,a,chest,'timber',1);
transfer(false,a,chest+3,'timber',4);assert.equal(total('timber',a),originalWood);
assert.equal(s.homestead.storage[a].timber,12);
act('wall-place',{cell:a,edge:-5,material:0});assert.equal(homesteadStorageView(s,a),null);
deny(false,a,chest+3,'timber',1);deny(true,a,chest+3,'ore',1);
act('wall-door',{cell:a,edge:-5});assert.equal(homesteadStorageView(s,a),null);deny(false,a,chest+3,'timber',1);
act('wall-toggle',{cell:a,edge:-5});assert(homesteadStorageView(s,a));act('wall-remove',{cell:a,edge:-5});
walk(fieldCell(11,9),0);assert.equal(homesteadStorageView(s,a),null);deny(false,a,chest+3,'timber',1);
act('place-piece',{cell:b,piece:cabinet+2});assert.equal(homesteadStorageView(s,b).capacity,12);
deny(true,b,cabinet+2,'timber',1);
const food=['berry','mushroom','grain','fish','meat','ration','honey','egg','vegetable'];
// Model-only funding after the legitimate tutorial for exhaustive food types.
for(const g of food){if(g==='mushroom')s.homestead.mushrooms=2;else s.goods[g]=2;}
for(const g of food){const qty=total(g,b);transfer(true,b,cabinet+2,g,1);assert.equal(total(g,b),qty);assert.equal(s.homestead.storage[b][g],1);}
assert.equal(homesteadStorageView(s,b).count,9);assert.equal(s.homestead.storage[a].timber,12);
for(const g of ['berry','grain','fish'])transfer(true,b,cabinet+2,g,1);
assert.equal(homesteadStorageView(s,b).count,12);deny(true,b,cabinet+2,'meat',1);
for(const g of ['berry','grain','fish'])transfer(false,b,cabinet+2,g,1);
assert.equal(homesteadStorageView(s,b).count,9);
const carriedFull=structuredClone(s);carriedFull.goods.berry=Number.MAX_SAFE_INTEGER;assert.equal(go(carriedFull,{type:'homestead',operation:'storage-withdraw',cell:b,expected:cabinet+2,good:'berry',amount:1,revision:carriedFull.revision}),carriedFull);
const capCase=structuredClone(s);capCase.homestead.mushrooms=40;assert.equal(go(capCase,{type:'homestead',operation:'storage-withdraw',cell:b,expected:cabinet+2,good:'mushroom',amount:1,revision:capCase.revision}),capCase);
const unreached=structuredClone(s);unreached.homestead.active=false;assert.equal(go(unreached,{type:'homestead',operation:'storage-withdraw',cell:b,expected:cabinet+2,good:'berry',amount:1,revision:unreached.revision}),unreached);
const corrupted=[h=>{h.storage={}},h=>{h.storage[a].timber=-1},h=>{h.storage[a].timber=17},h=>{h.storage[a].berry=5},h=>{h.storage[b].ore=1},h=>{h.storage[0]={timber:1}},h=>{h.storage['01']={timber:1}},h=>{h.storage[b]={}},h=>{h.storage[a].unknown=1},h=>{h.storage[a].timber=1.5},h=>{h.storage[b]=[]},h=>{h.storage=null}];
for(const change of corrupted){const invalid=structuredClone(s);change(invalid.homestead);assert(!validHomestead(invalid));}
walk(HOMESTEAD_SITES.road,0);act('exit');const contents=structuredClone(s.homestead.storage);deny(false,b,cabinet+2,'berry',1);act('enter');
assert.deepEqual(s.homestead.storage,contents);
walk(fieldCell(11,9),0);for(const g of food){const qty=total(g,b);transfer(false,b,cabinet+2,g,1);assert.equal(total(g,b),qty);}
assert(!s.homestead.storage[b]);act('remove-piece',{cell:b});
walk(fieldCell(10,9),0);transfer(false,a,chest+3,'timber',12);assert.equal(s.homestead.storage,undefined);
for(const g of HOMESTEAD_STORAGE_GOODS){
 if(g==='mushroom')s.homestead.mushrooms=Math.max(1,s.homestead.mushrooms);else s.goods[g]=Math.max(1,s.goods[g]);
 const qty=total(g,a);transfer(true,a,chest+3,g,1);assert.equal(total(g,a),qty);transfer(false,a,chest+3,g,1);assert.equal(total(g,a),qty);
}
assert.equal(s.homestead.storage,undefined);act('remove-piece',{cell:a});
console.log('W135 storage model: two independent fixtures, 16/12 slots, all 19 goods, nine pantry foods, exact conservation, full/empty, invalid/stale/remote, walls/doors, loaded rotate/blocked removal, town return/save, 12 malformed states PASS');

// W135: hold a chest across expansion from 5→7→9 using the actual graduated
// state. Start from an empty local save book, not a replacement of another run.
s=structuredClone(graduated);storage.clear();s.goods.timber=100;s.gold=1000;assert.equal(saveAdventure(s,null),'saved');
const early=fieldCell(4,0);walk(fieldCell(5,0),0);act('lay-floor',{cell:early});act('place-piece',{cell:early,piece:chest+1});
transfer(true,early,chest+1,'timber',3);act('wall-place',{cell:early,edge:1,material:0});assert.equal(homesteadStorageView(s,early),null);deny(false,early,chest+1,'timber',1);act('wall-remove',{cell:early,edge:1});assert(homesteadStorageView(s,early));
const oldStore=structuredClone(s.homestead.storage);
walk(HOMESTEAD_SITES.post);
for(const target of [7,9]){
 const q=homesteadExpansion(s.homestead);act('expand',{target,quote:q.gold});assert.deepEqual(s.homestead.storage,oldStore);
}
walk(fieldCell(5,0),0);assert.equal(homesteadStorageView(s,early).stock.timber,3);transfer(false,early,chest+1,'timber',3);act('remove-piece',{cell:early});assert(!s.homestead.storage);
console.log('W135 stored goods keep the original field cell across 5→7→9 and exact save reloads PASS');

// W136: independently fund the post-tutorial model to isolate transactions.
// The fresh browser proves acquisition legitimately, without state editing.
s=structuredClone(graduated);storage.clear();s.goods.timber=100;s.gold=1000;assert.equal(saveAdventure(s,null),'saved');
walk(HOMESTEAD_SITES.post);const kitchenExpansion=homesteadExpansion(s.homestead);act('expand',{target:kitchenExpansion.side,quote:kitchenExpansion.gold});
const potId=10000192,ovenId=10000112,tableId=10000188,pot=fieldCell(4,6),oven=fieldCell(6,4),table=fieldCell(5,5),tableEnd=fieldCell(6,5);
for(const [c,id] of [[pot,potId],[oven,ovenId],[table,tableId],[tableEnd,null]]){walk(c,0);act('lay-floor',{cell:c});}
for(const [c,id,stand] of [[pot,potId,fieldCell(3,6)],[oven,ovenId,fieldCell(7,4)],[table,tableId,fieldCell(5,4)]]){walk(stand,0);act('place-piece',{cell:c,piece:id});}
const prep=(cell,expected,meal)=>act('prepare-meal',{cell,expected,meal});
const badPrep=(cell,expected,meal,extra={})=>reject('prepare-meal',{cell,expected,meal,...extra});
const dinner=(cell,expected,meal)=>act('table-meal',{cell,expected,meal});
const badDinner=(cell,expected,meal)=>reject('table-meal',{cell,expected,meal});
walk(fieldCell(3,6),0);assert.equal(homesteadKitchenView(s,pot).kind,'pot');
assert.equal(homesteadKitchenView(s,oven),null);badPrep(oven,ovenId,'ridge-bread');badPrep(pot,potId,'herb-pie');badPrep(pot,potId,'unknown');badPrep(pot,potId+1,'meadow-ration');badPrep(pot,potId,'meadow-ration',{revision:s.revision-1});badDinner(pot,potId,'ration');
const raw=structuredClone(s);raw.homestead.mushrooms=0;assert.equal(go(raw,{type:'homestead',operation:'prepare-meal',cell:pot,expected:potId,meal:'meadow-ration',revision:raw.revision}),raw);
const overflow=structuredClone(s);overflow.goods.ration=Number.MAX_SAFE_INTEGER;assert.equal(go(overflow,{type:'homestead',operation:'prepare-meal',cell:pot,expected:potId,meal:'meadow-ration',revision:overflow.revision}),overflow);
const packed=structuredClone(s);assert(homesteadCanMeal(s,pot,potId,'meadow-ration',false));prep(pot,potId,'meadow-ration');
assert.equal(s.goods.ration,packed.goods.ration+1);assert.equal(s.goods.timber,packed.goods.timber-1);assert.equal(s.goods.berry,packed.goods.berry-1);assert.equal(s.homestead.mushrooms,packed.homestead.mushrooms-1);assert.equal(s.time,packed.time+1);assert.equal(s.lastMealAt,packed.lastMealAt);assert.equal(s.gold,packed.gold);assert.equal(s.counters.crafted,packed.counters.crafted+1);badPrep(pot,potId,'meadow-ration');
act('wall-place',{cell:pot,edge:-1,material:0});assert.equal(homesteadKitchenView(s,pot),null);badPrep(pot,potId,'meadow-ration');act('wall-door',{cell:pot,edge:-1});assert.equal(homesteadKitchenView(s,pot),null);act('wall-toggle',{cell:pot,edge:-1});assert(homesteadKitchenView(s,pot));act('wall-remove',{cell:pot,edge:-1});
// Every recipe belongs to exactly one real station. Portable dishes retain
// the existing regional recipe IDs, knowledge gate, cap and timed effects.
const potMeals=homesteadKitchenView(s,pot).meals.filter(id=>id!=='meadow-ration');walk(fieldCell(7,4),0);const ovenMeals=homesteadKitchenView(s,oven).meals;
act('wall-place',{cell:oven,edge:1,material:0});assert.equal(homesteadKitchenView(s,oven),null);badPrep(oven,ovenId,'bell-bento');act('wall-remove',{cell:oven,edge:1});assert(homesteadKitchenView(s,oven));
assert.equal(new Set([...potMeals,...ovenMeals]).size,MEAL_IDS.length);assert.deepEqual([...potMeals,...ovenMeals].sort(),[...MEAL_IDS].sort());
let testedRecipes=0,lockedRecipes=0;
const towns={academy:[0,0],grove:[-1,0],coast:[1,0],alpine:[0,-1],ember:[0,1],sky:[1,-1]};
for(const [c,id,recipes,stand] of [[pot,potId,potMeals,fieldCell(3,6)],[oven,ovenId,ovenMeals,fieldCell(7,4)]]){
 walk(stand,0);
 for(const meal of recipes){const cost=homesteadMealCost(meal);assert.deepEqual(cost,{...mealRecipe(meal).cost,timber:1});
  const sample=structuredClone(s);for(const g of Object.keys(cost))sample.goods[g]=100;
  if(!homesteadMealKnown(sample,meal)){assert.equal(go(sample,{type:'homestead',operation:'prepare-meal',revision:sample.revision,cell:c,expected:id,meal}),sample);lockedRecipes++;
   // Prepared legal regional location, not a live save mutation: exercise each
   // recipe in its native biome and prove a locked recipe cannot be made elsewhere.
   const [x,y]=towns[mealRecipe(meal).biome];sample.location={world:'bellreach',x,y};sample.homeGate={...sample.location};
  }assert(homesteadMealKnown(sample,meal));testedRecipes++;
  const expected=homesteadMealYield(sample,meal),n=go(sample,{type:'homestead',operation:'prepare-meal',revision:sample.revision,cell:c,expected:id,meal});assert.notEqual(n,sample);assert.equal(n.journey.meals[meal],expected);
  for(const [g,amount] of Object.entries(cost))assert.equal(n.goods[g],sample.goods[g]-amount);
  assert.equal(n.time,sample.time+1);assert.equal(n.lastMealAt,sample.lastMealAt);assert.equal(n.counters.crafted,sample.counters.crafted+1);assert.equal(n.gold,sample.gold);assert(validHomestead(n));
  const full=structuredClone(sample);full.journey.meals[meal]=20;assert.equal(go(full,{type:'homestead',operation:'prepare-meal',revision:full.revision,cell:c,expected:id,meal}),full);
 }
}
assert.equal(testedRecipes,16);assert(lockedRecipes>0);
walk(fieldCell(3,6),0);s.goods.berry=3;s.goods.grain=3;s.goods.timber=100;
// Garden berry porridge is learned without regional travel.
const porridge='garden-berry-porridge',portionCount=homesteadMealYield(s,porridge);
prep(pot,potId,porridge);assert.equal(s.journey.meals[porridge],portionCount);
walk(fieldCell(6,6),0);assert.equal(homesteadKitchenView(s,tableEnd).anchor,table);assert.equal(homesteadKitchenView(s,table),null);
act('wall-place',{cell:tableEnd,edge:5,material:0});assert.equal(homesteadKitchenView(s,tableEnd),null);badDinner(tableEnd,tableId,porridge);act('wall-remove',{cell:tableEnd,edge:5});assert(homesteadKitchenView(s,tableEnd));
badDinner(table,tableId,porridge);badDinner(tableEnd,tableId+1,porridge);badPrep(tableEnd,tableId,porridge);
s.fatigue=3;s.hp=2;s.focus=1;const beforeDinner=structuredClone(s);dinner(tableEnd,tableId,porridge);
assert.equal(s.journey.meals[porridge],portionCount-1);assert.equal(s.lastMealAt,beforeDinner.time);assert.equal(s.time,beforeDinner.time);assert.equal(s.journey.meal.id,porridge);assert.equal(s.journey.meal.until,beforeDinner.time+16);assert.equal(mealEffect(s,'recovery'),2);assert.equal(s.hp,9);assert.equal(s.focus,5);assert.equal(s.fatigue,0);
const mealLedger=structuredClone(s.journey.meals),effect=structuredClone(s.journey.meal);walk(HOMESTEAD_SITES.road,0);act('exit');badDinner(tableEnd,tableId,porridge);act('enter');assert.deepEqual(s.journey.meals,mealLedger);assert.deepEqual(s.journey.meal,effect);
walk(fieldCell(6,6),0);assert.equal(homesteadNearbyKitchen(s).filter(v=>v.kind==='table').length,1);
const foodCount=s.goods.ration;s.fatigue=2;dinner(tableEnd,tableId,'ration');assert.equal(s.goods.ration,foodCount-1);assert.equal(s.fatigue,0);
const fed=structuredClone(s);fed.hp=maxHp(fed);fed.focus=maxFocus(fed);fed.fatigue=0;fed.lastMealAt=fed.time;assert.equal(go(fed,{type:'homestead',operation:'table-meal',cell:tableEnd,expected:tableId,meal:'ration',revision:fed.revision}),fed);
console.log('W136 pot/oven recipe partition, resource/fuel receipts, knowledge/cap gates, closed walls, stale/reach restrictions, table footprint/effects, travel/save: PASS');

// W137: actual cell farming, every type and each season, independently of town
// workshops and OneBlock. The browser below proves legitimate acquisition.
s=structuredClone(graduated);storage.clear();s.goods.timber=100;s.goods.seed=24;s.gold=1000;assert.equal(saveAdventure(s,null),'saved');
const plant=fieldCell(3,0),secondBed=fieldCell(4,0),stand=fieldCell(2,0);
walk(stand,0);const w=s.goods.timber;act('garden-build',{cell:plant});assert.equal(s.goods.timber,w-1);assert.deepEqual(s.homestead.garden,{[plant]:{}});
reject('garden-build',{cell:plant});reject('garden-build',{cell:stand});reject('garden-build',{cell:fieldCell(7,0)});reject('lay-floor',{cell:plant});reject('place-piece',{cell:plant,piece:0});reject('garden-sow',{cell:plant,crop:'mushroom'});reject('step',{direction:1});
const seed=s.goods.seed,when=s.time;act('garden-sow',{cell:plant,crop:'grain'});assert.equal(s.goods.seed,seed-1);assert.equal(s.time,when+1);assert.equal(s.homestead.garden[plant].crop.started,when);
reject('garden-sow',{cell:plant,crop:'herb'});reject('garden-remove',{cell:plant});reject('garden-water',{cell:plant,plantedAt:when});reject('garden-harvest',{cell:plant,plantedAt:when});
walk(HOMESTEAD_SITES.spring);act('garden-fill');assert.equal(s.homestead.gardenWater,6);reject('garden-fill');reject('garden-water',{cell:plant,plantedAt:when});
walk(stand,0);act('wall-place',{cell:plant,edge:-1,material:0});reject('garden-water',{cell:plant,plantedAt:when});act('wall-door',{cell:plant,edge:-1});reject('garden-water',{cell:plant,plantedAt:when});act('wall-toggle',{cell:plant,edge:-1});
const waterAt=s.time;act('garden-water',{cell:plant,plantedAt:when});assert.equal(s.time,waterAt+1);assert.equal(s.homestead.gardenWater,5);assert(s.homestead.garden[plant].crop.watered);reject('garden-water',{cell:plant,plantedAt:when});act('wall-remove',{cell:plant,edge:-1});
const planting=structuredClone(s.homestead.garden);walk(HOMESTEAD_SITES.post);const q=homesteadExpansion(s.homestead);act('expand',{target:q.side,quote:q.gold});assert.deepEqual(s.homestead.garden,planting);
walk(HOMESTEAD_SITES.road,0);act('exit');reject('garden-harvest',{cell:plant,plantedAt:when});assert.deepEqual(s.homestead.garden,planting);
// Model clock advancement outside the meadow; browser exercises actual town waits.
const journey=structuredClone(s.workshop);assert.equal(s.homestead.active,false);s.time=s.homestead.garden[plant].crop.ready;s.lastMealAt=s.time;s.frontier.hydration=s.time;act('enter');assert.deepEqual(s.workshop,journey);
walk(stand,0);const previous=s.goods.grain,harvests=s.counters.harvests;act('garden-harvest',{cell:plant,plantedAt:when});assert.equal(s.goods.grain,previous+4);assert.equal(s.counters.harvests,harvests+1);assert.deepEqual(s.homestead.garden[plant],{});reject('garden-harvest',{cell:plant,plantedAt:when});
// Reused field coordinates preserve each new planting's identity. Old crop
// operations cannot consume a new crop even with the current revision.
for(const kind of ['herb','vegetable','berry']){
 const old=s.goods[kind],oldSeed=s.goods.seed,start=s.time;act('garden-sow',{cell:plant,crop:kind});assert.equal(s.goods.seed,oldSeed-1);reject('garden-water',{cell:plant,plantedAt:when});reject('garden-harvest',{cell:plant,plantedAt:when});
 const growth=s.homestead.garden[plant].crop;assert.equal(growth.kind,kind);s.time=growth.ready;s.lastMealAt=s.time;s.frontier.hydration=s.time;
 act('garden-harvest',{cell:plant,plantedAt:start});assert(s.goods[kind]>=old+2);reject('garden-harvest',{cell:plant,plantedAt:start});
}
act('garden-remove',{cell:plant});assert.equal(s.homestead.garden,undefined);reject('garden-remove',{cell:plant});assert.equal(s.goods.timber,w-4); // 4 timber expansion, wall and door reclaimed
act('garden-build',{cell:plant});act('garden-sow',{cell:plant,crop:'grain'});
const planted=structuredClone(s);const badGarden=[h=>{h.garden={}},h=>{h.garden=null},h=>{h.garden=[]},h=>{h.garden['01']={}},h=>{h.garden[HOMESTEAD_SITES.spring]={}},h=>{h.garden[h.cell]={}},h=>{h.garden[fieldCell(13,13)]={}},h=>{h.garden[plant].crop.ready++},h=>{h.garden[plant].crop.bonus=99},h=>{h.garden[plant].crop.watered='true'},h=>{h.garden[plant].crop.kind='mushroom'},h=>{h.garden[plant].crop.started=s.time},h=>{h.garden[plant].crop.protected=true},h=>{h.garden[plant].example=1},h=>{h.gardenWater=7},h=>{h.gardenWater=-1},h=>{h.gardenWater=0},h=>{h.gardenWater=1.5},h=>{h.garden[secondBed]=structuredClone(h.garden[plant])}];
for(const corrupt of badGarden){const invalid=structuredClone(planted);corrupt(invalid.homestead);assert(!validHomestead(invalid));}
const collision=structuredClone(planted);collision.homestead.yard.plot[cellAt(3,0,7)]=[0];assert(!validHomestead(collision));
console.log('W137 garden: actual ground, four crop kinds, 6-use spring water, exact transactions, repeated replant/stale action, collision/wall/door/foreign lot/remote/occupied removal, 20 invalid saves, growth across estate expansion and town/clock PASS');
// All four seasonal durations and harvest values use independently stated
// expectations, without relying on cropHours/cropYield as the test oracle.
const seasonBase=structuredClone(graduated);seasonBase.goods.timber=20;seasonBase.goods.seed=1;seasonBase.homestead.cell=stand;
let seasonsProven=0;for(const [kind,hours,base] of [['grain',24,3],['herb',18,2],['vegetable',30,2],['berry',36,2]])for(let season=0;season<4;season++){
 let sample=structuredClone(seasonBase);sample.time=72+168*season;sample.lastMealAt=sample.time;sample.frontier.hydration=sample.time;sample.homestead.gardenWater=1;
 const step=(op,extra={})=>{const n=go(sample,{type:'homestead',operation:op,revision:sample.revision,cell:plant,...extra});assert.notEqual(n,sample);assert(validHomestead(n));sample=n;};
 step('garden-build');const begin=sample.time;step('garden-sow',{crop:kind});assert.equal(sample.homestead.garden[plant].crop.ready,begin+hours+[-2,-4,0,8][season]);assert.equal(sample.goods.seed,0);
 const raw=structuredClone(sample),old=sample.goods[kind];step('garden-water',{plantedAt:begin});assert.equal(sample.homestead.gardenWater,undefined);sample.time=sample.homestead.garden[plant].crop.ready;sample.lastMealAt=sample.time;sample.frontier.hydration=sample.time;step('garden-harvest',{plantedAt:begin});assert.equal(sample.goods[kind],old+base+1+Number(season===2));
 raw.time=raw.homestead.garden[plant].crop.ready;raw.lastMealAt=raw.time;raw.frontier.hydration=raw.time;assert.equal(go(raw,{type:'homestead',operation:'garden-water',revision:raw.revision,cell:plant,plantedAt:begin}),raw);const n=go(raw,{type:'homestead',operation:'garden-harvest',revision:raw.revision,cell:plant,plantedAt:begin});assert.equal(n.goods[kind],old+base+Number(season===2));seasonsProven++;
}console.log('W137 4 crops × 4 seasons exact unwatered/watered yields and durations:',seasonsProven);

// W138 real flock at the homestead, using existing poultry timings.
s=structuredClone(graduated);storage.clear();s.gold=100;s.goods.timber=100;s.goods.grain=20;assert.equal(saveAdventure(s,null),'saved');
walk(HOMESTEAD_SITES.post);let poultryExpand=homesteadExpansion(s.homestead);act('expand',{target:poultryExpand.side,quote:poultryExpand.gold});
const nest=fieldCell(5,5),nest2=fieldCell(6,5),feed=fieldCell(5,4),feed2=fieldCell(6,4),feedId=10000148,nestId=10000152;
for(const cell of [nest,nest2,feed,feed2]){walk(cell,0);act('lay-floor',{cell});}
walk(fieldCell(4,4),0);act('place-piece',{cell:feed,piece:feedId});
assert.equal(homesteadHenFacilities(s.homestead).capacity,0);reject('hen-adopt',{cell:feed,expected:feedId});
walk(fieldCell(4,5),0);act('place-piece',{cell:nest,piece:nestId});
walk(fieldCell(6,6),0);act('place-piece',{cell:nest2,piece:nestId+2});assert.equal(homesteadHenFacilities(s.homestead).capacity,2);
walk(fieldCell(4,4),0);const oldGold=s.gold,oldTime=s.time,oldTown=structuredClone(s.workshop);
act('hen-adopt',{cell:feed,expected:feedId});assert.equal(s.gold,oldGold-8);assert.equal(s.time,oldTime+1);assert.equal(s.homestead.hens.count,1);
reject('remove-piece',{cell:feed});reject('hen-adopt',{cell:feed,expected:feedId+1});
walk(fieldCell(7,4),0);assert.equal(homesteadHenView(s,feed2).anchor,feed);act('hen-adopt',{cell:feed2,expected:feedId});assert.equal(s.homestead.hens.count,2);reject('hen-adopt',{cell:feed2,expected:feedId});reject('remove-piece',{cell:feed2});
act('wall-place',{cell:feed2,edge:1,material:0});reject('hen-feed',{cell:feed2,expected:feedId});act('wall-door',{cell:feed2,edge:1});reject('hen-feed',{cell:feed2,expected:feedId});act('wall-toggle',{cell:feed2,edge:1});
const hensBefore=structuredClone(s),grain=s.goods.grain;act('hen-feed',{cell:feed2,expected:feedId});
const begin=s.homestead.hens.cared,ready=s.homestead.hens.cycle.ready;assert.equal(s.goods.grain,grain-2);assert.equal(s.time,begin+1);assert.equal(s.homestead.hens.cycle.eggs,3);assert.equal(s.homestead.hens.comfort,3);reject('hen-feed',{cell:feed2,expected:feedId});
assert.equal(homesteadHenActors(s.homestead).length,2);
act('wall-remove',{cell:feed2,edge:1});walk(fieldCell(4,5),0);reject('remove-piece',{cell:nest});reject('hen-collect',{cell:nest,expected:nestId,henCycle:begin});reject('hen-feed',{cell:nest,expected:nestId});assert(homesteadHenFixtureLocked(s.homestead,nest));
const fedFlock=structuredClone(s),badFlock=[h=>{h.hens.count=3},h=>{h.hens.comfort=0},h=>{h.hens.cared=s.time},h=>{h.hens.cycle.ready++},h=>{h.hens.cycle.eggs=99},h=>{h.hens.foo=1},h=>{h.hens.cycle.foo=1},h=>{h.yard.plot[cellAt(5,4,7)]=[0]},h=>{h.yard.plot[cellAt(5,5,7)]=[0]},h=>{h.hens=null}];
for(const corrupt of badFlock){const invalid=structuredClone(fedFlock);corrupt(invalid.homestead);assert(!validHomestead(invalid));}
walk(HOMESTEAD_SITES.road,0);act('exit');reject('hen-collect',{cell:nest,expected:nestId,henCycle:begin});s.time=ready;s.lastMealAt=s.time;s.frontier.hydration=s.time;act('enter');assert.deepEqual(s.workshop,oldTown);
walk(fieldCell(6,6),0);act('wall-place',{cell:nest2,edge:5,material:0});reject('hen-collect',{cell:nest2,expected:nestId+2,henCycle:begin});act('wall-remove',{cell:nest2,edge:5});
walk(fieldCell(4,5),0);const eggs=s.goods.egg;reject('hen-collect',{cell:nest,expected:nestId,henCycle:begin-1});act('hen-collect',{cell:nest,expected:nestId,henCycle:begin});assert.equal(s.goods.egg,eggs+3);reject('hen-collect',{cell:nest,expected:nestId,henCycle:begin});assert(!s.homestead.hens.cycle);
for(let season=0;season<4;season++){
 let sample=structuredClone(hensBefore);sample.time=72+168*season;sample.lastMealAt=sample.time;sample.frontier.hydration=sample.time;sample.homestead.hens.cared=sample.time-1;
 const now=sample.time,n=go(sample,{type:'homestead',revision:sample.revision,operation:'hen-feed',cell:feed2,expected:feedId});assert.notEqual(n,sample);assert.equal(n.homestead.hens.cycle.ready,now+[18,22,16,30][season]);assert.equal(n.homestead.hens.cycle.eggs,3);assert(validHomestead(n));
}
console.log('W138 actual nest and two-cell feed trough, 8G purchase, 1 grain per hen, 2 capacity, 4 seasonal cycles, 10 malformed saves, walls, occupied removal, stale and duplicate eggs, town/save isolation PASS');
// Starter estate never supports >1 hen, even with two physically built nests.
const starterPoultry=structuredClone(graduated);starterPoultry.homestead.yard.plot[cellAt(0,4,5)]=[0,feedId];
starterPoultry.homestead.yard.plot[cellAt(1,4,5)]=[0];
starterPoultry.homestead.yard.plot[cellAt(0,3,5)]=[0,nestId];
starterPoultry.homestead.yard.plot[cellAt(1,3,5)]=[0,nestId];
assert.equal(homesteadHenFacilities(starterPoultry.homestead).capacity,1);
const noGrain=structuredClone(hensBefore);noGrain.goods.grain=1;assert.equal(go(noGrain,{type:'homestead',revision:noGrain.revision,operation:'hen-feed',cell:feed2,expected:feedId}),noGrain);
const staleHen=structuredClone(hensBefore);assert.equal(go(staleHen,{type:'homestead',revision:staleHen.revision-1,operation:'hen-feed',cell:feed2,expected:feedId}),staleHen);
const fullEggs=structuredClone(fedFlock);fullEggs.time=fullEggs.homestead.hens.cycle.ready;fullEggs.goods.egg=Number.MAX_SAFE_INTEGER;assert.equal(go(fullEggs,{type:'homestead',revision:fullEggs.revision,operation:'hen-collect',cell:nest,expected:nestId,henCycle:begin}),fullEggs);
console.log('W138 first-estate cap, insufficient grain, stale revision and safe integer overflow PASS');
// Reuse the actual egg receipt produced above, not a fabricated egg balance.
const soupPot=fieldCell(1,5),eggChest=fieldCell(1,6);
for(const c of [soupPot,eggChest]){walk(c,0);act('lay-floor',{cell:c});}
walk(fieldCell(0,5),0);act('place-piece',{cell:soupPot,piece:potId});
walk(fieldCell(0,6),0);act('place-piece',{cell:eggChest,piece:chest});
walk(fieldCell(0,5),0);s.goods.herb=Math.max(1,s.goods.herb);const soupEgg=s.goods.egg;act('prepare-meal',{cell:soupPot,expected:potId,meal:'egg-soup'});assert.equal(s.goods.egg,soupEgg-1);assert.equal(s.journey.meals['egg-soup'],1);
walk(fieldCell(0,6),0);const storedEgg=s.goods.egg;act('storage-deposit',{cell:eggChest,expected:chest,good:'egg',amount:1});assert.equal(s.goods.egg,storedEgg-1);assert.equal(s.homestead.storage[eggChest].egg,1);act('storage-withdraw',{cell:eggChest,expected:chest,good:'egg',amount:1});assert.equal(s.goods.egg,storedEgg);assert(!s.homestead.storage?.[eggChest]);
console.log('W138 real produced eggs cooked in actual pot and conserved in actual storage, each saved and restored PASS');

console.log('W139 all 13 furniture families × 4 directions depth cell equals true frontmost footprint; original saved anchor and costs unchanged PASS');
