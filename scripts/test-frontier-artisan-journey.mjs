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
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:[[320,568],[1200,850],[390,844],[844,390],[568,320]]){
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
  await mount();await btn('New character').waitFor();await shot('title');await click('New character');
  await page.locator('form.sa-create input').first().fill('Akira the Gearwright');
  await click('Background');await click('Gearwright');await shot('creator');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  await btn('Town life').waitFor();const start=await save();assert.equal(start.character.calling,'artisan');assert.equal(start.goods.ore,2);assert.equal(start.revision,0);
  await click('Town life');await click(/^Review a lesson/);
  const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');
  await challenge.locator('.basic-challenge-question h3').waitFor();
  const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');
  if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText();
  const sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);
  await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();
  await challenge.waitFor({state:'hidden'});const learned=await save();assert(learned.inspiration>start.inspiration);
  // Real work in the town pays for the homestead and purchased building supplies.
  for(let n=0;n<8&&(await save()).gold<96;n++)await click(/^Work a shift/);
  const earned=await save();assert(earned.gold>=96&&earned.counters.jobs>learned.counters.jobs);assert(earned.time>learned.time);
  await click('Map');await page.locator('[data-enter-trail]').click();const trail=page.locator('[data-trail]');await trail.waitFor();const from=await trail.getAttribute('data-trail');
  await trail.locator('[data-step][aria-disabled="false"][tabindex="0"]').first().press('Enter');await page.waitForFunction(before=>document.querySelector('[data-trail]')?.dataset.trail!==before,from);
  await page.locator('[data-task="gather"],[data-specialty]').click();const gathered=await save();assert(gathered.time>earned.time);assert(Object.keys(gathered.goods).some(k=>gathered.goods[k]>earned.goods[k]));await shot('artisan-gathered');
  await page.locator('[data-leave-trail]').click();await click('Town life');await click('Market');
  const timber=page.locator('[data-good="timber"]').getByRole('button',{name:/^Buy/});
  while((await save()).goods.timber<5){assert(await timber.isEnabled());const before=await save();await timber.click();const after=await save();assert.equal(after.goods.timber,before.goods.timber+1);assert(after.gold<before.gold);}
  await click('Home');const buy=btn(/^Buy a house with a garden/);await buy.waitFor();assert(await buy.isEnabled());const beforeHome=await save();const price=Number((await buy.innerText()).match(/(\d+) G/)[1]);await buy.click();
  const housed=await save(),key=Object.keys(housed.workshop)[0];assert(key);assert.equal(housed.gold,beforeHome.gold-price);assert.equal(housed.workshop[key].level,1);
  await page.locator('[data-yard-view]').waitFor();await page.locator('[data-yard-area-mode]').click();
  await page.locator('[data-plot="6"]').press('Enter');await page.locator('[data-area-start]').click();await page.locator('[data-plot="12"]').press('Enter');await page.locator('[data-area-material="0"]').click();
  assert.equal(await page.locator('[data-area-preview="valid"]').count(),4);assert.match(await page.locator('[data-area-dimensions]').innerText(),/2×2 · 4/);await shot('artisan-floor-preview');
  const apply=page.locator('[data-area-apply]');assert(await apply.isEnabled());await apply.click();const built=await save();
  assert.equal(built.goods.timber,housed.goods.timber-4);for(const cell of [6,7,11,12])assert.deepEqual(built.workshop[key].plot[cell],[0]);await shot('artisan-floor');
  await page.locator('[data-yard-undo]').click();const undone=await save();assert.equal(undone.goods.timber,housed.goods.timber);for(const cell of [6,7,11,12])assert(!(undone.workshop[key].plot?.[cell]?.length));
  await page.locator('[data-yard-redo]').click();const redone=await save();assert.equal(redone.goods.timber,built.goods.timber);assert.deepEqual(redone.workshop[key].plot,built.workshop[key].plot);
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),redone);
  await click('Town life');await click('Home');await page.locator('[data-yard-view]').waitFor();await page.locator('[data-plot="6"]').press('Enter');await click('Test walk here');
  await page.locator('[data-yard-walk="1"]').click();assert.equal(await page.locator('[data-ground-cell="7"] > svg[data-yard-hero-face="1"][viewBox="1 0 1 1"]').count(),1);await shot('artisan-floor-walk');await click('Resume building');
  // Gearwright smithing uses the reduced ore recipe and consumes actual gathered/purchased materials.
  await click('Workshop');const row=page.locator('[data-recipe-id="random-weapon"]');await row.waitFor();const oreCost=Number((await row.locator('[data-recipe-material="ore"] b').innerText()).split('/')[1]);assert(oreCost<=2&&oreCost>0);assert(await row.locator('[data-recipe-craft]').isEnabled());await shot('artisan-forge');
  const beforeForge=await save();await row.locator('[data-recipe-craft]').click();const forged=await save();const item=forged.gear.find(g=>!beforeForge.gear.some(old=>old.id===g.id));assert(item&&item.power>start.gear[0].power);assert.equal(forged.goods.ore,beforeForge.goods.ore-oreCost);assert.equal(forged.goods.timber,beforeForge.goods.timber-1);assert.equal(forged.counters.crafted,beforeForge.counters.crafted+1);assert(forged.time>beforeForge.time);
  await click('Gear');await page.locator('[data-id="'+item.id+'"]').getByRole('button',{name:'Equip',exact:true}).click();const equipped=await save();assert.equal(equipped.equipment.weapon,item.id);await shot('artisan-equipped');
  await page.locator('.sa-hero-parameters').click();const weaponStat=page.locator('.sa-parameter-grid div').filter({has:page.getByText('Weapon power',{exact:true})});assert.equal(Number(await weaponStat.locator('dd').innerText()),item.power);await shot('artisan-power');await page.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),equipped);assert.deepEqual(errors,[]);
  console.log('PASS fresh Gearwright lesson, work, gathering, plot purchase, area build undo redo walk, forge and equip, exact saves',width,height);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
