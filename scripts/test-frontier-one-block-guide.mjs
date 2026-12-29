import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock,FREIGHT_CARGO,freightHours,canBuildFreightpost,canBuildOven} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
import {edgeAt,edgeKey,roomForBed,hasHome,connectedArchitecture,islandNear} from '${dir}/oneBlockArchitecture';
import {marketKey,regionalOffer,residentRequest,requestKey} from '${dir}/oneBlockMarket';
import {DEFENSE_REWARD,defenseDistance} from '${dir}/oneBlockDefense';
import {travelTicketCost,surveyDone} from '${dir}/oneBlockSurvey';
import {islandGuide,priorityGoals,GUIDE_PHASES,JOURNEY} from '${dir}/oneBlockGuide';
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

function ready(){
 let s=prepTravel().built;
 assert(!canBuildFreightpost(s),'needs thriving protected settlement');
 s=proof(s,'coast');
 for(let i=0;i<4;i++)s=surveyTrip(s,i,'grove');
 assert(surveyDone(s,'grove')&&freightHours(s,'grove')===4&&freightHours(s,'coast')===6,'real survey completed and duration distinct');
 assert(canBuildOven(s),'real home and coast cargo');
 for(let i=0;i<100&&(s.stock.wood<25||s.stock.stone<15||s.stock.soil<4||s.stock.grain<12);i++)s=gather(s);
 s=approach(s,'1,0');while(s.stock.plank<10)s=go(s,{type:'make-planks'});
 s=grow(s,21);const oven=facility(s,'oven');s=oven.after;
 s=go(s,{type:'bake-provisions'});s=go(s,{type:'bake-provisions'});
 assert(!canBuildFreightpost(s),'needs trade and defense');
 s=approach(s,site(s,'dock'));s=go(s,{type:'market-trade',region:'coast',slot:0});
 assert(!canBuildFreightpost(s),'needs defense victory');
 let lookout=facility(s,'lookout');s=lookout.after;s=move(s,CORE);
 while(s.energy<8)s=go(s,{type:'rest'});
 s=go(s,{type:'defense-start'});s=go(s,{type:'defense-ward'});
 for(let i=0;i<72&&s.activeDefense;i++)s=go(s,{type:islandNear(s,s.player,s.activeDefense.enemy)&&s.energy>0?'defense-strike':'defense-breathe'});
 assert(s.lastDefense.won&&s.defenseWins===1,'real two-wave defense victory');
 assert(canBuildFreightpost(s),'trade, house, oven, defense, 21 cells');
 s=approach(s,site(s,'skyshop'));while(s.tickets<2)s=go(s,{type:'ticket',material:'grain'});
 s=approach(s,'1,0');while(s.stock.plank<6)s=go(s,{type:'make-planks'});
 const freight=facility(s,'freightpost');return {s:freight.before,cell:freight.cell};
}

function checkGuide(s){
 const snapshot=JSON.stringify(s),goals=islandGuide(s);
 assert(goals.length===45&&JOURNEY.length===45&&new Set(GUIDE_PHASES.flatMap(p=>p.goals)).size===45,'all goal IDs exactly once');
 assert(JSON.stringify(s)===snapshot,'guide is a pure state projection');
 assert(goals.every((g,i)=>g.id===i&&g.label.length===3&&g.checks.every(c=>c.target>=0&&c.actual>=0)),'ordered localized goals and valid requirements');
 assert(goals.filter(g=>g.ready).every(g=>g.route&&!g.done),'ready always has actual route');
 return goals;
}
window.prepareStart=()=>{
 let s=startOneBlock({...defaultCharacter(),name:'アオ'},'journal-start');
 const goals=checkGuide(s);
 assert(priorityGoals(goals)[0].id===0&&goals.filter(g=>g.done).length===0,'fresh priority gather');
 assert(saveOneBlock(s,null)==='saved','seed true fresh island');
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-guide');
 assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
};
window.prepareAdvanced=()=>{
 localStorage.removeItem('${KEY}');
 const {s,cell}=ready();
 const goals=checkGuide(s);
 assert(goals[22].ready&&goals[22].route.selector==='[data-ob-action=freightpost]'&&goals[23].route.selector==='[data-ob-action=freightpost]','late freight actual build and prerequisite route');
 assert(goals[12].done&&goals[10].done&&goals[18].done&&goals[13].done,'advanced actual milestones');
 assert(saveOneBlock(s,null)==='saved','seed genuine developed island');
};
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="JAPANESE" onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text;
const css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
// Serve the real bundled entry over loopback instead of transferring the
// complete frontend source repeatedly through the DevTools protocol.
const origin='http://127.0.0.1';
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test.css"><main></main><script src="/test.js"></script>');
 if(path==='/test.js')return send('application/javascript; charset=utf-8',javascript);
 if(path==='/test.css')return send('text/css; charset=utf-8',css);
 const file='public'+path;
 if(existsSync(file)&&/\.webp$/.test(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':'image/webp','Content-Length':statSync(file).size});createReadStream(file).pipe(res);return;}
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shotDir=process.env.SHOTS;
if(shotDir)await mkdir(shotDir,{recursive:true});
async function shot(name,p) {
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-one-block] image,[data-one-block] img')].map(node=>{
   const i=new Image();i.src=node instanceof SVGImageElement?node.href.baseVal:node.src;return i.decode();
 })));
 if(shotDir)await p.screenshot({path:shotDir+'/one-block-'+name+'.jpg',type:'jpeg',quality:86});
 if(process.env.GITHUB_ACTIONS==='true'){const jpg=await p.screenshot({type:'jpeg',quality:80});for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-'+name+' '+chunk);}
}
const saved=(p)=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);




try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  p.on('pageerror',e=>console.error('PAGE',e));
  await p.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof window.prepareStart==='function');
  await p.evaluate(()=>window.prepareStart());const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  await p.evaluate(()=>window.mount());
  const click=async selector=>{const b=p.locator(selector);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);if(width===1200)await b.click();else await b.tap();};
  const enter=async()=>{await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();await click('[data-ob-tab=actions]');};
  const journal=async()=>{await click('[data-ob-open-guide]');await p.locator('[data-ob-guide]').waitFor();};
  const choose=async id=>{await click('[data-ob-guide-go="'+id+'"]');await p.locator('[data-ob-guide-shortcut]').waitFor();};
  await enter();
  const initial=await saved(p);await journal();
  assert.equal(await p.locator('[data-ob-guide-priority="0"]').count(),1);
  assert.equal(await p.locator('[data-ob-goal][data-done]').count(),0);
  await shot('guide-start-'+width+'x'+height,p);
  await click('[data-ob-guide-priority="0"]');await p.locator('[data-ob-action=gather]').waitFor();
  assert.equal((await saved(p)).revision,initial.revision);await click('[data-ob-action=gather]');
  assert.equal((await saved(p)).gathers,1);
  for(let i=0;i<3;i++){
    await journal();await click('[data-ob-guide-phase=start]');await choose(1);
    await click('[data-ob-action=expand]');
  }
  assert.equal(Object.keys((await saved(p)).tiles).length,4);
  await journal();await click('[data-ob-guide-phase=start]');await choose(2);
  const before=await saved(p);await click('[data-ob-action=workbench]');
  const after=await saved(p);assert.equal(after.stock.wood,before.stock.wood-3);assert.equal(after.stock.stone,before.stock.stone-2);
  await journal();assert.equal(await p.locator('[data-ob-goal][data-done]').count(),3);
  await shot('guide-progress-'+width+'x'+height,p);
  await p.getByRole('button',{name:'タイトルへ',exact:true}).click();
  await p.evaluate(()=>window.prepareAdvanced());await enter();await journal();await click('[data-ob-guide-phase=industry]');
  assert.equal(await p.locator('[data-ob-goal="22"] .ob-guide-ready').count(),1);
  assert.equal(await p.locator('[data-ob-goal="23"] [data-ob-need]').count(),1);
  await p.locator('[data-ob-guide-card="22"]').scrollIntoViewIfNeeded();await shot('guide-developed-'+width+'x'+height,p);
  await choose(22);const ready=await saved(p);await click('[data-ob-action=freightpost]');
  const built=await saved(p);assert.equal(built.stock.plank,ready.stock.plank-3);
  await journal();await click('[data-ob-guide-phase=industry]');await choose(23);
  const previous=await saved(p);await click('[data-ob-freight-send=coast]');
  const sent=await saved(p);assert.equal(sent.tickets,previous.tickets-1);
  assert.equal(sent.freight.pending.region,'coast');
  await journal();await click('[data-ob-guide-phase=industry]');
  assert.equal(await p.locator('[data-ob-goal="23"] .ob-guide-locked').count(),1);
  assert.match(await p.locator('[data-ob-goal="23"]').innerText(),/0\/6/);
  await p.locator('[data-ob-guide-card="23"]').scrollIntoViewIfNeeded();await shot('guide-freight-wait-'+width+'x'+height,p);
  await choose(23);await click('[data-ob-action=rest]');await click('[data-ob-action=rest]');await click('[data-ob-action=rest]');
  await journal();await click('[data-ob-guide-phase=industry]');assert.equal(await p.locator('[data-ob-goal="23"] .ob-guide-ready').count(),1);
  await choose(23);await click('[data-ob-action=freight-collect]');
  const receipt=await saved(p);assert.equal(receipt.freight.delivered,1);assert.equal(receipt.stock.soil,sent.stock.soil+8);
  await journal();assert.equal(await p.locator('[data-ob-goal="23"][data-done]').count(),1);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);
  console.log('One Block journal actual gather, expand, build, developed freight, wait, collect and save',width,height);
  await p.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
