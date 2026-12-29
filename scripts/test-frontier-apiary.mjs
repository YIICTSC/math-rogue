import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {PlotBuilder} from './PlotBuilder';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures} from './save';
import {addressKey,dayAt,residentsAt,residentRoutine,hash} from './world';
import {marketPrice,stallMarket,supplyOrder} from './life';
import {apiaryFacilities,apiaryPlan,validApiary} from './apiary';
import {SCHOOL_ADVENTURE_SAVE_KEY as KEY} from '../schoolTrpgSave';
import {mealEffect} from './provisions';
import {lifePracticeCount,dailyPracticeBonusReady,validLifePractice} from './lifePractice';
const root=createRoot(document.querySelector('main'));
function check(v,message){if(!v)throw Error(message)}
function fixture(id,flowers=true){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 const key=addressKey(s.location);s.time=14;s.lastMealAt=14;
 s.workshop[key]={level:2,planted:[s.time]};
 s.gold=70;
 for(const good of Object.keys(s.goods))s.goods[good]=30;
 s.goods.honey=0;
 for(const [cell,piece] of [[0,10000040],[12,10000056],[14,10000024],[17,10000072],...(flowers?[[19,10000264]]:[])]){
  const a=play(s,{type:'plot',cell,piece});check(a!==s,'fixture placement '+piece);s=a;
 }
 s.exploredLandmarks[key]=true;
 const person=residentsAt(s.location).find(r=>residentRoutine(r,s.time).working);
 check(person,'resident on duty');s.friends[person.id]={resident:person,trust:4,offeredDay:0,visitedDay:0};
 return {s,key,worker:person.id};
}
const home=s=>s.workshop[addressKey(s.location)];
const tend=s=>({type:'apiary',mode:'tend',town:addressKey(s.location),cycle:s.time});
const collect=(s,worker)=>({type:'apiary',mode:'collect',town:addressKey(s.location),cycle:home(s).apiary.started,worker});
const saleOf=(s,worker)=>({type:'trade',sell:true,good:'honey',stallSale:true,stallWorker:worker,stallQuote:stallMarket(s).id,stallPrice:marketPrice(s,'honey',true)});
const {s:original,key,worker}=fixture('apiary-model');
const old=structuredClone(original);delete old.goods.honey;const slots=[old];
localStorage.setItem(KEY,JSON.stringify({schema:'school-adventure',serial:1,checksum:hash(JSON.stringify(slots)),slots}));
let s=loadAdventures().find(x=>x.id===old.id);
check(s.goods.honey===0&&JSON.stringify(s.workshop)===JSON.stringify(old.workshop),'migrate true older checksum-compatible save');
check(apiaryFacilities(home(s)).flowers&&apiaryFacilities(home(s)).hive,'found real props');
check(apiaryPlan(0,true).hours===24&&apiaryPlan(168,true).hours===30&&apiaryPlan(504,true).hours===36&&apiaryPlan(0,false).yield===1,'season / blossom varied');
const noSeed={...s,goods:{...s.goods,seed:0}};check(play(noSeed,tend(noSeed))===noSeed,'no seeds rejected');
const noHive=play(s,{type:'plot',cell:17,piece:null});check(play(noHive,tend(noHive))===noHive,'no hive rejected');
check(play(s,{...tend(s),town:'wrong'})===s&&play(s,{...tend(s),worker})===s,'wrong town / delegate tend rejected');
const t=tend(s);const before=s;s=play(s,t);
check(s.goods.seed===before.goods.seed-1&&s.time===before.time+1&&home(s).apiary.yield===2,'tend consumes seed and time');
check(play(s,t)===s&&play(s,tend(s))===s&&play(s,collect(s))===s,'repeat and early collection rejected');
check(saveAdventure(s,before.revision)==='saved','active cycle save');
s=loadAdventures().find(x=>x.id===old.id);check(home(s).apiary.yield===2&&validApiary(home(s).apiary,s.time),'active cycle reload');
let malformed=structuredClone(s);home(malformed).apiary.yield=9;
check(saveAdventure(malformed,s.revision)==='unavailable','malformed cycle rejected');
const quote=collect(s);let buried=play(s,{type:'plot',cell:17,piece:null});check(home(buried).apiary.ready===home(s).apiary.ready,'removal does not destroy saved production');
s=buried;while(s.time<home(s).apiary.ready)s=play(s,{type:'rest',rest:'home'});
check(play(s,quote)===s,'collect from removed hive rejected');s=play(s,{type:'plot',cell:17,piece:10000072});
let busy={...s,time:s.time+(14-s.time%24+24)%24};
let bad={...busy,followers:[worker]};check(play(bad,collect(bad,worker))===bad,'party worker rejected');
const workerQuote=collect(busy,worker);
let harvested=play(busy,{type:'build',mode:'harvest',worker});check(harvested!==busy&&play(harvested,workerQuote)===harvested,'shared harvesting quota blocks honey');
const result=play(busy,workerQuote);
check(result!==busy&&result.goods.honey===2&&result.time===busy.time&&result.xp===busy.xp&&result.gold===busy.gold-1,'delegated true harvest');
check(result.facilityLedger[key].apiary.units===2&&result.facilityLedger[key].apiary.fees===1&&play(result,workerQuote)===result,'ledger and replay');
check(play(result,saleOf(result,worker))===result,'collection consumes stall quota');
const sold=play(result,saleOf(result));
check(sold.goods.honey===1&&sold.gold===result.gold+marketPrice(result,'honey',true)&&sold.facilityLedger[key].stall.jobs===1,'sell honey physical item');
const cooked=play(sold,{type:'cook-dish',id:'honey-tea'});
check(cooked.goods.honey===0&&cooked.journey.meals['honey-tea']>0,'use real honey in food');
let hungry={...cooked,lastMealAt:0};const eaten=play(hungry,{type:'eat-dish',id:'honey-tea'});
check(eaten!==hungry&&mealEffect(eaten,'gather')===1&&mealEffect(eaten,'recovery')===2,'honey tea effect');
s=play(result,tend(result));check(s!==result&&play(s,workerQuote)===s,'old quote cannot harvest new cycle');
const traveler=play(s,{type:'travel',direction:1});check(addressKey(traveler.location)!==key&&traveler.workshop[key].apiary.started===home(s).apiary.started&&play(traveler,collect(s))===traveler,'travel preserves cycle and rejects wrong town collect');
const solo=fixture('single',false).s;let plain=play(solo,tend(solo));check(home(plain).apiary.yield===1,'no flowers yields one');plain={...plain,time:home(plain).apiary.ready};const self=play(plain,collect(plain));
check(self.goods.honey===1&&self.time===plain.time+1&&self.xp===plain.xp+3,'manual collect gets XP/time');

{
 let m=fixture('beekeeper-practice',false).s;
 m.goods.ration=30;m.goods.grain=30;m.goods.seed=30;
 m.lifePractice={work:{days:1,lastDay:1}};
 for(let round=0;round<4;round++){
  // Build a genuine cycle, then use the actual scheduled maturity time.
  const prior=m;
  m=play(m,tend(m));
  check(m!==prior,'cycle starts');
  const mature=home(m).apiary;const expected=mature.yield;
  check(play(m,collect(m))===m,'premature collection rejected');
  m.time=mature.ready+(14-mature.ready%24+24)%24;m.lastMealAt=m.time;
  const copy=structuredClone(m);
  const p=residentsAt(copy.location).find(r=>residentRoutine(r,copy.time).working);check(p,'working collector');
  copy.friends[p.id]={resident:p,trust:4,offeredDay:0,visitedDay:0};
  const hired=play(copy,collect(copy,p.id));
  check(hired!==copy&&hired.goods.honey-copy.goods.honey===expected&&hired.gold===copy.gold-1&&hired.xp===copy.xp,'delegated output and fee unchanged');
  check(lifePracticeCount(hired,'beekeeper')===round&&JSON.stringify(hired.lifePractice)===JSON.stringify(copy.lifePractice),'delegated no credit or daily consumption');
  const ready=structuredClone(m),priorStock=m.goods.honey;
  const quote=collect(m);m=play(m,quote);
  check(m.goods.honey-priorStock===expected+Number(round===3),'real daily output '+round);
  check(lifePracticeCount(m,'beekeeper')===Math.min(round+1,3),'distinct days practice');
  check(play(m,quote)===m,'stale collection rejected');
  check(m.facilityLedger[addressKey(m.location)].apiary.units===m.goods.honey,'mastery included in actual ledger');
  if(round===3){
   // Another mature owned cycle (e.g., a different town) on the same day cannot claim a second bonus.
   const same={...ready,lifePractice:structuredClone(m.lifePractice)};
   const repeat=play(same,collect(same));
   check(repeat.goods.honey-same.goods.honey===expected,'same day no repeated bonus');
  }
  // Separate collection days even under short summer cycles.
  if(round<3){m.time+=24;m.lastMealAt=m.time;}
 }
 check(validLifePractice(m.lifePractice,m.time)&&!validLifePractice({beekeeper:{days:4,lastDay:1}},m.time),'save guards');
 check(saveAdventure(m,null)==='saved','new skill save');
 const back=loadAdventures().find(x=>x.id===m.id);check(back&&lifePracticeCount(back,'beekeeper')===3&&!dailyPracticeBonusReady(back,'beekeeper')&&back.lifePractice.work.days===1,'reload preserves old and new, daily claim');
}
localStorage.removeItem(KEY);
let current=fixture('apiary-ui').s;
let lang=0;const send=action=>{current=play(current,action);render()};
// The fixture exposes imperative state/language commands: commit their React DOM
// synchronously before Playwright can read or act on the previous HUD.
function render(){const locale=lang;flushSync(()=>root.render(<PlotBuilder home={home(current)} s={current} t={v=>v[locale]??v[0]} send={send}/>))}
window.model=()=>({practice:lifePracticeCount(current,'beekeeper'),daily:dailyPracticeBonusReady(current,'beekeeper'),state:home(current).apiary??null,time:current.time,stock:current.goods.honey,ledger:current.facilityLedger,seed:current.goods.seed});
const rest=()=>{const meal=play(current,{type:'use',good:'ration'});if(meal!==current)current=meal;const before=current;current=play(current,{type:'rest',rest:'home'});check(current!==before,'rest advances')};
window.wait=()=>{while(current.time<home(current).apiary.ready)rest();render()};
window.nextDay=()=>{const day=dayAt(current.time);while(dayAt(current.time)===day)rest();render()};
window.lang=n=>{lang=n;render()};
window.saveReload=()=>{const code=saveAdventure(current,loadAdventures().find(x=>x.id===current.id)?.revision??null);check(code==='saved','UI save');current=loadAdventures().find(x=>x.id===current.id);render()};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',error=>errors.push(error.message));
 await p.route('**/*',r=>{
   const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   const alternate=process.env.FRONTIER_TEST_ASSETS?process.env.FRONTIER_TEST_ASSETS+'/'+path:'';
   return existsSync(path)?r.fulfill({path}):alternate&&existsSync(alternate)?r.fulfill({path:alternate}):r.abort();
 });
 await p.goto('http://localhost/');
 await p.addStyleTag({path:dir+'/adventure.css'});
 await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-apiary] > summary').tap({timeout:15000});
 const prior=await p.evaluate(()=>window.model());
 await p.locator('[data-apiary-tend]').tap();
 const planted=await p.evaluate(()=>window.model());
 assert.equal(planted.seed,prior.seed-1);assert.equal(planted.state.yield,2);
 assert.equal(await p.locator('[data-apiary-collect]').isDisabled(),true);
 await p.evaluate(()=>window.saveReload());
 await p.locator('[data-apiary-collect]').waitFor();
 assert.equal(await p.locator('[data-apiary-collect]').isDisabled(),true);
 await p.evaluate(()=>window.wait());
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-apiary]').screenshot({path:process.env.SHOTS+'/apiary-ready-'+width+'.jpg',type:'jpeg'});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/apiary-garden-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-apiary-collect]').tap();
 const collected=await p.evaluate(()=>window.model());
 assert.equal(collected.stock,2);assert.equal(collected.state,null);
 assert.equal(collected.practice,1);
 let finalStock=collected.stock;
 for(let round=2;round<=4;round++){
  await p.evaluate(()=>window.nextDay());
  await p.locator('[data-apiary-tend]').tap();
  assert.equal(await p.locator('[data-apiary-collect]').isDisabled(),true);
  await p.evaluate(()=>window.wait());
  const ready=await p.evaluate(()=>window.model());
  const expected=ready.state.yield+Number(round===4);
  assert.match(await p.locator('[data-apiary-collect]').innerText(),new RegExp('×'+expected));
  await p.locator('[data-apiary-collect]').tap();
  const after=await p.evaluate(()=>window.model());
  assert.equal(after.stock-ready.stock,expected);
  assert.equal(after.practice,Math.min(round,3));
  finalStock=after.stock;
 }
 await p.evaluate(()=>window.saveReload());
 assert.equal((await p.evaluate(()=>window.model())).daily,false);
 const practice=p.locator('[data-production-practice="beekeeper"]');
 assert.match(await practice.innerText(),/養蜂家 · 3\/3/);
 if(process.env.SHOTS)await practice.screenshot({path:process.env.SHOTS+'/beekeeper-mastery-'+width+'.jpg',type:'jpeg'});
 await p.evaluate(()=>window.lang(1));assert.match(await practice.innerText(),/Beekeeper · 3\/3/);
 await p.evaluate(()=>window.lang(2));assert.match(await practice.innerText(),/ようほうか · 3\/3/);
 await p.evaluate(()=>window.lang(0));assert.match(await practice.innerText(),/養蜂家 · 3\/3/);

 if(process.env.SHOTS){
   mkdirSync(process.env.SHOTS,{recursive:true});
   await p.locator('[data-apiary]').screenshot({path:process.env.SHOTS+'/apiary-'+width+'.jpg',type:'jpeg'});

 }
 await p.locator('[data-sell-honey]').tap();
 assert.equal((await p.evaluate(()=>window.model())).stock,finalStock-1);
 await p.locator('[data-facility-ledger] > summary').tap();
 assert.equal(await p.locator('[data-ledger-facility=apiary]').count(),1);
 assert.equal(await p.locator('[data-ledger-facility=stall]').count(),1);
 const over=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
 assert.equal(over,false);
 assert.deepEqual(errors,[]);
 await p.close();console.log('apiary '+width+'x'+height+' passed');
 }
}finally{await browser.close()}
