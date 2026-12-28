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
import {edgeAt,edgeKey,roomForBed,hasHome,connectedArchitecture,islandNear} from '${dir}/oneBlockArchitecture';
import {marketKey,regionalOffer,residentRequest,requestKey} from '${dir}/oneBlockMarket';
import {surveyMask,surveyCount,surveyDone,travelTicketCost} from '${dir}/oneBlockSurvey';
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
function prepSurvey(){
 let s=prepTravel().built;
 for(let j=0;j<3;j++){s=surveyTrip(s,j);assert(surveyMask(s,'grove')===(1<<(j+1))-1,'distinct mixture records');}
 // Simulate a real v6 legacy record before this feature, retaining its receipts.
 delete s.surveys;assert(validOneBlock(s)&&surveyMask(s,'grove')===7,'legacy reconstruction');
 s=fund(s,'grove');return s;
}
function model(s){
 const empty=go(s,{type:'depart',region:'grove'});const emptyReturned=go(empty,{type:'expedition-return'});
 assert(surveyMask(emptyReturned,'grove')===7&&!surveyDone(emptyReturned,'grove'),'empty return does not advance survey');
 let n=surveyTrip(s,3);
 assert(surveyDone(n,'grove')&&travelTicketCost(n,'grove')===1&&travelTicketCost(n,'coast')===3,'regional benefit only');
 assert(n.surveys.grove===15&&surveyCount(n.surveys.grove)===4,'archive old evidence');
 const invalid=structuredClone(n);invalid.surveys.grove=16;assert(!validOneBlock(invalid),'invalid mask');
 invalid.surveys.grove=1;assert(!validOneBlock(invalid),'recent evidence may not be omitted');
 invalid.surveys.grove=15;invalid.surveys.alpine=1;assert(!validOneBlock(invalid),'unvisited region invalid');
 for(let i=0;i<9;i++)n=surveyTrip(n,0);
 assert(n.receipts.length===8&&n.receipts.every(r=>r.serial>4)&&surveyDone(n,'grove'),'archive survives receipt ring eviction');
 assert(step(n,{type:'expedition-return'})===n,'return replay rejected');
 for(const region of ['coast','alpine']){
  for(let j=0;j<4;j++){n=surveyTrip(n,j,region);assert(surveyMask(n,region)===(1<<(j+1))-1,'regional unique mixes '+region);}
  assert(surveyDone(n,region)&&travelTicketCost(n,region)===TRAVEL_ROUTES[region].cost-1,'regional ticket discount '+region);
 }
 assert(TRAVEL_REGIONS.every(r=>surveyDone(n,r)),'all regional surveys can finish');

}
window.prepareBuild=()=>{
 const s=prepSurvey();model(s);
 assert(saveOneBlock(s,null)==='saved','seed existing v6');
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-survey');
 assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
 window.target=expeditionNodes('grove',s.tripSerial+1)[3].cell;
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
 for(const [width,height] of (process.env.OB_SURVEY_MODEL_ONLY==='1'?[[568,320]]:[[568,320],[390,844],[844,390],[1200,850]])){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  p.on('pageerror',e=>console.error('PAGE',e));
  await p.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname,file='public'+path;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
   if(existsSync(file)&&/\.webp$/.test(file))return route.fulfill({path:file,contentType:'image/webp'});
   return route.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/');await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});
  await p.evaluate(()=>window.prepareBuild());const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  await p.evaluate(()=>window.mount());
  const click=async selector=>{const b=p.locator(selector);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);if(width===1200)await b.click();else await b.tap();};
  await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();
  await click('[data-ob-tab=actions]');
  const initial=await saved(p);assert.equal(initial.surveys,undefined);
  const target=await p.evaluate(()=>window.target);
  await click('[data-ob-region=grove]');
  await p.locator('[data-ob-survey=grove]').scrollIntoViewIfNeeded();
  assert.equal(await p.locator('[data-ob-survey=grove] [data-ob-registered=true]').count(),3);
  await click('[data-ob-depart]');
  assert.equal((await saved(p)).tickets,initial.tickets-2);
  await p.locator('[data-ob-expedition=grove]').waitFor();
  await p.locator('[data-ob-survey-new="'+target+'"]').waitFor();
  await click('[data-ob-trip-select="'+target+'"]');await click('[data-ob-trip-walk]');if(width===1200)await shot('survey-new-site-desktop',p);await click('[data-ob-trip-gather]');
  const mid=await saved(p);assert.equal(mid.surveys,undefined);assert.ok(mid.activeTrip.collected.includes(target));
  await shot('survey-field-'+width+'x'+height,p);
  await p.getByRole('button',{name:'タイトルへ',exact:true}).click();await click('[data-ob-entry]');
  await p.locator('[data-ob-expedition=grove]').waitFor();assert.equal((await saved(p)).activeTrip.cell,target);
  await click('[data-ob-trip-home]');await click('[data-ob-trip-return]');
  const returned=await saved(p);assert.equal(returned.surveys.grove,15);assert.equal(returned.activeTrip,null);
  await p.locator('[data-ob-survey=grove]').scrollIntoViewIfNeeded();
  assert.equal(await p.locator('[data-ob-survey=grove] [data-ob-registered=true]').count(),4);
  assert.match(await p.locator('[data-ob-depart]').innerText(),/1 枚/);
  await shot('survey-complete-'+width+'x'+height,p);
  await p.getByRole('button',{name:'タイトルへ',exact:true}).click();await click('[data-ob-entry]');
  assert.equal((await saved(p)).surveys.grove,15);
  await p.locator('[data-ob-survey=grove]').waitFor();
  if((await saved(p)).tickets===0){
   if(await p.locator('[data-ob-travel-near=skyshop]').count())await click('[data-ob-travel-near=skyshop]');
   const stock=(await saved(p)).stock;
   await click('[data-ob-ticket="'+(stock.wood>=3?'wood':stock.stone>=3?'stone':'grain')+'"]');
  }
  if(await p.locator('[data-ob-travel-near=dock]').count())await click('[data-ob-travel-near=dock]');
  const discounted=await saved(p);if(!discounted.energy)await click('[data-ob-action=rest]');
  await click('[data-ob-depart]');assert.equal((await saved(p)).tickets,discounted.tickets-1);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);
  console.log('One Block regional survey actual fourth mixture / travel discount / save',width,height);
  await p.close();
 }
}finally{await browser.close();}
