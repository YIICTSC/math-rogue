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
import {townAt} from './src/mini-games/school-trpg/adventure/world';
import {aqueductRoute,regionAqueductCanDrink} from './src/mini-games/school-trpg/adventure/expeditionRegions';
// Reads actual saved state only. No position, resources, flags, or clock are injected.
window.inspectAqueduct=(target)=>{const s=JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0];return {biome:townAt(s.location).biome,route:s.regionExpedition?aqueductRoute(s.regionExpedition.cell,target,s.regionExpedition.secured):null,canDrink:regionAqueductCanDrink(s)}};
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
  await page.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a0004';});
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



  await mount();await btn('New character').waitFor();await click('New character');
  await page.locator('form.sa-create input').first().fill('Rin Aqueduct Explorer');
  await click('Background');await page.locator('form.sa-create select').first().selectOption('academy');await click('Gearwright');await click('Attributes');
  await click('Presence −');await click('Presence −');await click('Insight ＋');await click('Insight ＋');
  await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);await btn('Town life').waitFor();
  const fresh=await save();assert.equal(fresh.character.stats.insight,4);assert.equal(fresh.character.calling,'artisan');assert(fresh.goods.ration>=4&&fresh.goods.ore>=2);assert.equal((await page.evaluate(()=>window.inspectAqueduct(241))).biome,'academy');
  await click('Explore');await click('Town activities');await page.locator('[data-region-open]').click();await page.locator('dialog[open] .sa-region-departure [data-region="aqueduct"] button').click();
  const view=page.locator('.sa-region-view[data-region="aqueduct"]');await view.waitFor();await assertFrontierRegionLayout(page);assert.equal(await view.getAttribute('data-region-size'),'17');assert.equal((await save()).regionExpedition.cell,280);
  const followN=Number(await view.getAttribute('data-region-rendered'));assert(followN<210&&followN>10,'follow culling');await shot('aqueduct-follow');
  await page.locator('[data-region-zoom]').click();const wideN=Number(await view.getAttribute('data-region-rendered'));assert(wideN>followN&&wideN<289);await page.locator('[data-region-zoom]').click();
  await page.locator('[data-region-overview]').click();assert.equal(await view.getAttribute('data-region-rendered'),'289');for(const [kind,asset,count] of [['sluice','cx-000069.webp',2],['stele','cx-000070.webp',1]]){const props=page.locator('[data-region-prop="'+kind+'"] image');assert.equal(await props.count(),count);for(const prop of await props.all()){assert((await prop.getAttribute('href')).endsWith(asset));await prop.evaluate(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()});}}await shot('aqueduct-overview');await page.locator('[data-region-overview]').click();
  const route=target=>page.evaluate(t=>window.inspectAqueduct(t),target);
  let steps=0,maxFollow=followN;
  const control=async selector=>{const b=page.locator(selector);await b.scrollIntoViewIfNeeded();const bounds=await b.boundingBox(),shell=await view.boundingBox();assert(bounds&&shell&&bounds.y>=shell.y-1&&bounds.y+bounds.height<=shell.y+shell.height+1,selector+' in expedition panel');return b;};
  const walk=async target=>{
   await page.locator('[data-region-target]').selectOption(String(target));let previous=await route(target);
   assert(previous.route!==null);for(const expected of previous.route){
    const info=await route(target);assert.equal(info.route[0],expected);assert.equal(await page.locator('[data-region-route-dot="'+expected+'"]').count(),1);const before=await save(),next=await control('[data-region-next]');assert(await next.isEnabled());await next.click();const after=await save();
    assert.equal(after.regionExpedition.cell,expected);assert.equal(after.regionExpedition.steps,before.regionExpedition.steps+1);steps++;const rendered=Number(await view.getAttribute('data-region-rendered'));assert(rendered<289);maxFollow=Math.max(maxFollow,rendered);
   }
   assert.equal((await save()).regionExpedition.cell,target);assert(await page.locator('[data-region-next]').isDisabled());
  };
  await walk(241);await (await control('[data-region-observe]')).click();assert.deepEqual((await save()).regionDiscoveries.aqueduct,[241]);await shot('aqueduct-lower');
  await walk(263);const rations=(await save()).goods.ration;await (await control('[data-region-camp]')).click();assert.equal((await save()).goods.ration,rations-1);
  await walk(229);const longer=(await route(161)).route.length;const focus=(await save()).focus;await (await control('[data-region-gate-study="212"]')).click();assert.equal((await save()).focus,focus-2);assert((await route(161)).route.length<longer);await shot('aqueduct-lowergate');
  await walk(178);if((await route(161)).canDrink){await (await control('[data-region-aqueduct-drink]')).click();assert.equal((await save()).frontier.hydration,(await save()).time);}
  await walk(161);await (await control('[data-region-observe]')).click();assert.deepEqual((await save()).regionDiscoveries.aqueduct,[161,241]);
  await walk(127);const bottom=(await save()).goods.ore;await (await control('[data-region-gate-materials="110"]')).click();assert.equal((await save()).goods.ore,bottom-2);await shot('aqueduct-uppergate');
  const opened=await save();await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),opened);await view.waitFor();
  await walk(76);await (await control('[data-region-camp]')).click();
  await walk(47);await (await control('[data-region-observe]')).click();assert.deepEqual((await save()).regionDiscoveries.aqueduct,[47,161,241]);await shot('aqueduct-upper');
  await walk(25);const relics=(await save()).goods.relic;await (await control('[data-region-gather]')).click();assert.equal((await save()).goods.relic,relics+2);assert(await page.locator('[data-region-gather]').isDisabled());await shot('aqueduct-relic');
  await walk(76);await (await control('[data-region-camp]')).click();await walk(178);await (await control('[data-region-camp]')).click();await walk(280);
  await (await control('[data-region-return]')).click();const final=await save();assert.equal(final.regionExpedition,undefined);assert.deepEqual(final.regionDiscoveries.aqueduct,[47,161,241]);assert.equal(final.defeats,0);
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),final);assert.deepEqual(errors,[]);console.log('PASS fresh Gearwright aqueduct',width,height,'steps',steps,'follow/zoom cells',followN,wideN,'max follow',maxFollow,'landmarks, skill and ore, camp, relic, exact save return');await page.close();
 }
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
