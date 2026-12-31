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
import {cityLayout,cityRoute} from './src/mini-games/school-trpg/adventure/cityLayout';
import {cityVenueState} from './src/mini-games/school-trpg/adventure/cityVenueModel';
window.marketOpen=s=>cityVenueState(s,'market').open;
window.marketPath=(s,from)=>{const map=cityLayout(s.location);return cityRoute(map,from,map.sites.find(site=>site.id==='market').door)};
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
  await mount();await btn('New character').waitFor();await shot('title');await click('New character');
  await page.locator('form.sa-create input').first().fill('Sora the Spell Scholar');
  await click('Background');await click('Relic Scholar');await click('Attributes');
  await click('Presence −');await click('Presence −');await click('Insight ＋');await click('Insight ＋');
  await shot('creator');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  await btn('Town life').waitFor();const start=await save();assert.equal(start.character.calling,'scholar');assert.equal(start.character.stats.insight,4);assert.equal(start.gear[0].weapon,'wand');assert.equal(start.revision,0);assert.equal(start.focus,12);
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
  await page.locator('[data-task="gather"],[data-specialty]').click();const gathered=await save();assert(gathered.time>ruled.time);assert(Object.keys(gathered.goods).some(k=>gathered.goods[k]>ruled.goods[k]));await shot('magic-gathered');
  const hunt=page.locator('[data-surface-hunt]');await hunt.waitFor();const target=await hunt.getAttribute('data-surface-hunt');await hunt.click();await page.locator('[data-trail="'+target+'"]').waitFor();await hunt.click();
  await page.locator('.sa-delve[data-mode="tactical"]').waitFor();const tutorial=btn('Continue to battle');if(await tutorial.isVisible())await tutorial.click();
  const combat=await save();assert(combat.delve?.encounter?.tactics);assert(combat.delve.surface);assert.equal(combat.counters.combats,start.counters.combats);const template=combat.delve.encounter.enemies[0].template;
  await shot('magic-encounter');let spell=false,study=false,castCount=0;
  const active=()=>page.locator('.sa-delve').getAttribute('data-party-turn');
  const waitTurn=async()=>{await page.waitForFunction(()=>!document.querySelector('.sa-delve[data-party-turn="true"]'));};
  // The effect is intentionally transient. Capture the real DOM impact from before
  // the input, not only after a second process round-trip to read the save.
  const watchImpact=()=>page.evaluate(()=>{
    window.__frontierImpactWatch?.disconnect();window.__frontierImpactProof=[];
    const capture=node=>{if(!(node instanceof Element))return;for(const impact of [ ...(node.matches('[data-battle-art]')?[node]:[]),...node.querySelectorAll('[data-battle-art]')])window.__frontierImpactProof.push({art:impact.dataset.battleArt,foe:impact.dataset.hitFoe,outcome:impact.dataset.outcome,amount:impact.querySelector('strong')?.textContent??''});};
    window.__frontierImpactWatch=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(capture)));
    window.__frontierImpactWatch.observe(document.body,{childList:true,subtree:true});
  });
  const observedImpact=async(art,foe)=>{
    await page.waitForFunction(({art,foe})=>window.__frontierImpactProof?.some(p=>p.art===art&&p.foe===String(foe)),{art,foe});
    return page.evaluate(({art,foe})=>window.__frontierImpactProof.find(p=>p.art===art&&p.foe===String(foe)),{art,foe});
  };
  const dist=(a,b)=>Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9));
  for(let step=0;step<24&&(await save()).delve?.encounter;step++){
    await waitTurn();const before=await save(),battle=before.delve.encounter;const i=battle.enemies.findIndex(e=>e.hp>0);assert(i>=0);
    const select=page.locator('[data-quarter-target="'+i+'"]');if(await select.isVisible())await select.click();
    const read=btn('Read weakness'),seal=page.locator('.sa-tactical-moves [data-technique="scholarSeal"]'),guard=btn('Guard and counter');
    if(!battle.enemies[i].known&&await read.isEnabled()){
      await read.click();const after=await save();assert(after.delve?.encounter?.enemies[i].known);assert(after.delve.encounter.research.studied.includes(i));await waitTurn();await shot('magic-study');if(!study){study=true;await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),after);await page.locator('.sa-delve[data-mode="tactical"]').waitFor();}continue;
    }
    if(battle.enemies[i].known&&await seal.isEnabled()){
      await shot('magic-spell-ready');await watchImpact();await seal.click();castCount++;const after=await save();if(!after.delve?.encounter||after.delve.encounter.enemies[i].hp<battle.enemies[i].hp){spell=true;assert(after.focus<=before.focus-1);const impact=await observedImpact('arcane',i);assert.notEqual(impact.outcome,'miss');assert(impact.amount.startsWith('−'));await page.waitForTimeout(110);await shot('magic-cast');}continue;
    }
    if(before.focus<3&&await guard.isEnabled()){await guard.click();continue;}
    const tiles=await page.locator('.sa-tactical-grid [data-step="true"]:enabled').evaluateAll(items=>items.map(x=>({id:Number(x.dataset.tile),risk:!!x.dataset.stepRisk})));const foe=battle.tactics.cells[i];tiles.sort((a,b)=>Number(a.risk)-Number(b.risk)||dist(a.id,foe)-dist(b.id,foe));
    if(tiles.length&&dist(tiles[0].id,foe)<dist(before.delve.cell,foe)){await page.locator('.sa-tactical-grid [data-tile="'+tiles[0].id+'"]').click();continue;}
    assert(await guard.isEnabled());await guard.click();
  }
  const victorious=await save();assert(study&&spell&&castCount>0);assert.equal(victorious.delve,null);assert(victorious.counters.combats>combat.counters.combats);assert(victorious.callingPractice>0);assert(victorious.journey.combatResearch.insight.includes(template));assert(victorious.gold>combat.gold);assert(victorious.xp>combat.xp);
  await waitTurn();await click('Journal');await click('Collections');const research=page.locator('[data-research-id="insight"][data-research-count="1"]');await research.waitFor();await research.scrollIntoViewIfNeeded();await shot('magic-research');
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),victorious);
  // No state injection: a real first battle earned the weakness study proof.
  assert.equal(victorious.frontier.formulas,undefined);
  await click('Map');const leave=page.locator('[data-leave-trail]');if(await leave.isVisible())await leave.click();
  await click('Town life');await click('Meals');const meal=btn(/^Get a hot meal at the inn/);if(await meal.isEnabled())await meal.click({noWaitAfter:true});await click('Home');await click(/^Stay at the inn/);
  await click('Work');for(let n=0;n<5&&(await save()).gold<40;n++)await click(/^Work a shift/);
  await click('Market');for(const good of ['ore','herb'])if((await save()).goods[good]<1){const prior=await save();await page.locator('[data-good="'+good+'"]').getByRole('button',{name:/^Buy/}).click({noWaitAfter:true});await waitRevision(prior);}
  // W127: flask purchases are a physical trading-post service, not a remote journal action.
  const marketOpen=async()=>page.evaluate(s=>window.marketOpen(s),await save());
  if(!await marketOpen()){
    await click('Home');
    for(let n=0;n<24&&!await marketOpen();n++){const before=await save();await page.locator('[data-town-wait-hour]').click();await waitRevision(before);assert.equal((await save()).time,before.time+1);}
  }
  assert(await marketOpen(),'broker open for the actual purchase');
  await click('Journal');await click('Field guide');await click('Camp and rules');
  const guide=page.locator('.sa-expkit');const select=guide.locator('select').first();const second=guide.locator('select').nth(1);
  await select.selectOption('brine');const beforeGuide=await save();await click(/^Guide to flask supply/);
  const city=page.locator('[data-city-position]');await city.waitFor();assert.equal(await page.locator('[data-city-guide]').inputValue(),'market');assert.deepEqual(await save(),beforeGuide,'guidance cannot buy reagent');
  assert.equal(await page.locator('[data-city-enter][data-city-venue="market"]').count(),0,'no market service from the gate');
  const [x,y]=(await city.getAttribute('data-city-position')).split(',').map(Number);
  const path=await page.evaluate(([s,x,y])=>window.marketPath(s,{x,y}),[beforeGuide,x,y]);assert(path.length>1);
  for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await page.locator('[data-city-step="'+d+'"]').click();await page.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();}
  const door=await city.getAttribute('data-city-position');assert.deepEqual(await save(),beforeGuide);
  await page.locator('[data-city-enter][data-city-venue="market"]').click();
  const market=page.locator('[data-city-interior="market"]');await market.waitFor();assert.equal(await market.getAttribute('data-interior-position'),'58');
  assert.equal(await page.locator('[data-interior-service]').count(),0,'no purchase from the room entrance');
  await page.locator('[data-interior-guide]').click();await page.locator('[data-interior-service]').click();
  const shop=page.locator('[data-city-liquid-shop]');await shop.locator('summary').click();await shot('formula-market');
  const fill=async(id,n)=>{for(let k=0;k<n;k++){const prior=await save();const buy=shop.locator('[data-city-liquid="'+id+'"]');assert(await buy.isEnabled());await buy.click();await waitRevision(prior);const after=await save();assert.equal(after.frontier.liquids[id],prior.frontier.liquids[id]+1);assert.equal(after.gold,prior.gold-4);assert.equal(after.time,prior.time);}};
  await fill('brine',2);await fill('sap',1);await fill('chalk',1);
  const bought=await save();await page.locator('[data-interior-exit]').click();await page.locator('[data-city-position="'+door+'"]').waitFor();assert.deepEqual(await save(),bought);
  await click('Journal');await click('Field guide');await click('Camp and rules');
  await select.selectOption('sap');await second.selectOption('chalk');const preMix=await save();await click('Mix liquids');await waitRevision(preMix);const mixed=await save();assert.equal(mixed.frontier.liquids.resin,preMix.frontier.liquids.resin+2);assert.equal(mixed.frontier.liquids.sap,preMix.frontier.liquids.sap-1);assert.equal(mixed.frontier.liquids.chalk,preMix.frontier.liquids.chalk-1);await shot('formula-mix');
  const panel=page.locator('[data-spell-formulas]');await panel.locator('summary').click();const picture=panel.locator('[data-formula-research-art] image');assert((await picture.getAttribute('href')).endsWith('catalog/codex/cx-000072.webp'));await picture.evaluate(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()});await panel.locator('[data-formula="resinGlyph"]').scrollIntoViewIfNeeded();await shot('formula-cost');
  for(const [id,liquid,good] of [['brineGlyph','brine','ore'],['resinGlyph','resin','herb']]){
   const apply=panel.locator('[data-research-formula="'+id+'"]');const pre=await save();assert(await apply.isEnabled(),id+' inspiration '+pre.inspiration);await apply.click({noWaitAfter:true});await waitRevision(pre);const post=await save();assert.equal(post.frontier.formulas[id],true);assert.equal(post.frontier.liquids[liquid],pre.frontier.liquids[liquid]-1);assert.equal(post.goods[good],pre.goods[good]-1);assert.equal(post.inspiration,pre.inspiration-1);assert.equal(post.time,pre.time+2);assert.equal(await apply.count(),0);
  }
  const trained=await save();assert.equal(trained.frontier.liquids.brine,1);assert.equal(trained.frontier.liquids.resin,1);await shot('formula-learned');await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),trained);
  // Advance day and take another genuine surface encounter.
  await click('Town life');await click('Home');await click(/^Stay at the inn/);
  for(let i=0;i<3&&Math.floor((await save()).time/24)===Math.floor(victorious.time/24);i++)await click(/^Stay at the inn/);
  // A closed shop may have required waiting until the next shift. Eat using
  // existing provisions (or pay for a hot meal) before setting out, rather
  // than entering the second battle with the accumulated hunger penalty.
  await click('Meals');
  const beforeMeal=await save(),packed=btn(/^Eat a packed meal/),hot=btn(/^Get a hot meal at the inn/);
  if(await packed.isEnabled()){await packed.click();await waitRevision(beforeMeal);assert.equal((await save()).goods.ration,beforeMeal.goods.ration-1);}
  else if(await hot.isEnabled()){await hot.click();await waitRevision(beforeMeal);assert((await save()).gold<beforeMeal.gold);}
  assert((await save()).time-(await save()).lastMealAt<8,'fed before the second outing');
  await click('Map');await page.locator('[data-enter-trail]').click();await hunt.waitFor();const target2=await hunt.getAttribute('data-surface-hunt');await hunt.click();await page.locator('[data-trail="'+target2+'"]').waitFor();await hunt.click();
  await page.locator('.sa-delve[data-mode="tactical"]').waitFor();const encounter2=await save();assert(encounter2.delve?.encounter?.tactics);
  const used=new Set();let emptied=false,savedCast=false;
  for(let step=0;step<35&&(await save()).delve?.encounter;step++){
    await waitTurn();const before=await save(),battle=before.delve.encounter;const i=battle.enemies.findIndex(e=>e.hp>0);assert(i>=0);const selectTarget=page.locator('[data-quarter-target="'+i+'"]');if(await selectTarget.isVisible())await selectTarget.click();
    const read=btn('Read weakness'),seal=page.locator('.sa-tactical-moves [data-technique="scholarSeal"]'),guard=btn('Guard and counter');
    if(!battle.enemies[i].known&&await read.isEnabled()){await read.click({noWaitAfter:true});await waitRevision(before);continue;}
    if(battle.enemies[i].known&&(!used.has('resinGlyph')||!used.has('brineGlyph'))){
      await click('Combat techniques');
      const id=!used.has('resinGlyph')?'resinGlyph':'brineGlyph',liquid=id==='resinGlyph'?'resin':'brine',form=page.locator('.sa-techniques [data-technique="'+id+'"]');
      if(await form.isEnabled()){
        await form.scrollIntoViewIfNeeded();await shot('formula-cast-ready-'+id);await watchImpact();await form.click({noWaitAfter:true});await waitRevision(before);const after=await save();assert.equal(after.frontier.liquids[liquid],before.frontier.liquids[liquid]-1);assert(after.focus<=before.focus);assert(after.revision>before.revision);assert(after.delve?.encounter?after.delve.encounter.turn===battle.turn+1:true);
        const spellArt=id==='resinGlyph'?'snare':'arcane';await observedImpact(spellArt,i);await shot('formula-cast-'+id);
        if(id==='resinGlyph'&&after.delve?.encounter)assert(after.delve.encounter.enemies[i].pinnedUntil>=battle.turn+1);
        used.add(id);await waitTurn();
        if(after.delve?.encounter){await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),after);savedCast=true;await waitTurn();await click('Combat techniques');assert.equal(await page.locator('.sa-techniques [data-technique="'+id+'"]').isEnabled(),false);assert((await page.locator('[data-formula-reagent="'+id+'"]').innerText()).includes('0'));emptied=true;await page.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();}
        continue;
      }
      await page.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
    }
    if(battle.enemies[i].known&&await seal.isEnabled()){await seal.click({noWaitAfter:true});await waitRevision(before);continue;}
    if(before.focus<3&&await guard.isEnabled()){await guard.click({noWaitAfter:true});await waitRevision(before);continue;}
    const tiles=await page.locator('.sa-tactical-grid [data-step="true"]:enabled').evaluateAll(items=>items.map(x=>({id:Number(x.dataset.tile),risk:!!x.dataset.stepRisk})));const foe=battle.tactics.cells[i];tiles.sort((a,b)=>Number(a.risk)-Number(b.risk)||dist(a.id,foe)-dist(b.id,foe));
    if(tiles.length&&dist(tiles[0].id,foe)<dist(before.delve.cell,foe)){await page.locator('.sa-tactical-grid [data-tile="'+tiles[0].id+'"]').click({noWaitAfter:true});await waitRevision(before);continue;}
    assert(await guard.isEnabled());await guard.click({noWaitAfter:true});await waitRevision(before);
  }
  const final=await save();assert.deepEqual([...used].sort(),['brineGlyph','resinGlyph']);assert(emptied&&savedCast);assert.equal(final.delve,null);assert(final.counters.combats>victorious.counters.combats);assert.equal(final.frontier.liquids.brine,0);assert.equal(final.frontier.liquids.resin,0);await waitTurn();await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),final);
  console.log('Verified two victories and exact restored reagent state',width,height,final.time,final.hp,final.gold);
  await click('Map');const finalLeave=page.locator('[data-leave-trail]');if(await finalLeave.isVisible()){await finalLeave.click({noWaitAfter:true});await page.waitForFunction(key=>!JSON.parse(localStorage.getItem(key))?.slots[0]?.surfaceTrip,KEY);}
  const returned=await save();assert(!returned.surfaceTrip);
  const lang=width===390?'JAPANESE':width===568?'HIRAGANA':'ENGLISH';
  if(lang!=='ENGLISH'){await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});await click(lang==='JAPANESE'?/^続きから/:/^つづきから/);assert.deepEqual(await save(),returned);await click(lang==='JAPANESE'?'旅日誌':'たびにっし');await click(lang==='JAPANESE'?'野外手帳':'やがい てちょう');await click(lang==='JAPANESE'?'補給と設定':'ほきゅうと せってい');await page.locator('[data-spell-formulas] summary').click();assert.equal(await page.locator('[data-formula-learned]').count(),2);await shot('formula-localized');}
  assert.deepEqual(errors,[]);
  console.log('PASS two genuine scholar battles, both researched reagent spells consumed and persisted',width,height,final.time,final.hp,final.gold);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
