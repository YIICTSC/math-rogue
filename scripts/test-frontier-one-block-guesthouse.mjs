import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
console.log('Building guesthouse and resident hospitality regression harness');
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock,BAKERY_LICENSE,BAKERY_ORDERS,bakeryConditions,bakerySoldToday,canBuildOven,residentBakeryOven,bakeryStaffedToday,mealGuests,mealPrepaid,mealServedToday,canBuildCanteen,FIXTURE_COST,canBuildCeramics,provisionCapacity,ceramicSoldToday,ceramicStartedToday,stockLimit as stockLimitForTest,innRegions,freightHours,freightPactCompleted,innHosts,kitchenPlanAvailable,kitchenReserve,pantryBusinessReserve,pantryBusinessAllowed} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionSupplyPlan,SUPPLY_PRIORITIES,expeditionMove,expeditionCollect,remainingWindow,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
import {edgeAt,edgeKey,roomForBed,hasHome,connectedArchitecture,islandNear} from '${dir}/oneBlockArchitecture';
import {marketKey,regionalOffer,residentRequest,requestKey} from '${dir}/oneBlockMarket';
import {DEFENSE_REWARD,defenseDistance} from '${dir}/oneBlockDefense';
import {travelTicketCost,surveyDone} from '${dir}/oneBlockSurvey';
import {defaultCharacter,startAdventure} from '${dir}/state';
import {saveAdventure} from '${dir}/save';
const assert=(pass,msg)=>{if(!pass)throw Error(msg)};
const go=(s,a)=>{const n=step(s,a);assert(n!==s&&validOneBlock(n),'rejected or invalid '+JSON.stringify(a));return n};
const move=(s,cell)=>s.player===cell?s:go(s,{type:'walk',cell});
const approach=(s,cell)=>near(s.player,cell)?s:go(s,{type:'approach',cell});
const gather=s=>{s=approach(s,CORE);if(!s.energy)s=go(s,{type:'rest'});return go(s,{type:'gather'})};
const waitFor=(s,test)=>{for(let i=0;i<60&&!test(s);i++)s=go(s,{type:'rest'});assert(test(s),'time gate impossible');return s};
function prep(){
 let s=startOneBlock({...defaultCharacter(),name:'アオ'},'life-proof');
 s=gather(s);
 for(const cell of ['1,0','0,1','-1,0'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=go(s,{type:'fixture',cell:'1,0',fixture:'workbench'});
 s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'fixture',cell:'0,1',fixture:'chest'});s=go(s,{type:'fixture',cell:'-1,0',fixture:'garden'});
 s=go(s,{type:'plant',cell:'-1,0'});s=go(s,{type:'rest'});s=go(s,{type:'rest'});s=go(s,{type:'harvest',cell:'-1,0'});
 s=gather(s);s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'floor',cell:'0,-1',surface:'soil'});s=move(s,'0,-1');
 for(const cell of ['1,-1','-1,-1'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=waitFor(s,p=>[7,8].includes(p.time%24));
 assert(Object.keys(s.tiles).length===7&&s.stock.plank===2&&s.stock.wood===1,'fixture prep');
 return s;
}
function firstResident(s){
 assert(step(s,{type:'fixture',cell:'1,-1',fixture:'bed'})===s,'bed before eight tiles');
 s=go(s,{type:'floor',cell:'0,-2',surface:'soil'});s=go(s,{type:'fixture',cell:'1,-1',fixture:'bed'});
 assert(s.residents.koharu?.joinedAt===undefined&&s.residents.koharu?.bed==='1,-1','visitor arrival');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'visitor cannot work');
 s=go(s,{type:'invite',id:'koharu'});assert(s.residents.koharu.trust===1,'invite trust');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'untrusted cannot work');
 s=go(s,{type:'talk',id:'koharu'});assert(step(s,{type:'talk',id:'koharu'})===s,'daily talk');
 s=go(s,{type:'gift',id:'koharu'});assert(s.residents.koharu.trust===4,'gift trust');
 const seed=s.stock.seed,grain=s.stock.grain,time=s.time,energy=s.energy;
 s=go(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'});
 assert(s.stock.seed===seed-1&&s.stock.grain===grain-1&&s.time===time&&s.energy===energy,'real commissioned planting');
 s=go(s,{type:'rest'});s=go(s,{type:'rest'});
 assert(step(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'})===s,'daily quota even when mature');
 const worked=islandDay(s);s=waitFor(s,p=>islandDay(p)>worked&&residentRoutine(p,'koharu')?.working);
 const before=s.stock.grain,harvests=s.crops;
 s=go(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'});
 assert(s.stock.grain===before+2&&s.crops===harvests+1&&s.residents.koharu.workCount===2,'commission harvest yields minus fee');
 return s;
}
function grow(s,count){
 for(let i=0;Object.keys(s.tiles).length<count&&i<200;i++){
   if(!s.stock.soil)s=gather(s);
   const target=frontierCells(s).find(c=>walkRoute(s,c,true)!==null);
   assert(target,'reachable edge');
   s=approach(s,target);s=go(s,{type:'floor',cell:target,surface:'soil'});
 }
 assert(Object.keys(s.tiles).length===count,'growth count');return s;
}

function facility(s,kind){
 for(const cell of Object.keys(s.tiles).filter(c=>c!==CORE&&!s.tiles[c].fixture&&walkRoute(s,c,true)!==null)){
   let n=approach(s,cell);if(n.player===cell)continue;
   const r=step(n,{type:'fixture',cell,fixture:kind});
   if(r!==n){assert(validOneBlock(r),'invalid '+kind);return {before:n,cell,after:r};}
 }
 throw Error('no site for '+kind);
}
function prepTravel(){
 let s=home();s=grow(s,14);
 for(let i=0;i<80&&(s.stock.wood<5||s.stock.stone<4||s.stock.grain<10);i++)s=gather(s);
 assert(s.stock.wood>=5&&s.stock.stone>=4&&s.stock.grain>=10,'travel resources');
 s=approach(s,'1,0');s=go(s,{type:'make-planks'});s=go(s,{type:'make-planks'});
 s=go(s,{type:'rest'});
 const shop=facility(s,'skyshop'),dock=facility(shop.after,'dock');
 return {initial:shop.before,shop:shop.cell,dock:dock.cell,built:dock.after};
}
function proof(s,region){
 const shop=Object.entries(s.tiles).find(([,t])=>t.fixture==='skyshop')[0];
 const dock=Object.entries(s.tiles).find(([,t])=>t.fixture==='dock')[0];
 s=approach(s,shop);
 for(let j=0;j<TRAVEL_ROUTES[region].cost;j++)s=go(s,{type:'ticket',material:'grain'});
 s=approach(s,dock);const islandCell=s.player,tickets=s.tickets,stock=JSON.stringify(s.stock);
 s=go(s,{type:'depart',region});
 assert(s.tickets===tickets-TRAVEL_ROUTES[region].cost&&s.activeTrip.region===region&&s.activeTrip.returnCell===islandCell,'ticket & region');
 assert(step(s,{type:'gather'})===s&&step(s,{type:'depart',region})===s,'island and repeat blocked');
 assert(step(s,{type:'expedition-collect'})===s,'no free gather at landing');
 const nodes=expeditionNodes(region,s.tripSerial);
 assert(nodes.length===4&&new Set(nodes.map(n=>n.cell)).size===4,'finite nodes');
 const target=nodes[0].cell;
 s=go(s,{type:'expedition-move',cell:target});assert(step(s,{type:'expedition-return'})===s,'cannot return away');
 s=go(s,{type:'expedition-collect'});
 assert(step(s,{type:'expedition-collect'})===s&&JSON.stringify(s.stock)===stock,'no duplicate or early cargo');
 const cargo=tripCargo(region,s.tripSerial,s.activeTrip.collected);
 const nearClosing=structuredClone(s);
 nearClosing.activeTrip.spent=TRAVEL_ROUTES[region].budget-returnDistance(region,target);
 nearClosing.time=nearClosing.activeTrip.startedAt+nearClosing.activeTrip.spent;
 assert(validOneBlock(nearClosing),'reserve exact return valid');
 const blocked=nodes.filter(n=>n.cell!==target).find(n=>step(nearClosing,{type:'expedition-move',cell:n.cell})===nearClosing);
 assert(blocked,'reserve rejects unsafe detour');
 assert(validOneBlock(go(nearClosing,{type:'expedition-move',cell:LANDING})),'reserved landing path remains');
 assert(saveOneBlock(s,null)==='saved','mid-trip save');let reload=loadOneBlock();assert(reload?.activeTrip?.cell===target&&reload.activeTrip.collected.length===1,'midtrip reload');
 reload=go(reload,{type:'expedition-move',cell:LANDING});const returned=go(reload,{type:'expedition-return'});
 assert(returned.activeTrip===null&&returned.player===islandCell&&returned.receipts.length===s.receipts.length+1&&returned.successfulTrips===s.successfulTrips+1,'exact island return');
 for(const [k,v] of Object.entries(cargo))assert(returned.receipts.at(-1).delivered[k]===v,'actual delivered '+k);
 assert(step(returned,{type:'expedition-return'})===returned,'return replay blocked');
 assert(saveOneBlock(returned,s.revision)==='saved','return saved');assert(saveOneBlock(s,s.revision)==='changed','stale checkpoint rejected');
 localStorage.removeItem('${KEY}');
 return returned;
}



const BED='1,-1',INSIDE='1,-2',OUTSIDE='0,-2';
const PLAN=[{cell:BED,direction:0,kind:'fence'},{cell:BED,direction:1,kind:'fence'},{cell:BED,direction:2,kind:'fence'},{cell:INSIDE,direction:0,kind:'stone'},{cell:INSIDE,direction:3,kind:'fence'},{cell:INSIDE,direction:2,kind:'door'}];
function prepBuild(){
 let s=firstResident(prep());
 for(let i=0;i<100&&(s.stock.wood<15||s.stock.stone<6||s.stock.soil<2);i++)s=gather(s);
 s=approach(s,'1,0');for(let i=0;i<6;i++)s=go(s,{type:'make-planks'});
 s=move(s,OUTSIDE);s=go(s,{type:'floor',cell:INSIDE,surface:'soil'});
 s=go(s,{type:'floor',cell:'0,-3',surface:'soil'});s=move(s,'0,-3');s=go(s,{type:'floor',cell:'1,-3',surface:'soil'});s=move(s,INSIDE);
 assert(step(s,{type:'designate-home',bed:BED})===s,'unwalled bed cannot be designated');
 return s;
}
function home(){
 let s=prepBuild();
 for(const e of PLAN)s=go(s,{type:'build-edge',...e});
 s=go(s,{type:'designate-home',bed:BED});
 assert(hasHome(s,BED),'actual furnished home');return s;
}
const site=(s,fixture)=>Object.entries(s.tiles).find(([,t])=>t.fixture===fixture)[0];
function fund(s,region){
 const cost=travelTicketCost(s,region),shop=site(s,'skyshop');
 while(s.tickets<cost){
   if(s.stock.grain<2&&s.stock.wood<3&&s.stock.stone<3)s=gather(s);
   else {s=approach(s,shop);const material=s.stock.grain>=2?'grain':s.stock.wood>=3?'wood':'stone';s=go(s,{type:'ticket',material});}
 }
 if(!s.energy)s=go(s,{type:'rest'});
 return approach(s,site(s,'dock'));
}
function surveyTrip(s,idx,region='grove'){
 s=fund(s,region);const before=s.tickets,cost=travelTicketCost(s,region);s=go(s,{type:'depart',region});assert(s.tickets===before-cost,'actual discounted ticket cost');
 const node=expeditionNodes(region,s.tripSerial)[idx];
 s=go(s,{type:'expedition-move',cell:node.cell});s=go(s,{type:'expedition-collect'});
 s=go(s,{type:'expedition-move',cell:LANDING});return go(s,{type:'expedition-return'});
}


function prepBakery(){
 let s=prepTravel().built;
 s=proof(s,'coast');s=surveyTrip(s,0,'grove');
 assert(canBuildOven(s),'actual coast contact and housed resident');
 for(let i=0;i<100&&(s.stock.wood<25||s.stock.stone<15||s.stock.soil<8||s.stock.grain<14);i++)s=gather(s);
 s=approach(s,'1,0');while(s.stock.plank<10)s=go(s,{type:'make-planks'});
 s=grow(s,21);const oven=facility(s,'oven');s=oven.after;
 assert(step(s,{type:'bakery-open'})===s,'license needs prior baked food and trading');
 for(let i=0;i<3;i++)s=go(s,{type:'bake-provisions'});
 s=approach(s,site(s,'dock'));s=go(s,{type:'market-trade',region:'coast',slot:0});s=go(s,{type:'market-trade',region:'grove',slot:0});
 assert(Object.values(bakeryConditions(s)).every(Boolean),'actual license prerequisites');
 s=approach(s,site(s,'oven'));
 // Stand at the oven in daytime to allow a deliberate same-day duplicate test.
 s=waitFor(s,p=>p.time%24>=6&&p.time%24<=10);
 return s;
}
function model(s){
 const old=structuredClone(s);assert(validOneBlock(old)&&migrateOneBlock(old)?.bakery===undefined,'old v6 save preserved');
 assert(step(s,{type:'bakery-sell',region:'coast'})===s,'must open bakery');
 const poor=structuredClone(s);poor.stock.stone=BAKERY_LICENSE.cost.stone-1;assert(step(poor,{type:'bakery-open'})===poor,'real installation requirements');
 const remote=move(s,Object.keys(s.tiles).find(c=>!near(c,site(s,'oven'))&&!s.tiles[c].fixture));assert(step(remote,{type:'bakery-open'})===remote,'license requires physical oven');
 let n=go(s,{type:'bakery-open'});assert(n.stock.stone===s.stock.stone-4&&n.stock.plank===s.stock.plank-3&&n.stock.wood===s.stock.wood-2&&n.time===s.time+2,'exact setup cost');
 assert(n.bakery.shipped===0&&n.bakery.used===0&&step(n,{type:'bakery-open'})===n,'no repeated license');
 const far=move(n,Object.keys(n.tiles).find(c=>!near(c,site(n,'dock'))&&!n.tiles[c].fixture));assert(step(far,{type:'bakery-sell',region:'grove'})===far,'requires physical pier');
 n=approach(n,site(n,'dock'));assert(step(n,{type:'bakery-sell',region:'alpine'})===n,'requires actual region contact');
 const short=structuredClone(n);short.provisions.stored=2;assert(step(short,{type:'bakery-sell',region:'coast'})===short,'no raw grain substitute');
 const noPacking=structuredClone(n);noPacking.stock.plank=0;assert(step(noPacking,{type:'bakery-sell',region:'coast'})===noPacking,'must use packing boards');
 const full=structuredClone(n);full.stock.soil=998;assert(validOneBlock(full)&&step(full,{type:'bakery-sell',region:'coast'})===full,'reject whole order if payout cannot fit');
 n=waitFor(n,p=>p.time%24<23);
 const day=islandDay(n),out=go(n,{type:'bakery-sell',region:'coast'});
 assert(out.provisions.stored===n.provisions.stored-3&&out.stock.plank===n.stock.plank-1&&out.stock.soil===n.stock.soil+8&&out.stock.grain===n.stock.grain+2&&out.time===n.time+1,'exact cooked provision and packing payment');
 assert(out.bakery.shipped===1&&out.bakery.used===3&&out.bakery.receipts[0].day===day&&bakerySoldToday(out),'real receipt');
 assert(step(out,{type:'bakery-sell',region:'grove'})===out,'one shared daily limit for all regions');
 for(const mutate of [
  b=>b.bakery.used=2,b=>b.bakery.receipts[0].serial=2,b=>b.bakery.receipts[0].region='alpine',
  b=>b.bakery.receipts[0].day=islandDay(b)+1,b=>b.bakery.shipped=0,b=>b.provisions.baked=0,
 ]){const invalid=structuredClone(out);mutate(invalid);assert(!validOneBlock(invalid),'invalid bakery save rejected');}
 assert(saveOneBlock(out,null)==='saved'&&JSON.stringify(loadOneBlock().bakery)===JSON.stringify(out.bakery),'exact persisted receipt');
 assert(saveOneBlock(n,n.revision)==='changed','stale write cannot reverse delivery');
 const next=waitFor(out,p=>islandDay(p)>day);const second=go(next,{type:'bakery-sell',region:'grove'});
 assert(second.stock.wood===next.stock.wood+7&&second.stock.seed===next.stock.seed+2&&second.bakery.shipped===2&&second.bakery.used===6,'next day different real order');
 assert(validOneBlock(second),'valid progression');
 // The third region is legally discovered, and its larger order requires
 // one extra provision. Island commerce cannot run during a real excursion.
 let alpine=fund(second,'alpine');alpine=go(alpine,{type:'depart',region:'alpine'});
 assert(step(alpine,{type:'bakery-sell',region:'coast'})===alpine&&step(alpine,{type:'bakery-open'})===alpine,'no business from the ground');
 const node=expeditionNodes('alpine',alpine.tripSerial)[0];
 alpine=go(alpine,{type:'expedition-move',cell:node.cell});alpine=go(alpine,{type:'expedition-collect'});
 alpine=go(alpine,{type:'expedition-move',cell:LANDING});alpine=go(alpine,{type:'expedition-return'});
 assert(alpine.market.known.includes('alpine'),'real third region discovered');
 for(let i=0;i<20&&(alpine.stock.grain<2||alpine.stock.wood<1);i++)alpine=gather(alpine);
 alpine=approach(alpine,site(alpine,'oven'));alpine=go(alpine,{type:'bake-provisions'});
 alpine=approach(alpine,site(alpine,'dock'));alpine=waitFor(alpine,p=>islandDay(p)>second.bakery.receipts[1].day);
 const three=structuredClone(alpine);three.provisions.stored=3;
 assert(step(three,{type:'bakery-sell',region:'alpine'})===three,'alpine requires four provisions');
 const third=go(alpine,{type:'bakery-sell',region:'alpine'});
 assert(third.stock.stone===alpine.stock.stone+8&&third.stock.wood===alpine.stock.wood+1&&third.stock.plank===alpine.stock.plank-1&&
  third.provisions.stored===alpine.provisions.stored-4&&third.bakery.shipped===3&&third.bakery.used===10,'third actual shipment exact larger order');
 localStorage.removeItem('${KEY}');
}
function prepCanteen(){
 let n=prepBakery();n=go(n,{type:'bakery-open'});n=approach(n,site(n,'dock'));n=waitFor(n,p=>p.time%24<23);
 n=go(n,{type:'bakery-sell',region:'coast'});
 n=waitFor(n,p=>residentRoutine(p,'koharu')?.working&&p.residents.koharu.workDay!==islandDay(p));
 n=move(n,residentRoutine(n,'koharu').position);n=go(n,{type:'work-plan',id:'koharu',payment:'bakery-grain'});
 n=waitFor(n,p=>!!p.bakery.staffed);
 assert(n.bakery.staffed.batches===1&&!canBuildCanteen(n),'requires actual island expansion');
 n=move(n,residentRoutine(n,'koharu').position);n=go(n,{type:'work-plan',id:'koharu',payment:'off'});
 n=grow(n,22);
 for(let i=0;i<100&&(n.stock.wood<8||n.stock.stone<3||n.stock.grain<6);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<4)n=go(n,{type:'make-planks'});
 assert(canBuildCanteen(n),'actual bake & 22 tiles');
 const f=facility(n,'canteen');n=waitFor(f.before,p=>p.time%24>=16&&p.time%24<20);
 const build={type:'fixture',cell:f.cell,fixture:'canteen'};
 assert(step(n,build)!==n,'real site remains buildable');
 return {s:n,cell:f.cell};
}
function prepCeramics(){
 const prepared=prepCanteen();let n=go(prepared.s,{type:'fixture',cell:prepared.cell,fixture:'canteen'});
 n=waitFor(n,p=>p.time%24>=17&&p.time%24<21);n=go(n,{type:'community-meal'});
 assert(!canBuildCeramics(n),'serve meal before redeeming');
 const day=islandDay(n);n=waitFor(n,p=>islandDay(p)>day&&residentRoutine(p,'koharu')?.working);
 n=move(n,residentRoutine(n,'koharu').position);
 n=go(n,{type:'commission',id:'koharu',job:'bake',cell:site(n,'oven')});
 assert(n.canteen.last.used.includes('koharu')&&n.canteen.redeemed===1,'real redeemed stipend');
 n=grow(n,24);
 for(let i=0;i<100&&(n.stock.wood<8||n.stock.stone<9||n.stock.soil<8||n.stock.grain<8);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<8)n=go(n,{type:'make-planks'});
 const f=facility(n,'ceramics');assert(canBuildCeramics(f.before),'earns studio');
 return {s:f.before,cell:f.cell,canteen:prepared.cell};
}
function batch(s){
 let n=go(s,{type:'ceramics-start'});assert(n.stock.soil===s.stock.soil-2&&n.stock.stone===s.stock.stone-1&&n.stock.wood===s.stock.wood-1&&n.ceramics.readyAt===s.time+3&&n.ceramics.stored===s.ceramics.stored,'paid start without finished goods');
 assert(step(n,{type:'ceramics-collect'})===n&&step(n,{type:'ceramics-start'})===n,'no fast/repeated start');
 n=waitFor(n,p=>p.time>=p.ceramics.readyAt);
 const after=go(n,{type:'ceramics-collect'});assert(after.ceramics.stored===s.ceramics.stored+2&&after.ceramics.made===s.ceramics.made+2,'actual collection');
 assert(step(after,{type:'ceramics-collect'})===after,'cannot collect twice');
 return after;
}
function preparePact(s){
 const dock=site(s,'dock'),studio=site(s,'ceramics'),orchard=site(s,'orchard'),coop=site(s,'coop');
 if(!s.market.known.includes('alpine'))s=surveyTrip(s,0,'alpine');
 const water=()=>{if(s.cistern.stored)return;if(s.cistern.readyAt===undefined){s=waitFor(s,p=>p.cistern.lastDay!==islandDay(p));s=approach(s,studio);s=go(s,{type:'cistern-start'});}s=waitFor(s,p=>p.time>=p.cistern.readyAt);s=approach(s,studio);s=go(s,{type:'cistern-collect'});};
 for(let i=0;i<80&&(s.stock.wood<14||s.stock.stone<10||s.stock.soil<5||s.stock.grain<10||s.stock.seed<2);i++)s=gather(s);
 s=approach(s,'1,0');while(s.stock.plank<6)s=go(s,{type:'make-planks'});
 while(s.coop.stored<3){water();s=waitFor(s,p=>p.coop.lastDay!==islandDay(p));s=approach(s,coop);s=go(s,{type:'coop-feed'});s=waitFor(s,p=>p.time>=p.coop.readyAt);s=go(s,{type:'coop-collect'});}
 while(s.orchard.stored<3){water();s=waitFor(s,p=>p.orchard.lastDay!==islandDay(p));s=approach(s,orchard);s=go(s,{type:'orchard-grow'});s=waitFor(s,p=>p.time>=p.orchard.readyAt);s=go(s,{type:'orchard-harvest'});}
 while(s.ceramics.stored<3){s=waitFor(s,p=>p.ceramics.startedDay!==islandDay(p));s=approach(s,studio);s=go(s,{type:'ceramics-start'});s=waitFor(s,p=>p.time>=p.ceramics.readyAt);s=go(s,{type:'ceramics-collect'});}
 s=approach(s,dock);s=waitFor(s,p=>residentRoutine(p,'koharu')?.working&&p.residents.koharu.workDay!==islandDay(p));
 const initial=s,baseline=Object.fromEntries(TRAVEL_REGIONS.map(r=>[r,freightHours(s,r)]));let current=s;
 for(const region of TRAVEL_REGIONS){
  current=waitFor(current,p=>residentRoutine(p,'koharu')?.working&&p.residents.koharu.workDay!==islandDay(p));
  const send={type:'freight-pact-send',region,id:'koharu'},before=current;
  const missing=structuredClone(before);missing.ceramics.stored=0;assert(step(missing,send)===missing,'missing product denied');
  const unqualified=structuredClone(before);delete unqualified.seedContract;assert(step(unqualified,send)===unqualified,'prior contract required');
  const far=structuredClone(before);far.player=CORE;assert(step(far,send)===far,'must be near pier');
  current=go(before,send);assert(current.stock.plank===before.stock.plank-1&&current.stock.grain===before.stock.grain-1&&current.coop.stored===before.coop.stored-1&&current.orchard.stored===before.orchard.stored-1&&current.ceramics.stored===before.ceramics.stored-1&&current.residents.koharu.workCount===before.residents.koharu.workCount+1,'five real costs and work shift');
  assert(freightHours(current,region)===baseline[region]&&step(current,{type:'freight-pact-collect',region})===current&&step(current,send)===current,'no early reward or duplicate');
  localStorage.removeItem('learning_rogue_frontier_one_block_v1');assert(saveOneBlock(current,null)==='saved','mid-pact save');current=loadOneBlock();assert(current.freightPacts[region].sentAt===before.time,'pending restore');localStorage.removeItem('learning_rogue_frontier_one_block_v1');
  current=waitFor(current,p=>p.time>=p.freightPacts[region].sentAt+6);current=go(current,{type:'freight-pact-collect',region});
  assert(freightPactCompleted(current,region)&&freightHours(current,region)===baseline[region]-2&&step(current,{type:'freight-pact-collect',region})===current,'single real reward and shorter route');
  for(const r of TRAVEL_REGIONS)if(!freightPactCompleted(current,r))assert(freightHours(current,r)===baseline[r],'unrelated routes unchanged');
 }
 assert(Object.keys(current.freightPacts).length===3,'three distinct regional pacts');
 for(const mutate of [x=>x.orchard.stored++,x=>x.coop.stored++,x=>x.ceramics.stored++,x=>x.freightPacts.grove.completedAt=x.time+1,x=>x.freightPacts.coast.sentAt=x.freightPacts.grove.sentAt]){const bad=structuredClone(current);mutate(bad);assert(!validOneBlock(bad),'invalid pact/resource receipt');}
 // Actual dispatch with the shortened duration, not just a price preview.
 // Existing full survey and the pact stack; the same freight fee still applies.
 for(let i=0;i<4;i++)current=surveyTrip(current,i,'grove');
 assert(surveyDone(current,'grove')&&freightHours(current,'grove')===2,'completed survey stacks with pact');
 for(let i=0;i<40&&(current.stock.wood<8||current.stock.stone<6||current.stock.grain<4);i++)current=gather(current);
 current=approach(current,'1,0');while(current.stock.plank<6)current=go(current,{type:'make-planks'});
 const lookout=facility(current,'lookout');current=move(lookout.after,CORE);
 while(current.energy<8)current=go(current,{type:'rest'});current=go(current,{type:'defense-start'});current=go(current,{type:'defense-ward'});
 for(let i=0;i<72&&current.activeDefense;i++)current=go(current,{type:islandNear(current,current.player,current.activeDefense.enemy)&&current.energy>0?'defense-strike':'defense-breathe'});
 assert(current.defenseWins>0,'real defense enables freight');if(!current.provisions.stored){current=approach(current,site(current,'oven'));current=go(current,{type:'bake-provisions'});}
 current=approach(current,site(current,'skyshop'));if(!current.tickets)current=go(current,{type:'ticket',material:'grain'});
 current=approach(current,'1,0');while(current.stock.plank<4)current=go(current,{type:'make-planks'});
 const freight=facility(current,'freightpost');current=freight.after;const sent=go(current,{type:'freight-send',region:'grove'});
 assert(sent.freight.pending.readyAt-sent.time===2&&sent.tickets===current.tickets-1&&sent.stock.plank===current.stock.plank-1&&sent.provisions.stored===current.provisions.stored-1,'actual shortened dispatch with unchanged costs');
 current=waitFor(sent,p=>p.time>=p.freight.pending.readyAt);current=go(current,{type:'freight-collect'});assert(current.freight.delivered===1,'pact freight delivered');
 console.log('actual 3 pacts, real products, shift, save, denial and shortened freight verified');
 return initial;
}
// No balance, time, resident or tile is injected. Try legal two-cell room
// placements on copies; only the successful sequential construction is kept.
function islandEconomyFixture(s){
 let n=grow(s,38);
 for(let i=0;i<300&&(n.stock.wood<40||n.stock.stone<20||n.stock.grain<48);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<4)n=go(n,{type:'make-planks'});
 let housed;
 const empty=c=>n.tiles[c]&&!n.tiles[c].fixture&&c!==CORE;
 for(const bed of Object.keys(n.tiles).filter(empty)){
  for(const inner of neighbors(bed).filter(empty)){
   for(const exit of neighbors(inner).filter(c=>c!==bed&&empty(c))){
    try{
      let b=move(n,inner);b=go(b,{type:'fixture',cell:bed,fixture:'bed'});
      for(const [cell,inside] of [[bed,inner],[inner,bed]]){
       for(const [direction,other] of neighbors(cell).entries()){
        if(other===inside)continue;
        b=go(b,{type:'build-edge',cell,direction,kind:cell===inner&&other===exit?'door':'stone'});
       }
      }
      b=go(b,{type:'designate-home',bed});assert(hasHome(b,bed),'second furnished room');
      assert(b.residents.sora?.bed===bed,'actual arrival');housed=b;break;
    }catch{}
   }if(housed)break;
  }if(housed)break;
 }
 assert(housed,'reachable second furnished room');n=housed;
 n=waitFor(n,p=>residentRoutine(p,'sora')?.present);
 n=move(n,residentRoutine(n,'sora').position);n=go(n,{type:'invite',id:'sora'});
 n=move(n,residentRoutine(n,'sora').position);n=go(n,{type:'talk',id:'sora'});n=go(n,{type:'gift',id:'sora'});
 assert(n.residents.sora.trust>=3&&mealGuests(n).length===2&&innHosts(n).includes('sora'),'both homes reach kitchen and inn');
 if(n.time%2!==0)n=gather(n);
 n=waitFor(n,p=>p.time%24===6);
 n=move(n,residentRoutine(n,'koharu').position);
 assert(n.time%24<8&&kitchenPlanAvailable(n,'koharu')&&kitchenReserve(n)===5,'prepared before work with shared reserve target');
 return n;
}

window.prepareBuild=(region='grove',orchardMode=false,nurseryMode=false,contractMode=false,pactMode=false,economyMode=false)=>{

 const {s,cell}=prepCeramics();let n=go(s,{type:'fixture',cell,fixture:'ceramics'});n=batch(n);
 for(let i=0;i<70&&(n.stock.wood<4||n.stock.stone<6);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<3)n=go(n,{type:'make-planks'});
 n=approach(n,cell);n=go(n,{type:'cistern-build'});n=go(n,{type:'cistern-start'});
 n=waitFor(n,p=>p.time>=p.cistern.readyAt);n=go(n,{type:'cistern-collect'});
 n=approach(n,'-1,0');if(n.tiles['-1,0'].readyAt!==undefined){n=waitFor(n,p=>p.time>=p.tiles['-1,0'].readyAt);n=go(n,{type:'harvest',cell:'-1,0'});}
 n=go(n,{type:'plant',cell:'-1,0'});n=go(n,{type:'water-garden',cell:'-1,0'});n=waitFor(n,p=>p.time>=p.tiles['-1,0'].readyAt);n=go(n,{type:'harvest',cell:'-1,0'});
 n=grow(n,26);
 for(let i=0;i<80&&(n.stock.wood<6||n.stock.stone<3||n.stock.grain<4);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<4)n=go(n,{type:'make-planks'});
 while(n.provisions.stored>9){n=gather(n);n=go(n,{type:'eat-provision'});}
 const f=facility(n,'coop');n=go(f.after,{type:'coop-feed'});
 n=waitFor(n,p=>p.time>=p.coop.readyAt);n=go(n,{type:'coop-collect'});
 n=approach(n,site(n,'oven'));n=go(n,{type:'coop-cook'});
 n=grow(n,28);for(let i=0;i<80&&(n.stock.wood<6||n.stock.stone<4);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<4)n=go(n,{type:'make-planks'});
 const inn=facility(n,'inn');n=waitFor(inn.before,p=>p.time%24>=8&&p.time%24<11&&p.residents.koharu.workDay!==islandDay(p));
 const build={type:'fixture',cell:inn.cell,fixture:'inn'},pre=n,built=go(n,build);
 assert(built.stock.plank===pre.stock.plank-4&&built.stock.wood===pre.stock.wood-3&&built.stock.stone===pre.stock.stone-3,'material build');
 if(economyMode){let island=islandEconomyFixture(built);assert(saveOneBlock(island,null)==='saved','prepared legal two-resident island');const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-island-week');assert(saveAdventure(ordinary,null)==='saved','ordinary setup');return {studio:inn.cell,kitchen:site(island,'canteen')};}
 const host={type:'inn-host',region:'grove',id:'koharu'},cost=1+Number(!mealPrepaid(built,'koharu'));
 const badRegion={...host,region:'alpine'};assert(step(built,badRegion)===built,'unknown region');
 const unavailable=structuredClone(built);unavailable.residents.koharu.workDay=islandDay(built);assert(step(unavailable,host)===unavailable,'shared real work quota');
 const poor=structuredClone(built);poor.provisions.stored=0;assert(step(poor,host)===poor,'real meal and wage');
 const hosted=go(built,host);assert(hosted.provisions.stored===built.provisions.stored-cost&&hosted.stock.wood===built.stock.wood-1&&hosted.residents.koharu.workCount===built.residents.koharu.workCount+1,'exact feed and pay');
 assert(step(hosted,host)===hosted&&step(hosted,{type:'inn-collect'})===hosted,'no repeated or early claim');
 assert(step(hosted,{type:'commission',id:'koharu',job:'bake',cell:site(hosted,'oven')})===hosted,'no other work today');
 let ready=waitFor(hosted,p=>p.time>=p.inn.pending.readyAt);
 const full=structuredClone(ready);full.stock.wood=stockLimitForTest(full);assert(step(full,{type:'inn-collect'})===full,'capacity protects whole payment');
 const got=go(ready,{type:'inn-collect'});assert(got.stock.wood===ready.stock.wood+4&&got.stock.seed===ready.stock.seed+2&&got.inn.stays===1&&step(got,{type:'inn-collect'})===got,'single actual reward');
 let supper=approach(got,site(got,'canteen'));supper=waitFor(supper,p=>p.time%24>=17&&p.time%24<21);supper=go(supper,{type:'community-meal'});
 const priorDay=islandDay(supper);supper=approach(supper,inn.cell);supper=waitFor(supper,p=>islandDay(p)>priorDay&&residentRoutine(p,'koharu')?.working);assert(mealPrepaid(supper,'koharu'),'real previous supper fee');
 const prepaid=go(supper,{...host,region:'coast'});assert(prepaid.provisions.stored===supper.provisions.stored-1&&prepaid.provisions.shared===supper.provisions.shared&&prepaid.canteen.redeemed===supper.canteen.redeemed+1,'no duplicate fee');
 let second=waitFor(prepaid,p=>p.time>=p.inn.pending.readyAt);second=go(second,{type:'inn-collect'});assert(second.inn.stays===2&&second.inn.lastReceipt.region==='coast'&&second.inn.prepaidStays===1&&innRegions(second).join(',')==='grove,coast','actual next day guest and second region');
 const legacy=structuredClone(second);delete legacy.inn.servedRegions;delete legacy.inn.prepaidStays;assert(validOneBlock(legacy)&&innRegions(legacy).join(',')==='coast','legacy last receipt only, no invented region or prepaid history');
 for(const mutate of [x=>x.inn.servedRegions=['grove','grove'],x=>x.inn.servedRegions=['alpine'],x=>x.inn.prepaidStays=3]){const bad=structuredClone(second);mutate(bad);assert(!validOneBlock(bad),'forged region or prepaid ledger');}
 const invalid=structuredClone(got);invalid.inn.meals=9;assert(!validOneBlock(invalid),'forged stay ledger');
 if(orchardMode){
   let island=grow(second,30);
   // Produce a real spare jar and board for the souvenir experiment.
   island=approach(island,cell);
   if(!island.ceramics.stored){
     if(island.ceramics.readyAt===undefined){island=waitFor(island,p=>p.ceramics.startedDay!==islandDay(p));for(let i=0;i<40&&(island.stock.soil<2||island.stock.stone<1||island.stock.wood<1);i++)island=gather(island);island=approach(island,cell);island=go(island,{type:'ceramics-start'});}
     island=waitFor(island,p=>p.time>=p.ceramics.readyAt);island=go(island,{type:'ceramics-collect'});
   }
   for(let i=0;i<80&&(island.stock.wood<7||island.stock.stone<3||island.stock.soil<2||!island.stock.seed);i++)island=gather(island);
   island=approach(island,'1,0');while(island.stock.plank<5)island=go(island,{type:'make-planks'});
   const orchard=facility(island,'orchard');let b=orchard.before;
   if(!b.cistern.stored){b=approach(b,cell);if(b.cistern.readyAt===undefined){b=waitFor(b,p=>p.cistern.lastDay!==islandDay(p));b=go(b,{type:'cistern-start'});}b=waitFor(b,p=>p.time>=p.cistern.readyAt);b=go(b,{type:'cistern-collect'});b=approach(b,orchard.cell);}
   while(b.provisions.stored){b=gather(b);b=go(b,{type:'eat-provision'});b=approach(b,orchard.cell);}
   const founded=go(b,{type:'fixture',cell:orchard.cell,fixture:'orchard'});assert(founded.stock.plank===b.stock.plank-4&&founded.stock.wood===b.stock.wood-3&&founded.stock.soil===b.stock.soil-2&&founded.stock.stone===b.stock.stone-2,'real orchard purchase');
   const growing=go(founded,{type:'orchard-grow'});assert(growing.stock.seed===founded.stock.seed-1&&growing.cistern.stored===founded.cistern.stored-1,'real seed/water input');
   assert(step(growing,{type:'orchard-grow'})===growing&&step(growing,{type:'orchard-harvest'})===growing&&step(growing,{type:'orchard-press'})===growing,'no free crop or early harvest');
   const ready=waitFor(growing,p=>p.time>=p.orchard.readyAt);const ripe=go(ready,{type:'orchard-harvest'});assert(ripe.orchard.stored===3&&step(ripe,{type:'orchard-harvest'})===ripe,'one real harvest');
   const made=go(ripe,{type:'orchard-press'});assert(made.orchard.stored===1&&made.stock.wood===ripe.stock.wood-1&&made.provisions.stored===ripe.provisions.stored+3&&made.provisions.baked===ripe.provisions.baked+3,'preserves output');
   assert(step(made,{type:'orchard-press'})===made,'insufficient fruit blocks repeat');
   const full=structuredClone(ripe);full.provisions.stored=provisionCapacity(full);assert(step(full,{type:'orchard-press'})===full,'capacity blocks');
   for(const mutate of [x=>x.orchard.stored++,x=>x.orchard.started++,x=>x.orchard.pressed++,x=>x.cistern.stored++]){const bad=structuredClone(made);mutate(bad);assert(!validOneBlock(bad),'forged orchard/water ledger');}
   assert(validOneBlock(second)&&!second.orchard,'legacy guesthouse without orchard retains validity');
   assert(saveOneBlock(b,null)==='saved','legal orchard precursor');const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-orchard');assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
   const parcelReady=approach(made,inn.cell);
   for(const change of [x=>x.stock.soil=stockLimitForTest(x),x=>x.stock.plank=0]){const denied=structuredClone(parcelReady);change(denied);assert(step(denied,{type:'inn-parcel'})===denied,'capacity or payment guard');}
   const parcel=go(parcelReady,{type:'inn-parcel'});
   assert(parcel.orchard.stored===0&&parcel.ceramics.stored===parcelReady.ceramics.stored-1&&parcel.stock.plank===parcelReady.stock.plank-1&&parcel.stock.soil===parcelReady.stock.soil+6&&parcel.stock.grain===parcelReady.stock.grain+3&&parcel.orchard.parcels.lastStay===2,'real parcel cost & coast cargo');
   assert(step(parcel,{type:'inn-parcel'})===parcel,'one parcel per introduction');
   const tomorrow=waitFor(parcel,p=>islandDay(p)>islandDay(parcel));assert(step(tomorrow,{type:'inn-parcel'})===tomorrow,'same guest does not create a new daily shipment');for(const mut of [x=>x.orchard.parcels.sent++,x=>x.orchard.parcels.lastStay++,x=>x.orchard.parcels.lastRegion='alpine']){const bad=structuredClone(parcel);mut(bad);assert(!validOneBlock(bad),'forged souvenir ledger');}
   if(nurseryMode){
     // Legal medium-game checkpoint after parcel: grow another crop, replenish
     // cloudwater, craft boards and wait for the resident's free shift.
     let next=parcel,pactReady;
     for(let i=0;i<50&&(next.stock.stone<3||next.stock.wood<(contractMode?4:2)||next.stock.grain<3||next.stock.seed<1);i++)next=gather(next);
     next=approach(next,'1,0');while(next.stock.plank<(contractMode?4:2))next=go(next,{type:'make-planks'});
     next=approach(next,cell);
     if(next.cistern.stored<2){
       if(next.cistern.readyAt===undefined){next=waitFor(next,p=>p.cistern.lastDay!==islandDay(p));next=go(next,{type:'cistern-start'});}
       next=waitFor(next,p=>p.time>=p.cistern.readyAt);next=go(next,{type:'cistern-collect'});
     }
     next=approach(next,orchard.cell);next=waitFor(next,p=>p.orchard.lastDay!==islandDay(p));next=go(next,{type:'orchard-grow'});next=waitFor(next,p=>p.time>=p.orchard.readyAt);next=go(next,{type:'orchard-harvest'});
     next=waitFor(next,p=>[8,9,10,13,14,15].includes(p.time%24)&&p.residents.koharu.workDay!==islandDay(p));
     const built=go(next,{type:'nursery-build'}),started=go(built,{type:'nursery-start',id:'koharu'});
     assert(started.orchard.stored===built.orchard.stored-1&&started.cistern.stored===built.cistern.stored-1&&started.stock.grain===built.stock.grain-1&&started.residents.koharu.workCount===built.residents.koharu.workCount+1,'nursery inputs and shared work shift');
     assert(step(started,{type:'nursery-collect'})===started&&step(started,{type:'nursery-start',id:'koharu'})===started&&step(started,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'})===started,'early, repeated, double work prohibited');
     const ready=waitFor(started,p=>p.time>=p.orchard.nursery.readyAt),blocked=structuredClone(ready);blocked.stock.seed=stockLimitForTest(blocked);assert(step(blocked,{type:'nursery-collect'})===blocked,'capacity does not discard seeds');
     const received=go(ready,{type:'nursery-collect'});assert(received.stock.seed===ready.stock.seed+4&&received.orchard.nursery.collected===1&&step(received,{type:'nursery-collect'})===received,'exact once seed output');
     for(const mut of [x=>x.orchard.nursery.started++,x=>x.orchard.nursery.collected++,x=>x.cistern.stored++,x=>x.orchard.stored++]){const bad=structuredClone(received);mut(bad);assert(!validOneBlock(bad),'invalid nursery receipt or resource ledger accepted');}
     if(contractMode){
       let first=approach(received,site(received,'dock'));assert(!first.seedContract&&validOneBlock(first),'old v6 with nursery valid');const offered=go(first,{type:'seed-contract',region:'coast'});
       assert(offered.seedContract.active==='coast'&&offered.seedContract.shipments===1&&offered.seedContract.completed===0&&offered.stock.seed===first.stock.seed-3&&offered.stock.plank===first.stock.plank-1&&offered.stock.grain===first.stock.grain,'no premature reward');
       const later=waitFor(offered,p=>islandDay(p)>islandDay(offered));assert(step(offered,{type:'seed-contract',region:'coast'})===offered&&step(later,{type:'seed-contract',region:'coast'})===later,'daily and new batch gates');
       let second=approach(later,orchard.cell);second=waitFor(second,p=>residentRoutine(p,'koharu')?.working&&p.residents.koharu.workDay!==islandDay(p));second=go(second,{type:'nursery-start',id:'koharu'});second=waitFor(second,p=>p.time>=p.orchard.nursery.readyAt);second=go(second,{type:'nursery-collect'});second=approach(second,site(second,'dock'));
       assert(step(second,{type:'seed-contract',region:'grove'})===second,'cannot switch partner midway');
       const full=structuredClone(second);full.stock.grain=stockLimitForTest(full);assert(step(full,{type:'seed-contract',region:'coast'})===full,'capacity stalls whole delivery and preserves contract');
       const paid=go(second,{type:'seed-contract',region:'coast'});assert(paid.seedContract.completed===1&&paid.seedContract.shipments===2&&!paid.seedContract.active&&paid.stock.grain===second.stock.grain+8&&paid.stock.soil===second.stock.soil+4,'two real deliveries reward exactly once');
       if(pactMode)pactReady=preparePact(paid);
       for(const mut of [x=>x.seedContract.shipments++,x=>x.seedContract.completed++,x=>x.seedContract.lastBatch++,x=>x.seedContract.lastRegion='invalid']){const bad=structuredClone(paid);mut(bad);assert(!validOneBlock(bad),'forged contract ledger');}
     }
     assert(validOneBlock(parcel)&&!parcel.orchard.nursery,'old v6 accepted without nursery');
     localStorage.removeItem('learning_rogue_frontier_one_block_v1');assert(saveOneBlock(pactMode?pactReady:next,null)==='saved','legal developed nursery precursor');
   }
   return {studio:orchard.cell,kitchen:site(b,'canteen'),inn:inn.cell,garden:'-1,0',dock:site(b,'dock')};
 }
 let ui=pre;
 if(region==='alpine'){ui=surveyTrip(ui,0,'alpine');ui=approach(ui,inn.cell);ui=waitFor(ui,p=>p.time%24>=8&&p.time%24<11&&p.residents.koharu.workDay!==islandDay(p));}
 assert(saveOneBlock(ui,null)==='saved','legal prior settlement');
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-inn');assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
 return {studio:inn.cell,kitchen:site(ui,'canteen')};
};
window.prepareSupply=(resilience=false)=>{
 window.prepareBuild('grove',false,false,false,false,true);
 let s=loadOneBlock();
 s=walkRoute(s,site(s,'skyshop'),true)?.length?go(s,{type:'approach',cell:site(s,'skyshop')}):s;
 while(s.tickets<10)s=go(s,{type:'ticket',material:'wood'});
 if(!s.energy)s=go(s,{type:'rest'});
 s=walkRoute(s,site(s,'dock'),true)?.length?go(s,{type:'approach',cell:site(s,'dock')}):s;
 const old=loadOneBlock();assert(saveOneBlock(s,old.revision)==='saved','legal supply preparation');
 const canteen=approach(s,site(s,'canteen'));const policy={type:'pantry-policy',policy:'supper-first',revision:canteen.revision};
 const locked=go(canteen,policy);assert(locked.time===canteen.time&&locked.pantryPolicy==='supper-first'&&pantryBusinessReserve(locked)===3,'opt-in reserve');
 assert(step(locked,policy)===locked&&step(locked,{...policy,policy:'bad',revision:locked.revision})===locked,'stale and invalid policy rejected');
 const malformed=structuredClone(locked);malformed.pantryPolicy='bad';assert(!validOneBlock(malformed),'bad policy save');
 const remote=approach(locked,site(locked,'dock'));assert(step(remote,{type:'pantry-policy',policy:'free',revision:remote.revision})===remote,'no remote change');
 for(let portions=0;portions<=12;portions++)for(let cost=1;cost<=4;cost++){
  const model=structuredClone(remote);model.provisions.stored=portions;
  assert(pantryBusinessAllowed(model,cost)===(portions>=cost+3),'reserve arithmetic');
  delete model.pantryPolicy;assert(pantryBusinessAllowed(model,cost)===(portions>=cost),'legacy free arithmetic');
 }
 // Actual legal three-supper model, including a rejected inn booking.
 let sample=locked;
 for(let day=0;day<3;day++){
  sample=waitFor(sample,p=>p.time%24>=17&&p.time%24<21&&!mealServedToday(p));
  sample=go(sample,{type:'community-meal'});
 }
 assert(sample.provisions.stored===3,'real pantry drawn down');
 sample=approach(sample,site(sample,'inn'));sample=waitFor(sample,p=>residentRoutine(p,'sora')?.working&&p.residents.sora.workDay!==islandDay(p));
 const host={type:'inn-host',region:'grove',id:'sora'};
 assert(step(sample,host)===sample,'reserve blocks genuine inn booking');
 const freeSample=structuredClone(sample);delete freeSample.pantryPolicy;
 const hosted=go(freeSample,host);assert(hosted.provisions.stored<3&&hosted.inn.pending.region==='grove','free same legal inn booking');
 assert(step(s,{type:'depart',region:'grove',priority:'bad'})===s,'reject invalid priority');
 const awayTile=Object.keys(s.tiles).find(c=>!s.tiles[c].fixture&&c!==s.player&&!islandNear(s,c,site(s,'dock'))&&walkRoute(s,c)?.length);
 assert(awayTile,'reachable remote tile');const away=go(s,{type:'walk',cell:awayTile});
 assert(step(away,{type:'depart',region:'grove',priority:'wood'})===away,'cannot depart remotely');
 const check=go(s,{type:'depart',region:'grove',priority:'wood'}),legacy=structuredClone(check);delete legacy.activeTrip.priority;
 assert(validOneBlock(legacy),'legacy active trip without plan');
 assert(step(check,{type:'depart',region:'coast',priority:'grain'})===check,'no duplicate trip or destination swapping');
 const route=expeditionSupplyPlan('grove',check.tripSerial,'wood',stockLimitForTest(check)-check.stock.wood,check.activeTrip),reached=go(check,{type:'expedition-move',cell:route.cells[0]});
 assert(step(reached,{type:'expedition-return'})===reached,'must return to landing');
 const collected=go(reached,{type:'expedition-collect'});assert(step(collected,{type:'expedition-collect'})===collected,'no duplicate harvest');
 assert(JSON.stringify(collected.stock)===JSON.stringify(check.stock),'no early delivery');const bad=structuredClone(check);bad.activeTrip.priority='bad';assert(!validOneBlock(bad),'invalid saved priority rejected');
 let cases=0;
 for(const region of TRAVEL_REGIONS)for(const priority of SUPPLY_PRIORITIES)for(let serial=1;serial<=16;serial++)for(const space of [0,2,99]){
   const forecast=expeditionSupplyPlan(region,serial,priority,space);
   assert(forecast.hours<=TRAVEL_ROUTES[region].budget&&forecast.gain<=space,'forecast bounded');
   let here=LANDING,hours=0;const found=[];
   for(const c of forecast.cells){const route=routeBetween(region,here,c);assert(route!==null&&!found.includes(c),'valid route');hours+=route.length+2;here=c;found.push(c)}
   hours+=returnDistance(region,here);
   assert(hours===forecast.hours&&forecast.gain===Math.min(space,tripCargo(region,serial,found)[priority]??0),'forecast counts actual cargo/timing');
   // Independent enumeration of all possible visit permutations, including
   // other materials; only physically returnable routes enter the comparison.
   const cells=expeditionNodes(region,serial).map(n=>n.cell);let max=0,min=0;
   const checkRoutes=(at,seen,used)=>{const total=used+returnDistance(region,at);if(total>TRAVEL_ROUTES[region].budget)return;
     const gain=Math.min(space,tripCargo(region,serial,seen)[priority]??0);
     if(gain>max||(gain===max&&total<min)){max=gain;min=total;}
     for(const c of cells.filter(c=>!seen.includes(c))){const path=routeBetween(region,at,c);if(path)checkRoutes(c,[...seen,c],used+path.length+2);}
   };
   checkRoutes(LANDING,[],0);
   assert(max===forecast.gain&&min===forecast.hours,'maximal safe cargo with shortest return route');
   // Simulate a different first gathering choice, then replan without
   // rewriting the elapsed time or assuming cargo has already reached stock.
   const alternate=cells.find(c=>c!==found[0])??cells[0];
   const flight={serial,region,returnCell:'0,0',cell:LANDING,facing:0,spent:0,collected:[],startedAt:8,priority};
   const moved=expeditionMove(flight,alternate),gathered=moved&&expeditionCollect(moved);
   assert(gathered,'alternate physically returnable');
   const next=expeditionSupplyPlan(region,serial,priority,space,gathered);
   let n=gathered;
   for(const c of next.cells){assert(!n.collected.includes(c),'no re-collection');n=expeditionMove(n,c);assert(n,'replan reachable');n=expeditionCollect(n);assert(n,'replan collection valid');}
   assert(next.hours===n.spent-gathered.spent+returnDistance(region,n.cell)&&next.hours<=remainingWindow(gathered),'replanned window includes safe return');
   assert(next.gain===Math.min(space,tripCargo(region,serial,n.collected)[priority]??0),'replanned cargo exact');
   cases++;
 }
 if(resilience){
  // Deplete actual grain through the rotating regional market. No direct
  // inventory injection: each accepted trade is a logged exchange.
  const initial=s;
  while(s.stock.grain>=2){
   const slot=islandDay(s)%2===0?0:1;
   assert(regionalOffer('grove',slot,islandDay(s)).give==='grain','grain barter');
   if(step(s,{type:'market-trade',region:'grove',slot})===s){s=waitFor(s,p=>islandDay(p)>islandDay(s));continue;}
   s=go(s,{type:'market-trade',region:'grove',slot});
  }
  assert(s.stock.grain===initial.stock.grain%2&&s.market.trades-initial.market.trades===Math.floor(initial.stock.grain/2),'genuine finite grain depletion');
  assert(saveOneBlock(s,initial.revision)==='saved','low grain prepared through real trades');
 }
 return {cases, dock:site(s,'dock')};
};
window.mount=(languageMode='JAPANESE')=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={languageMode} onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const origin='http://127.0.0.1';
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test.js"></script>');
 if(path==='/test.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/test.css')return send('text/css; charset=utf-8',css);
 const type={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size});createReadStream(file).pipe(res);return;}
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shotDir=process.env.SHOTS;if(shotDir)await mkdir(shotDir,{recursive:true});
async function shot(name,p) {
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-one-block] image,[data-one-block] img')].map(node=>{const i=new Image();i.src=node instanceof SVGImageElement?node.href.baseVal:node.src;return i.decode();})));
 if(shotDir)await p.screenshot({path:shotDir+'/one-block-guesthouse-'+name+'.jpg',type:'jpeg',quality:86});
 if(process.env.GITHUB_ACTIONS==='true'){const jpg=await p.screenshot({type:'jpeg',quality:80});for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-guesthouse-'+name+' '+chunk);}
}
const saved=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
try{
 for(const [width,height] of (process.env.ONE_VIEW?[[Number(process.env.ONE_VIEW),{568:320,390:844,844:390,1200:850}[process.env.ONE_VIEW]]]:[[568,320],[390,844],[844,390],[1200,850]])){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});p.setDefaultTimeout(120000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof window.prepareBuild==='function');
  const resilience=process.env.ISLAND_RESILIENCE==='1';const supplyMode=process.env.SUPPLY_ROUTE==='1'||resilience;const region=width===390?'coast':width===844?'alpine':'grove';const interregional=process.env.ISLAND_INTERREGIONAL==='1',economyMode=process.env.ISLAND_ECONOMY==='1'||interregional,pactMode=process.env.FREIGHT_PACT==='1',contractMode=process.env.SEED_CONTRACT==='1'||pactMode,nurseryMode=process.env.NURSERY==='1'||contractMode,orchardMode=process.env.ORCHARD==='1'||nurseryMode;const {studio,kitchen,inn,garden,dock,cases}=supplyMode?await p.evaluate(resilience=>window.prepareSupply(resilience),resilience):await p.evaluate(({r,o,n,c,pact,economy})=>window.prepareBuild(r,o,n,c,pact,economy),{r:region,o:orchardMode,n:nurseryMode,c:contractMode,pact:pactMode,economy:economyMode});
  const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  const locale=width===568?'ENGLISH':width===844?'HIRAGANA':'JAPANESE';
  await p.evaluate(language=>window.mount(language),locale);
  const click=async selector=>{
    if(!economyMode||selector!=='[data-ob-action=rest]')console.log('Guesthouse '+width+'×'+height+' → '+selector);const b=p.locator(selector);
    // Fixed HUD tabs must be directly tappable without scrolling the map or
    // the body of the panel. Use the actual center and check its hit target.
    if(selector.startsWith('[data-ob-tab=')&&width<1200){
      const hit=await b.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y)),w:r.width,h:r.height};});
      assert(hit.hit&&hit.w>=24&&hit.h>=24&&await b.isEnabled(),'HUD tab hit '+selector+' '+JSON.stringify(hit));
      await p.touchscreen.tap(hit.x,hit.y);await p.waitForFunction(sel=>document.querySelector(sel)?.getAttribute('aria-pressed')==='true',selector);return;
    }
    if(economyMode||resilience){
      await b.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
      const hit=await b.evaluate(el=>{
        const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        return {x,y,hit:el.contains(document.elementFromPoint(x,y)),w:r.width,h:r.height};
      });
      assert(hit.hit&&hit.w>=24&&hit.h>=24&&await b.isEnabled(),'Economy real control hit '+selector+' '+JSON.stringify(hit));
      if(width===1200)await p.mouse.click(hit.x,hit.y);else await p.touchscreen.tap(hit.x,hit.y);
      return;
    }
    if(nurseryMode&&(selector.includes('nursery-')||selector.includes('seed-contract-send')||selector.includes('data-ob-pact-'))&&width<1200){
      await b.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
      const hit=await b.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y)),w:r.width,h:r.height};});
      assert(hit.hit&&hit.w>=24&&hit.h>=24&&await b.isEnabled(),'Nursery action hit '+selector+' '+JSON.stringify(hit));
      const prior=(await saved(p)).revision;await p.touchscreen.tap(hit.x,hit.y);await p.waitForFunction(({key,prior})=>JSON.parse(localStorage.getItem(key)).revision>prior,{key:KEY,prior});return;
    }
    await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);if(width===1200)await b.click();else await b.tap();
  };
  async function reenterIsland(){
    const island=p.locator('[data-one-block]'),title=p.locator('[data-ob-entry]');
    const back=island.locator('[data-gamepad-back]');
    if(width===1200)await back.click();else await back.tap();
    await island.waitFor({state:'detached'});
    await title.waitFor({state:'visible'});
    // Re-enter through the actual title button, wait for the replacement
    // island scene and its initial fit camera, rather than a possibly stale locator.
    await click('[data-ob-entry]');
    await island.waitFor({state:'visible',timeout:15000});
    await island.locator('[data-ob-map]').waitFor({state:'visible',timeout:15000});
    await p.waitForFunction(()=>document.querySelector('[data-ob-camera=fit]')?.getAttribute('aria-pressed')==='true');
  }
  await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();
  if(supplyMode){
   assert.equal(cases,432);console.log('PASS independent supply forecasts',cases);
   const choose=await saved(p);assert(choose.canteen&&choose.inn,'live facility stock reserve');
   const capture=async(name)=>{if(shotDir){const panel=name.endsWith('-plan')?'[data-ob-supply-planner]':name.endsWith('-active')?'[data-ob-supply-active]':name==='ship-blocked'?'[data-ob-bakery-sell=grove]':name==='empty'?'[data-ob-pantry-shortfall]':name==='reserve'?'[data-ob-pantry-policy]':null;if(panel)await p.locator(panel).evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-one-block] image,[data-one-block] img')].map(node=>{const i=new Image();i.src=node instanceof SVGImageElement?node.href.baseVal:node.src;return i.decode();})));await p.screenshot({path:shotDir+'/supply-'+width+'-'+name+'.jpg',type:'jpeg',quality:86});}};
   const perform=async selector=>{const pre=await saved(p);await click(selector);await p.waitForFunction(({key,rev})=>JSON.parse(localStorage.getItem(key)).revision>rev,{key:KEY,rev:pre.revision},{timeout:10000});return await saved(p);};
   const selectFacility=async kind=>{
     const before=await saved(p),cell=Object.entries(before.tiles).find(([,t])=>t.fixture===kind)[0];
     const tile=p.locator('[data-ob-select="'+cell+'"]');
     if(await tile.getAttribute('aria-pressed')!=='true'){
       const hit=await tile.evaluate(el=>{const r=el.getBoundingClientRect();
         for(const [u,v] of [[.5,.5],[.5,.25],[.5,.75],[.25,.5],[.75,.5],[.38,.38],[.62,.62],[.38,.62],[.62,.38]]){const x=r.left+u*r.width,y=r.top+v*r.height;if(document.elementFromPoint(x,y)===el)return {x,y};}return null;});
       assert(hit,'exposed facility tile');if(width===1200){await p.mouse.click(hit.x,hit.y);if(await tile.getAttribute('aria-pressed')!=='true')await tile.press('Enter');}else await p.touchscreen.tap(hit.x,hit.y);
       await p.waitForFunction(c=>document.querySelector('[data-ob-select="'+c+'"]')?.getAttribute('aria-pressed')==='true',cell);
     }
     if(await p.locator('[data-ob-action=approach]').count())await perform('[data-ob-action=approach]');
   };
   if(resilience){
    await selectFacility('canteen');
    // Three actual daily suppers consume the prepared pantry down to one.
    for(let day=0;day<3;day++){
     for(let n=0;n<24&&!await p.locator('[data-ob-action=community-meal]').isEnabled();n++)await perform('[data-ob-action=rest]');
     const old=await saved(p),next=await perform('[data-ob-action=community-meal]');assert.equal(next.provisions.stored,old.provisions.stored-3);
    }
    assert.equal((await saved(p)).provisions.stored,3);
    const old=await saved(p);const reserve=await perform('[data-ob-policy=supper-first]');assert.equal(reserve.time,old.time);assert.equal(reserve.pantryPolicy,'supper-first');assert.deepEqual(reserve.provisions,old.provisions);
    await capture('reserve');await reenterIsland();assert.deepEqual(await saved(p),reserve);
    await selectFacility('dock');await click('[data-ob-tab=market]');await click('[data-ob-market-region=grove]');
    assert(await p.locator('[data-ob-bakery-sell=grove]').isDisabled(),'reserve rejects exhausting shipment');
    await capture('ship-blocked');
    await click('[data-ob-tab=actions]');await selectFacility('canteen');
    const free=await perform('[data-ob-policy=free]');assert.equal(free.pantryPolicy,undefined);
    await selectFacility('dock');await click('[data-ob-tab=market]');await click('[data-ob-market-region=grove]');
    assert(await p.locator('[data-ob-bakery-sell=grove]').isEnabled(),'free allocation allows shipment');
    const beforeShip=await saved(p),sold=await perform('[data-ob-bakery-sell=grove]');assert.equal(sold.provisions.stored,0);assert.equal(sold.stock.wood,beforeShip.stock.wood+7);
    await click('[data-ob-tab=actions]');await selectFacility('canteen');
    await perform('[data-ob-policy=supper-first]');assert(await p.locator('[data-ob-action=community-meal]').isDisabled(),'genuine pantry shortage');
    await capture('empty');await selectFacility('oven');assert(await p.locator('[data-ob-action=bake-provisions]').isDisabled(),'grain shortage prevents baking');await selectFacility('dock');
   }
   for(const [region,priority] of [['grove','wood'],['coast','grain']]){
    if((await saved(p)).energy<1)await perform('[data-ob-action=rest]');const initial=await saved(p);
    await click('[data-ob-tab=actions]');await click('[data-ob-supply-priority='+priority+']');
    assert.deepEqual(await saved(p),initial,'planning does not spend or advance');
    assert(await p.locator('[data-ob-supply-reserve]').isVisible(),'pantry reserve');
    assert(await p.locator('[data-ob-supply-planner]').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'supply panel no horizontal overflow');
    assert.equal(await p.locator('[data-ob-supply-route]').count(),3,'three route comparisons');
    const forecast=p.locator('[data-ob-supply-route='+region+']');
    const gain=Number(await forecast.getAttribute('data-ob-supply-gain')),hours=Number(await forecast.getAttribute('data-ob-supply-hours'));
    assert(gain>0,'positive achievable cargo');await click('[data-ob-supply-route='+region+']');
    await capture(region+'-plan');
    const fare=Number((await p.locator('[data-ob-depart]').innerText()).match(/\d+/)?.[0]);const before=await saved(p), departed=await perform('[data-ob-depart]');assert.equal(departed.tickets,before.tickets-fare);
    assert.equal(departed.activeTrip.priority,priority);assert.equal(departed.activeTrip.region,region);assert.equal(departed.time,before.time+2);assert.equal(departed.energy,before.energy-1);
    assert.deepEqual(departed.stock,before.stock);
    const mark=p.locator('[data-ob-supply-active='+priority+']');assert(await mark.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'active plan no horizontal overflow');assert.equal(Number(await mark.getAttribute('data-ob-supply-gain')),gain);
    let visits=0;
    while(await p.locator('[data-ob-supply-next]').count()){
     assert(visits++<4,'bounded supply stops');
     const c=Number(await p.locator('[data-ob-supply-next]').getAttribute('data-ob-supply-next'));
     await click('[data-ob-supply-next]');
     if((await saved(p)).activeTrip.cell!==c)await perform('[data-ob-trip-walk]');
     assert.equal((await saved(p)).activeTrip.cell,c);
     assert(await p.locator('[data-ob-trip-gather]').isEnabled());const after=await perform('[data-ob-trip-gather]');
     assert.deepEqual(after.stock,before.stock);assert(await p.locator('[data-ob-trip-gather]').isDisabled());
     if(visits===1){await capture(region+'-active');const mid=await saved(p);const back=p.locator('[data-one-block] [data-gamepad-back]');await back.click();await p.locator('[data-ob-entry]').waitFor();await click('[data-ob-entry]');await p.locator('[data-ob-supply-active]').waitFor();assert.deepEqual(await saved(p),mid);}
    }
    if((await saved(p)).activeTrip.cell!==12)await perform('[data-ob-trip-home]');
    const returned=await perform('[data-ob-trip-return]');assert.equal(returned.activeTrip,null);assert.equal(returned.player,before.player);assert.equal(returned.receipts.at(-1).delivered[priority],gain);assert.equal(returned.stock[priority],before.stock[priority]+gain);assert.equal(returned.time,before.time+2+hours+1);assert.deepEqual(returned.provisions,before.provisions);
    await reenterIsland();assert.deepEqual(await saved(p),returned);
    console.log('PASS supply route actual travel',width,height,locale,region,priority,gain,hours,visits);
   }
   // Actually replenish the shared pantry after serving three residents/
   // player portions. Stock from the two excursions remains in the same
   // conserved ledger (not provenance-tagged).
   if(resilience){await selectFacility('oven');const old=await saved(p),baked=await perform('[data-ob-action=bake-provisions]');assert.equal(baked.provisions.stored,3);assert.equal(baked.stock.wood,old.stock.wood-1);assert.equal(baked.stock.grain,old.stock.grain-2);}
   await selectFacility('canteen');
   for(let n=0;n<15&&!await p.locator('[data-ob-action=community-meal]').isEnabled();n++)await perform('[data-ob-action=rest]');
   const beforeMeal=await saved(p),supper=await perform('[data-ob-action=community-meal]');
   assert.equal(supper.provisions.stored,beforeMeal.provisions.stored-3);assert.equal(supper.canteen.meals,beforeMeal.canteen.meals+1);
   await selectFacility('oven');const beforeBake=await saved(p),baked=await perform('[data-ob-action=bake-provisions]');
   assert.equal(baked.provisions.stored,beforeBake.provisions.stored+3);assert.equal(baked.stock.wood,beforeBake.stock.wood-1);assert.equal(baked.stock.grain,beforeBake.stock.grain-2);assert.equal(baked.time,beforeBake.time+2);
   await capture('pantry-baked');await reenterIsland();assert.deepEqual(await saved(p),baked);
   if(resilience){
    assert.equal(baked.pantryPolicy,'supper-first');
    // A further three evening cycles use supplies collected on the ground.
    for(let day=0;day<3;day++){
     await selectFacility('canteen');
     for(let n=0;n<24&&!await p.locator('[data-ob-action=community-meal]').isEnabled();n++)await perform('[data-ob-action=rest]');
     const prev=await saved(p),meal=await perform('[data-ob-action=community-meal]');assert.equal(meal.provisions.stored,prev.provisions.stored-3);
     if(day<2){await selectFacility('oven');const next=await perform('[data-ob-action=bake-provisions]');assert.equal(next.provisions.stored,3);}
    }
    const end=await saved(p);assert.equal(end.provisions.stored,0);assert.equal(end.pantryPolicy,'supper-first');await reenterIsland();assert.deepEqual(await saved(p),end);
    console.log('PASS shortage-resilience actual daily meals and recovery',width,height,locale,'hours',end.time-choose.time,'meals',end.canteen.meals-choose.canteen.meals,'grain',choose.stock.grain,end.stock.grain,'wood',choose.stock.wood,end.stock.wood);
   }
   console.log('PASS supply to actual supper and bake' ,width,height,locale,supper.provisions.stored,baked.provisions.stored,baked.stock.wood,baked.stock.grain);
   assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);assert.deepEqual(errors,[]);await p.close();continue;
  }
  if(economyMode){
   const evidence=async(name,page)=>{if(shotDir||process.env.GITHUB_ACTIONS==='true')await shot(name,page);};
   const dayOf=s=>Math.floor(s.time/24)+1;
   const fixture=s=>kind=>Object.entries(s.tiles).find(([,t])=>t.fixture===kind)[0];
   const wait=async test=>{for(let i=0;i<24&&!test(await saved(p));i++)await tick();assert(test(await saved(p)),'time gate in live UI');};
   let actualActions=0;
   const waitRevision=async before=>p.waitForFunction(({key,rev})=>JSON.parse(localStorage.getItem(key)).revision>rev,{key:KEY,rev:before.revision},{timeout:5000,polling:50});
   const tick=async()=>{const before=await saved(p);await click('[data-ob-action=rest]');await waitRevision(before);const after=await saved(p);assert.equal(after.time,before.time+2);actualActions++;};
   const select=async cell=>{
     const tile=p.locator('[data-ob-select="'+cell+'"]');
     if(await tile.getAttribute('aria-pressed')!=='true'){
       {
         // Actual touchscreen tap at an exposed point of the diamond; its
         // bounding-box centre can be behind a later isometric draw layer.
         const hit=await tile.evaluate(el=>{
           const r=el.getBoundingClientRect();
           for(const [u,v] of [[.5,.5],[.5,.25],[.5,.75],[.25,.5],[.75,.5],[.38,.38],[.62,.62],[.38,.62],[.62,.38]]){
             const x=r.left+u*r.width,y=r.top+v*r.height;
             if(document.elementFromPoint(x,y)===el)return {x,y};
           }
           return null;
         });
         assert(hit,'no exposed touch target for tile '+cell);
         if(width===1200)await p.mouse.click(hit.x,hit.y);else await p.touchscreen.tap(hit.x,hit.y);
       }
       await p.waitForFunction(c=>document.querySelector('[data-ob-select="'+c+'"]')?.getAttribute('aria-pressed')==='true',cell,{timeout:5000,polling:50});
     }
     const approach=p.locator('[data-ob-action=approach]');if(await approach.count()){const before=await saved(p);await click('[data-ob-action=approach]');await waitRevision(before);actualActions++;}
   };
   const perform=async selector=>{const pre=await saved(p);await click(selector);await waitRevision(pre);const post=await saved(p);assert(post.revision>pre.revision,'action advanced real save '+selector);actualActions++;return [pre,post];};
   const button=name=>'[data-ob-action='+name+']';
   const setup=await saved(p),find=fixture(setup),innCell=find('inn'),oven=find('oven'),coop=find('coop'),studio=find('ceramics'),kitchenCell=find('canteen');
   assert.equal(Object.keys(setup.residents).length,2);
   assert.deepEqual(setup.market.known,['coast','grove']);
   await click('[data-ob-tab=residents]');
   const assignment='[data-ob-plan=koharu-kitchen-grain]';
   if(await p.locator('[data-ob-resident-approach=koharu]').count())await click('[data-ob-resident-approach=koharu]');
   await p.locator('[data-ob-kitchen-plan=koharu]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await perform(assignment);
   assert.equal((await saved(p)).residents.koharu.workPlan,'kitchen-grain');
   await evidence('economy-two-residents-'+width+'x'+height,p);
   await click('[data-ob-tab=actions]');
   const start=await saved(p),day0=dayOf(start),log=[];let bakes=0,fee=0,hosts=0,hostPortions=0,prepaidHosts=0,grove=0,coast=0,suppers=0,closed=0,stocked=0,eggFeeds=0,eggCooks=0,waterStarts=0,restoreCount=0;const exchanges=[],tradeDelta=Object.fromEntries(Object.keys(start.stock).map(k=>[k,0]));
   const checkpoint=async()=>{const expected=await saved(p);await reenterIsland();assert.deepEqual(await saved(p),expected,'title restore exact');assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);restoreCount++;};
   await checkpoint();
   for(let d=0;d<14;d++){
    const morning=await saved(p);assert.equal(dayOf(morning),day0+d);assert(morning.time%24<8);
    await select(innCell);assert(await p.locator('[data-ob-inn-host=sora-grove]').isDisabled(),'inn closed before shift');
    const lacking=morning.provisions.stored<5,wasPrepaid=morning.canteen.last.day===dayOf(morning)-1&&morning.canteen.last.guests.includes('koharu')&&!morning.canteen.last.used.includes('koharu');
    await wait(q=>q.time%24>=8&&q.time%24<10);
    const ready=await saved(p);
    if(lacking){bakes++;fee+=Number(!wasPrepaid);assert.equal(ready.provisions.stored,morning.provisions.stored+3);assert.equal(ready.stock.grain,morning.stock.grain-2-Number(!wasPrepaid));assert.equal(ready.stock.wood,morning.stock.wood-1);assert.equal(ready.residents.koharu.workCount,morning.residents.koharu.workCount+1);}
    else{stocked++;assert.equal(ready.provisions.stored,morning.provisions.stored);assert.deepEqual(ready.stock,morning.stock);assert.equal(ready.residents.koharu.workCount,morning.residents.koharu.workCount);}
    const current=await saved(p),region=hosts%2===0?'grove':'coast',host='[data-ob-inn-host=sora-'+region+']',cost=current.canteen.last.day===dayOf(current)-1&&current.canteen.last.guests.includes('sora')&&!current.canteen.last.used.includes('sora')?1:2;
    let hosted=false;
    if(current.provisions.stored>=3+cost){
      const [pre,pending]=await perform(host);hosts++;hosted=true;hostPortions+=cost;prepaidHosts+=Number(cost===1);
      assert.equal(pending.provisions.stored,pre.provisions.stored-cost);assert.equal(pending.stock.wood,pre.stock.wood-1);assert.equal(pending.residents.sora.workCount,pre.residents.sora.workCount+1);assert.equal(pending.inn.pending.host,'sora');assert.equal(pending.inn.pending.region,region);assert.equal(Boolean(pending.inn.pending.prepaid),cost===1);assert(await p.locator(button('inn-collect')).isDisabled(),'early collect disabled');
      if(hosts===1){await p.locator('[data-ob-inn-card]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await evidence('economy-guest-'+width+'x'+height,p);await checkpoint();await select(innCell);}
      await wait(q=>q.time>=q.inn.pending.readyAt);
      const [a,b]=await perform(button('inn-collect'));assert.equal(b.inn.stays,a.inn.stays+1);assert.equal(b.inn.pending,undefined);assert(await p.locator(host).isDisabled(),'no repeated host today');
      if(region==='grove'){grove++;assert.equal(b.stock.wood,a.stock.wood+4);assert.equal(b.stock.seed,a.stock.seed+2);}else{coast++;assert.equal(b.stock.grain,a.stock.grain+3);assert.equal(b.stock.soil,a.stock.soil+3);}
    }else{
      closed++;
      // Keep residents' three supper portions instead of accepting a visitor.
      // On the first two such days the player also restocks the upstream flock.
      if(closed===1){await p.locator('[data-ob-inn-card]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await evidence('economy-no-guest-'+width+'x'+height,p);}
      if(eggFeeds<2){
        let now=await saved(p);
        if(!now.cistern.stored){
          await select(studio);const [a,b]=await perform(button('cistern-start'));waterStarts++;assert.equal(b.stock.stone,a.stock.stone-1);assert(await p.locator(button('cistern-collect')).isDisabled());
          await wait(q=>q.time>=q.cistern.readyAt);const [c,e]=await perform(button('cistern-collect'));assert.equal(e.cistern.stored,c.cistern.stored+3);
        }
        await select(coop);const [a,b]=await perform(button('coop-feed'));eggFeeds++;assert.equal(b.stock.grain,a.stock.grain-1);assert.equal(b.cistern.stored,a.cistern.stored-1);assert(await p.locator(button('coop-collect')).isDisabled());
        await wait(q=>q.time>=q.coop.readyAt);const [c,e]=await perform(button('coop-collect'));assert.equal(e.coop.stored,c.coop.stored+3);
        // Collection may use the supper window; cook after supper below.
      }
    }
    if(d===0){
      await select(studio);const [a,b]=await perform(button('cistern-start'));waterStarts++;assert.equal(b.stock.stone,a.stock.stone-1);assert(await p.locator(button('cistern-collect')).isDisabled());
      await wait(q=>q.time>=q.cistern.readyAt);const [c,e]=await perform(button('cistern-collect'));assert.equal(e.cistern.stored,c.cistern.stored+3);
    }
    await select(kitchenCell);
    const now=await saved(p);assert(now.time%24<21,'supper window not missed');
    await wait(q=>q.time%24>=17&&q.time%24<21);
    const [before,after]=await perform(button('community-meal'));suppers++;
    assert.equal(after.provisions.stored,before.provisions.stored-3);assert.equal(after.canteen.meals,before.canteen.meals+1);assert.equal(after.canteen.shared,before.canteen.shared+2);assert.deepEqual(after.canteen.last.guests,['koharu','sora']);assert(await p.locator(button('community-meal')).isDisabled());
    if(d===6){await p.locator('[data-ob-canteen-card]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await evidence('economy-supper-'+width+'x'+height,p);await checkpoint();}
    if(!hosted&&eggCooks<eggFeeds){
      await select(oven);const [a,b]=await perform(button('coop-cook'));eggCooks++;assert.equal(b.coop.stored,a.coop.stored-2);assert.equal(b.stock.wood,a.stock.wood-1);assert.equal(b.provisions.stored,a.provisions.stored+3);
      assert.equal(b.provisions.baked,a.provisions.baked+3);
    }
    // Separate W121 branch: two regions exchange actual finite materials during
    // the same measured fourteen days. The pantry loop remains unchanged.
    if(interregional&&(d===2||d===9)){
      await click('[data-ob-tab=actions]');await select(find('dock'));
      await click('[data-ob-tab=market]');
      for(const [tradeRegion,slot] of [['grove',0],['coast',1]]){
        await click('[data-ob-market-region='+tradeRegion+']');
        const selector='[data-ob-market-buy="'+slot+'"]',current=await saved(p);
        const odd=dayOf(current)%2===1;
        const offer=tradeRegion==='grove'?(odd?{give:'stone',cost:3,get:'wood',amount:5}:{give:'grain',cost:2,get:'wood',amount:4}):(odd?{give:'seed',cost:3,get:'grain',amount:5}:{give:'stone',cost:3,get:'grain',amount:4});
        assert(await p.locator(selector).isEnabled(),'exchange affordable');
        if(d===2&&tradeRegion==='coast'){await p.locator('[data-ob-market-offer="'+slot+'"]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await evidence('interregional-offer-'+width+'x'+height,p);}
        const [before,after]=await perform(selector),receipt=after.market.receipts.at(-1);
        assert.equal(after.time,before.time);assert.equal(after.revision,before.revision+1);
        assert.deepEqual(receipt,{serial:before.market.serial+1,day:dayOf(before),key:tradeRegion+':'+slot,region:tradeRegion,...offer});
        const expected={...before.stock};expected[offer.give]-=offer.cost;expected[offer.get]+=offer.amount;assert.deepEqual(after.stock,expected);
        assert.equal(after.market.trades,before.market.trades+1);
        assert(await p.locator(selector).isDisabled(),'daily offer sold out');
        tradeDelta[offer.give]-=offer.cost;tradeDelta[offer.get]+=offer.amount;
        exchanges.push(receipt);
        if(d===2){await p.locator('[data-ob-market-offer="'+slot+'"]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await evidence('interregional-'+tradeRegion+'-'+width+'x'+height,p);}
      }
      await checkpoint();await click('[data-ob-tab=actions]');
    }
    if(interregional&&(d===3||d===10)){
      await click('[data-ob-tab=actions]');await select(find('dock'));await click('[data-ob-tab=market]');
      for(const [tradeRegion,slot] of [['grove',0],['coast',1]]){
        await click('[data-ob-market-region='+tradeRegion+']');
        assert(await p.locator('[data-ob-market-buy="'+slot+'"]').isEnabled(),'next-day refreshed offer');
      }
      await click('[data-ob-tab=actions]');
    }
    log.push({day:day0+d,baked:lacking,host:hosted?region:'no-booking',pantry:(await saved(p)).provisions.stored});
    console.log('Island economy day',width,JSON.stringify(log.at(-1)));
    await wait(q=>dayOf(q)>day0+d&&q.time%24>=6&&q.time%24<8);
   }
   const end=await saved(p);
   assert.equal(dayOf(end),day0+14);assert(end.time-start.time>=336&&end.time-start.time<=337,'14 full simulated days');
   assert(bakes>0&&stocked>0&&closed>0&&grove>0&&coast>0&&eggCooks===2&&waterStarts===1&&suppers===14);
   assert.equal(end.residents.koharu.workCount,start.residents.koharu.workCount+bakes);
   assert.equal(end.residents.sora.workCount,start.residents.sora.workCount+hosts);
   assert.equal(end.inn.stays,start.inn.stays+hosts);assert.equal(end.inn.prepaidStays,prepaidHosts);
   assert.equal(end.canteen.meals,start.canteen.meals+14);
   assert.equal(end.provisions.stored,start.provisions.stored+bakes*3+eggCooks*3-hostPortions-42);
   assert.equal(end.stock.grain,start.stock.grain-bakes*2-fee+coast*3-eggFeeds+tradeDelta.grain);
   assert.equal(end.stock.wood,start.stock.wood-bakes-hosts+grove*4-eggCooks+tradeDelta.wood);
   assert.equal(end.stock.soil,start.stock.soil+coast*3+tradeDelta.soil);
   assert.equal(end.stock.seed,start.stock.seed+grove*2+tradeDelta.seed);
   assert.equal(end.stock.stone,start.stock.stone-waterStarts+tradeDelta.stone);
   assert.equal(end.stock.plank,start.stock.plank+tradeDelta.plank);
   assert.equal(end.coop.stored,start.coop.stored+eggFeeds*3-eggCooks*2);
   assert.equal(end.cistern.stored,start.cistern.stored+waterStarts*3-eggFeeds);
   if(interregional){
     assert.equal(exchanges.length,4);assert.equal(end.market.trades,start.market.trades+4);assert.equal(end.market.serial,start.market.serial+4);
     assert.deepEqual(end.market.receipts.slice(-4),exchanges);assert.equal(end.market.requests,start.market.requests);
     assert(exchanges.slice(0,2).every(r=>r.day===day0+2)&&exchanges.slice(2).every(r=>r.day===day0+9));
     assert(exchanges.every(r=>r.region==='grove'||r.region==='coast'));assert.deepEqual(end.market.known,start.market.known);
     for(const r of exchanges.slice(-2))assert.equal(end.market.uses[r.key],r.day);
     assert(log.slice(10).some(d=>d.baked)&&log.slice(10).some(d=>d.host!=='no-booking'),'later production and hosting consume exchanged wood/grain');
   }else assert.deepEqual(end.market,start.market);
   assert.equal(end.gathers,start.gathers);
   await checkpoint();
   assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);
   assert.deepEqual(errors,[]);
   console.log(interregional?'PASS interregional 14-day island economy real UI':'PASS two-resident 14-day island economy real UI',width,height,locale,JSON.stringify({exchanges,tradeDelta,day0,dayEnd:dayOf(end),hours:end.time-start.time,actualActions,bakes,stocked,hosts,grove,coast,closed,fee,hostPortions,prepaidHosts,suppers,eggFeeds,eggCooks,waterStarts,restoreCount,stock:start.stock,final:end.stock,pantry:start.provisions.stored,finalPantry:end.provisions.stored,log}));
   await p.close();continue;
  }
  if(pactMode){
   await click('[data-ob-select="'+dock+'"]');const before=await saved(p);assert.equal(before.seedContract.completed,1);
   const pactRegion=region;await click('[data-ob-pact-send='+pactRegion+'-koharu]');const pending=await saved(p);assert.equal(pending.orchard.stored,before.orchard.stored-1);assert.equal(pending.coop.stored,before.coop.stored-1);assert.equal(pending.ceramics.stored,before.ceramics.stored-1);assert.equal(pending.stock.grain,before.stock.grain-1);assert.equal(pending.stock.plank,before.stock.plank-1);
   const collect='[data-ob-pact-collect='+pactRegion+']';assert(await p.locator(collect).isDisabled());await p.locator(collect).scrollIntoViewIfNeeded();await shot('pact-pending-'+width+'x'+height,p);
   await reenterIsland();assert.deepEqual((await saved(p)).freightPacts,pending.freightPacts);
   await p.locator('[data-ob-select="'+dock+'"]').waitFor({state:'visible',timeout:15000});await click('[data-ob-select="'+dock+'"]');
   await p.waitForFunction(cell=>document.querySelector('[data-ob-select="'+cell+'"]')?.getAttribute('aria-pressed')==='true',dock);
   for(let i=0;i<6&&!(await p.locator(collect).isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');
   await click(collect);const end=await saved(p);assert(end.freightPacts[pactRegion].completedAt>=pending.freightPacts[pactRegion].sentAt+6);assert.equal(await p.locator('[data-ob-pact-done='+pactRegion+']').count(),1);
   await p.locator('[data-ob-pact-done='+pactRegion+']').scrollIntoViewIfNeeded();await shot('pact-complete-'+width+'x'+height,p);await reenterIsland();assert.deepEqual(await saved(p),end);assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);assert.deepEqual(errors,[]);
   console.log('PASS three model pacts, actual freight and live UI costs/wait/receipt/restore',width,height,locale);await p.close();continue;
  }
  await click('[data-ob-select="'+studio+'"]');
  if(nurseryMode){
   const base=await saved(p);await click('[data-ob-action=nursery-build]');const installed=await saved(p);assert.equal(installed.stock.plank,base.stock.plank-2);assert.equal(installed.stock.stone,base.stock.stone-2);
   await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');assert.equal(await p.locator('[data-ob-goal="41"]').getAttribute('data-done'),'true');await click('[data-ob-guide-go="42"]');
   const before=await saved(p);await click('[data-ob-nursery-start=koharu]');const pending=await saved(p);assert.equal(pending.orchard.stored,before.orchard.stored-1);assert.equal(pending.cistern.stored,before.cistern.stored-1);assert.equal(pending.stock.grain,before.stock.grain-1);assert.equal(pending.residents.koharu.workCount,before.residents.koharu.workCount+1);
   assert(await p.locator('[data-ob-action=nursery-collect]').isDisabled());await p.locator('[data-ob-nursery]').scrollIntoViewIfNeeded();await shot('nursery-pending-'+width+'x'+height,p);
   await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');assert.deepEqual(await saved(p),pending);await click('[data-ob-select="'+studio+'"]');
   for(let i=0;i<6&&!(await p.locator('[data-ob-action=nursery-collect]').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');
   const ripe=await saved(p);await click('[data-ob-action=nursery-collect]');const collected=await saved(p);assert.equal(collected.stock.seed,ripe.stock.seed+4);assert.equal(collected.orchard.nursery.collected,1);assert(await p.locator('[data-ob-nursery-start=koharu]').isDisabled());await p.locator('[data-ob-nursery]').scrollIntoViewIfNeeded();await shot('nursery-collected-'+width+'x'+height,p);
   await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');assert.equal(await p.locator('[data-ob-goal="42"]').getAttribute('data-done'),'true');await click('[data-ob-tab=actions]');await click('[data-ob-select="'+garden+'"]');if(await p.locator('[data-ob-action=approach]').count())await click('[data-ob-action=approach]');
   if(await p.locator('[data-ob-action=harvest]').count()){for(let i=0;i<6&&!(await p.locator('[data-ob-action=harvest]').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');await click('[data-ob-action=harvest]');}
   const planting=await saved(p);await click('[data-ob-action=plant]');const planted=await saved(p);assert.equal(planted.stock.seed,planting.stock.seed-1);assert(planted.tiles[garden].readyAt>planted.time);
   if(contractMode){
     await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');await click('[data-ob-guide-go="43"]');const first=await saved(p);await click('[data-ob-seed-contract-send=coast]');const offered=await saved(p);
     assert.equal(offered.stock.seed,first.stock.seed-3);assert.equal(offered.stock.plank,first.stock.plank-1);assert.equal(offered.stock.grain,first.stock.grain);assert.equal(offered.seedContract.active,'coast');assert.equal(offered.seedContract.shipments,1);assert(await p.locator('[data-ob-seed-contract-send=coast]').isDisabled());assert.equal(await p.locator('[data-ob-seed-contract-send=grove]').count(),0);
     await p.locator('[data-ob-seed-contract]').scrollIntoViewIfNeeded();await shot('contract-first-'+width+'x'+height,p);
     await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');assert.deepEqual(await saved(p),offered);
     await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');assert.equal(await p.locator('[data-ob-goal="43"]').getAttribute('data-done'),'true');await click('[data-ob-tab=actions]');
   }
   await click('[data-ob-select="'+studio+'"]');if(await p.locator('[data-ob-action=approach]').count())await click('[data-ob-action=approach]');
   for(let i=0;i<24&&!(await p.locator('[data-ob-nursery-start=koharu]').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');
   const dayTwo=await saved(p);assert(dayTwo.residents.koharu.workDay<Math.floor(dayTwo.time/24)+1);await click('[data-ob-nursery-start=koharu]');const secondPending=await saved(p);assert.equal(secondPending.orchard.nursery.started,2);assert.equal(secondPending.orchard.nursery.lastDay,Math.floor(dayTwo.time/24)+1);
   for(let i=0;i<6&&!(await p.locator('[data-ob-action=nursery-collect]').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');
   const secondRipe=await saved(p);await click('[data-ob-action=nursery-collect]');const secondCollected=await saved(p);assert.equal(secondCollected.stock.seed,secondRipe.stock.seed+4);assert.equal(secondCollected.orchard.nursery.collected,2);
   await p.locator('[data-ob-nursery]').scrollIntoViewIfNeeded();await shot('nursery-second-day-'+width+'x'+height,p);
   let final=secondCollected;
   if(contractMode){
     await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');await click('[data-ob-guide-go="44"]');const ready=await saved(p);assert(ready.seedContract.lastDay<Math.floor(ready.time/24)+1);await click('[data-ob-seed-contract-send=coast]');final=await saved(p);
     assert.equal(final.stock.seed,ready.stock.seed-3);assert.equal(final.stock.plank,ready.stock.plank-1);assert.equal(final.stock.grain,ready.stock.grain+8);assert.equal(final.stock.soil,ready.stock.soil+4);assert.equal(final.seedContract.completed,1);assert.equal(final.seedContract.shipments,2);assert.equal(final.seedContract.active,undefined);assert(await p.locator('[data-ob-seed-contract-send=coast]').isDisabled());
     await p.locator('[data-ob-seed-contract]').scrollIntoViewIfNeeded();await shot('contract-complete-'+width+'x'+height,p);
     await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');assert.equal(await p.locator('[data-ob-goal="44"]').getAttribute('data-done'),'true');
   }
   await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');assert.deepEqual(await saved(p),final);assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);assert.deepEqual(errors,[]);console.log('PASS resident nursery installation, inputs, two daily work shifts, timed save, exact seed collection, garden reuse'+(contractMode?' + two-shipment regional contract':''),width,height,locale);await p.close();continue;
  }
  if(orchardMode){
   const base=await saved(p);await click('[data-ob-action=orchard]');const constructed=await saved(p);assert.equal(constructed.stock.plank,base.stock.plank-4);assert.equal(constructed.stock.wood,base.stock.wood-3);assert.equal(constructed.stock.stone,base.stock.stone-2);assert.equal(constructed.stock.soil,base.stock.soil-2);
   await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');await click('[data-ob-guide-go="38"]');assert.deepEqual(await saved(p),constructed);
   await click('[data-ob-action=orchard-grow]');const growing=await saved(p);assert.equal(growing.stock.seed,constructed.stock.seed-1);assert.equal(growing.cistern.stored,constructed.cistern.stored-1);assert.equal(growing.orchard.readyAt,constructed.time+8);assert(await p.locator('[data-ob-action=orchard-harvest]').isDisabled());assert(await p.locator('[data-ob-action=orchard-press]').isDisabled());await p.locator('[data-ob-orchard-card]').scrollIntoViewIfNeeded();await shot('orchard-growing-'+width+'x'+height,p);
   await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');assert.deepEqual(await saved(p),growing);await click('[data-ob-select="'+studio+'"]');
   for(let i=0;i<8&&!(await p.locator('[data-ob-action=orchard-harvest]').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');
   await click('[data-ob-action=orchard-harvest]');const ripe=await saved(p);assert.equal(ripe.orchard.stored,3);await p.locator('[data-ob-orchard-card]').scrollIntoViewIfNeeded();await shot('orchard-harvest-'+width+'x'+height,p);
   await click('[data-ob-action=orchard-press]');const preserved=await saved(p);assert.equal(preserved.orchard.stored,1);assert.equal(preserved.orchard.pressed,1);assert.equal(preserved.stock.wood,ripe.stock.wood-1);assert.equal(ripe.provisions.stored,0);assert.equal(preserved.provisions.stored,3);assert.equal(preserved.time,ripe.time+2);assert(await p.locator('[data-ob-action=orchard-press]').isDisabled());
   await click('[data-ob-tab=stock]');assert.equal(await p.locator('[data-ob-stock=fruit]').innerText(),'1/6');await shot('orchard-stock-'+width+'x'+height,p);
   await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');for(let id=33;id<=39;id++)assert.equal(await p.locator('[data-ob-goal="'+id+'"]').getAttribute('data-done'),'true');await p.locator('[data-ob-goal="39"]').scrollIntoViewIfNeeded();await shot('orchard-journal-'+width+'x'+height,p);
   await click('[data-ob-tab=actions]');await click('[data-ob-select="'+kitchen+'"]');if(await p.locator('[data-ob-action=approach]').count())await click('[data-ob-action=approach]');for(let i=0;i<24&&!(await p.locator('[data-ob-action=community-meal]').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');const prior=await saved(p);await click('[data-ob-action=community-meal]');const meal=await saved(p);assert(meal.provisions.stored<prior.provisions.stored&&meal.canteen.meals===prior.canteen.meals+1);
   await click('[data-ob-select="'+inn+'"]');if(await p.locator('[data-ob-action=approach]').count())await click('[data-ob-action=approach]');
   const beforeParcel=await saved(p);await p.locator('[data-ob-parcel]').scrollIntoViewIfNeeded();await shot('parcel-before-'+width+'x'+height,p);await click('[data-ob-action=inn-parcel]');const parcel=await saved(p);
   assert.equal(parcel.orchard.stored,beforeParcel.orchard.stored-1);assert.equal(parcel.ceramics.stored,beforeParcel.ceramics.stored-1);assert.equal(parcel.stock.plank,beforeParcel.stock.plank-1);assert.equal(parcel.stock.soil,beforeParcel.stock.soil+6);assert.equal(parcel.stock.grain,beforeParcel.stock.grain+3);assert.equal(parcel.orchard.parcels.lastStay,2);assert(await p.locator('[data-ob-action=inn-parcel]').isDisabled());await p.locator('[data-ob-parcel]').scrollIntoViewIfNeeded();await shot('parcel-after-'+width+'x'+height,p);
   await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');assert.deepEqual(await saved(p),parcel);
   await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');assert.equal(await p.locator('[data-ob-goal="40"]').getAttribute('data-done'),'true');
   assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);assert.deepEqual(errors,[]);console.log('PASS legal orchard build, timed fruit, real preserves, community supper, regional parcel and save',width,height,locale);await p.close();continue;
  }
  const before=await saved(p);await click('[data-ob-action=inn]');
  const built=await saved(p);assert.equal(built.stock.plank,before.stock.plank-4);assert.equal(built.stock.wood,before.stock.wood-3);assert.equal(built.stock.stone,before.stock.stone-3);
  await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');await click('[data-ob-guide-go="34"]');assert.deepEqual(await saved(p),built);
  const host=p.locator('[data-ob-inn-host=koharu-'+region+']');assert(await host.isEnabled());await click('[data-ob-inn-host=koharu-'+region+']');
  const pending=await saved(p);assert.equal(pending.stock.wood,built.stock.wood-1);assert.equal(pending.provisions.stored,built.provisions.stored-2);assert.equal(pending.residents.koharu.workCount,built.residents.koharu.workCount+1);
  assert(await p.locator('[data-ob-action=inn-collect]').isDisabled());const visitor=p.locator('[data-ob-inn-visitor='+region+']');assert.equal(await visitor.count(),1);const role=region==='grove'?'grower':region==='coast'?'broker':'smith';const sheet=region==='grove'?'cx-000028':region==='coast'?'cx-000024':'cx-000025';assert.equal(await visitor.locator('[data-resident-full-body]').getAttribute('data-resident-full-body'),role);assert.ok((await visitor.locator('image').getAttribute('href')).endsWith(sheet+'.webp'));await p.locator('[data-ob-inn-card]').scrollIntoViewIfNeeded();await shot('host-'+width+'x'+height,p);
  await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');assert.deepEqual((await saved(p)).inn,pending.inn);await click('[data-ob-select="'+studio+'"]');
  for(let i=0;i<16&&!(await p.locator('[data-ob-action=inn-collect]').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');
  const ready=await saved(p);await click('[data-ob-action=inn-collect]');const after=await saved(p);for(const [key,delta] of Object.entries(region==='grove'?{wood:4,seed:2}:region==='coast'?{grain:3,soil:3}:{stone:5}))assert.equal(after.stock[key],ready.stock[key]+delta);assert.equal(after.inn.stays,1);assert.equal(after.inn.pending,undefined);
  await p.locator('[data-ob-inn-card]').scrollIntoViewIfNeeded();await shot('receipt-'+width+'x'+height,p);
  assert.deepEqual(after.inn.servedRegions,[region]);
  await click('[data-ob-select="'+kitchen+'"]');if(await p.locator('[data-ob-action=approach]').count())await click('[data-ob-action=approach]');
  for(let i=0;i<24&&!(await p.locator('[data-ob-action=community-meal]').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');
  await click('[data-ob-action=community-meal]');const meal=await saved(p);const day=Math.floor(meal.time/24)+1;
  await click('[data-ob-select="'+studio+'"]');if(await p.locator('[data-ob-action=approach]').count())await click('[data-ob-action=approach]');
  const other=region==='grove'?'coast':'grove';
  for(let i=0;i<24&&!(await p.locator('[data-ob-inn-host=koharu-'+other+']').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');
  const beforeSecond=await saved(p);assert.equal(Math.floor(beforeSecond.time/24)+1,day+1);
  await click('[data-ob-inn-host=koharu-'+other+']');const prepaid=await saved(p);assert.equal(prepaid.provisions.stored,beforeSecond.provisions.stored-1);assert.equal(prepaid.provisions.shared,beforeSecond.provisions.shared);assert.equal(prepaid.inn.pending.prepaid,true);
  for(let i=0;i<16&&!(await p.locator('[data-ob-action=inn-collect]').isEnabled());i++)await p.locator('[data-ob-action=rest]').dispatchEvent('click');
  await click('[data-ob-action=inn-collect]');const complete=await saved(p);assert.deepEqual(complete.inn.servedRegions,[region,other]);assert.equal(complete.inn.prepaidStays,1);assert.match(await p.locator('[data-ob-inn-regions]').innerText(),/2\/3/);
  await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');for(let id=33;id<=36;id++)assert.equal(await p.locator('[data-ob-goal="'+id+'"]').getAttribute('data-done'),'true');await p.locator('[data-ob-goal="36"]').scrollIntoViewIfNeeded();await shot('journal-'+width+'x'+height,p);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);assert.deepEqual(errors,[]);
  console.log('PASS two regions, paid host, real supper prepaid, four new journal milestones and resume',width,height,locale);
  await p.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
