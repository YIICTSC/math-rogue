import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
console.log('Building community supper and prepaid work regression harness');
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock,BAKERY_LICENSE,BAKERY_ORDERS,bakeryConditions,bakerySoldToday,canBuildOven,residentBakeryOven,bakeryStaffedToday,mealGuests,mealPrepaid,mealServedToday,canBuildCanteen,FIXTURE_COST,kitchenReserve,kitchenSupply,kitchenPlanAvailable,KITCHEN_PLAN} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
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
function mealModel(s,cell){
 const a={type:'fixture',cell,fixture:'canteen'},meal={type:'community-meal'};
 const locked=structuredClone(s);delete locked.bakery.staffed;assert(step(locked,a)===locked,'staffed production is required');
 const poor=structuredClone(s);poor.stock.plank=3;assert(step(poor,a)===poor,'real building cost');
 assert(step(s,meal)===s,'must build real kitchen');
 let n=go(s,a);assert(n.stock.plank===s.stock.plank-4&&n.stock.stone===s.stock.stone-3&&n.stock.wood===s.stock.wood-3&&n.canteen.meals===0,'real construction exact');
 n=waitFor(n,p=>p.time%24>=17&&p.time%24<21);
 const morning=structuredClone(n);morning.time-=morning.time%24-16;assert(step(morning,meal)===morning,'evening only');
 const noHome=structuredClone(n);noHome.architecture.homes=[];assert(step(noHome,meal)===noHome,'requires housed guests');
 const shortage=structuredClone(n);shortage.provisions.stored=1;assert(step(shortage,meal)===shortage,'one portion per person');
 const far=move(n,Object.keys(n.tiles).find(c=>!near(c,cell)&&!n.tiles[c].fixture));assert(step(far,meal)===far,'must visit table');
 const ready=structuredClone(n);ready.energy=2;n=go(ready,meal);
 const count=mealGuests(ready).length,day=islandDay(n);
 assert(count===1&&n.energy===8&&n.provisions.stored===ready.provisions.stored-count-1&&n.provisions.shared===ready.provisions.shared+count&&n.canteen.shared===count&&n.canteen.meals===1&&n.residents.koharu.trust===Math.min(5,ready.residents.koharu.trust+1),'actual portions, energy, bond and ledger');
 assert(n.time===ready.time&&mealServedToday(n)&&!mealPrepaid(n,'koharu')&&step(n,meal)===n,'meal is not a current shift nor duplicate');
 assert(saveOneBlock(n,null)==='saved'&&JSON.stringify(loadOneBlock().canteen)===JSON.stringify(n.canteen),'exact dinner saved');localStorage.removeItem('${KEY}');
 let next=waitFor(n,p=>islandDay(p)>day&&residentRoutine(p,'koharu')?.working);
 next=move(next,residentRoutine(next,'koharu').position);
 assert(mealPrepaid(next,'koharu'),'voucher available next day');
 const cap=structuredClone(next);cap.provisions.stored=10;cap.provisions.baked=60;
 assert(step(cap,{type:'commission',id:'koharu',job:'bake',cell:site(cap,'oven'),provision:true})===cap,'prepaid batch cannot spend another provision to evade the cap');
 const supplies=structuredClone(next);supplies.stock.grain=1;
 assert(step(supplies,{type:'commission',id:'koharu',job:'bake',cell:site(supplies,'oven')})===supplies,'prepayment does not cover ingredients');
 const noWage=structuredClone(next);noWage.provisions.stored=0;
 const done=go(noWage,{type:'commission',id:'koharu',job:'bake',cell:site(noWage,'oven'),provision:true});
 assert(done.stock.grain===noWage.stock.grain-2&&done.provisions.stored===3&&done.provisions.shared===noWage.provisions.shared,'prepaid provision choice does not charge another portion');
 // Explicitly choose the normal grain-payment bakery plan; dinner must prevent a second fee.
 next=go(next,{type:'work-plan',id:'koharu',payment:'bakery-grain'});
 const before=next;const booked=waitFor(next,p=>p.canteen.last.used.includes('koharu'));
 assert(booked.residents.koharu.workCount===before.residents.koharu.workCount+1&&booked.stock.grain===before.stock.grain-2&&booked.stock.wood===before.stock.wood-1&&booked.provisions.stored===before.provisions.stored+3&&booked.provisions.shared===before.provisions.shared,'resident recipe paid but not twice for labor');
 assert(!mealPrepaid(booked,'koharu')&&step(booked,{type:'commission',id:'koharu',job:'bake',cell:site(booked,'oven')})===booked,'no duplicated daily shift');
 const late=waitFor(n,p=>islandDay(p)>day+1);assert(!mealPrepaid(late,'koharu'),'unused meal credit expires');
 for(const mutate of [x=>x.canteen.meals=10,x=>x.canteen.last=null,x=>x.canteen.last.guests=['sora'],x=>x.canteen.last.used=['koharu','koharu'],x=>x.canteen.last.day=islandDay(x)]){
   const bad=structuredClone(booked);mutate(bad);assert(!validOneBlock(bad),'malformed meal history rejected');
 }
}
// Build through the actual progression; drain the shared pantry by real meals
// on the star core, rather than injecting a synthetic pantry balance.
function kitchenFixture(){
 const {s,cell}=prepCanteen();let n=go(s,{type:'fixture',cell,fixture:'canteen'});
 n=approach(n,CORE);
 while(n.provisions.stored>0){
   if(n.energy===8)n=go(n,{type:'gather'});
   n=go(n,{type:'eat-provision'});
 }
 for(let i=0;i<80&&(n.stock.grain<6||n.stock.wood<3);i++)n=gather(n);
 n=waitFor(n,p=>residentRoutine(p,'koharu')?.working&&p.time%24<=9&&p.residents.koharu.workDay!==islandDay(p)&&!bakeryStaffedToday(p));
 n=move(n,residentRoutine(n,'koharu').position);
 assert(validOneBlock(n)&&kitchenReserve(n)===2&&n.provisions.stored<2&&kitchenPlanAvailable(n,'koharu'),'prepared genuine kitchen shortage');
 return {n,cell};
}
function kitchenModel(n,cell){
 const plan={type:'work-plan',id:'koharu',payment:KITCHEN_PLAN};
 const legacy=structuredClone(n);assert(validOneBlock(legacy)&&migrateOneBlock(legacy)?.residents.koharu.workPlan===undefined,'old save manual default');
 const absent=structuredClone(n);delete absent.canteen;delete absent.tiles[cell].fixture;
 assert(step(absent,plan)===absent,'cannot appoint before canteen construction');
 const noHome=structuredClone(n);noHome.architecture.homes=[];
 assert(!kitchenPlanAvailable(noHome,'koharu')&&step(noHome,plan)===noHome,'requires a furnished reachable home, kitchen and oven');
 const before=structuredClone(n),appointed=go(n,plan);assert(appointed.time===before.time&&appointed.provisions.stored===before.provisions.stored&&JSON.stringify(appointed.stock)===JSON.stringify(before.stock),'schedule alone has no resources or time');
 assert(appointed.residents.koharu.workPlan===KITCHEN_PLAN&&step(appointed,plan)===appointed,'saved plan, duplicate selection ignored');
 const altered=structuredClone(appointed);altered.residents.koharu.workPlan='unrecognized';assert(!validOneBlock(altered),'unknown persisted assignment rejected');
 assert(saveOneBlock(appointed,null)==='saved','save assigned resident');assert(JSON.stringify(loadOneBlock())===JSON.stringify(appointed),'exact assignment restored');localStorage.removeItem('${KEY}');
 const made=go(appointed,{type:'rest'});assert(made.stock.grain===appointed.stock.grain-3&&made.stock.wood===appointed.stock.wood-1&&made.provisions.stored===appointed.provisions.stored+3&&made.provisions.baked===appointed.provisions.baked+3&&made.residents.koharu.workCount===appointed.residents.koharu.workCount+1,'shortage causes exact real bakery batch and wage');
 assert(kitchenSupply(made,'koharu').status==='stocked'&&made.bakery.staffed.resident==='koharu','sufficient reserve is visible');
 const sameDay=go(made,{type:'rest'});assert(sameDay.provisions.stored===made.provisions.stored&&sameDay.residents.koharu.workCount===made.residents.koharu.workCount,'no second daily work');
 const nextStocked=waitFor(sameDay,s=>islandDay(s)>islandDay(made)&&residentRoutine(s,'koharu')?.working);assert(nextStocked.provisions.stored===made.provisions.stored&&nextStocked.residents.koharu.workCount===made.residents.koharu.workCount,'stocked next day no ingredients consumed or automatic wage');
 let dinner=approach(nextStocked,cell);dinner=waitFor(dinner,s=>s.time%24>=17&&s.time%24<21);dinner=go(dinner,{type:'community-meal'});assert(dinner.provisions.stored===nextStocked.provisions.stored-2,'real supper consumes both portions');
 const restored=waitFor(dinner,s=>islandDay(s)>islandDay(dinner)&&residentRoutine(s,'koharu')?.working);
 assert(restored.residents.koharu.workCount===dinner.residents.koharu.workCount+1&&restored.stock.grain===dinner.stock.grain-2&&restored.stock.wood===dinner.stock.wood-1&&restored.canteen.last.used.includes('koharu')&&restored.provisions.stored===dinner.provisions.stored+3,'next-day replenishment uses paid supper voucher, no double labor fee');
 const stopped=move(restored,residentRoutine(restored,'koharu').position);const off=go(stopped,{type:'work-plan',id:'koharu',payment:'off'});assert(!off.residents.koharu.workPlan,'manual off');
 const shortage=structuredClone(appointed);shortage.stock.grain=1;
 const garden=site(shortage,'garden');shortage.tiles[garden].readyAt=shortage.time;assert(validOneBlock(shortage)&&kitchenSupply(shortage,'koharu').status==='harvest','ripe reachable garden becomes upstream supply');
 const harvested=go(shortage,{type:'rest'});assert(harvested.crops===shortage.crops+1&&harvested.stock.grain===shortage.stock.grain+3&&harvested.stock.seed===shortage.stock.seed+2&&harvested.provisions.stored===shortage.provisions.stored,'actual garden harvest, one grain paid, no imaginary provisions');
 const planted=structuredClone(shortage);delete planted.tiles[garden].readyAt;assert(kitchenSupply(planted,'koharu').status==='plant','empty garden is next upstream task');
 const sowed=go(planted,{type:'rest'});assert(sowed.stock.seed===planted.stock.seed-1&&sowed.stock.grain===0&&sowed.tiles[garden].readyAt===sowed.time+3&&sowed.provisions.stored===planted.provisions.stored,'plant consumes seed and grain wage, produces no instant bread');
 for(const delta of [{grain:0},{wood:0}]){const poor=structuredClone(appointed);Object.assign(poor.stock,delta);assert(validOneBlock(poor),'valid shortage state');const after=go(poor,{type:'rest'});assert(after.residents.koharu.workCount===poor.residents.koharu.workCount&&after.provisions.stored===poor.provisions.stored&&JSON.stringify(after.stock)===JSON.stringify(poor.stock),'unfunded shortage pauses with no fee or fake output');}
 const old=structuredClone(appointed);old.residents.koharu.workPlan='bakery-grain';old.provisions.stored=kitchenReserve(old);const previous=go(old,{type:'rest'});assert(previous.provisions.stored===old.provisions.stored+3,'legacy bakery order still bakes independently of reserve');
 console.log('Kitchen reserve model: exact ingredient/wage, stocked day, supper replenishment, reachable garden, empty/ripe, unpaid pause, manual/off and prior bakery rule preserved');
}
function twoWeekKitchen(s,cell){
 // All resources in this extended proof come from the existing legal core
 // gather/rest actions. The prepared island has already visited grove/coast.
 let n=approach(s,CORE);
 for(let i=0;i<240&&(n.stock.grain<32||n.stock.wood<15);i++)n=gather(n);
 assert(n.stock.grain>=32&&n.stock.wood>=15,'funds for two weeks');
 n=waitFor(n,p=>residentRoutine(p,'koharu')?.working&&p.time%24<=9&&p.residents.koharu.workDay!==islandDay(p)&&!bakeryStaffedToday(p));n=move(n,residentRoutine(n,'koharu').position);
 n=go(n,{type:'work-plan',id:'koharu',payment:KITCHEN_PLAN});
 const initial=n,day0=islandDay(n);let shortageDays=0,stockedDays=0,fees=0,restores=0;
 for(let d=0;d<14;d++){
   assert(islandDay(n)===day0+d,'consecutive days without skips');
   const before=n,short=before.provisions.stored<kitchenReserve(before),fee=Number(!mealPrepaid(before,'koharu'));
   n=waitFor(n,p=>p.time%24>=17&&p.time%24<21);
   if(short){shortageDays++;fees+=fee;assert(n.residents.koharu.workCount===before.residents.koharu.workCount+1&&n.stock.grain===before.stock.grain-2-fee&&n.stock.wood===before.stock.wood-1&&n.provisions.stored===before.provisions.stored+3,'exact funded daily bake');}
   else{stockedDays++;assert(n.residents.koharu.workCount===before.residents.koharu.workCount&&JSON.stringify(n.stock)===JSON.stringify(before.stock)&&n.provisions.stored===before.provisions.stored,'no cost or work while reserve met');}
   n=approach(n,cell);const meal=n;n=go(n,{type:'community-meal'});assert(n.provisions.stored===meal.provisions.stored-2&&n.canteen.meals===meal.canteen.meals+1&&n.canteen.shared===meal.canteen.shared+1,'actual daily communal supper consumes exact portions');
   assert(step(n,{type:'community-meal'})===n,'no repeat supper today');
   if(d===0||d===6||d===13){localStorage.removeItem('${KEY}');assert(saveOneBlock(n,null)==='saved','strict checkpoint');assert(JSON.stringify(loadOneBlock())===JSON.stringify(n),'two-week exact save round-trip');localStorage.removeItem('${KEY}');restores++;}
   if(d!==13)n=waitFor(n,p=>islandDay(p)>day0+d&&p.time%24>=6&&p.time%24<8);
 }
 assert(shortageDays>0&&stockedDays>0&&shortageDays+stockedDays===14&&n.stock.grain===initial.stock.grain-shortageDays*2-fees&&n.stock.wood===initial.stock.wood-shortageDays&&n.provisions.stored===initial.provisions.stored+shortageDays*3-28,'exact aggregate 14-day material and provision ledger');
 assert(n.market.known.includes('grove')&&n.market.known.includes('coast')&&n.canteen.meals===initial.canteen.meals+14&&validOneBlock(n),'two-region pre-established island, normal kitchen progression');
 return {first:day0,last:islandDay(n),hours:n.time-initial.time,shortageDays,stockedDays,fees,restores,provisions:n.provisions.stored,grainDelta:n.stock.grain-initial.stock.grain,woodDelta:n.stock.wood-initial.stock.wood};
}
window.prepareKitchen=()=>{localStorage.removeItem('${KEY}');const {n,cell}=kitchenFixture();kitchenModel(n,cell);const cycle=twoWeekKitchen(n,cell);localStorage.removeItem('${KEY}');assert(saveOneBlock(n,null)==='saved','prepared real pantry shortage');const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-kitchen-reserve');assert(saveAdventure(ordinary,null)==='saved','ordinary reserve setup');return {cell,cycle};};
window.prepareBuild=()=>{
 const {s,cell}=prepCanteen();mealModel(s,cell);assert(saveOneBlock(s,null)==='saved','existing licensed save');
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-supper');assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
 return {canteen:cell};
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
 if(shotDir)await p.screenshot({path:shotDir+'/one-block-canteen-'+name+'.jpg',type:'jpeg',quality:86});
 if(process.env.GITHUB_ACTIONS==='true'){const jpg=await p.screenshot({type:'jpeg',quality:80});for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-canteen-'+name+' '+chunk);}
}
const saved=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
try{
 for(const [width,height] of (process.env.ONE_VIEW?[[Number(process.env.ONE_VIEW),{568:320,390:844,844:390,1200:850}[process.env.ONE_VIEW]]]:[[568,320],[390,844],[844,390],[1200,850]])){
  let p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});p.setDefaultTimeout(25000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof window.prepareBuild==='function');
  const {canteen}=await p.evaluate(()=>window.prepareBuild());
  const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  const locale=width===568?'ENGLISH':width===844?'HIRAGANA':'JAPANESE';
  await p.evaluate(language=>window.mount(language),locale);
  const click=async selector=>{const b=p.locator(selector);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);if(width===1200)await b.click();else await b.tap();};
  await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();
  await click('[data-ob-select="'+canteen+'"]');
  const before=await saved(p);await click('[data-ob-action=canteen]');
  const built=await saved(p);assert.equal(built.stock.plank,before.stock.plank-4);assert.equal(built.stock.stone,before.stock.stone-3);assert.equal(built.stock.wood,before.stock.wood-3);
  const card=p.locator('[data-ob-canteen-card]');assert.match(await card.innerText(),locale==='ENGLISH'?/Community supper/:locale==='HIRAGANA'?/みんなで ゆうごはん/:/共同の夕食/);
  for(let i=0;i<15&&!(await p.locator('[data-ob-action=community-meal]').isEnabled());i++)await click('[data-ob-action=rest]');
  const prep=await saved(p);await card.scrollIntoViewIfNeeded();await shot('kitchen-'+width+'x'+height,p);
  await click('[data-ob-action=community-meal]');const served=await saved(p);
  assert.equal(served.provisions.stored,prep.provisions.stored-2);assert.equal(served.provisions.shared,prep.provisions.shared+1);assert.equal(served.canteen.meals,1);assert.equal(await p.locator('[data-ob-action=community-meal]').isEnabled(),false);
  await card.scrollIntoViewIfNeeded();await shot('meal-'+width+'x'+height,p);
  await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');assert.deepEqual((await saved(p)).canteen,served.canteen);
  const day=served.canteen.last.day;
  const working=x=>{const h=x.time%24;return (h>=8&&h<12)||(h>=13&&h<17)};
  await click('[data-ob-tab=actions]');
  for(let i=0;i<24;i++){const current=await saved(p);if(Math.floor(current.time/24)+1>day&&working(current))break;await click('[data-ob-action=rest]');}
  await click('[data-ob-tab=residents]');
  if(await p.locator('[data-ob-resident-approach=koharu]').count())await click('[data-ob-resident-approach=koharu]');
  const voucher=p.locator('[data-ob-meal-voucher=koharu]');await voucher.waitFor();await voucher.scrollIntoViewIfNeeded();await shot('voucher-'+width+'x'+height,p);
  const pre=await saved(p);await click('[data-ob-job=koharu-bake]');const paid=await saved(p);
  assert.equal(paid.stock.grain,pre.stock.grain-2);assert.equal(paid.stock.wood,pre.stock.wood-1);assert.equal(paid.provisions.stored,pre.provisions.stored+3);assert.equal(paid.provisions.shared,pre.provisions.shared);assert.equal(paid.residents.koharu.workCount,pre.residents.koharu.workCount+1);assert.deepEqual(paid.canteen.last.used,['koharu']);
  assert.equal(await p.locator('[data-ob-job=koharu-bake]').isEnabled(),false);assert.equal(await voucher.count(),0);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);assert.deepEqual(errors,[]);
  console.log('One Block community supper / real build / served portions / next-day labor prepaid exactly',width,height,locale);
  // Separate browser page/in-memory island avoids retaining the completed
  // supper scene and ensures the new render is a fresh real title entry.
  await p.close();errors.length=0;
  p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof window.prepareKitchen==='function');
  const kitchen=await p.evaluate(()=>window.prepareKitchen()),ordinary2=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  await p.evaluate(language=>window.mount(language),locale);
  await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();await click('[data-ob-tab=residents]');
  if(await p.locator('[data-ob-resident-approach=koharu]').count())await click('[data-ob-resident-approach=koharu]');
  const panel=p.locator('[data-ob-kitchen-plan=koharu]'),assign='[data-ob-plan=koharu-kitchen-grain]';
  await panel.waitFor();assert.equal(await panel.locator('[data-ob-kitchen-status=bake]').count(),1);await panel.scrollIntoViewIfNeeded();await shot('reserve-short-'+width+'x'+height,p);
  const unassigned=await saved(p);await click(assign);const assigned=await saved(p);assert.equal(assigned.residents.koharu.workPlan,'kitchen-grain');assert.equal(assigned.time,unassigned.time);assert.deepEqual(assigned.stock,unassigned.stock);
  await p.locator('[data-one-block] [data-gamepad-back]').click();await p.locator('[data-one-block]').waitFor({state:'detached'});await click('[data-ob-entry]');assert.deepEqual(await saved(p),assigned);
  await click('[data-ob-tab=actions]');await click('[data-ob-action=rest]');const filled=await saved(p);
  assert.equal(filled.stock.grain,assigned.stock.grain-3);assert.equal(filled.stock.wood,assigned.stock.wood-1);assert.equal(filled.provisions.stored,assigned.provisions.stored+3);
  assert.equal(filled.residents.koharu.workCount,assigned.residents.koharu.workCount+1);assert.equal(filled.residents.koharu.automaticDay,Math.floor(filled.time/24)+1);
  await click('[data-ob-tab=residents]');assert.equal(await panel.locator('[data-ob-kitchen-status=stocked]').count(),1);await panel.scrollIntoViewIfNeeded();await shot('reserve-met-'+width+'x'+height,p);
  await click('[data-ob-tab=actions]');await click('[data-ob-select="'+kitchen.cell+'"]');const reserve=p.locator('[data-ob-kitchen-reserve]');await reserve.waitFor();assert.match(await reserve.innerText(),/\d+\/2/);assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary2);assert.deepEqual(errors,[]);
  console.log('One Block kitchen reserve real UI, saved assignment and paid replenishment',width,height,locale,JSON.stringify(kitchen.cycle));

  await p.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
