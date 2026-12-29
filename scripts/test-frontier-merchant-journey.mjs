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
import {townAt,atOffset,addressKey} from './src/mini-games/school-trpg/adventure/world';
import {marketPrice} from './src/mini-games/school-trpg/adventure/life';
import {freightOffer,freightPay,freightHere,FREIGHT_REGIONS} from './src/mini-games/school-trpg/adventure/trailFreight';
// Read-only inspection of the real committed save. All changes are normal UI actions.
window.inspectMerchant=()=>{
 const s=JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0];
 const origin=townAt(s.location),freight=freightOffer(s),good=FREIGHT_REGIONS[origin.biome].good;
 return {biome:origin.biome,good,freight,pay:freightPay(FREIGHT_REGIONS[origin.biome]),buy:marketPrice(s,good,false),
  directions:[0,1,2,3].map(i=>({loc:atOffset(s.location,i),biome:townAt(atOffset(s.location,i)).biome})),
  sell:Object.fromEntries(Object.keys(s.goods).map(k=>[k,marketPrice(s,k,true)])),carrying:freightHere(s),key:addressKey(s.location)};
};
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="ENGLISH" onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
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
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:process.env.SIZES==='portrait'?[[390,844]]:[[1200,850],[390,844],[844,390],[568,320]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  page.setDefaultTimeout(20000);
  // Fix only the creator UUID for repeatable generated terrain; the game itself creates every saved field.
  await page.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942';});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const mount=async()=>{await page.goto(url,{waitUntil:'domcontentloaded'});};
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
  const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const click=async name=>btn(name).click();
  const shot=async name=>{
    const overflow=await page.evaluate(()=>{const root=document.querySelector('.sa-app'), main=root?.querySelector('.sa-main');return !root||root.scrollWidth>innerWidth+1||Boolean(main&&main.scrollWidth>main.clientWidth+1);});
    assert.equal(overflow,false,name+' overflow '+width+'×'+height);
    if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85});};


  const inspect=()=>page.evaluate(()=>window.inspectMerchant());
  const closeDialog=()=>page.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
  const directions=['North','East','South','West'];
  const travel=async(index)=>{
    await click('Map');
    if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').click();
    await click('Roads and notes');await click(new RegExp('^'+directions[index]+' · '));
    await page.locator('[data-city-field],[data-trail]').first().waitFor();
    if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').click();
    await page.locator('[data-city-at-gate='+JSON.stringify(String(index))+']').waitFor();
  };
  const openMarket=async()=>{await click('Town life');await click('Market');};
  const openTrail=async()=>{await click('Map');if(!await page.locator('[data-trail]').isVisible())await page.locator('[data-enter-trail]').click();await page.locator('[data-trail]').waitFor();};

  await mount();await btn('New character').waitFor();await shot('title');await click('New character');
  await page.locator('form.sa-create input').first().fill('Mina the Courier');
  await click('Background');await page.locator('form.sa-create select').first().selectOption('harbor');
  await click('Tide Courier');await shot('creator');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  await btn('Town life').waitFor();
  const start=await save(),startInfo=await inspect();assert.equal(start.character.calling,'captain');assert.equal(start.character.origin,'harbor');assert.equal(start.revision,0);
  assert.equal(start.goods.fish,4);assert.equal(start.gold,44);assert.equal(start.counters.trades,0);
  await click('Town life');await click(/^Review a lesson/);
  const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');
  await challenge.locator('.basic-challenge-question h3').waitFor();
  const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');
  if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText();
  const sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);
  await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();
  await challenge.waitFor({state:'hidden'});const learned=await save();assert(learned.inspiration>start.inspiration);
  await click(/^Work a shift/);
  const earned=await save();assert(earned.gold>learned.gold&&earned.counters.jobs===learned.counters.jobs+1);assert(earned.time>learned.time);
  // Gather a genuinely new resource along a neighboring walkable tile, then sell it.
  await openTrail();
  const trail=page.locator('[data-trail]'),from=await trail.getAttribute('data-trail');
  await trail.locator('[data-step][aria-disabled="false"][tabindex="0"]').first().press('Enter');
  await page.waitForFunction(before=>document.querySelector('[data-trail]')?.dataset.trail!==before,from);
  await page.locator('[data-task="gather"],[data-specialty]').click();
  const gathered=await save();const freshGood=Object.keys(gathered.goods).find(k=>gathered.goods[k]>earned.goods[k]);
  assert(freshGood);assert(gathered.time>earned.time);await shot('gathered');
  await page.locator('[data-leave-trail]').click();await openMarket();
  const gatheredPrice=(await inspect()).sell[freshGood],beforeSale=await save();
  const sell=page.locator('[data-good="'+freshGood+'"]').getByRole('button',{name:/^Sell/});
  assert.equal(Number((await sell.innerText()).match(/\d+/)[0]),gatheredPrice);
  await sell.click();const sold=await save();
  assert.equal(sold.goods[freshGood],beforeSale.goods[freshGood]-1);
  assert.equal(sold.gold,beforeSale.gold+gatheredPrice);assert.equal(sold.counters.trades,beforeSale.counters.trades+1);await shot('sold');

  // Carry a commission to an actual adjacent town rather than use a simulated route.
  await click('Explore');await click('Town activities');await click(/^Commissions/);
  const boardWindow=page.locator('dialog[open]'),order=boardWindow.getByRole('button',{name:'Accept · Carry a sealed letter',exact:true});
  await order.waitFor();const quoted=Number((await order.innerText()).match(/\d+/)[0]);await order.click();
  const accepted=await save(),mission=accepted.mission;assert.equal(mission.kind,'delivery');assert.deepEqual(mission.from,accepted.location);assert.equal(quoted,mission.reward+10);assert.equal(Number(await boardWindow.locator('[data-commission-payout]').getAttribute('data-commission-payout')),quoted);
  assert.equal(await btn('Collect reward').isDisabled(),true);await shot('commission');
  await closeDialog();
  const dir=(await inspect()).directions.findIndex(d=>d.loc.x===mission.target.x&&d.loc.y===mission.target.y);assert(dir>=0);
  const originAddress=accepted.location;await travel(dir);
  const arrived=await save();assert.deepEqual(arrived.location,mission.target);assert(arrived.time>accepted.time);
  await click('Explore');await click('Town activities');await click(/^Commissions/);assert.equal(await btn('Collect reward').isEnabled(),true);await btn('Collect reward').click();
  const rewarded=await save();assert.equal(rewarded.gold-arrived.gold,quoted);assert.equal(rewarded.gold,arrived.gold+mission.reward+10);assert.equal(rewarded.counters.contracts,accepted.counters.contracts+1);
  assert.equal(rewarded.mission,null);assert(rewarded.fulfilled.includes(mission.id));await shot('commission-paid');await closeDialog();
  // Ensure merchant has actually crossed a biome, not merely another same-biome town.
  let destination=await inspect();
  if(destination.biome===startInfo.biome){
    const next=destination.directions.findIndex(d=>d.biome!==startInfo.biome);assert(next>=0,'no different biome reachable on road');await travel(next);destination=await inspect();
  }
  assert.notEqual(destination.biome,startInfo.biome);assert.notDeepEqual((await save()).location,originAddress);
  // Buy two real goods at the destination market for the local freight contract.
  await openMarket();const beforePurchase=await save(),purchaseInfo=await inspect();let priceTotal=0;
  for(let n=0;n<2;n++){
    const q=await inspect(),buy=page.locator('[data-good="'+q.good+'"]').getByRole('button',{name:/^Buy/});
    assert.equal(Number((await buy.innerText()).match(/\d+/)[0]),q.buy);assert.equal(await buy.isEnabled(),true);
    priceTotal+=q.buy;await buy.click();
  }
  const purchased=await save();assert.equal(purchased.gold,beforePurchase.gold-priceTotal);assert.equal(purchased.goods[purchaseInfo.good],beforePurchase.goods[purchaseInfo.good]+2);
  assert.equal(purchased.counters.trades,beforePurchase.counters.trades+2);await shot('purchase');
  await openTrail();const offer=(await inspect()).freight;assert(offer&&offer.spec.good===purchaseInfo.good);
  const freightRoute=page.locator('[data-freight-route]');await freightRoute.click();
  await page.locator('[data-trail="'+offer.start+'"]').waitFor();await freightRoute.click();await page.locator('[data-freight-panel="depot"]').waitFor();await shot('depot');
  await page.locator('[data-freight-accept]').click();await page.locator('[data-freight-carrying]').waitFor();
  const loaded=await save(),load=(await inspect()).carrying;assert(load);assert.equal(loaded.goods[purchaseInfo.good],purchased.goods[purchaseInfo.good]-2);
  assert.equal(loaded.time,purchased.time+1);assert.equal(loaded.gold,purchased.gold);assert.equal(load.steps,0);
  // Save/reload through the real title screen while loaded; a partial actual walk also persists.
  await freightRoute.click();
  await page.waitForFunction(()=>{const r=window.inspectMerchant().carrying;return r&&r.steps>=2&&r.cell!==r.destination;});
  await click('Title');const interrupted=await save();const interruptedRecord=interrupted.fieldwork.freights[destination.biome];assert(interruptedRecord.steps>=2);
  await mount();await click(/^Continue/);assert.deepEqual(await save(),interrupted);
  await openTrail();await page.locator('[data-trail="'+interruptedRecord.cell+'"]').waitFor();await shot('cargo-resumed');
  if(interruptedRecord.cell!==load.destination){await freightRoute.click();await page.locator('[data-trail="'+load.destination+'"]').waitFor();}
  await freightRoute.click();await page.locator('[data-freight-panel="receiver"]').waitFor();
  const reached=await save(),reachedRecord=(await inspect()).carrying;assert(reachedRecord.steps>=6);assert.equal(reachedRecord.cell,load.destination);
  assert.equal(reached.time,loaded.time+Math.floor(reachedRecord.steps/4));assert(reached.time<=load.deadline);
  await shot('receiver');await page.locator('[data-freight-deliver]').click();await page.locator('[data-freight-done]').waitFor();
  const delivered=await save(),actual=delivered.fieldwork.freights[destination.biome];assert.equal(actual.status,'delivered');
  assert.equal(delivered.gold,purchased.gold+purchaseInfo.pay);assert.equal(delivered.gold,beforePurchase.gold+purchaseInfo.pay-priceTotal);
  assert(purchaseInfo.pay>priceTotal,'freight must yield a positive market-to-delivery margin');
  assert.equal(delivered.time,reached.time+1);assert.equal(delivered.goods[purchaseInfo.good],beforePurchase.goods[purchaseInfo.good]);assert.equal(delivered.counters.combats,start.counters.combats);
  await shot('paid');await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),delivered);
  await btn('Map').waitFor();await openMarket();await shot('resumed');
  assert.deepEqual(errors,[]);
  console.log(width+'x'+height,'real courier journey',startInfo.biome+'→'+destination.biome,'hours',start.time,learned.time,earned.time,sold.time,arrived.time,rewarded.time,loaded.time,delivered.time,'letter',mission.reward+10,'freight',purchaseInfo.good,priceTotal,purchaseInfo.pay,'net',purchaseInfo.pay-priceTotal,'steps',actual.steps,'gold',start.gold,delivered.gold);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
