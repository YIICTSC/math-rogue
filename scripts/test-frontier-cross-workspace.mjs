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
 const sizes=[[320,568,'ENGLISH'],[390,844,'JAPANESE'],[568,320,'HIRAGANA'],[844,390,'ENGLISH'],[1200,850,'JAPANESE']];
 for(const [width,height,language] of sizes.filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').map(Number).includes(w))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'});
  page.setDefaultTimeout(60000);
  await page.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942';});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
  const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const nav=i=>page.locator('.sa-nav button').nth(i),panel=i=>page.locator('.sa-panel-navigation button').nth(i);
  const shot=async name=>{if(!shots)return;await page.evaluate(async()=>{
   const sources=new Set([...document.querySelectorAll('img,image')].filter(el=>{const b=el.getBoundingClientRect();return b.width>0&&b.height>0&&b.right>0&&b.bottom>0&&b.left<innerWidth&&b.top<innerHeight;}).map(el=>el instanceof HTMLImageElement?el.currentSrc||el.src:el.getAttribute('href')).filter(Boolean));
   await Promise.all([...sources].map(async src=>{const im=new Image();im.src=src;try{await im.decode()}catch{/* existing asset absence is covered by the art tests */}}));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'-'+language+'.jpg',type:'jpeg',quality:86});};
  const target=async(el,min=24)=>{
    await el.scrollIntoViewIfNeeded();
    await el.evaluate(async n=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    const r=await el.evaluate(n=>{const b=n.getBoundingClientRect(),at=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,w:b.width,h:b.height,hit:n.contains(at),text:n.textContent?.slice(0,70),at:at?.outerHTML.slice(0,130)}});
    assert(r.hit&&r.w>=min&&r.h>=min&&r.left>=-.5&&r.top>=-.5&&r.right<=width+1&&r.bottom<=height+1, 'real control center '+width+'x'+height+' '+JSON.stringify(r));return r;
  };
  const tap=async(el,min=24)=>{await target(el,min);if(width<1200)await el.tap({noWaitAfter:true});else await el.click({noWaitAfter:true});};
  const overflow=async(tag)=>assert(await page.evaluate(()=>{const a=document.querySelector('.sa-app'),m=document.querySelector('.sa-main');return !!a&&a.scrollWidth<=a.clientWidth+1&&(!m||m.scrollWidth<=m.clientWidth+1)}),tag+' layout overflow');
  const inspectGuide=async()=>{const r=await page.evaluate(()=>{const box=n=>{const b=n.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom}};const guide=box(document.querySelector('[data-trail-navigator]')),pane=box(document.querySelector('[data-trail-actions]')),select=document.querySelector('[data-trail-destination]');return {guide,pane,select:select.getBoundingClientRect().width,intersection:guide.left<pane.right-1&&guide.right>pane.left+1&&guide.top<pane.bottom-1&&guide.bottom>pane.top+1};});assert(!r.intersection&&r.select>=52,'guide and action dock must stay separate '+JSON.stringify(r));};
  const inspectHero=async()=>{if(width>460||width>height)return;const r=await page.evaluate(()=>{
   const g=document.querySelector('[data-trail-actor=hero]'),v=g?.querySelector('svg'),m=g?.getScreenCTM();if(!v||!m)return null;const a=new DOMPoint(v.x.baseVal.value,v.y.baseVal.value).matrixTransform(m),b=new DOMPoint(v.x.baseVal.value+v.width.baseVal.value,v.y.baseVal.value+v.height.baseVal.value).matrixTransform(m);const box=n=>{const x=n.getBoundingClientRect();return {l:x.left,r:x.right,t:x.top,b:x.bottom}};const actor={l:a.x,r:b.x,t:a.y,b:b.y},stage=box(document.querySelector('[data-trail]')),hud=[...document.querySelectorAll('.sa-trail-tools,.sa-trail-movement,[data-trail-navigator],[data-trail-actions]')].map(box);return {actor,stage,hud,occluded:hud.some(r=>actor.l<r.r-1&&actor.r>r.l+1&&actor.t<r.b-1&&actor.b>r.t+1)};
  });assert(r&&!r.occluded&&r.actor.l>=r.stage.l-1&&r.actor.r<=r.stage.r+1&&r.actor.t>=r.stage.t-1&&r.actor.b<=r.stage.b+1,'hero must remain visible '+JSON.stringify(r));};
  const mount=async(lang)=>page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});
  await mount('ENGLISH');await button('New character').click();await page.locator('form.sa-create input').first().fill('Akira the Gearwright');await button('Background').click();await button('Gearwright').click();await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  const initial=await save();assert.equal(initial.character.calling,'artisan');
  if(language!=='ENGLISH'){await page.locator('.sa-status>button').first().click();await mount(language);await page.locator('.sa-frontier-journeys>button.sa-primary').first().click();await page.locator('.sa-nav').waitFor();assert.deepEqual(await save(),initial);}
  await tap(nav(1));await overflow('world map');await shot('world-nearby');
  const atlasName=language==='ENGLISH'?'Atlas':language==='HIRAGANA'?'こういきちず':'広域地図';
  const nearbyName=language==='ENGLISH'?'Nearby towns':language==='HIRAGANA'?'まわりの まち':'周辺の町';
  await tap(button(atlasName));await page.locator('.sa-atlas').waitFor();await overflow('world atlas');await target(page.locator('.sa-atlas [data-here]'));await shot('world-atlas');await tap(button(nearbyName));
  const cpu=await page.context().newCDPSession(page);if(width===320||width===568)await cpu.send('Emulation.setCPUThrottlingRate',{rate:2});

  await tap(page.locator('[data-enter-trail]'));const trail=page.locator('[data-trail]');await trail.waitFor();await overflow('trail');
  const start=Number(await trail.getAttribute('data-trail'));await inspectGuide();await shot('trail-guide');
  const choices=await page.locator('[data-trail-destination] option').evaluateAll(v=>v.map(el=>({id:el.value,name:el.textContent})).filter(v=>v.id!==''));

  const destination=choices.find(v=>Number(v.id)!==start&&v.name?.match(/(East|North|South|West|東|西|南|北|ひがし|きた|みなみ|にし)/))??choices.filter(v=>Number(v.id)!==start).at(-1);
  assert(destination);const selectBounds=await target(page.locator('[data-trail-destination]'));assert(selectBounds.w>=52,'route selector must expose a usable label');console.log('route selector width',width,selectBounds.w);await page.locator('[data-trail-destination]').selectOption(destination.id);await inspectGuide();
  if(await page.locator('[data-trail-follow]').isEnabled()){await tap(page.locator('[data-trail-follow]'));await page.locator('[data-trail="'+destination.id+'"]').waitFor();await page.locator('[data-trail-guide-status=arrived]').waitFor();}
  else {const step=page.locator('[data-trail-move]:not(:disabled)').first();await tap(step);await page.waitForFunction(i=>Number(document.querySelector('[data-trail]')?.dataset.trail)!==i,start);}
  const arrived=await trail.getAttribute('data-trail');assert.notEqual(Number(arrived),start);const facing=await page.locator('[data-trail-hero-face]').getAttribute('data-trail-hero-face');const guide=await page.locator('[data-trail-destination]').inputValue();const fieldSave=await save();
  await overflow('deep trail');await inspectGuide();await inspectHero();await shot('deep-trail');await tap(nav(4));await page.locator('.sa-equipment').waitFor();await overflow('gear equipped');await shot('gear-inspect');
  await tap(nav(1));const retained=await page.locator('[data-trail]').getAttribute('data-trail',{timeout:3000}).catch(()=>null);console.log('resume',width,arrived,retained);await inspectHero();await shot('trail-return');assert.equal(retained,arrived,'gear inspection should not unexpectedly abandon a field position');
  assert.equal(await page.locator('[data-trail-hero-face]').getAttribute('data-trail-hero-face'),facing);assert.equal(await page.locator('[data-trail-destination]').inputValue(),guide);assert.deepEqual(await save(),fieldSave);
  await tap(nav(5));await tap(nav(1));await page.locator('[data-trail="'+arrived+'"]').waitFor();assert.deepEqual(await save(),fieldSave);
  const harvest=page.locator('[data-task]:not(:disabled)').first();assert(await harvest.isEnabled());const priorGather=await save();await tap(harvest);await page.waitForFunction(r=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>r,priorGather.revision);
  const gathered=await save();assert(gathered.time>priorGather.time);assert(Object.keys(gathered.goods).some(k=>gathered.goods[k]>priorGather.goods[k]));await shot('field-gather');
  await tap(page.locator('[data-leave-trail]'));await page.locator('[data-world-map]').waitFor();await tap(nav(4));await tap(nav(1));await page.locator('[data-world-map]').waitFor();assert.equal(await page.locator('[data-trail]').count(),0,'explicit return must clear suspended trail');
  await tap(page.locator('[data-enter-trail]'));await page.locator('[data-trail="'+start+'"]').waitFor();await tap(page.locator('[data-leave-trail]'));await page.locator('[data-world-map]').waitFor();
  // Use the real market only for a missing forging material. The selected
  // workshop recipe advertises its own actual cost; compare the saved deltas.
  await tap(nav(2));await tap(panel(4));const search=page.locator('[data-recipe-search]');await target(search);await search.fill('random-weapon');const recipe=page.locator('[data-recipe-id="random-weapon"]');await recipe.waitFor();assert.equal(await page.locator('[data-recipe-id]').count(),1);
  const cost=await recipe.locator('[data-recipe-material]').evaluateAll(rows=>Object.fromEntries(rows.map(el=>[el.dataset.recipeMaterial,Number(el.querySelector('b').textContent.split('/')[1])])));
  for(const [good,n] of Object.entries(cost)){
    if((await save()).goods[good]>=n)continue;await tap(panel(3));const buy=page.locator('[data-good="'+good+'"] button').first();while((await save()).goods[good]<n){const pre=await save();assert(await buy.isEnabled());await tap(buy);await page.waitForFunction(r=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>r,pre.revision);assert.equal((await save()).goods[good],pre.goods[good]+1);}
    await tap(panel(4));await page.locator('[data-recipe-search]').fill('random-weapon');
  }
  await target(recipe.locator('[data-recipe-craft]'));await overflow('workshop selected');await shot('recipe-selected');
  const preForge=await save();await tap(recipe.locator('[data-recipe-craft]'));await page.waitForFunction(r=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].revision>r,preForge.revision);
  const forged=await save();for(const [g,n] of Object.entries(cost))assert.equal(forged.goods[g],preForge.goods[g]-n);assert.equal(forged.counters.crafted,preForge.counters.crafted+1);const item=forged.gear.find(g=>!preForge.gear.some(old=>old.id===g.id));assert(item);
  await tap(nav(4));await page.locator('[data-gear-search]').waitFor();await target(page.locator('[data-gear-filter]'));await page.locator('[data-gear-filter]').selectOption('weapon');await target(page.locator('[data-gear-sort]'));await page.locator('[data-gear-sort]').selectOption('rarity');await tap(page.locator('[data-gear-layout=grid]'));await target(page.locator('[data-gear-search]'));await page.locator('[data-gear-search]').fill(item.id);
  const card=page.locator('[data-id="'+item.id+'"]');await card.waitFor();assert.equal(await page.locator('.sa-gear').count(),1);assert.equal(await card.locator('[data-gear-comparison]').count(),1);
  const equip=card.getByRole('button',{name:language==='ENGLISH'?'Equip':'装備',exact:true});
  // copyFor() uses the original short action text if no kana alternative exists.
  await target(equip);await overflow('gear comparison');await card.locator('[data-gear-comparison]').scrollIntoViewIfNeeded();await shot('gear-comparison');const beforeEquip=await save();await tap(equip);await page.waitForFunction(id=>JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0].equipment.weapon===id,item.id);const equipped=await save();assert.deepEqual(equipped.goods,beforeEquip.goods);assert.equal(equipped.equipment.weapon,item.id);
  if(width===320||width===568)await cpu.send('Emulation.setCPUThrottlingRate',{rate:1});await cpu.detach();
  await page.locator('.sa-status>button').first().click();await mount(language);await page.locator('.sa-frontier-journeys>button.sa-primary').first().click();await page.locator('.sa-nav').waitFor();assert.deepEqual(await save(),equipped);await tap(nav(4));await page.locator('.sa-equipment').waitFor();await shot('equipment-restored');
  assert.deepEqual(errors,[]);console.log('PASS cross-workspace',width,height,language,'field',start,'->',arrived,'CPU',width===320||width===568?'2x':'1x','craft',cost,'gear',item.id);await page.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
