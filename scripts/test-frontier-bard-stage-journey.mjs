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
  await page.locator('form.sa-create input').first().fill('Sora the Traveling Bard');
  await click('Background');await click('Market Bard');await click('Attributes');
  await click('Might −');await click('Insight −');await click('Finesse ＋');await click('Finesse ＋');
  await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);await btn('Town life').waitFor();
  const start=await save();assert.equal(start.character.calling,'bard');assert.equal(start.revision,0);assert.equal(start.journey.bardStage,undefined);assert.equal(start.character.stats.finesse,4);
  const town=async()=>await click('Town life'),stage=page.locator('[data-bard-stage]');
  const work=async()=>{await town();await click('Work');await stage.waitFor();};
  await work();assert.equal(await stage.locator('[data-stage-rehearse="rhythm"]').isEnabled(),false);
  await click(/^Review a lesson/);const challenge=page.locator('[data-adventure-problem] .main-challenge-screen');await challenge.locator('.basic-challenge-question h3').waitFor();
  const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');if(await board.isVisible())await board.locator('button[data-gamepad-back]').first().click();
  const prompt=await challenge.locator('.basic-challenge-question h3').innerText(),sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);
  await challenge.locator('.basic-challenge-options').getByRole('button',{name:String(Number(sum[1])+Number(sum[2])),exact:true}).click();await challenge.waitFor({state:'hidden'});assert((await save()).counters.lessons===start.counters.lessons+1);
  const buy=async(good)=>{await town();await click('Market');const before=await save();if(before.goods[good]===0){await page.locator('[data-good="'+good+'"]').getByRole('button',{name:/^Buy/}).click({noWaitAfter:true});await waitRevision(before);assert.equal((await save()).goods[good],1);}};
  await buy('thread');await work();await stage.scrollIntoViewIfNeeded();await shot('bard-rehearse');
  for(const [act,good] of [['rhythm','timber'],['tale','thread']]){
    const before=await save(),b=stage.locator('[data-stage-rehearse="'+act+'"]');assert(await b.isEnabled());await b.click({noWaitAfter:true});await waitRevision(before);const after=await save();assert.equal(after.goods[good],before.goods[good]-1);assert.equal(after.time,before.time+2);assert.equal(after.journey.bardStage.learned[act],after.time);assert.equal(await b.count(),0);
  }
  const learned=await save();await stage.scrollIntoViewIfNeeded();await shot('bard-learned');await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),learned);
  const feed=async()=>{const before=await save();if(before.time-before.lastMealAt<16)return;await town();await click('Meals');const packed=btn(/^Eat a packed meal/);if(await packed.isEnabled()){await packed.click({noWaitAfter:true});await waitRevision(before);}};
  const waitUntil=async(target)=>{
    while((await save()).time<target){
      await feed();const before=await save(),diff=target-before.time;assert(diff>=2,'real even-hour wait '+diff);await town();await click('Home');await click(diff>=8?'Wait eight hours':/^Rest on a bench/);await waitRevision(before);assert((await save()).time<=target);
    }await feed();assert.equal((await save()).time,target);
  };
  const show=async(act,role,day)=>{
    await work();const select=stage.locator('[data-stage-select="'+act+'"]');await select.click({noWaitAfter:true});const choice=stage.locator('[data-stage-audience]');await choice.waitFor();const id=await choice.locator('option').evaluateAll((nodes,role)=>nodes.find(n=>n.value.endsWith('/'+role))?.value,role);assert(id,role+' real square audience');await choice.selectOption(id);assert((await stage.locator('[data-stage-quote]').innerText()).includes('Trust +'));
    const before=await save();assert.equal(Math.floor(before.time/24)+1,day);const perform=stage.locator('[data-stage-show]');assert(await perform.isEnabled());await perform.scrollIntoViewIfNeeded();await shot('bard-choice-'+day);await perform.click({noWaitAfter:true});await waitRevision(before);const after=await save(),receipt=after.journey.bardStage.last;
    assert.equal(receipt.at,before.time);assert.equal(receipt.listener,id);assert.equal(receipt.matched,true);assert.equal(receipt.act,act);assert.equal(after.time,before.time+2);assert.equal(after.gold,before.gold+receipt.gold);assert.equal(after.friends[id].trust,(before.friends[id]?.trust??0)+receipt.trust);assert.equal(after.journey.bardStage.shows,day);assert.equal(after.journey.bardStage.acclaim,day);assert.equal(await perform.isEnabled(),false);
    await stage.locator('[data-stage-receipt]').scrollIntoViewIfNeeded();await shot('bard-show-'+day);
    return {after,id,receipt};
  };
  assert.equal((await save()).time,13);await waitUntil(15);const one=await show('rhythm','grower',1);assert.equal(one.receipt.gold,8);assert.equal(one.receipt.trust,2);
  await buy('seed');await click('People');await click('Residents');await page.locator('.sa-resident-picker select').selectOption(one.id);
  const beforeGift=await save();await click(/^Give a gift/);await waitRevision(beforeGift);const gift=await save();assert.equal(gift.goods.seed,beforeGift.goods.seed-1);assert.equal(gift.friends[one.id].trust,4);
  const beforeRecruit=await save();await click(/^Invite to travel/);await waitRevision(beforeRecruit);const recruited=await save();assert(recruited.followers.includes(one.id));await shot('bard-recruited');
  await waitUntil(42);const two=await show('tale','keeper',2);assert.equal(two.receipt.gold,4);assert.equal(two.receipt.inspiration,1);await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),two.after);
  await waitUntil(64);const three=await show('rhythm','broker',3);assert.equal(three.receipt.trust,2);assert((await stage.locator('[data-stage-acclaim]').innerText()).includes('3/3'));
  await feed();await click('Journal');await click('Field guide');await click('Camp and rules');await page.getByRole('checkbox',{name:'Manual tactical combat'}).check();
  await click('Map');await page.locator('[data-enter-trail]').click();const hunt=page.locator('[data-surface-hunt]');await hunt.waitFor();const target=await hunt.getAttribute('data-surface-hunt');await hunt.click();await page.locator('[data-trail="'+target+'"]').waitFor();await hunt.click();
  await page.locator('.sa-delve[data-mode="tactical"]').waitFor();const tutorial=btn('Continue to battle');if(await tutorial.isVisible())await tutorial.click();
  const opening=await save();assert(opening.delve?.encounter?.tactics);assert(opening.delve.encounter.allies?.some(a=>a.id===one.id));await shot('bard-party-battle');
  const waitTurn=async()=>await page.waitForFunction(()=>!document.querySelector('.sa-delve[data-party-turn="true"]'));
  const distance=(a,b)=>Math.abs(a%9-b%9)+Math.abs(Math.floor(a/9)-Math.floor(b/9));let rally=false;
  for(let n=0;n<40&&(await save()).delve?.encounter;n++){
    await waitTurn();const before=await save(),b=before.delve.encounter;const i=b.enemies.findIndex(e=>e.hp>0);assert(i>=0);
    const select=page.locator('[data-quarter-target="'+i+'"]');if(await select.isVisible())await select.click();
    const ability=page.locator('.sa-tactical-moves [data-technique="bardRally"]'),strike=page.locator('.sa-tactical-moves').getByRole('button',{name:/^Strike\b/}),heavy=page.locator('.sa-tactical-moves').getByRole('button',{name:/^Break guard\b/}),guard=page.locator('.sa-tactical-moves').getByRole('button',{name:/^Guard\b/});
    if(!rally&&await ability.isEnabled()){
      await ability.click({noWaitAfter:true});await waitRevision(before);const after=await save();assert(after.delve?.encounter?.callingPractice==='performed'||after.callingPractice>opening.callingPractice||after.callingPractice===1);rally=true;await shot('bard-rally');continue;
    }
    if(await heavy.isVisible()&&await heavy.isEnabled()){await heavy.click({noWaitAfter:true});await waitRevision(before);continue;}
    if(await strike.isVisible()&&await strike.isEnabled()){await strike.click({noWaitAfter:true});await waitRevision(before);continue;}
    const tiles=await page.locator('.sa-tactical-grid [data-step="true"]:enabled').evaluateAll(nodes=>nodes.map(x=>({id:Number(x.dataset.tile),risk:!!x.dataset.stepRisk})));const foe=b.tactics.cells[i];tiles.sort((a,b)=>Number(a.risk)-Number(b.risk)||distance(a.id,foe)-distance(b.id,foe));
    if(tiles.length&&distance(tiles[0].id,foe)<distance(before.delve.cell,foe)){await page.locator('.sa-tactical-grid [data-tile="'+tiles[0].id+'"]').click({noWaitAfter:true});await waitRevision(before);continue;}
    assert(await guard.isEnabled());await guard.click({noWaitAfter:true});await waitRevision(before);
  }
  const won=await save();assert(rally);assert.equal(won.delve,null);assert(won.counters.combats>opening.counters.combats);assert(won.callingPractice>0);assert.equal(won.journey.bardStage.acclaim,3);
  await waitTurn();await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await save(),won);
  await click('Map');const leave=page.locator('[data-leave-trail]');if(await leave.isVisible()){await leave.click({noWaitAfter:true});await page.waitForFunction(key=>!JSON.parse(localStorage.getItem(key))?.slots[0]?.surfaceTrip,KEY);}
  const returned=await save();
  const lang=width===390?'JAPANESE':width===568?'HIRAGANA':'ENGLISH';if(lang!=='ENGLISH'){await page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});await click(lang==='JAPANESE'?/^続きから/:/^つづきから/);assert.deepEqual(await save(),returned);await click(lang==='JAPANESE'?'暮らし':'くらし');await click(lang==='JAPANESE'?'仕事':'しごと');await stage.waitFor();await stage.scrollIntoViewIfNeeded();await shot('bard-localized');}
  assert.deepEqual(errors,[]);console.log('PASS fresh bard actual lesson two rehearsals/three stage shows/mastery/real friend recruitment and Rally victory exact reload',width,height,won.time,won.hp,won.gold);
  await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
