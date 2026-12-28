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
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock,FREIGHT_CARGO,freightHours,canBuildFreightpost,canBuildOven} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
import {edgeAt,edgeKey,roomForBed,hasHome,connectedArchitecture,islandNear} from '${dir}/oneBlockArchitecture';
import {marketKey,regionalOffer,residentRequest,requestKey} from '${dir}/oneBlockMarket';
import {DEFENSE_REWARD,defenseDistance} from '${dir}/oneBlockDefense';
import {travelTicketCost,surveyDone} from '${dir}/oneBlockSurvey';
import {defaultCharacter,startAdventure} from '${dir}/state';
const assert=(pass,msg)=>{if(!pass)throw Error(msg)};
let trace=[],fresh;const go=(s,a)=>{const n=step(s,a);assert(n!==s&&validOneBlock(n),'rejected or invalid '+JSON.stringify(a));trace.push({a,expected:n});return n};
const move=(s,cell)=>s.player===cell?s:go(s,{type:'walk',cell});
const approach=(s,cell)=>near(s.player,cell)?s:go(s,{type:'approach',cell});
const gather=s=>{s=approach(s,CORE);if(!s.energy)s=go(s,{type:'rest'});return go(s,{type:'gather'})};
const waitFor=(s,test)=>{for(let i=0;i<60&&!test(s);i++)s=go(s,{type:'rest'});assert(test(s),'time gate impossible');return s};
function prep(){
 let s=fresh;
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
   const n=near(s.player,cell)?s:step(s,{type:'approach',cell});if(n.player===cell)continue;
   const r=step(n,{type:'fixture',cell,fixture:kind});
   if(r!==n){assert(validOneBlock(r),'invalid '+kind);if(n!==s)go(s,{type:'approach',cell});go(n,{type:'fixture',cell,fixture:kind});return {before:n,cell,after:r};}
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
 s=surveyTrip(s,0,'coast');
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

window.plan=()=>{fresh=loadOneBlock();assert(fresh&&fresh.gathers===0&&Object.keys(fresh.tiles).length===1,'actual fresh start');trace=[];const {s,cell}=ready();let n=trace.at(-1).expected;assert(n.tiles[cell].fixture==='freightpost','freightpost recorded');n=go(n,{type:'freight-send',region:'coast'});while(n.time<n.freight.pending.readyAt)n=go(n,{type:'rest'});n=go(n,{type:'freight-collect'});assert(n.freight.delivered===1,'natural freight');
 // From the real developed island, schedule paid gardening, resume the save,
 // verify two shifts, quota, payment, and cancellation with actual UI.
 const meet=s=>{for(let i=0;i<60;i++){const r=residentRoutine(s,'koharu');if(r?.present&&islandNear(s,s.player,r.position))return s;if(r?.present&&walkRoute(s,r.position,true)!==null)s=approach(s,r.position);else s=go(s,{type:'rest'});}throw Error('cannot meet gardener')};
 n=meet(n);const first=n.residents.koharu.workCount;assert(n.provisions.stored>=2,'existing freight leaves two paid jobs');
 const paid=n.provisions.shared;n=go(n,{type:'work-plan',id:'koharu',payment:'provision'});assert(n.residents.koharu.workCount===first,'assignment itself creates no work or payment');
 n=waitFor(n,p=>p.residents.koharu.workCount===first+1);assert(n.provisions.shared===paid+1&&n.residents.koharu.automaticDay===islandDay(n),'first scheduled work consumes actual provision');
 assert(step(n,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'})===n,'shared daily quota');
 n=waitFor(n,p=>p.residents.koharu.workCount===first+2);assert(n.provisions.shared===paid+2&&n.residents.koharu.automaticDay===islandDay(n),'second shift actual payment');
 n=meet(n);n=go(n,{type:'work-plan',id:'koharu',payment:'off'});assert(n.residents.koharu.workPlan===undefined,'cancelled');const done=n.residents.koharu.workCount;n=waitFor(n,p=>islandDay(p)>islandDay(n));assert(n.residents.koharu.workCount===done,'no work after stop');
 const grouped=[];let prior=fresh;for(let i=0;i<trace.length;i++){
 const item=trace[i],k=Math.min(3,prior.energy);
 const batch=item.a.type==='gather'&&k>1&&trace.slice(i,i+k).length===k&&trace.slice(i,i+k).every(v=>v.a.type==='gather')&&Object.values(prior.tiles).some(t=>t.fixture==='workbench');
 if(batch){const expected=trace[i+k-1].expected;assert(JSON.stringify(step(prior,{type:'gather-many'}))===JSON.stringify(expected),'exact same repeated costs and rewards');grouped.push({a:{type:'gather-many'},expected});prior=expected;i+=k-1;}
 else{grouped.push(item);prior=item.expected;}
 }assert(grouped.length<trace.length,'meaningful batching');return grouped};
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
 for(const [width,height] of (process.env.SIZES==='desktop'?[[1200,850]]:process.env.SIZES==='mobile'?[[568,320],[390,844],[844,390]]:[[568,320],[390,844],[844,390],[1200,850]])){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  p.setDefaultTimeout(90000);p.on('pageerror',e=>console.error('PAGE',e));
  await p.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname,file='public'+path;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
   if(existsSync(file)&&/\.webp$/.test(file))return route.fulfill({path:file,contentType:'image/webp'});
   return route.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/');await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});
  await p.evaluate(()=>window.mount());
  const click=async selector=>{const b=p.locator(selector);await b.waitFor({state:'visible'});assert(await b.isEnabled(),'disabled '+selector);await b.dispatchEvent('click');};
  const tab=async name=>{const b=p.locator('[data-ob-tab='+name+']');if(await b.getAttribute('aria-pressed')!=='true')await click('[data-ob-tab='+name+']');};
  const select=async cell=>{const b=p.locator('[data-ob-select="'+cell+'"]');await b.dispatchEvent('keydown',{key:'Enter'});assert.equal(await b.getAttribute('aria-pressed'),'true');};
  const act=async name=>click('[data-ob-action='+name+']');
  await click('[data-ob-entry]');await p.locator('form.sa-create input').first().fill('アオ');await click('form.sa-create button[type=submit]');
  await p.locator('[data-one-block]').waitFor();
  const initial=await saved(p);assert.equal(initial.gathers,0);assert.deepEqual(initial.stock,{soil:0,wood:0,stone:0,plank:0,seed:0,grain:0});assert.equal(Object.keys(initial.tiles).length,1);
  await shot('continuous-start-'+width+'x'+height,p);
  // Read the true newly created save to plan legal ordinary actions. Never inject inventory, state, or position.
  const trace=await p.evaluate(()=>window.plan()); console.log('planned',trace.length,'batch gathers',trace.filter(v=>v.a.type==='gather-many').length);
  let count=0, resumed=false,planReload=false;
  for(const {a,expected} of trace){
   const prior=await saved(p);try{
   if(a.type.startsWith('expedition-')){
     if(a.type==='expedition-move'){await click('[data-ob-trip-select="'+a.cell+'"]');await click('[data-ob-trip-walk]');}
     else await click(a.type==='expedition-collect'?'[data-ob-trip-gather]':'[data-ob-trip-return]');
   }else if(a.type.startsWith('defense-')){
     if(a.type==='defense-start'){await tab('actions');await click('[data-ob-defense-start]');}
     else await click('[data-ob-defense-action='+a.type+']');
   }else if(['invite','talk','gift','commission','work-plan'].includes(a.type)){
    await tab('residents');await click(a.type==='commission'?'[data-ob-job='+a.id+'-'+a.job+']':a.type==='work-plan'?'[data-ob-plan='+a.id+'-'+a.payment+']':'[data-ob-'+a.type+'='+a.id+']');
   }else if(['build-edge','designate-home'].includes(a.type)){
    await tab('build');await select(a.cell??a.bed);
    if(a.type==='build-edge'){await click('[data-ob-edge-dir="'+a.direction+'"]');await click('[data-ob-edge-kind='+a.kind+']');await click('[data-ob-edge-place]');}
    else await click('[data-ob-home-designate]');
   }else if(a.type==='market-trade'){
    await tab('market');await click('[data-ob-market-region='+a.region+']');await click('[data-ob-market-buy="'+a.slot+'"]');
   }else{
    await tab('actions');
    if(['walk','move','approach','floor','fixture','plant','harvest'].includes(a.type))await select(a.cell);
    if(a.type==='floor'){await click('[data-ob-floor-kind='+a.surface+']');await act('expand');}
    else if(a.type==='fixture')await act(a.fixture);
    else if(a.type==='ticket')await click('[data-ob-ticket='+a.material+']');
    else if(a.type==='depart'){await click('[data-ob-region='+a.region+']');await click('[data-ob-depart]');}
    else if(a.type==='freight-send'||a.type==='freight-collect'||a.type==='bake-provisions'){
     const fixture=a.type==='bake-provisions'?'oven':'freightpost';await select(Object.entries(prior.tiles).find(([,t])=>t.fixture===fixture)[0]);
     if(a.type==='freight-send')await click('[data-ob-freight-send='+a.region+']');else await act(a.type);
    }else await act({'make-planks':'planks','move':'walk'}[a.type]??a.type);
   }
   const now=await saved(p);assert.deepEqual(now,expected);
   }catch(e){console.error('Failed at',count,a,JSON.stringify(prior));throw e}
   count++;
   if(a.type==='work-plan'&&a.payment==='provision'){
    await shot('scheduled-plan-'+width+'x'+height,p);
    await p.getByRole('button',{name:'タイトルへ',exact:true}).dispatchEvent('click');await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();assert.deepEqual(await saved(p),expected);planReload=true;
   }
   if(expected.residents.koharu?.automaticDay&&a.type==='rest'&&prior.residents.koharu?.automaticDay!==expected.residents.koharu.automaticDay){await tab('residents');await shot('scheduled-work-'+width+'x'+height,p);}
   if(!resumed&&expected.architecture.homes.length>0){
    await shot('continuous-home-'+width+'x'+height,p);
    await p.getByRole('button',{name:'タイトルへ',exact:true}).dispatchEvent('click');
    await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();assert.deepEqual(await saved(p),expected);resumed=true;
   }
   if(count%25===0)console.log('executed',count,'tiles',Object.keys(expected.tiles).length,'day',Math.floor(expected.time/24)+1);
  }
  const end=await saved(p);assert.equal(Object.keys(end.tiles).length,21);assert.equal(end.freight.delivered,1);assert.equal(end.defenseWins,1);assert(resumed&&planReload);assert.equal(end.residents.koharu.workPlan,undefined);
  await shot('continuous-freight-'+width+'x'+height,p);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),null);
  console.log('PASS continuous authentic island',width,height,count,'gathers',end.gathers,'days',Math.floor(end.time/24)+1);
  await p.close();
 }
}finally{await browser.close();}
