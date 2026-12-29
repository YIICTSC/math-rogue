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
import {warehouseView,WAREHOUSE_CAPACITY} from './src/mini-games/school-trpg/adventure/townWarehouse';
import {marketPrice} from './src/mini-games/school-trpg/adventure/life';
import {validCommunityCoops} from './src/mini-games/school-trpg/adventure/communityCoop';
import {addressKey,atOffset,dayAt,residentsAt} from './src/mini-games/school-trpg/adventure/world';
window.warehouseView=()=>warehouseView(loadAdventures()[0],marketPrice);
window.warehouseAudit=()=>{const s=loadAdventures()[0],key=addressKey(s.location),v=warehouseView(s,marketPrice),copy=()=>structuredClone(s),stock=st=>st.communityCoops[key].publicProject.warehouse;
 const act=(st,operation,extra={})=>play(st,{type:'town-warehouse',town:key,operation,revision:st.revision,resident:v.broker.id,good:'grain',amount:1,...extra});
 const valid=st=>validCommunityCoops(st.communityCoops,st.knownTowns,st.time,st.defeats);
 const result={valid:valid(s),noReinstall:act(s,'install')===s,noStale:act(s,'deposit',{revision:s.revision-1})===s,noExcess:act(s,'withdraw',{amount:13})===s,noNegative:act(s,'deposit',{amount:-1})===s,noTownWithdrawal:act(s,'withdraw',{good:'ration',amount:(v.record.personal.ration??0)+1})===s};
 const other=copy();other.location=atOffset(s.location,0);result.foreign=act(other,'withdraw')===other;
 const fake=copy();stock(fake).personal.grain=(stock(fake).personal.grain??0)+1;result.fakeStock=!valid(fake);
 const fakeTown=copy();stock(fakeTown).town.fish=(stock(fakeTown).town.fish??0)+1;result.fakeTown=!valid(fakeTown);
 const fakeBatch=copy();stock(fakeBatch).starts+=1;result.fakeBatch=!valid(fakeBatch);
 if(v.record.pending){result.early=act(s,'finish',{resident:v.steward.id,batch:v.record.pending.at})===s;result.staleBatch=act(s,'cancel',{resident:v.steward.id,batch:v.record.pending.at-1})===s}
 if(v.record.sold){result.noSecondSale=act(s,'purchase',{good:v.recipe.output,quote:v.price})===s}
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

  // True ordinary progression through a commissioned town warehouse.
  const view=()=>page.evaluate(()=>window.warehouseView()),record=s=>getCoop(s).publicProject.warehouse;
  const audit=async()=>{const r=await page.evaluate(()=>window.warehouseAudit());assert(Object.values(r).every(Boolean),JSON.stringify(r));};
  for(let n=0;n<8&&(await save()).gold<110;n++)await work();assert((await save()).gold>=110);
  await wait(day(await save())+1,9);await market();for(const [g,n] of [['timber',1],['grain',4],['fish',4]])await buy(g,n);
  await people();await pick('broker');const panel=page.locator('[data-town-warehouse]'),install=panel.locator('[data-warehouse-install]'),select=panel.locator('[data-warehouse-select]'),deposit=amount=>panel.locator('[data-warehouse-deposit="'+amount+'"]'),withdraw=amount=>panel.locator('[data-warehouse-withdraw="'+amount+'"]'),donate=panel.locator('[data-warehouse-donate]'),distribute=panel.locator('[data-warehouse-distribute]'),process=owner=>panel.locator('[data-warehouse-process="'+owner+'"]'),finish=panel.locator('[data-warehouse-finish]'),cancel=panel.locator('[data-warehouse-cancel]');
  await install.scrollIntoViewIfNeeded();await shot('warehouse-setup');assert(await install.isEnabled());const initial=await save();await install.click();const installed=await save();assert.equal(installed.gold,initial.gold-6);assert.equal(installed.goods.timber,initial.goods.timber-1);assert.equal(installed.time,initial.time+2);assert.deepEqual(record(installed).personal,{});
  const depositGood=async(g,amount)=>{await select.selectOption(g);const pre=await save();assert(await deposit(amount).isEnabled());await deposit(amount).click();const post=await save();assert.equal(post.goods[g],pre.goods[g]-amount);assert.equal(record(post).personal[g],(record(pre).personal[g]??0)+amount);};
  const withdrawGood=async(g,amount)=>{await select.selectOption(g);const pre=await save();assert(await withdraw(amount).isEnabled());await withdraw(amount).click();const post=await save();assert.equal(post.goods[g],pre.goods[g]+amount);assert.equal(record(post).personal[g]??0,record(pre).personal[g]-amount);};
  for(const g of ['grain','fish'])await depositGood(g,3);await withdrawGood('grain',1);await depositGood('grain',1);
  for(const g of ['grain','fish']){await select.selectOption(g);const pre=await save();assert(await donate.isEnabled());await donate.click();const post=await save();assert.equal(record(post).town[g],1);assert.equal(record(post).personal[g],record(pre).personal[g]-1);assert.equal(post.goods[g],pre.goods[g]);}
  // Transfer a spare unit to residents without any money or experience.
  await select.selectOption('grain');await donate.click();const gifted=await save();assert.equal(record(gifted).town.grain,2);await distribute.click();const distributed=await save();assert.equal(record(distributed).town.grain,1);assert.equal(record(distributed).distributed.grain,1);assert.equal(distributed.gold,gifted.gold);
  await panel.locator('[data-warehouse-ledger]').scrollIntoViewIfNeeded();await shot('warehouse-stock');await audit();
  await pick('host');const start=await save();assert(await process('personal').isEnabled());await process('personal').click();const locked=await save();assert.equal(locked.gold,start.gold-2);assert.equal(locked.time,start.time+1);assert.equal(record(locked).pending.owner,'personal');assert.equal(record(locked).personal.grain??0,(record(start).personal.grain??0)-1);assert(await finish.isDisabled());await audit();
  assert(await cancel.isEnabled());await cancel.click();const refunded=await save();assert.equal(refunded.gold,locked.gold);assert.equal(record(refunded).personal.grain,record(start).personal.grain);assert.equal(record(refunded).cancelled,1);assert(await process('personal').isDisabled());assert(await process('town').isDisabled());
  const runBatch=async owner=>{await wait(day(await save())+1,9);await people();await pick('host');const pre=await save();assert(await process(owner).isEnabled());await process(owner).click();const pending=await save();assert.equal(pending.gold,pre.gold-2);assert.equal(record(pending).pending.owner,owner);assert.equal(pending.friends[Object.keys(pending.friends).find(k=>k.endsWith('/host'))].dispatchDay,day(pre));await panel.locator('[data-warehouse-production]').scrollIntoViewIfNeeded();await shot('warehouse-processing-'+owner);
   await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),pending);
   await wait(day(pre),pre.time%24+6);await people();await pick('host');assert(await finish.isEnabled(),'batch ready outside lunch at '+(await save()).time%24);const ready=await save();await finish.click();const done=await save();assert.equal(record(done).pending,undefined);assert.equal(record(done)[owner].ration??0,(record(ready)[owner].ration??0)+1);assert.equal(done.goods.ration,ready.goods.ration);return done;};
  await runBatch('personal');await pick('broker');await withdrawGood('ration',1);assert.equal(record(await save()).personalBatches,1);
  const completed=await runBatch('town');assert.equal(record(completed).town.ration,1);assert.equal(record(completed).townBatches,1);
  await market();const shelf=page.locator('[data-warehouse-market]'),purchase=shelf.locator('[data-warehouse-buy]');await purchase.waitFor();assert(await purchase.isEnabled());const v=await view();assert(v.price<=v.normal);await shelf.scrollIntoViewIfNeeded();await shot('warehouse-market');
  const preBuy=await save();await purchase.click();const sale=await save();assert.equal(sale.gold,preBuy.gold-v.price);assert.equal(sale.goods.ration,preBuy.goods.ration+1);assert.equal(record(sale).town.ration??0,0);assert.equal(record(sale).receipts,v.price);assert.equal(record(sale).sold,1);assert.equal(await shelf.count(),0);await audit();
  await people();await pick('broker');await panel.scrollIntoViewIfNeeded();await shot('warehouse-ledger');assert.equal(Number(await panel.locator('[data-warehouse-expense]').getAttribute('data-warehouse-expense')),12);
  const final=await save(),locale=width===390?'JAPANESE':width===844?'HIRAGANA':'ENGLISH';await click('Title');await mount(locale);await click(locale==='JAPANESE'?/^続きから/:locale==='HIRAGANA'?/^つづきから/:/^Continue/);assert.deepEqual(await save(),final);
  await click(locale==='JAPANESE'?'交流':locale==='HIRAGANA'?'こうりゅう':'People');await click(locale==='JAPANESE'?'住民':locale==='HIRAGANA'?'じゅうみん':'Residents');await pick('broker');await panel.scrollIntoViewIfNeeded();await shot('warehouse-localized');assert.match(await panel.innerText(),locale==='JAPANESE'?/町の共同資材庫/:locale==='HIRAGANA'?/まちの きょうどう しざいこ/:/Civic warehouse/);assert.deepEqual(errors,[]);
  console.log('PASS fresh Envoy civic warehouse, personal custody/return and donation, worker wage/finish/cancel, civic actual market, conservation and save',width,height,locale,v.price);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
