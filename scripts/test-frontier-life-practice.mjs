import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {CharacterParameters} from './CharacterParameters';
import {LifePanel} from './Town';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {LIFE_PRACTICE,lifePracticeCount,validLifePractice} from './lifePractice';
import {ACADEMY_WORLD,addressKey,dayAt,townAt,residentsAt,residentRoutine} from './world';
import {BIOMES} from './content';
import {WORKSTATIONS} from './artisanOrders';
import {cropPlan,cropYield,PLANTER_PROP} from './crops';
import {stallMarket,marketPrice,knowsMeal} from './life';
import {MEALS,MEAL_IDS} from './provisions';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
const check=(v,m)=>{if(!v)throw Error(m)};
const fresh=id=>startAdventure({...defaultCharacter(),name:'Hana'},id);
const yieldFor=(s,id)=>id==='work'||id==='performance'?s.gold:id==='practice'?s.inspiration:s.goods[id==='survey'?'relic':id==='fish'?'fish':id==='gather'?BIOMES[townAt(s.location).biome].local:BIOMES[townAt(s.location).biome].local==='fish'?'fish':'grain'];
function candidate(s,id,want){
 for(let seed=1;seed<2000;seed++){
  const a=structuredClone(s);a.rng=seed;a.lifePractice=undefined;
  const b=play(a,{type:'life',activity:id});
  if(b!==a&&((lifePracticeCount(b,id)>0)===want))return seed;
 }
 throw Error('no check seed '+id+' '+want);
}
let modelCases=0;
for(const id of Object.keys(LIFE_PRACTICE).filter(id=>!['cook','craft','merchant','farmer','poultry','beekeeper'].includes(id))){
 let s=fresh('proof-'+id);
 check(validLifePractice(undefined,s.time),'old slot accepted');
 for(let n=0;n<3;n++){
  s.time=24*n+9;s.lastMealAt=s.time;s.fatigue=0;s.lastGather=null;s.inspiration=0;
  if(id==='survey'){s.location={...s.location,x:n};s.knownTowns[addressKey(s.location)]=s.location}
  s.rng=candidate(s,id,false);const loss=play(s,{type:'life',activity:id});check(lifePracticeCount(loss,id)===n,'failure no credit');
  s.rng=candidate(s,id,true);const control=structuredClone(s);control.lifePractice=undefined;
  const a=play(s,{type:'life',activity:id}),b=play(control,{type:'life',activity:id});
  check(lifePracticeCount(a,id)===n+1,'success one credit');check(yieldFor(a,id)===yieldFor(b,id),'threshold action unchanged');
  s=a;modelCases++;
  if(id==='work'||id==='performance'||id==='practice'){s.rng=candidate(s,id,true);const same=play(s,{type:'life',activity:id});check(lifePracticeCount(same,id)===n+1,'same day not double counted');s=same;}
 }
 s.time=81;s.lastMealAt=s.time;s.lastGather=null;s.fatigue=0;s.inspiration=0;
 if(id==='survey'){s.location={...s.location,x:3};s.knownTowns[addressKey(s.location)]=s.location}
 s.rng=candidate(s,id,true);const plain=structuredClone(s);plain.lifePractice=undefined;
 const a=play(s,{type:'life',activity:id}),b=play(plain,{type:'life',activity:id});
 check(yieldFor(a,id)-yieldFor(b,id)===(id==='work'||id==='performance'?2:1),'mastered actual bonus '+id);
 check(lifePracticeCount(a,id)===3,'cap mastered');check(saveAdventure(a,null)==='saved','practice save');
 const back=loadAdventures().find(x=>x.id===a.id);check(back&&lifePracticeCount(back,id)===3,'practice load');
 check(!validLifePractice({[id]:{days:4,lastDay:4}},s.time)&&!validLifePractice({[id]:{days:3,lastDay:999}},s.time)&&!validLifePractice({invalid:{days:1,lastDay:1}},s.time),'forged mastery denied');
 deleteAdventure(a.id);modelCases++;
}
for(const id of ['cook','craft']){
 let s=fresh('proof-'+id);
 const action=id==='cook'?{type:'cook-dish',id:'egg-soup'}:{type:'craft',recipe:'tonic'};
 const grant=s=>{s.goods.egg=20;s.goods.herb=20};
 const yieldFor=s=>id==='cook'?(s.journey.meals['egg-soup']??0): s.level*100000+s.xp;
 for(let n=0;n<3;n++){
  s.time=24*n+9;s.lastMealAt=s.time;s.fatigue=0;grant(s);
  const plain=structuredClone(s);plain.lifePractice=undefined;
  const a=play(s,action),b=play(plain,action);
  check(a!==s&&lifePracticeCount(a,id)===n+1,'practice progression '+id);
  check(yieldFor(a)===yieldFor(b),'threshold no bonus '+id);
  const same=play(a,action);check(lifePracticeCount(same,id)===n+1,'same day blocked '+id);
  s=a;modelCases++;
 }
 s.time=81;s.lastMealAt=s.time;s.fatigue=0;grant(s);
 // Reset XP to avoid crossing a level boundary when comparing exact bonus.
 s.xp=0;
 const plain=structuredClone(s);plain.lifePractice=undefined;
 const a=play(s,action),b=play(plain,action);
 check(yieldFor(a)-yieldFor(b)===(id==='cook'?1:2),'earned actual bonus '+id);
 check(lifePracticeCount(a,id)===3,'cap');
 check(saveAdventure(a,null)==='saved','save new practice');
 const back=loadAdventures().find(x=>x.id===a.id);
 check(back&&lifePracticeCount(back,id)===3,'new practice reload');
 deleteAdventure(a.id);modelCases++;
 const denied=structuredClone(s);denied.lifePractice=undefined;denied.goods.egg=0;denied.goods.herb=0;
 check(play(denied,action)===denied,'missing ingredients no credit');
}
// Recipe previews and hard caps agree with actual produced quantities.
{
 let s=fresh('cook-cap');s.time=81;s.lastMealAt=81;s.lifePractice={cook:{days:3,lastDay:3}};s.goods.herb=10;s.goods.egg=10;s.journey.meals['egg-soup']=19;
 const full=play(s,{type:'cook-dish',id:'egg-soup'});
 check(full.journey.meals['egg-soup']===20&&full.goods.egg===9,'cook hard cap');
 check(play(full,{type:'cook-dish',id:'egg-soup'})===full,'full batch rejected');
 let c=fresh('artisan-delegation');c.time=14;c.lastMealAt=14;c.gold=20;
 for(const g of Object.keys(c.goods))c.goods[g]=20;
 c.workshop[addressKey(c.location)]={level:2,planted:[]};
 c=play(c,{type:'plot',cell:12,piece:WORKSTATIONS.tonic});
 const person=residentsAt(c.location).find(r=>residentRoutine(r,c.time).working);
 check(person,'worker available');
 c.friends[person.id]={resident:person,trust:4,offeredDay:0,visitedDay:0};
 const done=play(c,{type:'craft',recipe:'tonic',worker:person.id});
 check(done!==c&&lifePracticeCount(done,'craft')===0&&done.xp===c.xp,'delegation no personal practice');
 const blueprint=play(done,{type:'fabricate',recipe:'knife'});
 check(blueprint!==done&&lifePracticeCount(blueprint,'craft')===1,'equipment blueprint credits');
}
// Two new life paths: actual sales and harvests share their own daily caps.
{
 let s=fresh('merchant-farmer-proof'); const key=addressKey(s.location);
 s.workshop[key]={level:2,planted:[]};s.goods.seed=20;s.goods.grain=20;
 s.lifePractice={cook:{days:1,lastDay:1},craft:{days:1,lastDay:1},work:{days:1,lastDay:1}};
 for(let n=0;n<4;n++){
  s.time=24*n+9;s.lastMealAt=s.time;s.fatigue=0;s.xp=0;
  s.workshop[key].planted=[s.time];const plain=structuredClone(s);delete plain.lifePractice.farmer;
  const a=play(s,{type:'build',mode:'harvest'}),b=play(plain,{type:'build',mode:'harvest'});
  check(a!==s&&a.goods.grain-b.goods.grain===Number(n===3),'farmer daily quantity '+n);
  check(lifePracticeCount(a,'farmer')===Math.min(n+1,3),'farm practice');
  a.workshop[key].planted=[a.time];
  const next=play(a,{type:'build',mode:'harvest'});
  check(next.goods.grain-a.goods.grain===3,'same day no extra crop');
  s=next;s.xp=0;
  const buy=play(s,{type:'trade',good:'grain',sell:false});check(lifePracticeCount(buy,'merchant')===Math.min(n,3),'buys do not count');
  const sold=play(s,{type:'trade',good:'grain',sell:true});check(sold.gold-s.gold===marketPrice(s,'grain',true),'price unchanged');
  check(sold.xp===Number(n===3)*2,'merchant daily XP');
  check(lifePracticeCount(sold,'merchant')===Math.min(n+1,3),'merchant practice');
  const again=play(sold,{type:'trade',good:'grain',sell:true});check(again.xp===sold.xp,'no repeated sale XP');
  s=again;modelCases+=2;
 }
 check(saveAdventure(s,null)==='saved','farmer merchant save');
 let back=loadAdventures().find(x=>x.id===s.id);check(back&&lifePracticeCount(back,'merchant')===3&&lifePracticeCount(back,'farmer')===3,'both loaded');
 check(back.lifePractice.cook.days===1&&back.lifePractice.craft.days===1&&back.lifePractice.work.days===1,'old practice retained');
 const again=play(back,{type:'trade',good:'grain',sell:true});check(again.xp===back.xp,'reload no duplicate');
 deleteAdventure(s.id);
}
{
 let s=fresh('farmer-delegation');const key=addressKey(s.location);s.time=81;s.lastMealAt=81;s.gold=50;
 for(const g of Object.keys(s.goods))s.goods[g]=20;
 s.workshop[key]={level:2,planted:[81]};
 for(const [cell,piece] of [[0,10000040],[10,10000056],[12,PLANTER_PROP]]){
  const next=play(s,{type:'plot',cell,piece});check(next!==s,'fixture station '+piece);s=next;
 }
 const person=residentsAt(s.location).find(r=>residentRoutine(r,s.time).working);
 if(!person){s.time=86;s.lastMealAt=86;}
 const staff=residentsAt(s.location).filter(r=>residentRoutine(r,s.time).working);
 check(staff.length>=1,'worker available');
 for(const p of staff)s.friends[p.id]={resident:p,trust:4,offeredDay:0,visitedDay:0};
 const worker=staff[0];
 const hired=play(s,{type:'build',mode:'harvest',worker:worker.id});
 check(hired!==s&&lifePracticeCount(hired,'farmer')===0&&hired.gold===s.gold-1&&hired.xp===s.xp,'delegated harvest does not count');
 const offer=stallMarket(s),price=marketPrice(s,'grain',true);
 const sale=play(s,{type:'trade',good:'grain',sell:true,stallSale:true,stallQuote:offer.id,stallPrice:price,stallWorker:worker.id});
 check(sale!==s&&lifePracticeCount(sale,'merchant')===0&&sale.gold===s.gold+price-1&&sale.xp===s.xp,'delegated sale does not count');
 s.lifePractice={merchant:{days:3,lastDay:3},farmer:{days:3,lastDay:3}};
 const hireMaster=play(s,{type:'build',mode:'harvest',worker:worker.id});
 check(hireMaster.goods.grain===hired.goods.grain&&hireMaster.lifePractice.farmer.lastDay===3,'mastered delegated harvest leaves daily bonus');
 const saleMaster=play(s,{type:'trade',good:'grain',sell:true,stallSale:true,stallQuote:offer.id,stallPrice:price,stallWorker:worker.id});
 check(saleMaster.gold===sale.gold&&saleMaster.xp===sale.xp&&saleMaster.lifePractice.merchant.lastDay===3,'mastered delegated sale leaves daily bonus');
 const ownSale=play(s,{type:'trade',good:'grain',sell:true,stallSale:true,stallQuote:offer.id,stallPrice:price});
 check(ownSale.xp===s.xp+2&&ownSale.gold===s.gold+price,'own stall sold with daily XP');
 // A mature specialty crop gets the same one premium, not a second credit.
 const home=s.workshop[key];const crop=cropPlan(s,home,'vegetable');home.crops=[crop];s.time=crop.ready;s.lastMealAt=s.time;
 const before=s.goods.vegetable;
 const picked=play(s,{type:'crop',town:key,revision:s.revision,kind:'vegetable',mode:'harvest',cropId:crop.started});
 check(picked!==s&&picked.goods.vegetable-before===cropYield(crop)+1,'personal specialty crop +1');
 check(picked.lifePractice.farmer.lastDay===dayAt(s.time),'crop consumed daily bonus');
}
// Regional tasting: each authentic cooking action supplies a portion at noon,
// then host approval permanently teaches the recipe in foreign towns.
{
 let s=fresh('regional-tasting-model');let count=0;
 const coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
 const choices=coords.map(([x,y])=>({world:ACADEMY_WORLD,x,y}));
 for(const id of MEAL_IDS){
  const place=choices.find(p=>townAt(p).biome===MEALS[id].biome);
  check(place,'regional address');s.location=place;s.knownTowns[addressKey(place)]=place;
  s.time=24*count+11;s.lastMealAt=s.time;s.fatigue=0;s.xp=0;
  for(const [g,n] of Object.entries(MEALS[id].cost))s.goods[g]=n;
  const cooked=play(s,{type:'cook-dish',id});check(cooked!==s&&cooked.time===s.time+1,'cook before noon');
  const portions=cooked.journey.meals[id],xp=cooked.xp;const action={type:'file-tasting',id,revision:cooked.revision};
  const noPortion=structuredClone(cooked);noPortion.journey.meals[id]=0;check(play(noPortion,action)===noPortion,'no portion rejected');
  const remote=structuredClone(cooked);remote.location=choices.find(p=>townAt(p).biome!==MEALS[id].biome);check(play(remote,action)===remote,'wrong region rejected');
  const busy=structuredClone(cooked),host=residentsAt(busy.location).find(r=>r.role==='host');busy.friends[host.id]={resident:host,trust:1,visitedDay:dayAt(busy.time),offeredDay:0};check(play(busy,action)===busy,'already met host rejected');
  check(play(cooked,{...action,revision:action.revision-1})===cooked,'stale rejected');
  const done=play(cooked,action);check(done!==cooked&&done.xp===xp+3&&done.time===cooked.time+1&&done.journey.meals[id]===portions-1,'exact tasting reward and cost');
  check(play(done,{...action,revision:done.revision})===done,'immediate replay rejected');
  check(saveAdventure(done,null)==='saved','tasting save');s=loadAdventures().find(v=>v.id===done.id);deleteAdventure(s.id);
  check(s.journey.tasting[id].at===cooked.time,'tasting receipt survives');
  const other=choices.find(p=>townAt(p).biome!==MEALS[id].biome);s.location=other;
  check(knowsMeal(s,id),'portable recipe');
  for(const [g,n] of Object.entries(MEALS[id].cost))s.goods[g]=n;
  const away=play(s,{type:'cook-dish',id});check(away!==s&&(away.journey.meals[id]??0)>(s.journey.meals[id]??0),'real cooking in another region');s=away;
  count++;
 }
 check(count===16&&Object.keys(s.journey.tasting).length===16,'all 16 dishes'); console.log('16 actual recipe tastings, travel unlock, saves and duplicate guard passed');
 const forged=structuredClone(s);forged.journey.tasting['bell-bento'].at=999999;
 check(saveAdventure(forged,null)==='unavailable','forged receipt rejected');
}
const root=createRoot(document.querySelector('main'));
let s=fresh('life-practice-ui'),lang=0,inspect=false; s.goods.egg=12;s.goods.herb=30;s.goods.ration=12;
function draw(){root.render(<><button id="params" onClick={()=>{inspect=!inspect;draw()}}>Parameters</button><button id="reload" onClick={()=>{const expected=loadAdventures().find(x=>x.id===s.id)?.revision??null;check(saveAdventure(s,expected)==='saved','actual save');s=loadAdventures().find(x=>x.id===s.id);draw()}}>Save/reload</button><LifePanel state={s} t={v=>v[lang]??v[0]} send={send} lesson={()=>{}}/>{inspect&&<CharacterParameters s={s} initial="hero" t={v=>v[lang]??v[0]} close={()=>{inspect=false;draw()}}/>}</>)}
function send(action){const next=play(s,action);if(next===s)return false;s=next;draw();return true}
window.snapshot=()=>({days:lifePracticeCount(s,'work'),cook:lifePracticeCount(s,'cook'),craft:lifePracticeCount(s,'craft'),portions:s.journey.meals['egg-soup']??0,merchant:lifePracticeCount(s,'merchant'),farmer:lifePracticeCount(s,'farmer'),grain:s.goods.grain,xp:s.xp,level:s.level,day:dayAt(s.time),time:s.time,gold:s.gold,revision:s.revision,cases:modelCases});
window.lang=n=>{lang=n;draw()};
window.tastingStart=()=>{s=fresh('tasting-ui');s.location={world:ACADEMY_WORLD,x:0,y:0};s.knownTowns[addressKey(s.location)]={...s.location};s.time=11;s.lastMealAt=11;s.goods.egg=4;s.goods.herb=4;lang=0;inspect=false;draw()};
window.tastingSnapshot=()=>({time:s.time,receipt:s.journey.tasting?.['egg-soup'],portions:s.journey.meals['egg-soup']??0});
window.farmStart=()=>{s=fresh('merchant-farmer-ui');s.goods.seed=10;s.goods.ration=24;s.goods.grain=8;s.workshop[addressKey(s.location)]={level:1,planted:[]};lang=0;inspect=false;draw()};
draw();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white}main{padding:8px;max-width:970px;margin:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort()});
  await p.goto('http://localhost/');for(const css of ['adventure.css','frontierLayout.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('#params').waitFor();assert.equal((await p.evaluate(()=>window.snapshot())).cases,44);
  const click=async(label)=>{const before=(await p.evaluate(()=>window.snapshot())).revision;await p.getByRole('button',{name:label,exact:false}).first().tap();await p.waitForFunction(v=>window.snapshot().revision>v,before)};
  for(let target=1;target<=3;target++){
   let count=(await p.evaluate(()=>window.snapshot())).days;
   if(target>1){const day=(await p.evaluate(()=>window.snapshot())).day;await p.getByRole('button',{name:'住まい',exact:true}).tap();while((await p.evaluate(()=>window.snapshot())).day===day)await click('8時間、時間を進める');await p.getByRole('button',{name:'仕事',exact:true}).tap()}
   for(let i=0;i<12&&count<target;i++){await click('町で働く');count=(await p.evaluate(()=>window.snapshot())).days}
   assert.equal(count,target);
  }
  await p.getByRole('button',{name:'食事',exact:true}).tap();
  if(await p.getByRole('button',{name:/携行する弁当を食べる/}).isEnabled())await click('携行する弁当を食べる');
  await p.getByRole('button',{name:'仕事',exact:true}).tap();
  for(let target=1;target<=3;target++){
   const day=(await p.evaluate(()=>window.snapshot())).day;
   if(target>1){
    await p.getByRole('button',{name:'食事',exact:true}).tap();
    const eat=p.getByRole('button',{name:/携行する弁当を食べる/});
    if(await eat.isEnabled())await click('携行する弁当を食べる');
    await p.getByRole('button',{name:'住まい',exact:true}).tap();
    while((await p.evaluate(()=>window.snapshot())).day===day)await click('8時間、時間を進める');
   }
   await p.getByRole('button',{name:'食事',exact:true}).tap();
   await p.locator('.sa-kitchen summary').tap();
   await p.locator('[data-dish="egg-soup"] button').first().tap();
   await p.waitForFunction(n=>window.snapshot().cook===n,target);
   await p.getByRole('button',{name:'工房',exact:true}).tap();
   await p.locator('[data-recipe-id="basic-tonic"] [data-recipe-craft]').tap();
   await p.waitForFunction(n=>window.snapshot().craft===n,target);
  }
  await p.getByRole('button',{name:'食事',exact:true}).tap();await p.locator('.sa-kitchen summary').tap();
  const beforeCook=(await p.evaluate(()=>window.snapshot())).portions;
  await p.locator('[data-dish="egg-soup"] button').first().tap();
  await p.waitForFunction(n=>window.snapshot().portions===n+2,beforeCook);
  await p.locator('#reload').tap();assert.equal((await p.evaluate(()=>window.snapshot())).days,3);
  await p.locator('#params').tap();await p.getByRole('button',{name:'暮らしの実践',exact:true}).tap();const panel=p.locator('[data-life-practice]');await panel.waitFor();assert.equal(await panel.locator('[data-life-practice-row]').count(),13);assert.equal(await panel.locator('[data-life-practice-row="work"]').getAttribute('data-mastered'),'true');
  assert.match(await panel.locator('[data-life-practice-row="work"]').textContent(),/3\/3/);
  for(const id of ['cook','craft'])assert.equal(await panel.locator('[data-life-practice-row='+id+']').getAttribute('data-mastered'),'true');
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await panel.locator('[data-life-practice-row="cook"]').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/life-practice-'+width+'.jpg',type:'jpeg'});}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await p.evaluate(()=>window.lang(1));await p.getByText('Life practice',{exact:true}).last().waitFor();assert.match(await panel.locator('[data-life-practice-row="work"]').textContent(),/Successful shifts pay \+2 G/);
  await p.evaluate(()=>window.lang(2));await p.getByText('くらしの じっせん',{exact:true}).last().waitFor();assert.deepEqual(errors,[]);
  await p.evaluate(()=>window.tastingStart());
  await p.getByRole('button',{name:'食事',exact:true}).tap();await p.locator('.sa-kitchen details').waitFor();if(!await p.locator('.sa-kitchen details').evaluate(e=>e.open))await p.locator('.sa-kitchen summary').tap();
  const tasting=p.locator('[data-tasting-submit="egg-soup"]');
  assert.equal(await tasting.isEnabled(),false);
  await p.locator('[data-dish="egg-soup"] button').first().tap();await p.waitForFunction(()=>window.tastingSnapshot().time===12);
  if(process.env.SHOTS){await tasting.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/regional-tasting-ready-'+width+'.jpg',type:'jpeg'});}
  await tasting.tap();await p.locator('[data-tasting-filed="egg-soup"]').waitFor();
  assert.equal((await p.evaluate(()=>window.tastingSnapshot())).portions,0);
  await p.locator('#reload').tap();await p.locator('[data-tasting-filed="egg-soup"]').waitFor();
  if(process.env.SHOTS){await p.locator('[data-tasting-filed="egg-soup"]').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/regional-tasting-'+width+'.jpg',type:'jpeg'});await p.locator('[data-tasting-progress]').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/regional-tasting-progress-'+width+'.jpg',type:'jpeg'});}
  await p.evaluate(()=>window.lang(1));await p.getByText('Tasting certified · portable recipe').waitFor();
  await p.evaluate(()=>window.lang(2));await p.getByText('ししょくずみ・もちかえり レシピ').waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await p.evaluate(()=>window.farmStart());
  for(let target=1;target<=4;target++){
    await p.getByRole('button',{name:'住まい',exact:true}).tap();
    await click('種をまく');
    // Eat and wait through growth via real UI; recipes grow over 20 hours.
    const harvest=p.getByRole('button',{name:'収穫する',exact:true});
    for(let i=0;i<6&&!(await harvest.isEnabled());i++){
      await p.getByRole('button',{name:'食事',exact:true}).tap();
      if(await p.getByRole('button',{name:/携行する弁当を食べる/}).isEnabled())await click('携行する弁当を食べる');
      await p.getByRole('button',{name:'住まい',exact:true}).tap();await click('8時間、時間を進める');
    }
    const before=(await p.evaluate(()=>window.snapshot())).grain;
    await click('収穫する');
    const after=await p.evaluate(()=>window.snapshot());
    assert.equal(after.grain-before,target===4?3:2);
    assert.equal(after.farmer,Math.min(target,3));
    await p.getByRole('button',{name:'市場',exact:true}).tap();
    const sell=p.locator('.sa-market [data-good="grain"]').getByRole('button',{name:/売る/});
    const price=Number((await sell.textContent()).match(/\d+/)[0]);
    await sell.tap();await p.waitForFunction(v=>window.snapshot().grain===v-1,after.grain);
    const sold=await p.evaluate(()=>window.snapshot());
    assert.equal(sold.gold-after.gold,price);
    assert.equal(sold.xp-after.xp,target===4?2:0);
    assert.equal(sold.merchant,Math.min(target,3));
    await sell.tap();await p.waitForFunction(v=>window.snapshot().grain===v-1,sold.grain);
    assert.equal((await p.evaluate(()=>window.snapshot())).xp,sold.xp);
  }
  await p.locator('#reload').tap();await p.locator('#params').tap();
  await p.getByRole('button',{name:'暮らしの実践',exact:true}).tap();
  for(const id of ['merchant','farmer'])assert.equal(await panel.locator('[data-life-practice-row='+id+']').getAttribute('data-mastered'),'true');
  if(process.env.SHOTS){await panel.locator('[data-life-practice-row="merchant"]').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/merchant-farmer-'+width+'.jpg',type:'jpeg'});}
  await p.evaluate(()=>window.lang(1));await p.getByText('Life practice',{exact:true}).last().waitFor();
  assert.match(await panel.locator('[data-life-practice-row=merchant]').innerText(),/first personal sale each day grants/);
  await p.evaluate(()=>window.lang(2));await p.getByText('くらしの じっせん',{exact:true}).last().waitFor();
  assert.match(await panel.locator('[data-life-practice-row=farmer]').innerText(),/のうか/);
  assert.deepEqual(errors,[]);await p.close();
  console.log('PASS 44 models + merchant/farmer guards and real life practice / 3 distinct days / save / localized UI',width,height);
 }
}finally{await browser.close()}
