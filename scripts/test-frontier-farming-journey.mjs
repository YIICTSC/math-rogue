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
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:process.env.SIZES==='portrait'?[[390,844]]:[[320,568],[1200,850],[390,844],[844,390],[568,320]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  page.setDefaultTimeout(60000);
  // Fix only the creator UUID for repeatable generated terrain; the game itself creates every saved field.
  await page.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942';});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const mount=async()=>{await page.goto(url,{waitUntil:'domcontentloaded'});};
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
  const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const click=async name=>btn(name).click();
  // Road travel changes the entire rendered field. Verify a real click at the
  // visible button center and then the arrival/save, not unrelated navigation.
  const roadStep=async name=>{
    const target=btn(name);await target.scrollIntoViewIfNeeded();
    assert(await target.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'road button center blocked '+name);
    await target.click({noWaitAfter:true});
  };
  const shot=async name=>{
    const overflow=await page.evaluate(()=>{const root=document.querySelector('.sa-app'), main=root?.querySelector('.sa-main');return !root||root.scrollWidth>innerWidth+1||Boolean(main&&main.scrollWidth>main.clientWidth+1);});
    assert.equal(overflow,false,name+' overflow '+width+'×'+height);
    if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85});};

  await mount();await btn('New character').waitFor();await shot('title'); await click('New character');
  await page.locator('form.sa-create input').first().fill('Mina the Gardener');
  await click('Background');
  await page.locator('form.sa-create select').first().selectOption('forest');
  await click('Field Medic');
  await shot('creator');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  await btn('Town life').waitFor();
  const start=await save();assert.equal(start.character.calling,'naturalist');assert.equal(start.character.origin,'forest');assert.equal(start.revision,0);
  assert.equal(start.goods.vegetable,0);assert.equal(Object.keys(start.workshop).length,0);assert.equal(start.goods.seed,2);
  await click('Town life');
  await page.locator('.sa-panel-navigation').waitFor();
  const tabLabels=await page.locator('.sa-panel-navigation button').evaluateAll(buttons=>buttons.map(button=>{
    const bounds=button.getBoundingClientRect(), range=document.createRange();range.selectNodeContents(button);
    const text=range.getBoundingClientRect();const style=getComputedStyle(button);
    return {label:button.textContent,lines:range.getClientRects().length,whitespace:style.whiteSpace,
      text:[text.left,text.right,text.height],button:[bounds.left,bounds.right,bounds.height],lineHeight:style.lineHeight};
  }));
  assert(tabLabels.every(b=>b.lines===1&&b.text[0]>=b.button[0]-1&&b.text[1]<=b.button[1]+1),'town life tab labels fit without splitting '+JSON.stringify(tabLabels));
  await click(/^Review a lesson/);
  const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');
  await challenge.locator('.basic-challenge-question h3').waitFor();
  const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');
  if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText();
  const sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);
  await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();
  await challenge.waitFor({state:'hidden'});const learned=await save();assert(learned.inspiration>start.inspiration);
  // Earn wages without combat; actual work pays at least 10 G each.
  for(let n=0;n<5&&(await save()).gold<70;n++)await click(/^Work a shift/);
  const earned=await save();assert(earned.gold>=70&&earned.counters.jobs>start.counters.jobs);
  await click('Map');await page.locator('[data-enter-trail]').click();
  const trail=page.locator('[data-trail]');await trail.waitFor();
  const from=await trail.getAttribute('data-trail');
  const move=trail.locator('[data-step][aria-disabled="false"][tabindex="0"]').first();await move.press('Enter');
  await page.waitForFunction(before=>document.querySelector('[data-trail]')?.dataset.trail!==before,from);
  const gather=page.locator('[data-task="gather"],[data-specialty]');
  await gather.click();const gathered=await save();
  assert(gathered.goods.herb>earned.goods.herb&&gathered.time>earned.time);
  await shot('gathered');
  await page.locator('[data-leave-trail]').click();await click('Town life');await click('Market');
  // Buy only the planter timber that was not obtained by real gathering.
  while((await save()).goods.timber<2)await page.locator('[data-good="timber"]').getByRole('button',{name:/^Buy/}).click();
  await click('Home');
  await btn(/^Buy a house with a garden/).waitFor();
  const beforeHome=await save();
  const homeBuy=btn(/^Buy a house with a garden/);assert.equal(await homeBuy.isEnabled(),true);await homeBuy.click();
  const housed=await save(),key=Object.keys(housed.workshop)[0];assert(key);assert(housed.gold<beforeHome.gold);
  assert.equal(housed.workshop[key].level,1);
  await page.locator('[data-open-furniture-catalog]').click();
  const catalog=page.locator('[data-furniture-catalog]');
  await catalog.locator('input[type="search"]').fill('Planter');
  await catalog.locator('[data-catalog-prop="10000140"]').click();
  const chosen=page.locator('[data-selected-furniture="10000140"]');await chosen.waitFor();
  await page.locator('[data-plot="12"]').press('Enter');
  const place=page.locator('[data-yard-primary]').getByRole('button',{name:/^Place/});
  assert.equal(await place.isEnabled(),true);await place.click();
  const placed=await save();assert(placed.workshop[key].plot[12].includes(10000140));
  assert.equal(placed.goods.timber,housed.goods.timber-2);assert.equal(placed.goods.vegetable,0);
  const crop=page.locator('[data-crop-panel]');await crop.locator('summary').first().click();
  assert.equal(await crop.locator('[data-crop-sow="vegetable"]').isEnabled(),true);
  await crop.locator('[data-crop-sow="vegetable"]').click();
  const sowed=await save(), rootCrop=sowed.workshop[key].crops[0];assert.equal(rootCrop.kind,'vegetable');assert.equal(sowed.goods.seed,placed.goods.seed-1);
  assert.equal(await crop.locator('[data-crop-harvest]').isDisabled(),true);
  await shot('sowed');
  // Town-to-town actual road trip while a crop matures, followed by actual rest.
  const arriveAtGate=async direction=>{
    // A road encounter can temporarily intercept arrival. Leave its trail using
    // the real visible control before checking the destination city's entrance.
    await page.locator('[data-leave-trail],[data-city-field]').first().waitFor();
    if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').click();
    const entrance=page.locator('[data-city-field][data-city-at-gate="'+direction+'"]');
    await entrance.waitFor();assert.equal(await entrance.locator('[data-city-road-exit]').isVisible(),true);
    assert.equal(await entrance.locator('[data-city-square]').count(),0,'arrival must not skip the entrance');
  };
  await click('Map');await click('Roads and notes');await roadStep(/^East · /);
  const away=await save();assert.deepEqual(away.location,{...start.location,x:start.location.x+1});assert.deepEqual(away.workshop[key].crops,sowed.workshop[key].crops);
  await arriveAtGate(1);await shot('east-arrival');
  // The destination now opens at its city entrance, not the old road dialog.
  // Re-enter the road map at that entrance and travel west to the same garden.
  await page.locator('[data-city-road-exit]').click();
  await click('Roads and notes');await roadStep(/^West · /);
  await arriveAtGate(3);await shot('west-arrival');
  assert.deepEqual((await save()).location,start.location);
  await click('Town life');await click('Home');
  for(let n=0;n<8&&(await save()).time<rootCrop.ready;n++)await click('Wait eight hours');
  const ready=await save();assert(ready.time>=rootCrop.ready);
  await crop.locator('summary').first().click();
  const harvest=crop.locator('[data-crop-harvest]');assert.equal(await harvest.isEnabled(),true);
  await shot('ripe');await harvest.click();
  const harvested=await save();assert.equal(harvested.workshop[key].crops.length,0);assert(harvested.goods.vegetable>=2);assert(harvested.facilityLedger[key].crops.units===harvested.goods.vegetable);
  await click('Market');await page.locator('[data-good="vegetable"]').getByRole('button',{name:/^Sell/}).click();
  const sold=await save();assert.equal(sold.goods.vegetable,harvested.goods.vegetable-1);assert(sold.gold>harvested.gold);await shot('sold');
  await page.locator('[data-good="meat"]').getByRole('button',{name:/^Buy/}).click();
  const ingredients=await save();assert.equal(ingredients.goods.meat,sold.goods.meat+1);assert(ingredients.gold<sold.gold);
  await click('Meals');await page.getByText(/^Cook regional dishes/).click();
  const dish=page.locator('[data-dish="garden-root-stew"]');
  const cook=dish.getByRole('button',{name:/^Cook/});assert.equal(await cook.isEnabled(),true);
  await cook.click();
  const cooked=await save();assert.equal(cooked.goods.vegetable,ingredients.goods.vegetable-1);assert.equal(cooked.goods.meat,ingredients.goods.meat-1);assert.equal(cooked.journey.meals['garden-root-stew'],1);
  await shot('cooked');
  await dish.getByRole('button',{name:'Eat',exact:true}).click();
  const eaten=await save();assert.equal(eaten.journey.meals['garden-root-stew'],0);assert.equal(eaten.journey.meal.id,'garden-root-stew');assert(eaten.journey.meal.until>eaten.time);
  assert(eaten.journey.tasted.includes('garden-root-stew'));assert.equal(eaten.counters.combats,start.counters.combats);await shot('meal');
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),eaten);
  await btn('Town life').waitFor();await click('Town life');await click('Home');await page.locator('[data-yard-view]').waitFor();await shot('resumed');
  assert.deepEqual(errors,[]);
  console.log(width+'x'+height,'real farming journey',start.time,learned.time,earned.time,gathered.time,sowed.time,away.time,ready.time,harvested.goods.vegetable,sold.gold,eaten.journey.meal.id);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
