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
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:[[1200,850],[390,844],[844,390],[568,320]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  page.setDefaultTimeout(20000);
  // Fix only the creator UUID for repeatable generated terrain; the game itself creates every saved field.
  await page.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942';});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const mount=async()=>{await page.goto(url,{waitUntil:'domcontentloaded'});};
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
  const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const click=async name=>btn(name).click();
  const shot=async name=>{
    const overflow=await page.evaluate(()=>{const root=document.querySelector('.sa-app'), main=root?.querySelector('.sa-main');return !root||root.scrollWidth>innerWidth+1||Boolean(main&&main.scrollWidth>main.clientWidth+1);});
    assert.equal(overflow,false,name+' overflow '+width+'×'+height);
    if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85});};
  await mount();await btn('New character').waitFor();await shot('title'); await click('New character');
  await page.locator('form.sa-create input').first().fill('Mina the Vanguard');
  await click('Background');await click('Vanguard');
  await shot('creator');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  await btn('Town life').waitFor();
  const start=await save();assert.equal(start.character.calling,'vanguard');assert.equal(start.goods.ore,0);assert.equal(start.revision,0);
  await shot('fresh');
  await click('Town life');await click(/^Review a lesson/);
  const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');
  await challenge.locator('.basic-challenge-question h3').waitFor();
  const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');
  if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText();
  const sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);
  await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();
  await challenge.waitFor({state:'hidden'});const learned=await save();assert(learned.inspiration>start.inspiration);
  await click('Map');await click('Roads and notes');await click(/^North · /);
  const travelled=await save();assert.notDeepEqual(travelled.location,start.location);assert(travelled.time>learned.time);
  await page.locator('[data-trail],[data-city-field]').first().waitFor();
  if(!await page.locator('[data-trail]').isVisible()){await page.locator('[data-city-at-gate]').waitFor();await click('Map');await page.locator('[data-enter-trail]').click();}
  const trail=page.locator('[data-trail]');await trail.waitFor();
  const from=await trail.getAttribute('data-trail');const move=trail.locator('[data-step][aria-disabled="false"][tabindex="0"]').first();
  await move.press('Enter');await page.waitForFunction(before=>document.querySelector('[data-trail]')?.dataset.trail!==before,from);
  const gather=()=>page.locator('[data-task="gather"],[data-specialty]').click();
  await gather();
  // Forge is impossible with the starting zero ore. Earn enough *here*;
  // cooldown is observed using the game's actual rest and resource controls.
  for(let n=0;n<6&&(await save()).goods.ore<3;n++){
    while(!await page.locator('[data-task="gather"],[data-specialty]').isEnabled())await page.locator('[data-trail-rest]').click();
    await gather();
  }
  const gathered=await save();assert(gathered.time>travelled.time);assert(gathered.goods.ore>=3);
  await shot('gathered');
  await page.locator('[data-leave-trail]').click();await click('Town life');await click('Workshop');
  assert.equal(await page.locator('[data-recipe-id="random-weapon"] [data-recipe-craft]').isEnabled(),true);await shot('workshop');
  await page.locator('[data-recipe-id="random-weapon"] [data-recipe-craft]').click();const forged=await save();assert.equal(forged.gear.length,start.gear.length+1);assert(forged.goods.ore<gathered.goods.ore);assert.equal(forged.goods.timber,gathered.goods.timber-1);
  const item=forged.gear.find(x=>!start.gear.some(y=>y.id===x.id));assert(item);
  await click('Gear');await page.locator('[data-id="'+item.id+'"]').getByRole('button',{name:'Equip',exact:true}).click();
  const equipped=await save();assert.equal(equipped.equipment.weapon,item.id);await shot('equipped');
  await click('Explore');await click('Town activities');await click(/^Enter the ruins/);
  const ruin=await save();assert(ruin.delve);
  // On quarter view use a legal adjacent step. On corridor view rotate until
  // the forward action is enabled; neither path modifies saved state directly.
  let next=await save();
  for(let n=0;n<4&&next.delve.cell===ruin.delve.cell;n++){
    const advancing=page.getByRole('button',{name:/^Move (north|east|west|south)$|^Step (forward|backward)$/});
    const choices=await advancing.all();
    const ready=[];for(const b of choices)if(await b.isEnabled())ready.push(b);
    if(ready.length)await ready[0].click();else await click('Turn right');
    next=await save();
  }
  assert.notEqual(next.delve.cell,ruin.delve.cell);assert(next.delve.light<=ruin.delve.light);
  await shot('ruins');
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),next);
  await page.locator('.sa-delve-movement').waitFor();await shot('resumed');
  await click('Return to town');assert.equal((await save()).delve,null);
  assert.equal((await save()).equipment.weapon,item.id);
  assert.deepEqual(errors,[]);
  console.log(width+'x'+height, 'real journey',start.time, learned.time, travelled.time, gathered.time, forged.time, equipped.time, item.id);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
