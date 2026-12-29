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
import {marketPrice,stallMarket} from './life';
import {henFacilities,henComfort,henPlan,validHens} from './livestock';
import {SCHOOL_ADVENTURE_SAVE_KEY as KEY} from '../schoolTrpgSave';
import {mealEffect} from './provisions';
import {lifePracticeCount,dailyPracticeBonusReady,validLifePractice} from './lifePractice';
const root=createRoot(document.querySelector('main'));
function check(v,message){if(!v)throw Error(message)}
function fixture(id,two=true){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 const key=addressKey(s.location);s.time=14;s.lastMealAt=14;
 s.workshop[key]={level:2,planted:[s.time]};
 s.gold=70;
 for(const good of Object.keys(s.goods))s.goods[good]=30;
 s.goods.egg=0;
 for(const [cell,piece] of [[0,10000040],[10,10000056],[3,10000148],[17,10000152],...(two?[[19,10000152]]:[])]){
  const a=play(s,{type:'plot',cell,piece});check(a!==s,'fixture placement '+piece);s=a;
 }
 s.exploredLandmarks[key]=true;
 const person=residentsAt(s.location).find(r=>residentRoutine(r,s.time).working);
 check(person,'resident on duty');s.friends[person.id]={resident:person,trust:4,offeredDay:0,visitedDay:0};
 return {s,key,worker:person.id};
}
const home=s=>s.workshop[addressKey(s.location)];
const act=(s,mode,worker)=>({type:'livestock',mode,town:addressKey(s.location),revision:s.revision,worker});
const saleOf=(s,worker)=>({type:'trade',sell:true,good:'egg',stallSale:true,stallWorker:worker,stallQuote:stallMarket(s).id,stallPrice:marketPrice(s,'egg',true)});
const {s:base,key,worker}=fixture('hen-model');
const old=structuredClone(base);delete old.goods.egg;const slots=[old];
localStorage.setItem(KEY,JSON.stringify({schema:'school-adventure',serial:1,checksum:hash(JSON.stringify(slots)),slots}));
let s=loadAdventures().find(x=>x.id===old.id);
check(s.goods.egg===0&&s.goods.honey===old.goods.honey&&JSON.stringify(s.workshop)===JSON.stringify(old.workshop),'migrate actual previous save preserving honey');
check(henFacilities(home(s)).capacity===2,'actual two nests/yard/rack');
const h={count:2,comfort:2,cared:0};
check(henPlan(h,0).hours===18&&henPlan(h,168).hours===22&&henPlan(h,336).hours===16&&henPlan(h,504).hours===30,'seasonal timing');
const noMoney={...s,gold:0};check(play(noMoney,act(noMoney,'adopt'))===noMoney,'price');
const noRack=play(s,{type:'plot',cell:3,piece:null});check(play(noRack,act(noRack,'adopt'))===noRack,'no rack');
check(play(s,{...act(s,'adopt'),town:'wrong'})===s&&play(s,act(s,'adopt',worker))===s,'invalid adopt scope');
const adopt=act(s,'adopt');let before=s;s=play(s,adopt);
check(s.gold===before.gold-8&&s.time===before.time+1&&home(s).hens.count===1&&play(s,adopt)===s,'first hen / replay');
s=play(s,act(s,'adopt'));check(home(s).hens.count===2&&play(s,act(s,'adopt'))===s,'two only');
let poor={...s,goods:{...s.goods,grain:1}};check(play(poor,act(poor,'feed'))===poor,'no feed');
const feed=act(s,'feed');before=s;s=play(s,feed);
check(s.goods.grain===before.goods.grain-2&&s.time===before.time+1&&home(s).hens.cycle.eggs===3&&home(s).hens.comfort===3,'feed two, extra egg for good care');
check(play(s,feed)===s&&play(s,act(s,'feed'))===s&&play(s,act(s,'collect'))===s&&play(s,act(s,'adopt'))===s,'no repeated active actions');
check(saveAdventure(s,base.revision)==='saved','active cycle save');
s=loadAdventures().find(x=>x.id===old.id);check(home(s).hens.cycle.eggs===3&&validHens(home(s).hens,s.time),'active cycle reload');
const bad=structuredClone(s);home(bad).hens.cycle.eggs=8;
check(saveAdventure(bad,s.revision)==='unavailable','malformed cycle rejection');
let held=play(s,{type:'plot',cell:3,piece:null});check(home(held).hens.count===2&&home(held).hens.cycle.eggs===3,'removal preserves hens and eggs');
held={...held,time:home(held).hens.cycle.ready+168,lastMealAt:home(held).hens.cycle.ready+168,frontier:{...held.frontier,hydration:home(held).hens.cycle.ready+168}};
check(henComfort(home(held).hens,held.time)===1&&play(held,act(held,'collect'))===held,'safe neglect, no facility collection');
held=play(held,{type:'plot',cell:3,piece:10000148});check(home(held).hens.cycle.eggs===3,'ready eggs never expire');
held={...held,time:held.time+(14-held.time%24+24)%24};
const harvest=play(held,{type:'build',mode:'harvest',worker});check(harvest!==held&&play(harvest,act(harvest,'collect',worker))===harvest,'shared shift grid');
const workerQuote=act(held,'collect',worker);
const result=play(held,workerQuote);
check(result!==held&&result.goods.egg===3&&result.time===held.time&&result.xp===held.xp&&result.gold===held.gold-1&&play(result,workerQuote)===result,'delegated collection no replay');
check(result.facilityLedger[key].livestock.units===3&&result.facilityLedger[key].livestock.fees===1,'ledger true harvest');
check(play(result,saleOf(result,worker))===result,'same resident cannot sell');
const sold=play(result,saleOf(result));
check(sold.goods.egg===2&&sold.gold===result.gold+marketPrice(result,'egg',true)&&sold.facilityLedger[key].stall.jobs===1,'sell egg for G');
const cooked=play(sold,{type:'cook-dish',id:'egg-soup'});
check(cooked.goods.egg===1&&cooked.journey.meals['egg-soup']>0,'cook with egg');
const eaten=play({...cooked,lastMealAt:0},{type:'eat-dish',id:'egg-soup'});
check(mealEffect(eaten,'armor')===1&&mealEffect(eaten,'recovery')===2,'actual meal bonuses');
const resumed=play(result,act(result,'feed'));
check(home(resumed).hens.comfort===2&&home(resumed).hens.cycle.eggs===2,'neglect recovers with next care, no permanent punishment');
const traveler=play(resumed,{type:'travel',direction:1});check(addressKey(traveler.location)!==key&&traveler.workshop[key].hens.cycle.eggs===2&&play(traveler,act(resumed,'collect'))===traveler,'travel preserves home cycle and stale town rejected');
let solo=fixture('single',false).s;solo=play(solo,act(solo,'adopt'));check(play(solo,act(solo,'adopt'))===solo,'one nest only');
solo=play(solo,act(solo,'feed'));check(home(solo).hens.cycle.eggs===2,'one hen plus comfort bonus');
solo={...solo,time:home(solo).hens.cycle.ready};const self=play(solo,act(solo,'collect'));
check(self.goods.egg===2&&self.time===solo.time+1&&self.xp===solo.xp+3,'manual collection');

{
 let m=fixture('poultry-practice',false).s;m=play(m,act(m,'adopt'));
 m.goods.ration=30;m.goods.grain=30;m.goods.seed=30;
 m.lifePractice={work:{days:1,lastDay:1}};
 for(let round=0;round<4;round++){
  // Build a genuine cycle, then use the actual scheduled maturity time.
  const prior=m;
  m=play(m,act(m,'feed'));
  check(m!==prior,'cycle starts');
  const mature=home(m).hens.cycle;const expected=mature.eggs;
  check(play(m,act(m,'collect'))===m,'premature collection rejected');
  m.time=mature.ready+(14-mature.ready%24+24)%24;m.lastMealAt=m.time;
  const copy=structuredClone(m);
  const p=residentsAt(copy.location).find(r=>residentRoutine(r,copy.time).working);check(p,'working collector');
  copy.friends[p.id]={resident:p,trust:4,offeredDay:0,visitedDay:0};
  const hired=play(copy,act(copy,'collect',p.id));
  check(hired!==copy&&hired.goods.egg-copy.goods.egg===expected&&hired.gold===copy.gold-1&&hired.xp===copy.xp,'delegated output and fee unchanged');
  check(lifePracticeCount(hired,'poultry')===round&&JSON.stringify(hired.lifePractice)===JSON.stringify(copy.lifePractice),'delegated no credit or daily consumption');
  const ready=structuredClone(m),priorStock=m.goods.egg;
  const quote=act(m,'collect');m=play(m,quote);
  check(m.goods.egg-priorStock===expected+Number(round===3),'real daily output '+round);
  check(lifePracticeCount(m,'poultry')===Math.min(round+1,3),'distinct days practice');
  check(play(m,quote)===m,'stale collection rejected');
  check(m.facilityLedger[addressKey(m.location)].livestock.units===m.goods.egg,'mastery included in actual ledger');
  if(round===3){
   // Another mature owned cycle (e.g., a different town) on the same day cannot claim a second bonus.
   const same={...ready,lifePractice:structuredClone(m.lifePractice)};
   const repeat=play(same,act(same,'collect'));
   check(repeat.goods.egg-same.goods.egg===expected,'same day no repeated bonus');
  }
  // Separate collection days even under short summer cycles.
  if(round<3){m.time+=24;m.lastMealAt=m.time;}
 }
 check(validLifePractice(m.lifePractice,m.time)&&!validLifePractice({poultry:{days:4,lastDay:1}},m.time),'save guards');
 check(saveAdventure(m,null)==='saved','new skill save');
 const back=loadAdventures().find(x=>x.id===m.id);check(back&&lifePracticeCount(back,'poultry')===3&&!dailyPracticeBonusReady(back,'poultry')&&back.lifePractice.work.days===1,'reload preserves old and new, daily claim');
}
localStorage.removeItem(KEY);
let current=fixture('hen-ui').s;
let lang=0;const send=action=>{current=play(current,action);render()};
// The fixture exposes imperative state/language commands: commit their React DOM
// synchronously before Playwright can read or act on the previous HUD.
function render(){const locale=lang;flushSync(()=>root.render(<PlotBuilder home={home(current)} s={current} t={v=>v[locale]??v[0]} send={send}/>))}
window.model=()=>({practice:lifePracticeCount(current,'poultry'),daily:dailyPracticeBonusReady(current,'poultry'),state:home(current).hens??null,time:current.time,stock:current.goods.egg,ledger:current.facilityLedger,grain:current.goods.grain});
const rest=()=>{const meal=play(current,{type:'use',good:'ration'});if(meal!==current)current=meal;const before=current;current=play(current,{type:'rest',rest:'home'});check(current!==before,'rest advances')};
window.wait=()=>{while(current.time<home(current).hens.cycle.ready)rest();render()};
window.nextDay=()=>{const day=dayAt(current.time);while(dayAt(current.time)===day)rest();render()};
window.lang=n=>{lang=n;render()};
window.saveReload=()=>{const code=saveAdventure(current,loadAdventures().find(x=>x.id===current.id)?.revision??null);check(code==='saved','UI save');current=loadAdventures().find(x=>x.id===current.id);render()};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',error=>{errors.push(error.message);console.error('browser error:',error.message)});
 await p.route('**/*',r=>{
   const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   const alternate=process.env.FRONTIER_TEST_ASSETS?process.env.FRONTIER_TEST_ASSETS+'/'+path:'';
   return existsSync(path)?r.fulfill({path}):alternate&&existsSync(alternate)?r.fulfill({path:alternate}):r.abort();
 });
 await p.goto('http://localhost/');
 await p.addStyleTag({path:dir+'/adventure.css'});
 await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-livestock] > summary').tap({timeout:15000});
 const prior=await p.evaluate(()=>window.model());
 await p.locator('[data-hen-adopt]').tap();await p.locator('[data-hen-adopt]').tap();
 assert.equal(await p.locator('[data-hen-adopt]').isDisabled(),true);
 await p.locator('[data-hen-feed]').tap();
 const fed=await p.evaluate(()=>window.model());
 assert.equal(fed.grain,prior.grain-2);assert.equal(fed.state.cycle.eggs,3);
 assert.equal(await p.locator('[data-hen-collect]').isDisabled(),true);
 await p.evaluate(()=>window.saveReload());
 assert.equal(await p.locator('[data-hen-collect]').isDisabled(),true);
 await p.evaluate(()=>window.wait());
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-livestock]').screenshot({path:process.env.SHOTS+'/hens-ready-'+width+'.jpg',type:'jpeg'});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/hens-yard-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-hen-collect]').tap();
 const collected=await p.evaluate(()=>window.model());
 assert.equal(collected.stock,3);assert.equal(collected.state.cycle,undefined);
 assert.equal(collected.practice,1);
 let finalStock=collected.stock;
 for(let round=2;round<=4;round++){
  await p.evaluate(()=>window.nextDay());
  await p.locator('[data-hen-feed]').tap();
  assert.equal(await p.locator('[data-hen-collect]').isDisabled(),true);
  await p.evaluate(()=>window.wait());
  const ready=await p.evaluate(()=>window.model());
  const expected=ready.state.cycle.eggs+Number(round===4);
  assert.match(await p.locator('[data-hen-collect]').innerText(),new RegExp('×'+expected));
  await p.locator('[data-hen-collect]').tap();
  const after=await p.evaluate(()=>window.model());
  assert.equal(after.stock-ready.stock,expected);
  assert.equal(after.practice,Math.min(round,3));
  finalStock=after.stock;
 }
 await p.evaluate(()=>window.saveReload());
 assert.equal((await p.evaluate(()=>window.model())).daily,false);
 const practice=p.locator('[data-production-practice="poultry"]');
 assert.match(await practice.innerText(),/養鶏家 · 3\/3/);
 if(process.env.SHOTS)await practice.screenshot({path:process.env.SHOTS+'/poultry-mastery-'+width+'.jpg',type:'jpeg'});
 await p.evaluate(()=>window.lang(1));assert.match(await practice.innerText(),/Poultry keeper · 3\/3/);
 await p.evaluate(()=>window.lang(2));assert.match(await practice.innerText(),/ようけいか · 3\/3/);
 await p.evaluate(()=>window.lang(0));assert.match(await practice.innerText(),/養鶏家 · 3\/3/);

 await p.locator('[data-sell-egg]').tap();
 assert.equal((await p.evaluate(()=>window.model())).stock,finalStock-1);
 await p.locator('[data-facility-ledger] > summary').tap();
 assert.equal(await p.locator('[data-ledger-facility=livestock]').count(),1);
 assert.equal(await p.locator('[data-ledger-facility=stall]').count(),1);
 const over=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
 assert.equal(over,false);assert.deepEqual(errors,[]);
 await p.close();console.log('livestock '+width+'x'+height+' passed');
 }
}finally{await browser.close()}
