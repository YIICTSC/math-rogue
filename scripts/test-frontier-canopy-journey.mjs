import {resumeLegacyFrontierFixture} from './frontier-legacy-save-fixture.mjs';
import assert from 'node:assert/strict';
import {assertFrontierRegionLayout} from './assert-frontier-region-layout.mjs';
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
import {townAt,dayAt,hourAt,weatherIndexAt} from './src/mini-games/school-trpg/adventure/world';
import {canopyRoute,canopyBridgeOpen,canopyHarvestPlan,canopyNextHarvest,regionCanopyCanDrink} from './src/mini-games/school-trpg/adventure/expeditionRegions';
// Reads actual saved state only. No position, resources, flags, or clock are injected.
window.inspectCanopy=(target)=>{const s=JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0];const open=canopyBridgeOpen(s,s.time);return {biome:townAt(s.location).biome,route:s.regionExpedition?canopyRoute(s.regionExpedition.cell,target,open):null,comparison:canopyRoute(142,86,open)?.length,open,day:dayAt(s.time),hour:hourAt(s.time),weather:weatherIndexAt(s.location,s.time),plan:canopyHarvestPlan(s,target,s.time),forecast:canopyNextHarvest(s,target),canDrink:regionCanopyCanDrink(s)}};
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
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:process.env.SIZES==='portrait'?[[390,844]]:process.env.SIZES==='short'?[[568,320]]:process.env.SIZES==='mobile'?[[390,844],[844,390],[568,320]]:[[1200,850],[390,844],[844,390],[568,320]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  page.setDefaultTimeout(60000);
  // Fix only the creator UUID for repeatable generated terrain; the game itself creates every saved field.
  await page.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a0020';});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const mount=async()=>{await page.goto(url,{waitUntil:'domcontentloaded'});};
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
  const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const click=async name=>btn(name).click();
  const shot=async name=>{
    const overflow=await page.evaluate(()=>{const root=document.querySelector('.sa-app'), main=root?.querySelector('.sa-main');return !root||root.scrollWidth>innerWidth+1||Boolean(main&&main.scrollWidth>main.clientWidth+1);});
    assert.equal(overflow,false,name+' overflow '+width+'×'+height);
    await page.locator('.sa-region-board image').evaluateAll(nodes=>Promise.all([...new Set(nodes.map(el=>el.href.baseVal))].map(src=>{const i=new Image();i.src=src;return i.decode()})));
    if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85});};




  await mount();await btn('New character').waitFor();await click('New character');
  await page.locator('form.sa-create input').first().fill('Rin Canopy Ranger');
  await click('Background');await page.locator('form.sa-create select').first().selectOption('academy');await click('Field Medic');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);await btn('Town life').waitFor();
  const initial=await save(),inspect=target=>page.evaluate(t=>window.inspectCanopy(t),target);
  assert.equal(initial.character.calling,'naturalist');assert(initial.goods.ration>=4);assert.equal((await inspect(170)).biome,'grove');assert.equal((await inspect(170)).weather,2);
  await click('Explore');await click('Town activities');await page.locator('[data-region-open]').click();await page.locator('dialog[open] .sa-region-departure [data-region="canopy"] button').click();
  const view=page.locator('.sa-region-view[data-region="canopy"]');await view.waitFor();await assertFrontierRegionLayout(page);assert.equal(await view.getAttribute('data-region-size'),'15');assert.equal((await save()).regionExpedition.cell,217);
  const closed=(await inspect(86)).comparison;assert.equal(await view.getAttribute('data-canopy-crossings'),'closed');
  const followN=Number(await view.getAttribute('data-region-rendered'));assert(followN>10&&followN<225);await shot('canopy-follow');
  await page.locator('[data-region-zoom]').click();const wideN=Number(await view.getAttribute('data-region-rendered'));assert(wideN>followN&&wideN<225);await page.locator('[data-region-zoom]').click();
  await page.locator('[data-region-overview]').click();assert.equal(await view.getAttribute('data-region-rendered'),'225');assert.equal(await page.locator('[data-canopy-bridge="closed"]').count(),2);const herbArt=page.locator('[data-region-prop="canopyherbbank"] image');assert.equal(await herbArt.count(),1);assert((await herbArt.getAttribute('href')).endsWith('cx-000079.webp'));await herbArt.evaluate(el=>{const im=new Image();im.src=el.href.baseVal;return im.decode()});await shot('canopy-rain-overview');await page.locator('[data-region-overview]').click();
  let steps=0,maxFollow=followN;
  const control=async selector=>{const b=page.locator(selector);await b.scrollIntoViewIfNeeded();const bounds=await b.boundingBox(),shell=await view.boundingBox();assert(bounds&&shell&&bounds.y>=shell.y-1&&bounds.y+bounds.height<=shell.y+shell.height+1,selector+' in panel');return b;};
  const walk=async target=>{
   await page.locator('[data-region-target]').selectOption(String(target));
   for(let count=0;(await save()).regionExpedition.cell!==target&&count<70;count++){
    const info=await inspect(target);assert(info.route?.length);const expected=info.route[0];assert.equal(await page.locator('[data-region-route-dot="'+expected+'"]').count(),1);const before=await save(),next=await control('[data-region-next]');assert(await next.isEnabled());await next.click();const after=await save();assert.equal(after.regionExpedition.cell,expected);assert.equal(after.regionExpedition.steps,before.regionExpedition.steps+1);steps++;const rendered=Number(await view.getAttribute('data-region-rendered'));assert(rendered<225);maxFollow=Math.max(maxFollow,rendered);
   }
   assert.equal((await save()).regionExpedition.cell,target);assert(await page.locator('[data-region-next]').isDisabled());
  };
  await walk(170);let plan=(await inspect(170)).plan;assert.equal(plan.good,'herb');assert.equal(plan.quantity,5);assert(!plan.reason);
  const herbs=(await save()).goods.herb;await (await control('[data-region-gather]')).click();assert.equal((await save()).goods.herb,herbs+5);assert(await page.locator('[data-region-gather]').isDisabled());assert.equal((await save()).regionHistory.canopy,1);await shot('canopy-herbs');
  await page.locator('[data-region-target]').selectOption('86');const fishForecast=(await inspect(86)).forecast;assert(fishForecast>=24);assert(await page.locator('[data-canopy-plan]').isVisible());
  await walk(142);const ration=(await save()).goods.ration;await (await control('[data-region-camp]')).click();assert.equal((await save()).goods.ration,ration-1);
  while((await inspect(86)).day===1||(await inspect(86)).hour<6){const time=(await save()).time;await (await control('[data-region-canopy-wait]')).click();assert.equal((await save()).time,time+1);}
  const morning=await inspect(86);assert.equal(morning.day,2);assert.equal(morning.weather,0);assert(morning.open);assert(morning.comparison<closed);assert.equal(await view.getAttribute('data-canopy-crossings'),'open');await page.locator('[data-region-overview]').click();assert.equal(await page.locator('[data-canopy-bridge="open"]').count(),2);await shot('canopy-clear-overview');await page.locator('[data-region-overview]').click();
  const overnight=await save();await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),overnight);await view.waitFor();
  await walk(86);plan=(await inspect(86)).plan;assert.equal(plan.good,'fish');assert.equal(plan.quantity,3);assert(!plan.reason);const fish=(await save()).goods.fish;await (await control('[data-region-gather]')).click();assert.equal((await save()).goods.fish,fish+3);assert.equal((await save()).regionHistory.canopy,2);assert(await page.locator('[data-region-gather]').isDisabled());await shot('canopy-fish');
  await walk(82);if((await inspect(86)).canDrink)await (await control('[data-region-canopy-drink]')).click();await (await control('[data-region-camp]')).click(); // north spring after fishing
  while((await inspect(170)).hour<6||(await inspect(170)).hour>=19){await (await control('[data-region-canopy-wait]')).click();}
  await walk(142);await (await control('[data-region-camp]')).click();await walk(217);await (await control('[data-region-return]')).click();const final=await save();assert.equal(final.regionExpedition,undefined);assert.equal(final.defeats,0);assert.equal(final.goods.herb,herbs+5);assert.equal(final.goods.fish,fish+3);
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),final);assert.deepEqual(errors,[]);console.log('PASS fresh Field Medic canopy',width,height,'moves',steps,'follow/zoom/max',followN,wideN,maxFollow,'rain-to-clear',closed,'>',morning.comparison,'daily herb/fish, save/return');await page.close();
 }
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
