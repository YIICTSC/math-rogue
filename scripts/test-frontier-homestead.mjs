import assert from 'node:assert/strict';
import {build} from 'esbuild';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
import {CALLINGS,ORIGINS} from '${dir}/content';
import {startAdventure,defaultCharacter,advance} from '${dir}/state';
import {adventureTransition as go} from '${dir}/engine';
import {validHomestead,homesteadStep,HOMESTEAD_SITES,HOMESTEAD_RESOURCES,fieldXY,fieldCell,homesteadExpansion,homesteadTaxDue} from '${dir}/homestead';
import {loadAdventures,saveAdventure} from '${dir}/save';
import {yardSide,yardRooms,cellAt} from '${dir}/plot';
export {CALLINGS,ORIGINS,loadAdventures,saveAdventure,startAdventure,defaultCharacter,go,advance,validHomestead,homesteadStep,HOMESTEAD_SITES,HOMESTEAD_RESOURCES,fieldXY,fieldCell,homesteadExpansion,homesteadTaxDue,yardSide,yardRooms,cellAt};
`},bundle:true,write:false,platform:'node',resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],format:'esm',loader:{'.css':'empty','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl'},define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}'}});
const {CALLINGS,ORIGINS,loadAdventures,saveAdventure,startAdventure,defaultCharacter,go,advance,validHomestead,homesteadStep,HOMESTEAD_SITES,HOMESTEAD_RESOURCES,fieldXY,fieldCell,homesteadExpansion,homesteadTaxDue,yardSide,yardRooms,cellAt}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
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
const old=structuredClone(s.homestead.yard);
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
