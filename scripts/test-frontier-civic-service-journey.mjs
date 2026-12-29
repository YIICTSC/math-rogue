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
import {CIVIC_SERVICES,civicServiceSaving,civicMaintenanceMaterial} from './src/mini-games/school-trpg/adventure/civicService';
import {innMealPrice,innRestPrice} from './src/mini-games/school-trpg/adventure/life';
import {validCommunityCoops} from './src/mini-games/school-trpg/adventure/communityCoop';
import {addressKey,atOffset,dayAt,residentsAt} from './src/mini-games/school-trpg/adventure/world';
window.serviceSpec=kind=>{const s=loadAdventures()[0];return {...CIVIC_SERVICES[kind],material:civicMaintenanceMaterial(s.location,kind)}};
window.serviceAudit=kind=>{const s=loadAdventures()[0],key=addressKey(s.location),project=s.communityCoops[key].publicProject,r=project.service,p=CIVIC_SERVICES[kind],worker=residentsAt(s.location).find(x=>x.role===p.role),other=residentsAt(s.location).find(x=>x.role==='broker'),alternate=kind==='meal'?'lodging':'meal',copy=()=>structuredClone(s),act=(state,operation,id=worker.id,service=kind,revision=state.revision)=>play(state,{type:'public-project',id,kind:project.kind,operation,service,revision});
 const result={valid:validCommunityCoops(s.communityCoops,s.knownTowns,s.time,s.defeats),noDuplicate:act(s,'service-install')===s,noEarlyRenew:act(s,'service-renew')===s,noOther:act(s,'service-install',worker.id,alternate)===s,noWrongResident:act(s,'service-renew',other.id)===s,noStale:act(s,'service-renew',worker.id,kind,s.revision-1)===s};
 const overseas=copy();overseas.location=atOffset(s.location,0);result.foreignRates=innMealPrice(overseas)===5&&innRestPrice(overseas)===7;
 const bad=copy();bad.communityCoops[key].publicProject.service.termUses=p.quota+1;result.rejectQuota=!validCommunityCoops(bad.communityCoops,bad.knownTowns,bad.time,bad.defeats);
 const early=copy();early.communityCoops[key].publicProject.service.paidAt=project.openedAt;result.rejectEarly=!validCommunityCoops(early.communityCoops,early.knownTowns,early.time,early.defeats);
 const fake=copy();fake.communityCoops[key].publicProject.service.renewals=99;result.rejectRenewals=!validCommunityCoops(fake.communityCoops,fake.knownTowns,fake.time,fake.defeats);
 const exhausted=copy();exhausted.communityCoops[key].publicProject.service.termUses=p.quota;result.exhausted=civicServiceSaving(exhausted,kind)===0;
 const expired=copy();expired.time=(dayAt(r.paidAt)+6)*24+10;expired.lastMealAt=expired.time;const next=play(expired,{type:'rest',rest:'bench',hours:2});result.noDebt=next!==expired&&next.gold===expired.gold&&civicServiceSaving(next,kind)===0&&next.communityCoops[key].publicProject.service.renewals===r.renewals;
 result.noWrongResidentOnRenew=act(expired,'service-renew',other.id)===expired;const broke=copy();broke.time=(dayAt(r.paidAt)+6)*24+10;broke.gold=0;result.noCredit=act(broke,'service-renew')===broke;
 const missing=copy();missing.time=broke.time;missing.goods[civicMaintenanceMaterial(s.location,kind)]=0;result.noMaterials=act(missing,'service-renew')===missing;
 const closed=copy();closed.communityCoops[key].publicProject.service.lastUseAt=closed.time+1;result.rejectFuture=!validCommunityCoops(closed.communityCoops,closed.knownTowns,closed.time,closed.defeats);
 return result};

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
  const work=async()=>{await click('Town life');if(!await btn(/^Work a shift/).isVisible())await click('Work');const pre=await save();await click(/^Work a shift/);assert((await save()).gold>pre.gold);};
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

  // Optional investment, paid resident operation and real downstream service
  // prices. Each size creates its own actual fresh adventurer and funds the
  // civic project above using ordinary UI actions, without state injection.
  const kind=width===1200||width===390?'meal':'lodging',spec=await page.evaluate(k=>window.serviceSpec(k),kind),record=s=>getCoop(s).publicProject.service;
  for(let n=0;n<8&&(await save()).gold<125;n++)await work();
  assert((await save()).gold>=125);
  await wait(day(await save())+1,10);await market();
  for(const [g,n] of Object.entries(spec.goods))await buy(g,n+(g===spec.material?1:0));if(!(spec.material in spec.goods))await buy(spec.material,1);
  await people();await talk(spec.role);const service=page.locator('[data-service-kind="'+kind+'"]'),act=service.locator('[data-service-act]');await service.scrollIntoViewIfNeeded();await shot('service-choice');
  assert(await act.isEnabled());const preInstall=await save();await act.click();const installed=await save();assert.equal(installed.gold,preInstall.gold-spec.gold);assert.equal(installed.time,preInstall.time+2);for(const [g,n] of Object.entries(spec.goods))assert.equal(installed.goods[g],preInstall.goods[g]-n);assert.equal(record(installed).kind,kind);assert.equal(record(installed).installedAt,preInstall.time);assert.equal(record(installed).uses,0);
  assert.equal(await page.locator('[data-service-kind]').count(),1);assert.equal(Number(await service.locator('[data-service-expense]').getAttribute('data-service-expense')),spec.gold);
  const audits=await page.evaluate(k=>window.serviceAudit(k),kind);assert(Object.values(audits).every(Boolean),JSON.stringify(audits));
  const priceButton=page.locator(kind==='meal'?'[data-inn-meal-price]':'[data-inn-rest-price]');
  const openService=async()=>{await click('Town life');await click(kind==='meal'?'Meals':'Home');};
  const priceAttr=kind==='meal'?'data-inn-meal-price':'data-inn-rest-price';
  const consume=async(want,allowWork=true)=>{await openService();if(!await priceButton.isEnabled()&&allowWork&&kind==='meal'){await work();await openService();}
    assert(await priceButton.isEnabled());assert.equal(Number(await priceButton.getAttribute(priceAttr)),want);const before=await save();await priceButton.click();const after=await save();assert.equal(after.gold,before.gold-want);assert.equal(after.time,before.time+(kind==='meal'?1:8));assert.equal(record(after).uses,record(before).uses+(want<spec.base?1:0));return after;};
  await openService();if(!await priceButton.isEnabled()&&kind==='meal'){await work();await openService();}
  assert.equal(Number(await priceButton.getAttribute(priceAttr)),spec.base-spec.discount);await priceButton.scrollIntoViewIfNeeded();await shot('service-discount');
  const used=await consume(spec.base-spec.discount);assert.equal(record(used).uses,1);assert.equal(record(used).termUses,1);
  await openService();if(day(used)===day(preInstall)){assert.equal(Number(await priceButton.getAttribute(priceAttr)),spec.base,'daily allowance');const regular=await consume(spec.base);assert.equal(record(regular).uses,1);}
  const afterFirst=await save();await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),afterFirst);
  const renewalDay=day(preInstall)+7;
  // The real days pass via permitted town rest/meal controls. These purchases
  // can use any remaining dining allowance, proving that ordinary gameplay
  // consumes the same ledger, without a separate injected accounting path.
  await wait(renewalDay,10);const expired=await save();
  assert(day(expired)>=renewalDay);assert.equal(record(expired).renewals,0);assert(record(expired).uses<=spec.quota);
  await openService();assert.equal(Number(await priceButton.getAttribute(priceAttr)),spec.base);
  await people();await pick(spec.role);await service.scrollIntoViewIfNeeded();await shot('service-expired');
  assert(await act.isEnabled());const priorRenew=await save();await act.click();const renewed=await save();assert.equal(renewed.gold,priorRenew.gold-spec.renewGold);assert.equal(renewed.goods[spec.material],priorRenew.goods[spec.material]-1);assert.equal(renewed.time,priorRenew.time+1);assert.equal(record(renewed).renewals,1);assert.equal(record(renewed).termUses,0);assert.equal(record(renewed).uses,record(priorRenew).uses);
  const second=await consume(spec.base-spec.discount);assert.equal(record(second).uses,record(renewed).uses+1);assert.equal(record(second).termUses,1);
  await people();await pick(spec.role);await service.scrollIntoViewIfNeeded();await shot('service-renewed');assert.equal(Number(await service.locator('[data-service-expense]').getAttribute('data-service-expense')),spec.gold+spec.renewGold);assert.equal(Number(await service.locator('[data-service-saved]').getAttribute('data-service-saved')),record(second).uses*spec.discount);assert.equal(Number(await service.locator('[data-service-fees]').getAttribute('data-service-fees')),record(second).uses*(spec.base-spec.discount));
  const final=await save(),locale=width===390?'JAPANESE':width===844?'HIRAGANA':'ENGLISH';
  await click('Title');await mount(locale);await click(locale==='JAPANESE'?/^続きから/:locale==='HIRAGANA'?/^つづきから/:/^Continue/);assert.deepEqual(await save(),final);
  await click(locale==='JAPANESE'?'交流':locale==='HIRAGANA'?'こうりゅう':'People');await click(locale==='JAPANESE'?'住民':locale==='HIRAGANA'?'じゅうみん':'Residents');await pick(spec.role);await service.scrollIntoViewIfNeeded();await shot('service-localized');assert.match(await page.locator('[data-civic-service]').innerText(),locale==='JAPANESE'?/町の共同運営/:locale==='HIRAGANA'?/まちの きょうどう うんえい/:/Community service investment/);assert.deepEqual(errors,[]);
  console.log('PASS fresh Envoy '+kind+' service, funded installation, actual reduced rate, daily cap, expiry, renewal, regional material, savings and exact saves',width,height,locale,record(second).uses);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
