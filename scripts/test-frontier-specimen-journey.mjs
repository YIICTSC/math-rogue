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
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:process.env.SIZES==='small'?[[568,320]]:process.env.SIZES==='mobile'?[[390,844],[844,390],[568,320]]:process.env.SIZES==='portrait'?[[390,844]]:process.env.SIZES==='landscape'?[[844,390]]:[[1200,850],[390,844],[844,390],[568,320]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  page.setDefaultTimeout(60000);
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
  await mount();await btn('New character').waitFor();await shot('title');await click('New character');
  await page.locator('form.sa-create input').first().fill('Sora the Field Scholar');
  await click('Background');await click('Relic Scholar');await click('Attributes');
  await click('Presence −');await click('Presence −');await click('Insight ＋');await click('Insight ＋');
  await shot('creator');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  await btn('Town life').waitFor();const start=await save();assert.equal(start.character.calling,'scholar');assert.equal(start.character.stats.insight,4);assert.equal(start.gear[0].weapon,'wand');assert.equal(start.revision,0);assert.equal(start.focus,12);
  assert.equal(start.journey.museum,undefined);
  await click('Journal');await click('Collections');const museum=page.locator('[data-specimen-museum]');await museum.waitFor();const museumArts=museum.locator('[data-specimen-museum-art] image');assert.equal(await museumArts.count(),2);for(const [i,sprite] of ['cx-000077.webp','cx-000078.webp'].entries()){const art=museumArts.nth(i);assert((await art.getAttribute('href')).endsWith('catalog/codex/'+sprite));await art.evaluate(el=>{const im=new Image();im.src=el.href.baseVal;return im.decode()});}assert.equal(await museum.locator('[data-specimen-found="true"]').count(),0);await museum.scrollIntoViewIfNeeded();await shot('museum-start');
  await page.locator('.sa-hero-parameters').click();const focusStat=page.locator('.sa-parameter-grid div').filter({has:page.getByText('Focus',{exact:true})});assert.equal(await focusStat.locator('dd').innerText(),'12/12');await shot('magic-status');await page.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
  await click('Town life');await click(/^Review a lesson/);
  const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');
  await challenge.locator('.basic-challenge-question h3').waitFor();
  const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');
  if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText();
  const sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);
  await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();
  await challenge.waitFor({state:'hidden'});const learned=await save();assert(learned.inspiration>start.inspiration);
  await click('Journal');await click('Field guide');await click('Camp and rules');
  const tactical=page.getByRole('checkbox',{name:'Manual tactical combat'});await tactical.check();const ruled=await save();assert.equal(ruled.frontier.rules.tactical,true);
  await click('Map');await page.locator('[data-enter-trail]').click();const trail=page.locator('[data-trail]');await trail.waitFor();const origin=await trail.getAttribute('data-trail');
  await trail.locator('[data-step][aria-disabled="false"][tabindex="0"]').first().press('Enter');await page.waitForFunction(before=>document.querySelector('[data-trail]')?.dataset.trail!==before,origin);
  await page.locator('[data-task="gather"],[data-specialty]').click();const gathered=await save();assert(gathered.time>ruled.time);assert(Object.keys(gathered.goods).some(k=>gathered.goods[k]>ruled.goods[k]));assert(gathered.journey.museum.samples.ore&&gathered.journey.museum.samples.fish);assert.equal(gathered.journey.museum.samples.ore.kind,'field');assert.equal(gathered.journey.museum.samples.fish.kind,'field');await shot('museum-gathered');
  const hunt=page.locator('[data-surface-hunt]');await hunt.waitFor();const target=await hunt.getAttribute('data-surface-hunt');await hunt.click();await page.locator('[data-trail="'+target+'"]').waitFor();await hunt.click();
  await page.locator('.sa-delve[data-mode="tactical"]').waitFor();const tutorial=btn('Continue to battle');if(await tutorial.isVisible())await tutorial.click();
  const combat=await save();assert(combat.delve?.encounter?.tactics);assert(combat.delve.surface);assert.equal(combat.counters.combats,start.counters.combats);const template=combat.delve.encounter.enemies[0].template;
  await shot('magic-encounter');let spell=false,study=false,castCount=0;
  const active=()=>page.locator('.sa-delve').getAttribute('data-party-turn');
  const waitTurn=async()=>{await page.waitForFunction(()=>!document.querySelector('.sa-delve[data-party-turn="true"]'));};
  const dist=(a,b)=>Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9));
  for(let step=0;step<24&&(await save()).delve?.encounter;step++){
    await waitTurn();const before=await save(),battle=before.delve.encounter;const i=battle.enemies.findIndex(e=>e.hp>0);assert(i>=0);
    const select=page.locator('[data-quarter-target="'+i+'"]');if(await select.isVisible())await select.click();
    const read=btn('Read weakness'),seal=page.locator('.sa-tactical-moves [data-technique="scholarSeal"]'),guard=btn('Guard and counter');
    if(!battle.enemies[i].known&&await read.isEnabled()){
      await read.click();const after=await save();assert(after.delve?.encounter?.enemies[i].known);assert(after.delve.encounter.research.studied.includes(i));await waitTurn();await shot('magic-study');if(!study){study=true;await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),after);await page.locator('.sa-delve[data-mode="tactical"]').waitFor();}continue;
    }
    if(battle.enemies[i].known&&await seal.isEnabled()){
      await shot('magic-spell-ready');
      // The cue is intentionally short-lived. Capture the real inserted DOM in
      // the browser before clicking, instead of racing three independent
      // Playwright RPCs against its normal unmount timer.
      await page.evaluate(target=>{
        window.magicCastObservation?.stop();
        const selector='[data-battle-art="arcane"][data-hit-foe="'+target+'"]';
        const prior=new Set(document.querySelectorAll(selector)),records=[];
        const scan=()=>{
          for(const el of document.querySelectorAll(selector)){
            if(prior.has(el))continue;
            const damage=el.querySelector('strong'),landing=el.querySelector('.sa-strike-landing');
            if(!damage||!landing||!el.isConnected)continue;
            const rect=damage.getBoundingClientRect(),css=getComputedStyle(damage);
            const rendered=rect.width>0&&rect.height>0&&css.visibility!=='hidden'&&css.display!=='none';
            const record={outcome:el.getAttribute('data-outcome'),text:damage.innerText,rendered,
              target:el.getAttribute('data-hit-foe'),art:el.getAttribute('data-battle-art')};
            if(!records.some(r=>r.outcome===record.outcome&&r.text===record.text&&r.rendered===record.rendered))records.push(record);
          }
        };
        const observer=new MutationObserver(scan);
        observer.observe(document.body,{childList:true,subtree:true,attributes:true,characterData:true});
        let frame=0;const track=()=>{scan();frame=requestAnimationFrame(track);};frame=requestAnimationFrame(track);
        window.magicCastObservation={records,stop:()=>{observer.disconnect();cancelAnimationFrame(frame);}};
      },i);
      await seal.click();castCount++;
      const after=await save();
      if(!after.delve?.encounter||after.delve.encounter.enemies[i].hp<battle.enemies[i].hp){
        spell=true;assert(after.focus<=before.focus-1);
        await page.waitForFunction(()=>window.magicCastObservation?.records.some(r=>r.rendered));
        const records=await page.evaluate(()=>window.magicCastObservation.records);
        assert(records.some(r=>r.rendered&&r.art==='arcane'&&r.target===String(i)&&r.outcome==='hit'&&/^−[1-9]\d*$/.test(r.text)),JSON.stringify(records));
        await shot('magic-cast');
      }
      await page.evaluate(()=>window.magicCastObservation.stop());
      continue;
    }
    if(before.focus<3&&await guard.isEnabled()){await guard.click();continue;}
    const tiles=await page.locator('.sa-tactical-grid [data-step="true"]:enabled').evaluateAll(items=>items.map(x=>({id:Number(x.dataset.tile),risk:!!x.dataset.stepRisk})));const foe=battle.tactics.cells[i];tiles.sort((a,b)=>Number(a.risk)-Number(b.risk)||dist(a.id,foe)-dist(b.id,foe));
    if(tiles.length&&dist(tiles[0].id,foe)<dist(before.delve.cell,foe)){await page.locator('.sa-tactical-grid [data-tile="'+tiles[0].id+'"]').click();continue;}
    assert(await guard.isEnabled());await guard.click();
  }
  const victorious=await save();assert(study&&spell&&castCount>0);assert.equal(victorious.delve,null);assert(victorious.counters.combats>combat.counters.combats);assert(victorious.callingPractice>0);assert(victorious.journey.combatResearch.insight.includes(template));assert(victorious.gold>combat.gold);assert(victorious.xp>combat.xp);
  // Verify the actual victory save before opening the journal; a transient
  // visual cue can still be mounted even when the completed fight is saved.
  await waitTurn();await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),victorious);
  await click('Journal');await click('Collections');const research=page.locator('[data-research-id="insight"][data-research-count="1"]');await research.waitFor();await research.scrollIntoViewIfNeeded();await shot('magic-research');
  // Actual return to town before purchases/exhibition. A bought sample never creates field provenance.
  await click('Map');const leave=page.locator('[data-leave-trail]');if(await leave.isVisible()){await leave.click({noWaitAfter:true});await page.waitForFunction(key=>!JSON.parse(localStorage.getItem(key))?.slots[0]?.surfaceTrip,KEY);}
  await click('Town life');await click('Market');const beforeBuy=await save();assert(!beforeBuy.journey.museum.samples.herb);
  const buy=page.locator('[data-good="herb"]').getByRole('button',{name:/^Buy/});assert(await buy.isEnabled());await buy.click({noWaitAfter:true});await waitRevision(beforeBuy);const paid=await save();assert.equal(paid.goods.herb,beforeBuy.goods.herb+1);assert.equal(paid.journey.museum.samples.herb,undefined);
  // A genuine separate regional journey to Mirage Dunes, following legal
  // ordinary visible board cells to the seed deposit and back.
  await click('Map');await page.locator('[data-region-open]').click();await page.locator('.sa-region-departure [data-region="desert"] button').click();const boardRegion=page.locator('.sa-region-view[data-region="desert"]');await boardRegion.waitFor();
  const step=async cell=>{await page.locator('[data-region-cell="'+cell+'"] [data-region-hit]').click({noWaitAfter:true});await page.waitForFunction(({key,cell})=>JSON.parse(localStorage.getItem(key))?.slots[0]?.regionExpedition?.cell===cell,{key:KEY,cell});};
  for(const cell of [38,31,32,25,18,11,4])await step(cell);
  const beforeSeed=await save();await page.locator('[data-region-gather]').click({noWaitAfter:true});await waitRevision(beforeSeed);const seeds=await save();assert.equal(seeds.goods.seed,beforeSeed.goods.seed+3);assert.equal(seeds.journey.museum.samples.seed.kind,'region');assert.equal(seeds.journey.museum.samples.seed.region,'desert');assert.equal(seeds.journey.museum.samples.seed.at,seeds.time);assert.equal(await page.locator('[data-region-gather]').isEnabled(),false);await shot('museum-regional-seed');
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),seeds);
  for(const cell of [11,18,25,32,31,38,45])await step(cell);
  await page.locator('[data-region-return]').click({noWaitAfter:true});await page.waitForFunction(key=>!JSON.parse(localStorage.getItem(key))?.slots[0]?.regionExpedition,KEY);
  await click('Journal');await click('Collections');await museum.waitFor();
  assert.equal(await museum.locator('[data-specimen-found="true"]').count(),3);
  const ore=museum.locator('[data-specimen="ore"]'),seed=museum.locator('[data-specimen="seed"]'),fish=museum.locator('[data-specimen="fish"]');
  assert((await seed.locator('[data-specimen-origin]').innerText()).includes('Mirage Dunes'));assert((await ore.locator('[data-specimen-origin]').innerText()).includes('Field collection'));assert.equal(await museum.locator('[data-specimen="herb"]').getAttribute('data-specimen-found'),'false');
  await seed.scrollIntoViewIfNeeded();await shot('museum-provenance');
  let pre=await save();await ore.locator('[data-exhibit-mode="grant"]').click({noWaitAfter:true});await waitRevision(pre);let post=await save();
  assert.equal(post.goods.ore,pre.goods.ore-1);assert.equal(post.time,pre.time+2);assert.equal(post.gold,pre.gold+8);assert.equal(post.journey.museum.exhibits.ore.mode,'grant');assert.equal(await ore.locator('[data-exhibit-mode]').count(),0);assert.equal(post.inspiration,pre.inspiration);await ore.scrollIntoViewIfNeeded();await shot('museum-grant');
  pre=await save();const researchButton=seed.locator('[data-exhibit-mode="research"]');assert(await researchButton.isEnabled());await researchButton.evaluate(el=>el.scrollIntoView({block:'center'}));await researchButton.scrollIntoViewIfNeeded();await researchButton.click({noWaitAfter:true});await waitRevision(pre);post=await save();assert.equal(post.goods.seed,pre.goods.seed-1);assert.equal(post.time,pre.time+2);assert.equal(post.gold,pre.gold);assert.equal(post.inspiration,Math.min(5,pre.inspiration+1));assert(post.xp===pre.xp+3||post.level>pre.level);assert.equal(post.journey.museum.exhibits.seed.mode,'research');assert.equal(post.journey.museum.exhibits.seed.comparison,template);assert.equal(await seed.locator('[data-exhibit-mode]').count(),0);assert.equal(await fish.locator('[data-exhibit-mode]').count(),2);await seed.scrollIntoViewIfNeeded();await shot('museum-research');
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),post);await click('Journal');await click('Collections');assert.equal(await museum.locator('[data-specimen-exhibited="true"]').count(),2);assert.equal(await museum.locator('[data-specimen="seed"] [data-exhibit-mode]').count(),0);
  const lang=width===390?'JAPANESE':width===568?'HIRAGANA':'ENGLISH';
  if(lang!=='ENGLISH'){await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});await click(lang==='JAPANESE'?/^続きから/:/^つづきから/);assert.deepEqual(await save(),post);await click(lang==='JAPANESE'?'旅日誌':'たびにっし');await click(lang==='JAPANESE'?'図鑑':'ずかん');await museum.waitFor();assert.equal(await museum.locator('[data-specimen-exhibited="true"]').count(),2);await seed.scrollIntoViewIfNeeded();await shot('museum-localized');}
  assert.deepEqual(errors,[]);console.log('PASS new scholar real field specimens, actual independent dune provenance, combat research, grant and research exhibits, exact reload',width,height,post.time,post.gold,post.inspiration);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
