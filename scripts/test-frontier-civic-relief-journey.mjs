import {resumeLegacyFrontierFixture} from './frontier-legacy-save-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {loadAdventures} from './src/mini-games/school-trpg/adventure/save';
import {adventureTransition as play} from './src/mini-games/school-trpg/adventure/engine';
import {civicReliefPlan,civicReliefHandover,civicReliefOffer,civicReliefStock} from './src/mini-games/school-trpg/adventure/publicWorks';
import {validCommunityCoops} from './src/mini-games/school-trpg/adventure/communityCoop';
import {marketPrice,marketReliefSaving,marketPublicSaving} from './src/mini-games/school-trpg/adventure/life';
import {addressKey,atOffset,residentsAt,dayAt,townAt} from './src/mini-games/school-trpg/adventure/world';
import {GOODS,BIOMES} from './src/mini-games/school-trpg/adventure/content';
window.reliefCoverage=()=>{let tested=0,available=0;for(const world of ['bellreach','road-supply-model'])for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)for(const kind of ['pantry','workshop'])for(const day of [8,15,22]){
 const origin={world,x,y},p=civicReliefPlan(origin,kind,day);tested++;if(!p)continue;available++;
 if(JSON.stringify(p)!==JSON.stringify(civicReliefPlan(origin,kind,day))||JSON.stringify(p.destination)!==JSON.stringify(atOffset(origin,p.direction))||townAt(p.destination).biome===townAt(origin).biome||BIOMES[townAt(p.destination).biome].local===p.good||p.pay!==GOODS[p.good].price*2+3||p.xp!==4)throw Error('invalid relief plan');
 }return {tested,available}};

window.reliefPlan=()=>{const s=loadAdventures()[0],origin=Object.values(s.knownTowns).find(a=>s.communityCoops?.[addressKey(a)]?.publicProject?.relief!==undefined)??s.location,key=addressKey(origin),project=s.communityCoops[key].publicProject;return {origin,key,...civicReliefPlan(origin,project.kind,project.relief?dayAt(project.relief.loadedAt):dayAt(s.time))}};
window.reliefAudit=()=>{const s=loadAdventures()[0],{origin,key,...plan}=window.reliefPlan(),project=s.communityCoops[key].publicProject,r=project.relief,broker=residentsAt(plan.destination).find(p=>p.role==='broker'),send=(state,id=broker.id,extra={})=>play(state,{type:'public-project',kind:project.kind,id,operation:'relief-receive',origin:key,revision:state.revision,...extra}),copy=()=>structuredClone(s);
 const result={valid:validCommunityCoops(s.communityCoops,s.knownTowns,s.time,s.defeats),noRemote:send(s)===s};
 const atDest=copy();atDest.location=plan.destination;atDest.knownTowns[addressKey(plan.destination)]=plan.destination;atDest.time=r.loadedAt+5;atDest.communityCoops[key].publicProject.relief.arrivedAt=undefined;
 result.noUntraveled=send(atDest)===atDest;
 const originSteward=residentsAt(origin).find(p=>p.role==='host')
 result.noDuplicateLoad=play(s,{type:'public-project',kind:project.kind,id:originSteward.id,operation:'relief-load',revision:s.revision})===s
 const bad=copy();bad.communityCoops[key].publicProject.relief.direction=(r.direction+1)%4;result.rejectWrongRoad=!validCommunityCoops(bad.communityCoops,bad.knownTowns,bad.time);
 const wrong=copy();wrong.communityCoops[key].publicProject.relief.arrivedAt=r.loadedAt;result.rejectEarlyArrival=!validCommunityCoops(wrong.communityCoops,wrong.knownTowns,wrong.time);
 const fake=copy();fake.communityCoops[key].publicProject.relief.defeats=s.defeats+1;result.rejectDefeats=!validCommunityCoops(fake.communityCoops,fake.knownTowns,fake.time,s.defeats)
 const unknown=copy();unknown.time=r.loadedAt+5;unknown.communityCoops[key].publicProject.relief.arrivedAt=r.loadedAt+3;delete unknown.knownTowns[addressKey(plan.destination)];result.rejectUnvisited=!validCommunityCoops(unknown.communityCoops,unknown.knownTowns,unknown.time,s.defeats)

 const late=copy();late.location=plan.destination;late.time=r.loadedAt+49;late.communityCoops[key].publicProject.relief.arrivedAt=r.loadedAt+3;result.rejectLate=send(late)===late;
 const fallen=copy();fallen.location=plan.destination;fallen.defeats++;fallen.time=r.loadedAt+5;fallen.communityCoops[key].publicProject.relief.arrivedAt=r.loadedAt+3;result.rejectDefeat=send(fallen)===fallen;
 if(r.arrivedAt!==undefined){result.arrived=true;result.remoteWrong=send(s,broker.id,{origin:'wrong'})===s;result.stale=send(s,broker.id,{revision:s.revision-1})===s}
 if(r.deliveredAt!==undefined){const expired=copy();expired.time=(dayAt(r.deliveredAt)+1)*24;const other=copy();other.location=origin;result.stock=civicReliefStock(s,plan.good).length;result.expired=civicReliefStock(expired,plan.good).length;result.other=civicReliefStock(other,plan.good).length;const noRelief=copy();delete noRelief.communityCoops[key].publicProject.relief;result.price=marketPrice(s,plan.good,false);result.sell=marketPrice(s,plan.good,true);result.baseBuy=marketPrice(noRelief,plan.good,false);result.baseSell=marketPrice(noRelief,plan.good,true);result.discount=marketReliefSaving(s,plan.good);result.noDouble=send(s)===s;}
 return result;};

window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={new URLSearchParams(location.search).get("lang")||"ENGLISH"} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
// Serve the full real entry bundle without repeatedly transferring the large JS
// source as a Playwright protocol payload. Each browser context has independent
// localStorage; only static project assets and the two compiled files are served.
const origin='http://127.0.0.1';
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test-journey.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test-journey.js"></script><script>window.mount()</script>');
 if(path==='/test-journey.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/test-journey.css')return send('text/css; charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'};
 const type=types[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){
  res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size});
  createReadStream(file).pipe(res);return;
 }
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});
try {
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:[[1200,850],[390,844],[844,390],[568,320]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  page.setDefaultTimeout(60000);
  // Fix only the creator UUID for repeatable generated terrain; the game itself creates every saved field.
  await page.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942';});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const mount=async(lang='ENGLISH')=>{await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});};
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
  const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const click=async name=>btn(name).click();
  const shot=async name=>{
    const overflow=await page.evaluate(()=>{const root=document.querySelector('.sa-app'), main=root?.querySelector('.sa-main');return !root||root.scrollWidth>innerWidth+1||Boolean(main&&main.scrollWidth>main.clientWidth+1);});
    assert.equal(overflow,false,name+' overflow '+width+'×'+height);
    if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85});};

  const day=s=>Math.floor(s.time/24)+1;
  const people=async()=>{await click('People');await click('Residents');};
  const pick=async role=>{const selector=page.locator('.sa-resident-picker select');await selector.waitFor();const id=(await selector.locator('option').evaluateAll(options=>options.map(o=>o.value))).find(id=>id.endsWith('/'+role));assert(id);await selector.selectOption(id);return id;};
  const talk=async role=>{const id=await pick(role);if((await save()).friends[id]?.trust>=2)return id;const b=page.locator('[data-resident-talk]');assert(await b.isEnabled(),'resident must be available '+role);await b.click();assert((await save()).friends[id].trust>=2);return id;};
  const work=async()=>{await click('Town life');const pre=await save();await click(/^Work a shift/);assert((await save()).gold>pre.gold);};
  const wait=async(dayGoal,hour)=>{const target=(dayGoal-1)*24+hour;
    while((await save()).time<target){const pre=await save();await click('Town life');if(pre.time-pre.lastMealAt>=16){await click('Meals');const meal=btn(/^Get a hot meal at the inn/);if(await meal.isEnabled()){await meal.click();continue;}}
      await click('Home');if(target-pre.time>=8)await click('Wait eight hours');else if(target-pre.time>=2)await click(/^Rest on a bench/);else break;
    }const end=await save();assert(end.time>=target-1&&end.time<=target,'wait '+JSON.stringify({target,time:end.time}));};
  const market=async()=>{await click('Town life');await click('Market');};
  const buy=async(good,count)=>{const row=page.locator('[data-good="'+good+'"]');while((await save()).goods[good]<count){const b=row.getByRole('button',{name:/^Buy/});assert(await b.isEnabled(),'cannot afford '+good);const price=Number((await b.innerText()).match(/(\d+) G/)[1]),pre=await save();await b.click();const post=await save();assert.equal(post.goods[good],pre.goods[good]+1);assert.equal(post.gold,pre.gold-price);}};
  const project=()=>page.locator('[data-public-kind="pantry"]');
  const getCoop=s=>Object.values(s.communityCoops??{})[0];
  await mount();await btn('New character').waitFor();await click('New character');
  await page.locator('form.sa-create input').first().fill('Akira the Envoy');await click('Background');await click('Lantern Envoy');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);await btn('Town life').waitFor();
  const fresh=await save();assert.equal(fresh.revision,0);assert.equal(fresh.character.calling,'envoy');assert.equal(Object.keys(fresh.friends).length,0);
  await click('Town life');await click(/^Review a lesson/);const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');await challenge.locator('.basic-challenge-question h3').waitFor();const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText();const sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();await challenge.waitFor({state:'hidden'});assert((await save()).inspiration>fresh.inspiration);
  await people();const host=await talk('host');const aid=page.locator('[data-coop-action=work]');assert(await aid.isEnabled());await aid.click();assert.equal(getCoop(await save()).days,1);await shot('manager-first-help');
  // Actual work produces enough cash; market purchases consume it rather than injecting resources.
  for(let n=0;n<14&&(await save()).gold<165;n++)await work();
  const earned=await save();assert(earned.gold>=165&&earned.counters.jobs>fresh.counters.jobs);
  await market();for(const [g,n] of [['timber',2],['grain',3],['vegetable',2],['ration',2],['egg',1]])await buy(g,n);
  const bought=await save();assert(bought.gold<earned.gold);
  let tomorrow=day(bought)+1;await wait(tomorrow,8);await people();const broker=await talk('broker');assert(await aid.isEnabled());await aid.click();assert.equal(getCoop(await save()).days,2);
  await wait(tomorrow+1,8);await people();await pick('host');assert(await aid.isEnabled());await aid.click();assert.equal(getCoop(await save()).days,3);assert.equal(getCoop(await save()).members.length,2);
  await pick('broker');await project().waitFor();await project().locator('[data-public-ledger]').scrollIntoViewIfNeeded();await shot('manager-ledger-planning');assert.equal(await project().locator('[data-public-due]').count(),5);
  const b=project().locator('[data-public-act]');assert(await b.isEnabled());const pre=await save();await b.click();const funded=await save();assert.equal(funded.gold,pre.gold-12);assert.equal(funded.goods.timber,pre.goods.timber-2);
  await wait(tomorrow+2,8);await people();await talk('grower');const pre2=await save();assert(await b.isEnabled());await b.click();const next=await save();assert.equal(next.goods.grain,pre2.goods.grain-3);assert.equal(next.goods.vegetable,pre2.goods.vegetable-2);
  await wait(tomorrow+3,8);await people();await pick('host');const pre3=await save();assert(await b.isEnabled());await b.click();const ready=await save();assert.equal(ready.goods.ration,pre3.goods.ration-2);assert.equal(ready.goods.egg,pre3.goods.egg-1);assert.equal(getCoop(ready).publicProject.stages.length,3);
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),ready);
  await wait(tomorrow+4,20);await people();await pick('host');
  // If the previous wait ends at 19:00 (odd-hour parity), another genuine daily conversation moves time to 20:00.
  if(!(await b.isEnabled())){const chat=page.locator('[data-resident-talk]');if(await chat.isEnabled())await chat.click();}
  assert(await b.isEnabled(),'opening at '+(await save()).time%24);await b.click();const opened=await save();assert(getCoop(opened).publicProject.openedAt!==undefined);await project().locator('[data-public-ledger]').scrollIntoViewIfNeeded();await shot('manager-ledger-opened');
  const ledgerSaving=Number(await project().locator('[data-public-quote=grain]').getAttribute('data-saving'));assert(ledgerSaving>0);
  await market();const marketRow=page.locator('[data-good="grain"]');const saving=Number(await marketRow.locator('[data-public-saving]').getAttribute('data-public-saving'));assert.equal(saving,ledgerSaving);const price=Number((await marketRow.getByRole('button',{name:/^Buy/}).innerText()).match(/(\d+) G/)[1]);await marketRow.scrollIntoViewIfNeeded();await shot('manager-market');const old=await save();await marketRow.getByRole('button',{name:/^Buy/}).click();assert.equal((await save()).gold,old.gold-price);assert.equal((await save()).goods.grain,old.goods.grain+1);
  const traded=await save();await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),traded);
  await wait(day(traded)+1,8);await market();const later=await save();assert(day(later)>day(traded));assert.equal(getCoop(later).publicProject.openedAt,getCoop(traded).publicProject.openedAt);assert(Number(await marketRow.locator('[data-public-saving]').getAttribute('data-public-saving'))>0);const laterPrice=Number((await marketRow.getByRole('button',{name:/^Buy/}).innerText()).match(/(\d+) G/)[1]);await marketRow.getByRole('button',{name:/^Buy/}).click();assert.equal((await save()).gold,later.gold-laterPrice);
  await buy('grain',2);await buy('vegetable',1);
  await people();await pick('host');const order=project().locator('[data-public-order]'),deliver=order.locator('[data-order-deliver]');assert(await deliver.isEnabled());
  const orderPay=Number(await order.locator('[data-order-quote]').getAttribute('data-order-quote')),beforeOrder=await save();await deliver.click();const delivered=await save();assert.equal(delivered.gold,beforeOrder.gold+orderPay);assert.equal(delivered.goods.grain,beforeOrder.goods.grain-2);assert.equal(delivered.goods.vegetable,beforeOrder.goods.vegetable-1);assert.equal(delivered.time,beforeOrder.time+2);assert.equal(getCoop(delivered).publicProject.order.fulfilled,1);assert(await deliver.isDisabled());await order.scrollIntoViewIfNeeded();await shot('manager-delivered');

  // Use the opened civic project to send a *different regional* consignment.
  // All asset acquisition and road actions here use the ordinary game UI; model
  // checks above operate only on disposable copies of real saved snapshots.
  const coverage=await page.evaluate(()=>window.reliefCoverage());assert.equal(coverage.tested,300);assert(coverage.available>250);
  const plan=await page.evaluate(()=>window.reliefPlan());assert(plan&&plan.origin.world===plan.destination.world&&JSON.stringify(plan.origin)!==JSON.stringify(plan.destination));
  const key=plan.key;
  await market();await buy(plan.good,2);await people();await pick('host');
  const relief=page.locator('[data-civic-relief]'),load=relief.locator('[data-relief-load]');assert(await load.isEnabled());assert.equal(Number(await load.getAttribute('data-relief-direction')),plan.direction);
  const preLoad=await save();await relief.scrollIntoViewIfNeeded();await shot('relief-offer');await load.click();
  const loaded=await save();assert.equal(loaded.gold,preLoad.gold);assert.equal(loaded.goods[plan.good],preLoad.goods[plan.good]-2);assert.equal(loaded.time,preLoad.time+1);
  assert.equal(loaded.communityCoops[key].publicProject.relief.loadedAt,preLoad.time);
  const audits=await page.evaluate(()=>window.reliefAudit());assert(Object.values(audits).every(Boolean),JSON.stringify(audits));await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),loaded);
  await click('Map');if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').click();await click('Roads and notes');const designated=page.locator('[data-civic-relief-road]');assert.equal(await designated.count(),1);assert.match(await designated.innerText(),new RegExp('^'+['North','East','South','West'][plan.direction]+' · '));await shot('relief-road');
  await click(new RegExp('^'+['North','East','South','West'][plan.direction]+' · '));
  if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').click();
  const arrived=await save();assert.deepEqual(arrived.location,plan.destination);assert.equal(arrived.communityCoops[key].publicProject.relief.arrivedAt,arrived.time);assert(arrived.time>loaded.time);
  await people();await pick('broker');const receive=relief.locator('[data-relief-receive]');
  // If arrival is during lunch or following the broker’s shift, wait for
  // the next legal opening, still well inside the 48-hour delivery window.
  if(!await receive.isEnabled()){const hour=arrived.time%24;if(hour===12){await wait(day(arrived),14);}else await wait(day(arrived)+(hour>=16?1:0),8);await people();await pick('broker');}
  assert(await receive.isEnabled(),'delivery appointment '+(await save()).time%24);await relief.scrollIntoViewIfNeeded();await shot('relief-arrival');
  const prior=await save();await receive.click();const received=await save();assert.equal(received.gold,prior.gold+plan.pay);assert.equal(received.time,prior.time+1);let expectedXp=prior.xp+plan.xp,expectedLevel=prior.level;while(expectedXp>=18+expectedLevel*8){expectedXp-=18+expectedLevel*8;expectedLevel++}assert.equal(received.xp,expectedXp);assert.equal(received.level,expectedLevel);assert.equal(received.communityCoops[key].publicProject.relief.deliveredAt,prior.time);assert.equal(received.goods[plan.good],prior.goods[plan.good]);assert.equal(await relief.locator('[data-relief-carrying]').count(),0);assert.equal(await relief.locator('[data-relief-stock]').count(),1);
  const checked=await page.evaluate(()=>window.reliefAudit());assert.equal(checked.stock,1);assert.equal(checked.expired,0);assert.equal(checked.other,0);assert.equal(checked.discount,1);assert.equal(checked.baseBuy-checked.price,1);assert.equal(checked.baseSell,checked.sell);assert(checked.price>checked.sell&&checked.noDouble&&checked.valid&&checked.stale&&checked.remoteWrong);
  await market();const supplyRow=page.locator('[data-good="'+plan.good+'"]');assert.equal(Number(await supplyRow.locator('[data-relief-saving]').getAttribute('data-relief-saving')),1);await supplyRow.scrollIntoViewIfNeeded();await shot('relief-market');
  const price2=Number((await supplyRow.getByRole('button',{name:/^Buy/}).innerText()).match(/(\d+) G/)[1]),beforeMarket=await save();assert.equal(price2,checked.price);await supplyRow.getByRole('button',{name:/^Buy/}).click();assert.equal((await save()).gold,beforeMarket.gold-price2);assert.equal((await save()).goods[plan.good],beforeMarket.goods[plan.good]+1);
  const final=await save(),locale=width===390?'JAPANESE':width===844?'HIRAGANA':'ENGLISH';
  await click('Title');await mount(locale);await click(locale==='JAPANESE'?/^続きから/:locale==='HIRAGANA'?/^つづきから/:/^Continue/);assert.deepEqual(await save(),final);
  await click(locale==='JAPANESE'?'交流':locale==='HIRAGANA'?'こうりゅう':'People');await click(locale==='JAPANESE'?'住民':locale==='HIRAGANA'?'じゅうみん':'Residents');await pick('broker');await relief.locator('[data-relief-stock]').scrollIntoViewIfNeeded();await shot('relief-localized');assert.match(await relief.innerText(),locale==='JAPANESE'?/地域互助便/:locale==='HIRAGANA'?/ちいき ごじょびん/:/Inter-town relief consignment/);
  await mount();await click(/^Continue/);await wait(day(prior)+2,8);await market();assert.equal(await supplyRow.locator('[data-relief-saving]').count(),0);
  await click('Map');if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').click();await click('Roads and notes');await click(new RegExp('^'+['North','East','South','West'][(plan.direction+2)%4]+' · '));if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').click();
  assert.deepEqual((await save()).location,plan.origin);await people();await pick('host');assert(await relief.locator('[data-relief-load]').isDisabled());assert.equal(Number(await relief.locator('[data-relief-next]').getAttribute('data-relief-next')),day(preLoad)+7);await relief.locator('[data-relief-last]').waitFor();await relief.scrollIntoViewIfNeeded();await shot('relief-origin-receipt');assert.deepEqual(errors,[]);
  console.log('PASS fresh Envoy civic project, packed consignment, actual road arrival, handover payment, two-day receiving-market relief, expiry and exact saved state',width,height,locale);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
