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
import {townAt,dayAt,hourAt,weatherIndexAt} from './src/mini-games/school-trpg/adventure/world';
import {riverSite,riverOptions,riverQuote,validRiverRecord} from './src/mini-games/school-trpg/adventure/riverCrossing';
import {landscape,grid} from './src/mini-games/school-trpg/adventure/landscape';
import {ACADEMY_WORLD} from './src/mini-games/school-trpg/adventure/world';
import {defaultCharacter,startAdventure} from './src/mini-games/school-trpg/adventure/state';
import {adventureTransition} from './src/mini-games/school-trpg/adventure/engine';
window.inspectRiver=()=>{const s=JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0];return {biome:townAt(s.location).biome,site:riverOptions(s),day:dayAt(s.time),hour:hourAt(s.time),weather:weatherIndexAt(s.location,s.time)}};
window.riverModel=()=>{let maps=0,sites=0,quotes=0,actions=0,blocked=0;const count={};const ck=(a,m)=>{if(!a)throw Error(m)};
 for(let x=-6;x<=6;x++)for(let y=-6;y<=6;y++){const place={world:ACADEMY_WORLD,x,y},biome=townAt(place).biome,field=landscape(biome,x,y),site=riverSite(place,field);maps++;count[biome]??=0;if(!site)continue;sites++;count[biome]++;ck(field.available(site.a)&&field.available(site.b)&&site.water.every(c=>field.pond.includes(c)&&!field.available(c)),'preserve base terrain');ck(site.detour===field.path(site.a,site.b).length&&site.detour>=site.water.length+5,'shortcut real');ck(grid(site.a).y===grid(site.b).y,'opposite bank');
  if(count[biome]>4)continue;
  for(const day of [1,8,15,22])for(const hour of [5,8,12,17,19]){const time=(day-1)*24+hour,original=startAdventure({...defaultCharacter(),name:'River test'},'river-test');original.location=place;original.time=time;original.lastMealAt=time;original.frontier.hydration=time;original.goods.timber=4;
   const options=riverOptions(original,site);for(const o of options.options){quotes++;const action={type:'river-cross',from:site.a,to:site.b,time,method:o.method,event:false};const after=adventureTransition(original,action);if(o.ready){actions++;ck(after!==original&&after.time===time+o.hours&&after.fatigue===original.fatigue+o.fatigue,'real crossing costs');ck(after.goods.timber===original.goods.timber-o.cost+(o.good==='timber'?o.amount:0),'actual timber');ck(after.goods[o.good]===original.goods[o.good]+o.amount-(o.good==='timber'?o.cost:0),'actual resource');ck(after.riverTrail.cell===site.b&&validRiverRecord(after.fieldwork.rivers[biome],biome,after.time,()=>true),'arrival receipt');const forged={...after.fieldwork.rivers[biome],to:site.a};ck(!validRiverRecord(forged,biome,after.time,()=>true),'forged arrival rejected');const next=riverOptions(after,site);ck(next.done,'no second reward');if(next.options.find(q=>q.method===o.method)?.ready){const back=adventureTransition(after,{...action,from:site.b,to:site.a,time:after.time});ck(back.riverTrail.cell===site.a&&back.fieldwork.rivers[biome].amount===0,'return without duplicate');}}else{blocked++;ck(after===original,'closed crossing rejects')}ck(adventureTransition(original,{...action,time:time+1})===original&&adventureTransition(original,{...action,from:12})===original,'stale and wrong bank reject');}
  }
 }return {maps,sites,quotes,actions,blocked,count};};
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
  const shot=async name=>{const overflow=await page.evaluate(()=>{const root=document.querySelector('.sa-app'),main=root?.querySelector('.sa-main');return !root||root.scrollWidth>innerWidth+1||Boolean(main&&main.scrollWidth>main.clientWidth+1)});assert.equal(overflow,false,name+' overflow');if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85})};
  const inspect=()=>page.evaluate(()=>window.inspectRiver());
  const walk=async target=>{const sel=page.locator('[data-trail-destination]');await sel.selectOption(String(target));await page.locator('[data-trail-follow]').click();await page.locator('[data-trail="'+target+'"]').waitFor();};
  const trail=async()=>{await click('Map');const enter=page.locator('[data-enter-trail]'),field=page.locator('[data-trail]');await enter.or(field).first().waitFor();if(await enter.isVisible())await enter.click();await field.waitFor();};
  const wait=async target=>{while((await save()).time<target){const pre=await save();await click('Town life');if(pre.time-pre.lastMealAt>=16){await click('Meals');const meal=btn(/^Get a hot meal at the inn/);if(await meal.isEnabled()){await meal.click();continue;}}await click('Home');if(target-pre.time>=8)await click('Wait eight hours');else await click(/^Rest on a bench/);}};
  await mount();await btn('New character').waitFor();await click('New character');
  await page.locator('form.sa-create input').first().fill('Rin Canopy Ranger');
  await click('Background');await page.locator('form.sa-create select').first().selectOption('academy');await click('Field Medic');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);await btn('Town life').waitFor();
  const initial=await save();assert.equal(initial.revision,0);assert.equal(initial.character.calling,'naturalist');
  if(width===1200){const model=await page.evaluate(()=>window.riverModel());assert.equal(model.maps,169);assert(model.sites>150&&model.quotes===960&&model.actions>200&&model.blocked>200&&Object.values(model.count).every(n=>n>10));console.log('PASS river geography/model',model);}
  const start=await inspect();assert.equal(start.biome,'grove');assert(start.site,'ordinary generated river crossing');assert(!start.site.options[0].ready&&start.site.options[1].ready);
  await trail();await page.locator('[data-overview]').click();assert.equal(await page.locator('[data-river-status="high"]').count(),1);await shot('river-rain-overview');await page.locator('[data-overview]').click();await walk(start.site.a);const panel=page.locator('[data-river-panel]');await panel.waitFor();assert(await page.locator('[data-river-method="ford"]').isDisabled());assert(await page.locator('[data-river-method="secure"]').isEnabled());await shot('river-bank-rain');
  const secureBefore=await save(),q=start.site.options[1];await page.locator('[data-river-method="secure"]').click();await page.locator('[data-trail="'+start.site.b+'"]').waitFor();const crossed=await save();assert.equal(crossed.time,secureBefore.time+q.hours);assert.equal(crossed.goods.timber,secureBefore.goods.timber-1+(q.good==='timber'?q.amount:0));assert.equal(crossed.goods[q.good],secureBefore.goods[q.good]+q.amount-(q.good==='timber'?1:0));assert.equal(crossed.riverTrail.cell,start.site.b);assert((await inspect()).site.done);await shot('river-secure-arrival');
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),crossed);await trail();await page.locator('[data-trail="'+start.site.b+'"]').waitFor();
  await page.locator('[data-center-trail]').click();await page.locator('[data-trail="12"]').waitFor();assert.equal((await save()).riverTrail,undefined);await page.locator('[data-leave-trail]').click();await wait(30);
  const morning=await inspect();assert.equal(morning.day,2);assert.equal(morning.weather,0);assert(morning.site.options[0].ready);await trail();await page.locator('[data-overview]').click();await shot('river-clear-overview');await page.locator('[data-overview]').click();await walk(morning.site.a);const ford=morning.site.options[0],before=await save();await page.locator('[data-river-method="ford"]').click();await page.locator('[data-trail="'+morning.site.b+'"]').waitFor();const after=await save();assert.equal(after.goods[ford.good],before.goods[ford.good]+ford.amount);assert.equal(after.time,before.time+1);assert.equal(after.fatigue,before.fatigue+ford.fatigue);assert.equal(after.riverTrail.cell,morning.site.b);await shot('river-ford-arrival');
  await page.locator('[data-center-trail]').click();await page.locator('[data-trail="12"]').waitFor();await page.locator('[data-leave-trail]').click();const final=await save();assert.equal(final.riverTrail,undefined);assert.equal(final.defeats,0);await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),final);assert.deepEqual(errors,[]);console.log('PASS fresh Field Medic river',width,height,'detour',morning.site.detour,'crossing',morning.site.water.length+1,'rain timber and clear ford, daily reward, save/return');await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
