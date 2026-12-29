import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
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
 let s=firstResident(prep());s=grow(s,14);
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
 assert(returned.activeTrip===null&&returned.player===islandCell&&returned.receipts.length===1&&returned.successfulTrips===1,'exact island return');
 for(const [k,v] of Object.entries(cargo))assert(returned.receipts[0].delivered[k]===v,'actual delivered '+k);
 assert(step(returned,{type:'expedition-return'})===returned,'return replay blocked');
 assert(saveOneBlock(returned,s.revision)==='saved','return saved');assert(saveOneBlock(s,s.revision)==='changed','stale checkpoint rejected');
 localStorage.removeItem('${KEY}');
 return returned;
}
window.prepareTravel=()=>{
 const plan=prepTravel();
 for(const region of TRAVEL_REGIONS){
  for(let serial=1;serial<12;serial++)for(const n of expeditionNodes(region,serial)){
   assert(expeditionOpen(region,n.cell)&&returnDistance(region,n.cell)*2+2<=TRAVEL_ROUTES[region].budget,'node reachable and reserve');
  }
  proof(plan.built,region);
 }
 const old=structuredClone(plan.initial);old.version=2;delete old.tickets;delete old.tripSerial;delete old.successfulTrips;delete old.activeTrip;delete old.receipts;
 const upgraded=migrateOneBlock(old);assert(upgraded?.version===6&&upgraded.residents.koharu.workCount===old.residents.koharu.workCount&&upgraded.revision===old.revision,'v2 migration retains resident');
 localStorage.setItem('${KEY}',JSON.stringify(old));
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-travel');
 assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
 window.plan={shop:plan.shop,dock:plan.dock};
 window.targetFor=(region,serial)=>expeditionNodes(region,serial)[0].cell;
};
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="JAPANESE" onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text;
const css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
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
 for(const [width,height,region,cost] of [[568,320,'grove',2],[390,844,'coast',3],[844,390,'alpine',4],[1200,850,'coast',3]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});p.on('pageerror',e=>console.error('PAGE',e));
  await p.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname,file='public'+path;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
   if(existsSync(file)&&/\.webp$/.test(file))return route.fulfill({path:file,contentType:'image/webp'});
   return route.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/');
  await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});
  await p.evaluate(()=>window.prepareTravel());
  const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  const plan=await p.evaluate(()=>window.plan);
  await p.evaluate(()=>window.mount());
  const click=async(selector,enabled=true)=>{const b=p.locator(selector);await b.scrollIntoViewIfNeeded();if(enabled)assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);if(width===1200)await b.click();else await b.tap();};
  await click('[data-ob-entry]');
  await p.locator('[data-one-block]').waitFor();assert.equal(await p.locator('[data-one-block]').getAttribute('data-ob-count'),'14');
  await click('[data-ob-select="'+plan.shop+'"]');await click('[data-ob-action=skyshop]');
  await click('[data-ob-select="'+plan.dock+'"]');
  if(await p.locator('[data-ob-action=approach]').count())await click('[data-ob-action=approach]');
  await click('[data-ob-action=dock]');
  if(await p.locator('[data-ob-travel-near=skyshop]').count())await click('[data-ob-travel-near=skyshop]');
  for(let i=0;i<cost;i++)await click('[data-ob-ticket=grain]');
  assert.equal((await saved(p)).tickets,cost);
  await click('[data-ob-region='+region+']');
  if(await p.locator('[data-ob-travel-near=dock]').count())await click('[data-ob-travel-near=dock]');
  const before=await saved(p);
  if(width===1200)await shot('flight-desk-desktop',p);
  await click('[data-ob-depart]');
  await p.locator('[data-ob-expedition='+region+']').waitFor();const after=await saved(p);
  const board=await p.locator('.ob-sky').boundingBox(),pad=await p.locator('[data-field-pad=ob-trip-step]').boundingBox(),panel=await p.locator('.ob-controls').boundingBox();
  assert(board.width>=width*.94&&board.y+board.height<=pad.y,'full-width movement board above controls');
  assert(pad.x<width*.08&&pad.y+pad.height>=height-14&&pad.x+pad.width<=panel.x+1,'left-bottom pad without overlapping actions');

  assert.equal(after.tickets,0);assert.equal(after.activeTrip.returnCell,before.player);assert.equal(after.version,6);assert.deepEqual(after.stock,before.stock);
  assert.equal(await p.locator('[data-ob-trip-gather]').isEnabled(),false);
  await click('[data-ob-trip-select="3"]');assert.equal(await p.locator('[data-ob-trip-walk]').isEnabled(),false);
  const target=await p.evaluate(({region,serial})=>window.targetFor(region,serial),{region,serial:after.tripSerial});
  await click('[data-ob-trip-select="'+target+'"]');await click('[data-ob-trip-walk]');
  assert.equal((await saved(p)).activeTrip.cell,target);
  await click('[data-ob-trip-gather]');
  const cargo=await saved(p);assert.equal(cargo.activeTrip.collected.length,1);assert.deepEqual(cargo.stock,before.stock);
  assert.equal(await p.locator('[data-ob-trip-gather]').isEnabled(),false);
  assert.equal(await p.locator('[data-ob-trip-return]').isEnabled(),false);
  await p.locator('.ob-control-body').evaluate(el=>el.scrollTop=0);
  await shot(region+'-'+width+'x'+height,p);
  await p.getByRole('button',{name:'タイトルへ',exact:true}).click();await click('[data-ob-entry]');
  await p.locator('[data-ob-expedition='+region+']').waitFor();
  assert.equal((await saved(p)).activeTrip.cell,target);assert.equal((await saved(p)).activeTrip.collected.length,1);
  await click('[data-ob-trip-home]');await click('[data-ob-trip-return]');
  await p.locator('[data-ob-expedition]').waitFor({state:'detached'});
  const done=await saved(p);assert.equal(done.player,before.player);assert.equal(done.successfulTrips,1);assert.equal(done.receipts.length,1);
  assert.equal(done.receipts[0].region,region);
  for(const [k,v] of Object.entries(done.receipts[0].delivered))assert.equal(done.stock[k],before.stock[k]+v);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);
  await p.locator('[data-ob-trip-receipt]').scrollIntoViewIfNeeded();
  if(width===1200)await shot('receipt-desktop',p);
  console.log('One Block regional excursion through title–shop–pier–tickets–travel–collect–resume–return',width,height,region);
  await p.close();
 }
}finally{await browser.close();}
