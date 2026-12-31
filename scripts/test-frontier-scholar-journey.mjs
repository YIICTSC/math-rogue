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
import {addressKey,generateFloor,neighbor,floorKey} from './src/mini-games/school-trpg/adventure/world';
import {ruinLayout} from './src/mini-games/school-trpg/adventure/ruinSystems';
// Compute legal routes from the actual saved floor. This helper reads only; it never dispatches or writes a value.
window.inspectRuins=()=>{
 const s=JSON.parse(localStorage.getItem('learning_rogue_school_trpg_adventure_v1')).slots[0];
 const d=s.delve,floor=generateFloor(s.location,d.floor,s.floors[floorKey(s.location,d.floor)]?.layoutVersion),layout=ruinLayout(s.location,d.floor,floor);
 const pathTo=target=>{const seen=new Set([d.cell]),q=[[d.cell,[]]];for(const [cell,path] of q){if(cell===target)return path;for(let dir=0;dir<4;dir++){const n=neighbor(cell,dir);if(!floor.open.has(n)||seen.has(n)||floor.features[n])continue;seen.add(n);q.push([n,[...path,{dir,cell:n}]]);}}return null;};
 return {key:addressKey(s.location),floorKey:floorKey(s.location,d.floor),inscription:pathTo(layout.inscription),device:pathTo(layout.device)};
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
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:process.env.SIZES==='portrait'?[[390,844]]:process.env.SIZES==='wide'?[[844,390]]:process.env.SIZES==='short'?[[568,320]]:[[1200,850],[390,844],[844,390],[568,320]]){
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


  const openTrail=async()=>{await click('Map');if(!await page.locator('[data-trail]').isVisible())await page.locator('[data-enter-trail]').click();await page.locator('[data-trail]').waitFor();};
  await mount();await btn('New character').waitFor();await shot('title');await click('New character');
  await page.locator('form.sa-create input').first().fill('Rin the Scholar');
  await click('Background');await page.locator('form.sa-create select').first().selectOption('academy');
  await click('Relic Scholar');await shot('creator');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  await btn('Town life').waitFor();
  const start=await save();assert.equal(start.character.calling,'scholar');assert.equal(start.character.origin,'academy');assert.equal(start.revision,0);
  await click('Town life');await click(/^Review a lesson/);
  const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');
  await challenge.locator('.basic-challenge-question h3').waitFor();
  const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');
  if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText();
  const sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);
  await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();
  await challenge.waitFor({state:'hidden'});const learned=await save();assert(learned.inspiration>start.inspiration);
  await openTrail();const trail=page.locator('[data-trail]'),before=await trail.getAttribute('data-trail');
  const route=page.locator('[data-landmark-route]'),target=await route.getAttribute('data-landmark-route');assert.notEqual(before,target);
  await route.click();await page.locator('[data-trail="'+target+'"]').waitFor();
  await route.click();const panel=page.locator('[data-landmark-panel]');await panel.waitFor();const biome=await panel.getAttribute('data-landmark-panel');console.log('Field study',biome,await panel.innerText());await shot('scholar-discovery');
  await page.locator('[data-landmark-observe]').click();const observed=await save();assert(observed.fieldwork.landmarks[biome].observed);assert(observed.time>learned.time);assert.deepEqual(observed.fieldwork.landmarks[biome].place,start.location);
  const expected={academy:'24 minutes',grove:'Pots and water',coast:'36 boxes',alpine:'7°C',ember:'It conducts heat better',sky:'800 m'}[biome];assert(expected);const answer=page.locator('[data-landmark-answer]').filter({hasText:expected});await answer.click();
  await page.locator('[data-landmark-explain]').waitFor();const solved=await save();assert(solved.fieldwork.landmarks[biome].solved);assert(solved.inspiration>observed.inspiration);assert(solved.time>observed.time);
  await page.locator('[data-landmark-choice="guild"]').click();await page.locator('[data-landmark-complete="guild"]').waitFor();const filed=await save();assert.equal(filed.fieldwork.landmarks[biome].choice,'guild');assert.equal(filed.fieldwork.standing[biome],(solved.fieldwork.standing[biome]??0)+2);await shot('scholar-survey');
  // Fresh browser document reopens exactly the saved field study at its real destination.
  await click('Title');await mount();await click(/^Continue/);
  assert.deepEqual(await save(),filed);await page.locator('[data-trail="'+target+'"]').waitFor();await page.locator('[data-landmark-complete="guild"]').waitFor();assert.equal(await page.locator('[data-landmark-choice]').count(),0);
  await page.locator('[data-landmark-close]').click();await page.locator('[data-leave-trail]').click();
  const exited=await save();assert.equal(exited.landmarkTrail,undefined);assert.deepEqual(exited.fieldwork.landmarks,filed.fieldwork.landmarks);
  await click('Journal');await click('Survey');await page.getByText('Ruin survey',{exact:true}).waitFor();
  await click('Title');await mount();await click(/^Continue/);
  assert.deepEqual(await save(),exited);
  // Continue into the real B1 maze, read its history, and apply that knowledge to the mechanism.
  await click('Explore');await click('Town activities');
  // The new independent-region entry must not cover the original town actions.
  await page.locator('[data-region-open]').click();
  const regionDialog=page.locator('dialog[open]');await regionDialog.locator('.sa-region-departure').waitFor();
  await regionDialog.getByRole('button',{name:'Close',exact:true}).click();
  await click('Enter the ruins');const entered=await save();assert(entered.delve);
  const ruinInfo=()=>page.evaluate(()=>window.inspectRuins());
  const directions=['north','east','south','west'];
  const walk=async path=>{assert(Array.isArray(path)&&path.length);for(const step of path){const before=await save();const move=btn('Move '+directions[step.dir]);assert(await move.isEnabled());await move.click();const after=await save();assert.equal(after.delve.cell,step.cell);assert(after.delve.light<=before.delve.light);}};
  const initialRuin=await ruinInfo();await walk(initialRuin.inscription);
  await click('Examine inscription');await btn(/^Read inscription/).click();const read=await save();assert.equal(read.fieldwork.histories[initialRuin.key].chapters,1);assert(read.xp>entered.xp);await btn(/^Recorded/).waitFor();await shot('scholar-history');await page.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
  const mechanism=await ruinInfo();await walk(mechanism.device);await click('Examine mechanism');await click('Inspect connections');
  const inspected=await save();assert.equal(inspected.fieldwork.circuits[mechanism.floorKey].mode,null);
  await click('Use local history');const powered=await save();assert.equal(powered.fieldwork.circuits[mechanism.floorKey].mode,'channel');assert(powered.time>inspected.time);assert(powered.xp>inspected.xp);assert.deepEqual(powered.goods,inspected.goods);await shot('scholar-mechanism');await page.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),powered);
  await page.locator('.sa-delve-movement').waitFor();await click('Return to town');
  const home=await save();assert.equal(home.delve,null);assert.deepEqual(home.fieldwork.histories,powered.fieldwork.histories);assert.deepEqual(home.fieldwork.circuits,powered.fieldwork.circuits);
  await click('Journal');await click('Survey');await page.locator('.sa-history-summary').waitFor();await shot('scholar-journal');
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),home);
  // Real full-entry regional departure and movement, with the ordinary field HUD present.
  await click('Explore');await click('Town activities');await page.locator('[data-region-open]').click();
  await page.locator('dialog[open] .sa-region-departure [data-region="desert"] button').click();
  await page.locator('.sa-region-view').waitFor();
  const depart=await save();assert.equal(depart.regionExpedition.kind,'desert');assert.equal(depart.regionExpedition.cell,45);
  await page.locator('[data-region-cell="38"] [data-region-hit]').click();
  assert.equal((await save()).regionExpedition.cell,38);await shot('independent-desert-full-entry');
  const desertSave=await save();
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),desertSave);
  await page.locator('[data-region-cell="45"] [data-region-hit]').click();
  const returnButton=btn('Return to town');await returnButton.scrollIntoViewIfNeeded();
  const visible=await returnButton.evaluate(b=>{const r=b.getBoundingClientRect(),m=b.closest('.sa-main').getBoundingClientRect();return r.top>=m.top-1&&r.bottom<=m.bottom+1;});assert(visible,'return button overlaps HUD/footer');
  await click('Return to town');assert.equal((await save()).regionExpedition,undefined);
  await click('Map');await page.locator('[data-region-open]').click();
  await page.locator('dialog[open] .sa-region-departure').waitFor();
  // The real map menu has three independent destinations in a coastal town;
  // select wetland, wait for tide, move and return through the ordinary game.
  assert.deepEqual(await page.locator('dialog[open] .sa-region-departure [data-region]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-region'))),['desert','wetland','reef']);
  await page.locator('dialog[open] .sa-region-departure [data-region="wetland"] button').click();
  await page.locator('.sa-region-view[data-region="wetland"]').waitFor();
  const wetStart=await save();assert.equal(wetStart.regionExpedition.kind,'wetland');
  await page.locator('[data-region-wait]').click();assert.equal((await save()).time,wetStart.time+1);
  await page.locator('[data-region-cell="38"] [data-region-hit]').click();assert.equal((await save()).regionExpedition.cell,38);
  await shot('independent-wetland-full-entry');const wetSave=await save();
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),wetSave);
  await page.locator('[data-region-cell="45"] [data-region-hit]').click();await click('Return to town');assert.equal((await save()).regionExpedition,undefined);
  assert.deepEqual(errors,[]);
  console.log('PASS fresh scholar, lesson, landmark, B1 inscription, history mechanism and exact reload',width,height);
  await page.close();
 }
} finally {await browser.close();await new Promise(r=>server.close(r));}
