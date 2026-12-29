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
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={new URLSearchParams(location.search).get("lang")??"ENGLISH"} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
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
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:process.env.SIZES==='small'?[[568,320]]:process.env.SIZES==='portrait'?[[390,844]]:process.env.SIZES==='landscape'?[[844,390]]:process.env.SIZES==='mobile'?[[390,844],[844,390],[568,320]]:[[1200,850],[390,844],[844,390],[568,320]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  page.setDefaultTimeout(45000);
  // Fix only the creator UUID for repeatable generated terrain; the game itself creates every saved field.
  await page.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942';});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const mount=async()=>{await page.goto(url,{waitUntil:'domcontentloaded'});};
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
  const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const click=async name=>btn(name).click({noWaitAfter:true});
  const waitRevision=async before=>page.waitForFunction(({key,rev})=>JSON.parse(localStorage.getItem(key))?.slots[0]?.revision>rev,{key:KEY,rev:before.revision});
  const shot=async name=>{
    const overflow=await page.evaluate(()=>{const root=document.querySelector('.sa-app'), main=root?.querySelector('.sa-main');return !root||root.scrollWidth>innerWidth+1||Boolean(main&&main.scrollWidth>main.clientWidth+1);});
    assert.equal(overflow,false,name+' overflow '+width+'×'+height);
    if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85});};
  await mount();await btn('New character').waitFor();await click('New character');
  await page.locator('form.sa-create input').first().fill('Akira the Repairer');
  await click('Background');await click('Gearwright');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  await btn('Town life').waitFor();const start=await save();assert.equal(start.revision,0);assert.equal(start.character.calling,'artisan');assert.equal(start.gear.length,1);
  const meal=btn(/^Get a hot meal at the inn/);
  const town=async()=>{await click('Town life');};
  const refresh=async()=>{await town();await click('Meals');if(await meal.isEnabled())await meal.click();await click('Home');await click(/^Stay at the inn/);};
  await town();await click(/^Review a lesson/);
  const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');
  await challenge.locator('.basic-challenge-question h3').waitFor();const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText(),sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);
  await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();await challenge.waitFor({state:'hidden'});assert((await save()).inspiration>start.inspiration);
  for(let n=0;n<10&&(await save()).gold<110;n++){await click(/^Work a shift/);if(n===3&&(await save()).gold<110){await refresh();await click('Work');}}
  const earned=await save();assert(earned.gold>=110&&earned.counters.jobs>0);console.log('earned',width,earned.time,earned.hp,earned.gold);
  await refresh();
  await click('Map');await page.locator('[data-enter-trail]').click();const trail=page.locator('[data-trail]');await trail.waitFor();const from=await trail.getAttribute('data-trail');await trail.locator('[data-step][aria-disabled="false"][tabindex="0"]').first().press('Enter');await page.waitForFunction(before=>document.querySelector('[data-trail]')?.dataset.trail!==before,from);
  const beforeGather=await save();await page.locator('[data-task="gather"],[data-specialty]').click();const gathered=await save();assert(gathered.time>beforeGather.time);assert(Object.keys(gathered.goods).some(k=>gathered.goods[k]>beforeGather.goods[k]));await shot('service-gather');
  await page.locator('[data-leave-trail]').click();await town();await click('Market');
  // Purchase actual materials for crafting, initial service, and another service after the first battle.
  const buyTo=async(good,n)=>{const buy=page.locator('[data-good="'+good+'"]').getByRole('button',{name:/^Buy/});while((await save()).goods[good]<n){assert(await buy.isEnabled(),good);const before=await save();await buy.click({noWaitAfter:true});await waitRevision(before);const after=await save();assert.equal(after.goods[good],before.goods[good]+1);assert(after.gold<before.gold);}};
  for(const [good,n] of Object.entries({ore:4,timber:2,thread:3,herb:2}))await buyTo(good,n);
  await click('Workshop');const coatRecipe=page.locator('[data-recipe-id="random-coat"]');const craftBtn=coatRecipe.locator('[data-recipe-craft]');assert(await craftBtn.isEnabled());console.log('purchases done',width,(await save()).gold,(await save()).goods);const beforeForge=await save();await craftBtn.click({noWaitAfter:true});await waitRevision(beforeForge);const forged=await save();const coat=forged.gear.find(g=>g.slot==='coat');assert(coat&&forged.counters.crafted===beforeForge.counters.crafted+1);assert(forged.goods.ore<beforeForge.goods.ore&&forged.goods.thread<beforeForge.goods.thread);await shot('service-crafted');
  await click('Gear');const preEquip=await save();await page.locator('[data-id="'+coat.id+'"]').getByRole('button',{name:'Equip',exact:true}).click({noWaitAfter:true});await waitRevision(preEquip);
  const prepare=async(slot)=>{const panel=page.locator('[data-service-panel="'+slot+'"]');await panel.waitFor();if(await panel.locator('[data-service-toggle]').getAttribute('aria-expanded')!=='true')await panel.locator('[data-service-toggle]').click();const apply=panel.locator('[data-service-apply]');assert(await apply.isEnabled(),slot);const before=await save();await apply.click({noWaitAfter:true});await waitRevision(before);const after=await save();assert.equal(after.gold,before.gold-3);assert.equal(after.time,before.time+1);assert.equal(after.gear.find(g=>g.id===after.equipment[slot]).serviced,true);assert.equal(after.gear.find(g=>g.id===after.equipment[slot]).power,before.gear.find(g=>g.id===before.equipment[slot]).power);const cost=slot==='weapon'?{ore:1,timber:1}:{thread:1,herb:1};for(const [good,n] of Object.entries(cost))assert.equal(after.goods[good],before.goods[good]-n,good);await panel.locator('[data-service-ready]').waitFor();await panel.locator('[data-gear-service-art] image').evaluate(async el=>{const i=new Image();i.src=el.href.baseVal;await i.decode()});return after;};
  await prepare('weapon');const prepared=await prepare('coat');await shot('service-prepared');await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),prepared);
  await click('Journal');await click('Field guide');await click('Camp and rules');await page.getByRole('checkbox',{name:'Manual tactical combat'}).check();
  const waitTurn=async()=>await page.waitForFunction(()=>!document.querySelector('.sa-delve[data-party-turn="true"]'));
  const dist=(a,b)=>Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9));
  const equipped=(a,slot)=>a.gear.find(g=>g.id===a.equipment[slot]);
  const battleRoute=async(n)=>{
   await click('Map');await page.locator('[data-enter-trail]').click();const hunt=page.locator('[data-surface-hunt]');await hunt.waitFor();const target=await hunt.getAttribute('data-surface-hunt');await hunt.click();await page.locator('[data-trail="'+target+'"]').waitFor();await hunt.click();
   await page.locator('.sa-delve[data-mode="tactical"]').waitFor();const tutorial=btn('Continue to battle');if(await tutorial.isVisible())await tutorial.click();
   const opening=await save();assert(opening.delve?.encounter?.tactics);assert(equipped(opening,'weapon').serviced);await page.locator('[data-combat-protection="service-weapon"]').waitFor();await shot('service-battle-'+n);
   const strike=btn('Strike'),guard=btn('Guard and counter'),spark=btn('Starlight');
   let consumed=false,defense=false,restored=false,corpseCenter=false;
   for(let step=0;step<40&&(await save()).delve?.encounter;step++){
    await waitTurn();const prior=await save(),battle=prior.delve.encounter;const i=battle.enemies.findIndex(e=>e.hp>0);assert(i>=0);
    const select=page.locator('[data-quarter-target="'+i+'"]');if(await select.isVisible())await select.click();
    if(await strike.isEnabled())await strike.click({noWaitAfter:true});
    else{
      // Move by visible reachable tiles, using the actual game topology and risk labels.
      const tiles=await page.locator('.sa-tactical-grid [data-step="true"]:enabled').evaluateAll(items=>items.map(x=>({id:Number(x.dataset.tile),risk:!!x.dataset.stepRisk})));const foe=battle.tactics.cells[i];tiles.sort((a,b)=>Number(a.risk)-Number(b.risk)||dist(a.id,foe)-dist(b.id,foe));
      if(tiles.length&&dist(tiles[0].id,foe)<dist(prior.delve.cell,foe)){
        const tile=page.locator('.sa-tactical-grid [data-tile="'+tiles[0].id+'"]');
        const corpse=await tile.getAttribute('data-corpse-step')!==null;
        await tile.scrollIntoViewIfNeeded();
        const clickable=await tile.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
        assert(clickable,'actual reachable diamond center must not be shadowed by nearby actors');
        await tile.click({noWaitAfter:true});
        if(corpse){corpseCenter=true;console.log('corpse diamond center',width,n,tiles[0].id);}
      }
      else if(!equipped(prior,'weapon').serviced&&await spark.isEnabled())await spark.click({noWaitAfter:true});
      else await guard.click({noWaitAfter:true});
    }
    await waitRevision(prior);const after=await save();assert(after.revision>prior.revision);
    const outcomes=after.journal.filter(j=>j.eventId?.startsWith(after.revision+':')&&j.serviceOutcome).map(j=>j.serviceOutcome);
    if(equipped(prior,'weapon').serviced&&!equipped(after,'weapon').serviced){const used=outcomes.find(v=>v.slot==='weapon');assert(used&&used.amount>=1&&used.amount<=2);consumed=true;console.log('weapon bonus',width,n,used.amount);if(after.delve?.encounter){await page.locator('[data-service-used="weapon"][data-service-amount="'+used.amount+'"]').waitFor();assert.equal(await page.locator('[data-combat-protection="service-weapon"]').count(),0);await shot('service-used-'+n);await waitTurn();await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),after);assert(await page.locator('[data-service-used="weapon"]').isVisible());restored=true;}}
    if(equipped(prior,'coat').serviced&&!equipped(after,'coat').serviced){const used=outcomes.find(v=>v.slot==='coat');assert(used&&used.amount>=1&&used.amount<=2);defense=true;console.log('coat bonus',width,n,used.amount);if(after.delve?.encounter){await page.locator('[data-service-used="coat"][data-service-amount="'+used.amount+'"]').waitFor();assert.equal(await page.locator('[data-combat-protection="service-coat"]').count(),0);}}
    if(after.delve?.encounter&&!outcomes.length){await page.locator('[data-service-used]').first().waitFor({state:'hidden'});}
    if(after.fallenAt!==null||after.defeats>opening.defeats)throw Error('real combat lost');
   }
   const won=await save();assert(consumed,'weapon must be consumed in real battle '+n);assert.equal(won.delve,null);assert(won.counters.combats>opening.counters.combats);assert(won.gold>opening.gold);assert(!equipped(won,'weapon').serviced);
   await waitTurn();await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),won);console.log('victory',width,n,won.time,won.hp,won.gold,defense,restored);
   return {won,defense,restored,corpseCenter};
  };
  const one=await battleRoute(1);
  // Need a new, real day for a second generated field encounter, never edit time or counter.
  await click('Map');const leave=page.locator('[data-leave-trail]');if(await leave.isVisible())await leave.click();
  await refresh();
  for(let i=0;i<4&&Math.floor((await save()).time/24)===Math.floor(one.won.time/24);i++){await click(/^Stay at the inn/);}
  assert(Math.floor((await save()).time/24)>Math.floor(one.won.time/24));
  await click('Gear');const re=await prepare('weapon');if(!equipped(re,'coat').serviced){const after=await save();if(after.goods.thread<1||after.goods.herb<1){await town();await click('Market');await buyTo('thread',1);await buyTo('herb',1);await click('Gear');}await prepare('coat');}
  await shot('service-reprepared');
  const two=await battleRoute(2);assert(two.won.counters.combats>one.won.counters.combats);assert(one.defense||two.defense,'actual coat protection must trigger');assert(one.restored||two.restored,'at least one real used midbattle save restore');if(width===568)assert(two.corpseCenter||one.corpseCenter,'compact route must exercise a moving click on the previously occupied corpse diamond');
  const lang=width===390?'JAPANESE':width===568?'HIRAGANA':'ENGLISH';
  if(lang!=='ENGLISH'){await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});await click(lang==='JAPANESE'?/^続きから/:/^つづきから/);assert.deepEqual(await save(),two.won);await click(lang==='JAPANESE'?'持ち物':'もちもの');const panel=page.locator('[data-service-panel="weapon"]');await panel.waitFor();assert((await panel.locator('[data-service-toggle]').innerText()).includes(lang==='JAPANESE'?'一回の効果':'いっかいの こうか'));await shot('service-localized');}
  assert.deepEqual(errors,[]);
  console.log('PASS fresh service journey, learned, worked, gathered, crafted, two paid services and victories with exact save',width,height);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
