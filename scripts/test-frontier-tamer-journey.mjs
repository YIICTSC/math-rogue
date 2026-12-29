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
// Isolated negative reducer fixtures are separate from the fresh UI journey below.
const model=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
import assert from 'node:assert/strict';
import {defaultCharacter,startAdventure} from './src/mini-games/school-trpg/adventure/state';
import {adventureTransition as step} from './src/mini-games/school-trpg/adventure/engine';
import {companionParameters,formParty} from './src/mini-games/school-trpg/adventure/party';
const s=startAdventure({...defaultCharacter(),name:'Fixture'},'tamer-negative');
const id='fixture-guest';
s.friends[id]={resident:{id,name:['試験','Fixture'],role:'keeper',art:0,site:['遺跡','Ruins'],shift:'all'},creature:0,trust:6,visitedDay:0,offeredDay:0};
s.followers.push(id);
const act=(at)=>({type:'creature-care',id,revision:at.revision});
const p=companionParameters(s,id,'keeper');
assert.equal(step(s,{...act(s),revision:s.revision+1}),s);
const hungry=structuredClone(s);hungry.goods.ration=0;assert.equal(step(hungry,act(hungry)),hungry);
const nonCreature=structuredClone(s);delete nonCreature.friends[id].creature;assert.equal(step(nonCreature,act(nonCreature)),nonCreature);
const away=structuredClone(s);away.followers=[];assert.equal(step(away,act(away)),away);
const first=step(s,act(s));assert.notEqual(first,s);assert.equal(first.goods.ration,s.goods.ration-1);assert.equal(first.friends[id].memories,1);assert.equal(first.friends[id].trust,7);assert.equal(formParty(first)[0].max,p.max+4);assert.equal(step(first,act(first)),first);
const nextDay=structuredClone(first);nextDay.time+=24;const second=step(nextDay,act(nextDay));assert.notEqual(second,nextDay);assert.equal(second.friends[id].memories,2);assert.equal(second.friends[id].trust,8);assert.equal(formParty(second)[0].max,p.max+8);assert.equal(companionParameters(second,id,'keeper').power,p.power+1);
const later=structuredClone(second);later.time+=24;assert.equal(step(later,act(later)),later);
console.log('PASS isolated creature care eligibility, resource, day and cap, actual battle parameters');
`},bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
await import('data:text/javascript;base64,'+Buffer.from(model.outputFiles[0].text).toString('base64'));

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
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:process.env.SIZES==='small'?[[568,320]]:process.env.SIZES==='portrait'?[[390,844]]:process.env.SIZES==='landscape'?[[844,390]]:[[1200,850],[390,844],[844,390],[568,320]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  page.setDefaultTimeout(45000);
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
  await mount();await btn('New character').waitFor();await click('New character');
  await page.locator('form.sa-create input').first().fill('Sora the Creature Friend');
  await click('Background');await click('Lantern Envoy');await click('Attributes');
  await click('Insight −');await click('Presence ＋');
  await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);
  await btn('Town life').waitFor();const start=await save();assert.equal(start.character.calling,'envoy');assert.equal(start.revision,0);
  await click('Town life');await click(/^Review a lesson/);
  const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');
  await challenge.locator('.basic-challenge-question h3').waitFor();
  const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText(),sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);
  await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();await challenge.waitFor({state:'hidden'});assert((await save()).inspiration>start.inspiration);
  for(let n=0;n<10&&!(await save()).talent;n++)await click(/^Work a shift/);
  const earned=await save();assert(earned.talent>0);console.log('earned',earned.time,earned.hp,earned.gold,earned.talent);
  await click('Meals');const meal=btn(/^Get a hot meal at the inn/);if(await meal.isEnabled())await meal.click();await click('Home');await click(/^Stay at the inn/);
  await click('Journal');await click('Field guide');await click('Training');
  const oratory=page.locator('.sa-exp-training article').filter({hasText:'Oratory'});await oratory.getByRole('button',{name:/^Learn/}).click();
  const trained=await save();console.log('trained',trained.time,trained.hp,trained.frontier.liquids.water);assert(trained.frontier.skills.diplomacy);assert.equal(trained.talent,earned.talent-1);
  await click('Camp and rules');await page.getByRole('checkbox',{name:'Manual tactical combat'}).check();
  await click('Map');await page.locator('[data-enter-trail]').click();
  const hunt=page.locator('[data-surface-hunt]');await hunt.waitFor();const target=await hunt.getAttribute('data-surface-hunt');await hunt.click();await page.locator('[data-trail="'+target+'"]').waitFor();await hunt.click();
  await page.locator('.sa-delve[data-mode="tactical"]').waitFor();const tutorial=btn('Continue to battle');if(await tutorial.isVisible())await tutorial.click();
  const combat=await save();assert(combat.delve?.encounter?.tactics);const template=combat.delve.encounter.enemies[0].template;
  const waitTurn=async()=>await page.waitForFunction(()=>!document.querySelector('.sa-delve[data-party-turn="true"]'));
  const dist=(a,b)=>Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9));
  const recruit=btn('Offer water and recruit'),read=btn('Read weakness'),guard=btn('Guard and counter');let offered=0;
  for(let step=0;step<18&&(await save()).delve?.encounter;step++){
    await waitTurn();const before=await save(),battle=before.delve.encounter;const i=battle.enemies.findIndex(e=>e.hp>0);
    const select=page.locator('[data-quarter-target="'+i+'"]');if(await select.isVisible())await select.click();
    if(!battle.enemies[i].known&&await read.isEnabled()){await read.click();continue;}
    if(await recruit.isEnabled()){await shot('tamer-recruit');await recruit.click();offered++;assert.equal((await save()).frontier.liquids.water,before.frontier.liquids.water-2);continue;}
    const tiles=await page.locator('.sa-tactical-grid [data-step="true"]:enabled').evaluateAll(items=>items.map(x=>({id:Number(x.dataset.tile),risk:!!x.dataset.stepRisk})));const foe=battle.tactics.cells[i];tiles.sort((a,b)=>Number(a.risk)-Number(b.risk)||dist(a.id,foe)-dist(b.id,foe));
    if(tiles.length&&dist(tiles[0].id,foe)<dist(before.delve.cell,foe)){await page.locator('.sa-tactical-grid [data-tile="'+tiles[0].id+'"]').click();continue;}
    await guard.click();
  }
  const recruited=await save();console.log('recruit',offered,recruited.time,recruited.followers,recruited.fallenAt);assert(offered>0);assert.equal(recruited.delve,null);const id=recruited.followers.find(id=>recruited.friends[id].creature===template);assert(id);assert.equal(recruited.friends[id].trust,6);
  await waitTurn();await click('Map');const leave=page.locator('[data-leave-trail]');if(await leave.isVisible())await leave.click();
  await click('People');await click('Party and formation');
  const care=page.locator('[data-creature-care]');await care.waitFor();assert.equal(await care.count(),1);assert(await care.locator('img').isVisible());const avatar=await care.locator('img').boundingBox();assert(avatar.width<=65&&avatar.height<=65);const careBtn=care.getByRole('button');
  await shot('tamer-before-care');const beforeCare=await save();assert(await careBtn.isEnabled());await careBtn.click();const cared=await save();assert.equal(cared.goods.ration,beforeCare.goods.ration-1);assert.equal(cared.friends[id].trust,7);assert.equal(cared.friends[id].memories,1);assert.equal(cared.time,beforeCare.time+2);assert(await careBtn.isDisabled());await shot('tamer-care');
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),cared);
  await click('People');await click('Party and formation');assert(await careBtn.isDisabled());
  await click('Town life');await click('Meals');if(await meal.isEnabled())await meal.click();await click('Home');for(let n=0;n<4&&Math.floor((await save()).time/24)===Math.floor(cared.time/24);n++)await click(/^Stay at the inn/);
  await click('People');await click('Party and formation');assert(await careBtn.isEnabled());const beforeSecond=await save();await careBtn.click();const bonded=await save();assert.equal(bonded.friends[id].trust,8);assert.equal(bonded.friends[id].memories,2);assert.equal(bonded.goods.ration,beforeSecond.goods.ration-1);assert(await careBtn.isDisabled());
  await shot('tamer-complete-care');const trainedMax=Number((await care.locator('small').first().innerText()).match(/HP (\d+)/)[1]);const creatureArt=await care.locator('img').getAttribute('src');
  // The identical persisted state is then rendered in the selected natural/kana locale, not synthesized.
  const lang=width===390?'JAPANESE':width===568?'HIRAGANA':'ENGLISH';
  if(lang!=='ENGLISH'){await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});await click(lang==='JAPANESE'?/^続きから/:/^つづきから/);await click(lang==='JAPANESE'?'交流':'こうりゅう');await click(lang==='JAPANESE'?'仲間と陣形':'なかまと じんけい');await care.waitFor();assert(await care.getByText(lang==='JAPANESE'?/魔物の世話/:/まものの せわ/).isVisible());assert(await care.getByRole('button',{name:lang==='JAPANESE'?'練習完了':'れんしゅう かんりょう'}).isDisabled());await shot('tamer-localized');assert.deepEqual(await save(),bonded);}
  await mount();await click(/^Continue/);assert.deepEqual(await save(),bonded);
  await click('Map');await page.locator('[data-enter-trail]').click();
  await page.locator('[data-visit-plaza]').click();const remote=page.locator('[data-plaza-remote="true"][data-plaza-party="true"]');await remote.waitFor();assert.equal(await remote.getAttribute('data-plaza-resident-id'),id);assert.equal(await remote.locator('[data-quarter-svg-art] image').getAttribute('href'),creatureArt);await shot('tamer-plaza');await remote.locator('rect').click();await page.locator('[data-plaza="party"]').waitFor();assert(await care.getByRole('button').isDisabled());await page.locator('[data-plaza-back]').click();
  // The companion panel must return to the actual square; confirm the
  // permanent exit remains physically tappable above the service list.
  const squareBack=page.locator('[data-plaza="square"] [data-plaza-back]');
  await squareBack.waitFor({state:'visible'});await shot('tamer-plaza-square-return');
  const backHit=await squareBack.evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {w:b.width,h:b.height,hit:el.contains(hit),actual:hit?.outerHTML.slice(0,180)}});
  assert(backHit.w>=24&&backHit.h>=24&&backHit.hit,'Square return covered '+width+'×'+height+': '+JSON.stringify(backHit));
  await squareBack.click();
  await hunt.waitFor();const target2=await hunt.getAttribute('data-surface-hunt');await hunt.click();await page.locator('[data-trail="'+target2+'"]').waitFor();await hunt.click();await page.locator('.sa-delve[data-mode="tactical"]').waitFor();
  const partyBattle=await save();const ally=partyBattle.delve.encounter.allies.find(a=>a.id===id);assert(ally);assert.equal(ally.max,trainedMax);assert.equal(ally.hp,trainedMax);
  const allyArt=page.locator('[data-tactical-ally] img').first();await allyArt.waitFor({state:'attached'});assert.equal(await allyArt.getAttribute('src'),creatureArt);await shot('tamer-trained-battle');await waitTurn();await guard.click();await waitTurn();const afterTurn=await save();assert(afterTurn.delve?.encounter?.turn>partyBattle.delve.encounter.turn);
  await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),afterTurn);assert.deepEqual(errors,[]);
  console.log('PASS fresh Lantern Envoy learning work oratory actual creature recruit and two paid training sessions exact save',width,height,offered);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
