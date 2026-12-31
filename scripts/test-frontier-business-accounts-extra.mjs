import {build} from 'esbuild';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
import assert from 'node:assert/strict';
import {defaultCharacter,startAdventure} from './src/mini-games/school-trpg/adventure/state';
import {adventureTransition as step} from './src/mini-games/school-trpg/adventure/engine';
import {validBusinessAccounts,businessPeriod} from './src/mini-games/school-trpg/adventure/businessAccounts';
import {cityLandPrice} from './src/mini-games/school-trpg/adventure/cityProperty';
import {marketPrice,innMealPrice,innRestPrice} from './src/mini-games/school-trpg/adventure/life';
import {tourismView,TOURISM_SETUP,TOURISM_GUIDE_WAGE} from './src/mini-games/school-trpg/adventure/townTourism';
import {warehouseView,WAREHOUSE_SETUP,WAREHOUSE_WAGE} from './src/mini-games/school-trpg/adventure/townWarehouse';
import {addressKey,dayAt,residentsAt} from './src/mini-games/school-trpg/adventure/world';
import {outpostStatus} from './src/mini-games/school-trpg/adventure/roadsideOutposts';
const init=(id,time=8)=>{
 const s=startAdventure({...defaultCharacter(),name:'Cash model',portrait:'f1',deathRule:'return-town'},id,false)!;
 s.gold=500;s.time=time;s.lastMealAt=time;s.frontier.hydration=time;
 for(const g of Object.keys(s.goods))s.goods[g]=30;
 return s;
};
const activate=s=>step(s,{type:'business-start',revision:s.revision});
const play=(s,a)=>{const x=step(s,a);assert.notEqual(s,x,JSON.stringify(a));assert(validBusinessAccounts(x));return x};
const wait=(s,target)=>{while(s.time<target){if(s.time-s.lastMealAt>=11){const offer=step(s,{type:'use',good:'ration'});if(offer!==s){s=offer;continue}}s=play(s,{type:'town-wait-hour',revision:s.revision});}return s};
const amount=(s,c)=>s.businessAccounts!.rows.filter(r=>r.category===c).reduce((x,r)=>[x[0]+r.received,x[1]+r.spent,x[2]+r.entries],[0,0,0]);
let a=activate(init('estate')),town=addressKey(a.location),land=cityLandPrice(a);
a=play(a,{type:'city-land-buy',town,quote:land,revision:a.revision});
assert.deepEqual(amount(a,'estate'),[0,land,1]);assert.equal(step(a,{type:'city-land-buy',town,quote:land,revision:a.revision}),a);
a=play(a,{type:'field',operation:{kind:'fill',id:'water'}});assert.deepEqual(amount(a,'services'),[0,2,1]);
a=wait(a,17);const meal=innMealPrice(a);a=play(a,{type:'inn-meal',quote:meal});const inn=innRestPrice(a);a=play(a,{type:'rest',rest:'inn',quote:inn});
assert.deepEqual(amount(a,'services'),[0,2+meal+inn,3]);

// Existing legal public project fixture, same prerequisite records used by
// test-frontier-town-tourism.mjs and town warehouse regressions.
let s=init('tour-warehouse',152);town=addressKey(s.location);
const people=residentsAt(s.location),person=role=>people.find(p=>p.role===role)!;
for(const r of people)s.friends[r.id]={resident:r,trust:2,visitedDay:0,offeredDay:0};
s.communityCoops={[town]:{days:3,lastSupport:3,members:[person('host').id,person('broker').id],issued:3,redeemed:0,publicProject:{kind:'pantry',stages:[{at:58,resident:person('broker').id},{at:82,resident:person('grower').id},{at:106,resident:person('host').id}],openedAt:132}}};
s=activate(s);
const tour=(x,operation,extra={})=>({type:'town-tourism',operation,revision:x.revision,day:dayAt(x.time),resident:operation==='install'?person('broker').id:person('keeper').id,...extra});
const warehouse=(x,operation,extra={})=>({type:'town-warehouse',operation,town,revision:x.revision,resident:person('broker').id,...extra});
s=play(s,tour(s,'install'));assert.deepEqual(amount(s,'tourism'),[0,TOURISM_SETUP,1]);
s=play(s,warehouse(s,'install'));assert.deepEqual(amount(s,'warehouse'),[0,WAREHOUSE_SETUP,1]);
s=wait(s,178);const v=tourismView(s,marketPrice);assert(v.canWelcome);
const before=s;s=play(s,tour(s,'welcome'));assert.equal(s.gold-before.gold,v.party.net);assert.deepEqual(amount(s,'tourism'),[v.party.fee,TOURISM_SETUP+TOURISM_GUIDE_WAGE,2]);assert.equal(step(s,tour(s,'welcome')),s);
const q=tourismView(s,marketPrice);s=play(s,tour(s,'souvenir',{quote:q.salePrice}));assert.deepEqual(amount(s,'tourism'),[v.party.fee+q.salePrice,TOURISM_SETUP+TOURISM_GUIDE_WAGE,3]);
for(const good of ['grain','fish']){
 s=play(s,warehouse(s,'deposit',{good,amount:1}));
 s=play(s,warehouse(s,'donate',{good,amount:1}));
}
for(let i=0;i<48&&!warehouseView(s,marketPrice).options.some(o=>o.owner==='town'&&o.canProcess);i++)s=wait(s,s.time+1);assert(warehouseView(s,marketPrice).options.some(o=>o.owner==='town'&&o.canProcess),'warehouse start '+JSON.stringify({time:s.time,view:warehouseView(s,marketPrice)}));
const p=warehouse(s,'process',{owner:'town',resident:person('host').id});s=play(s,p);assert.deepEqual(amount(s,'warehouse'),[0,WAREHOUSE_SETUP+WAREHOUSE_WAGE,2]);assert.equal(step(s,p),s);
const pending=warehouseView(s,marketPrice).pending;for(let i=0;i<48&&!warehouseView(s,marketPrice).canFinish;i++)s=wait(s,s.time+1);assert(warehouseView(s,marketPrice).canFinish,'warehouse finish '+JSON.stringify({time:s.time,view:warehouseView(s,marketPrice)}));
s=play(s,warehouse(s,'finish',{resident:person('host').id,batch:pending.at}));assert.deepEqual(amount(s,'warehouse'),[0,WAREHOUSE_SETUP+WAREHOUSE_WAGE,2]);
const price=warehouseView(s,marketPrice).price;s=play(s,warehouse(s,'purchase',{good:'ration',quote:price}));
assert.deepEqual(amount(s,'warehouse'),[0,WAREHOUSE_SETUP+WAREHOUSE_WAGE+price,3]);
assert.equal(s.businessAccounts.rows.some(r=>r.category==='market'),false,'civic purchase not duplicated');

let road=activate(init('outpost',9));const q2=outpostStatus(road),fee=q2.spec.fee;
const o=(x,operation,more={})=>({type:'road-outpost',operation,revision:x.revision,...more});
road=play(road,o(road,'enter',{cell:q2.site,event:false}));
road=play(road,o(road,'step',{direction:0}));road=play(road,o(road,'step',{direction:0}));
road=play(road,o(road,'deposit'));assert.deepEqual(amount(road,'outpost'),[0,fee,1]);assert.equal(step(road,o(road,'collect')),road);
road=play(road,o(road,'step',{direction:2}));road=play(road,o(road,'step',{direction:2}));road=play(road,o(road,'exit'));road=play(road,o(road,'leave'));
road=wait(road,33);road=play(road,o(road,'enter',{cell:q2.site,event:false}));road=play(road,o(road,'step',{direction:0}));road=play(road,o(road,'step',{direction:0}));road=play(road,o(road,'collect'));assert.deepEqual(amount(road,'outpost'),[0,fee,1]);assert.equal(step(road,o(road,'collect')),road);
console.log('PASS extra real cash transitions',JSON.stringify({land,services:amount(a,'services'),tourism:amount(s,'tourism'),warehouse:amount(s,'warehouse'),outpost:amount(road,'outpost')}));
`},bundle:true,platform:'node',format:'esm',write:false,define:{'import.meta.env':'{}'}});
await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
