import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {createRequire} from 'node:module';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {fieldFloor} from './src/mini-games/school-trpg/adventure/frontierWorld';
import {neighbor} from './src/mini-games/school-trpg/adventure/world';
window.mount=language=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={language} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
window.nearestEncounter=s=>{
 const floor=fieldFloor(s),queue=[[s.delve.cell,[]]],seen=new Set([s.delve.cell]);
 while(queue.length){
  const [at,route]=queue.shift();
  if(['pack','guardian'].includes(floor.features[at]))return route;
  for(let d=0;d<4;d++){const n=neighbor(at,d);if(!floor.open.has(n)||seen.has(n))continue;seen.add(n);queue.push([n,[...route,d]]);}
 }throw Error('No encounter in connected dungeon');
};
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis','process.env.NODE_ENV':'"production"'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
// Use the production theme and the same CSS rules, scanning only the actual game/quiz component paths for this focused browser run.
const tw=createRequire(import.meta.url)('../tailwind.config.cjs');
const globalCSS=(await postcss([tailwindcss({...tw,content:['./src/components/**/*.{ts,tsx}','./src/mini-games/shared/**/*.{ts,tsx}','./src/mini-games/school-trpg/**/*.{ts,tsx}']})]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
// Serve the actual compiled entry and assets once; keep HTTP caching enabled
// rather than forwarding many large identical asset payloads per context.
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':path==='/'?'no-store':'public,max-age=3600'});res.end(body)};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="/proof.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/proof.js"></script>');
 if(path==='/proof.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/proof.css')return send('text/css; charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',svg:'image/svg+xml',ogg:'audio/ogg',mp3:'audio/mpeg',wav:'audio/wav',wasm:'application/wasm',woff2:'font/woff2',json:'application/json'};
 const file='public'+path,type=types[path.split('.').at(-1)];
 if(type&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size,'Cache-Control':'public,max-age=3600'});createReadStream(file).pipe(res);return}
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});
const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).slots[0],KEY);
try{
 for(const [width,height,language] of [[1200,850,'ENGLISH'],[390,844,'JAPANESE'],[568,320,'JAPANESE']].filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').includes(String(w)))){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),p=await context.newPage(),errors=[];
  p.setDefaultTimeout(22000);p.on('pageerror',e=>errors.push(e.message));
  await context.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7941'});
  if(width<1200){const c=await context.newCDPSession(p);await c.send('Emulation.setSafeAreaInsetsOverride',{insets:width<height?{top:44,bottom:34,left:0,right:0}:{top:0,bottom:21,left:34,right:34}});}
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof window.mount==='function');await p.evaluate(l=>window.mount(l),language);
  const ja=language==='JAPANESE',local=(en,jp)=>ja?jp:en,button=(en,jp)=>p.getByRole('button',{name:local(en,jp),exact:true});
  const click=async sel=>{const l=typeof sel==='string'?p.locator(sel):sel;await l.scrollIntoViewIfNeeded();await l.click()};
  const gotoStage=ph=>p.locator('[data-tutorial-stage="'+ph+'"]').waitFor();
  const act=ph=>click('[data-tutorial-act="'+ph+'"]'),move=d=>click('[data-tutorial-move="'+d+'"]');
  const noFree=async()=>{assert.equal(await p.getByRole('button',{name:/^(Declare(?: an action)?|自由宣言|じゆうせんげん)$/}).count(),0);assert.equal(await p.locator('#sa-declare-title').count(),0)};
  const shot=async name=>{assert(await p.locator('.sa-app').evaluate(e=>e.scrollWidth<=innerWidth+1));if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:86})};
  const close=async()=>{if(await p.getByRole('dialog').count())await click(p.getByRole('dialog').getByRole('button',{name:local('Close','閉じる'),exact:true}).first())};
  const title=p.locator('.sa-frontier-title');
  const restore=async()=>{const before=await read(p);await click('.sa-status > button:first-child');await title.waitFor();await click('.sa-frontier-journeys > button.sa-primary');await p.locator('[data-frontier-screen=play]').waitFor();assert.deepEqual(await read(p),before)};
  await click(button('New character','新しい主人公'));await p.locator('form.sa-create input').first().fill('Context action proof');
  await click(button('Journey rules','旅の設定'));const mode=p.getByRole('checkbox',{name:local('Manual tactical combat','手動の戦術戦闘'),exact:true});
  assert(await mode.isChecked(),'manual default preserved');await mode.uncheck();await p.locator('[data-homestead-tutorial-toggle]').uncheck();
  await click('form.sa-create button[type=submit]');await gotoStage('walk');
  await move(0);await gotoStage('gather');await act('gather');await gotoStage('meal');await move(2);await act('meal');await gotoStage('combat');await act('combat');
  await p.locator('[data-quarter-combat]').waitFor();const continueButton=button('Continue to battle','戦闘を始める');
  if(await continueButton.isVisible())await click(continueButton);
  await gotoStage('build');await act('build');await gotoStage('exit');await move(2);await move(2);await act('exit');
  await p.locator('[data-city-at-gate="0"]').waitFor();assert.equal((await read(p)).tutorial.stage,'complete');await noFree();
  await click(button('Town activities','町の案内'));await p.locator('.sa-town-hub-actions').waitFor();await noFree();await shot('town-actions');
  await click(button('Town life','暮らし'));const beforeWork=await read(p);
  await click(p.getByRole('button',{name:ja?/^町で働く/:/^Work a shift/}));let afterWork=await read(p);assert(afterWork.gold>beforeWork.gold);assert.equal(afterWork.counters.jobs,beforeWork.counters.jobs+1);
  await click(p.getByRole('button',{name:ja?/^学園の復習/:/^Review a lesson/}));
  const challenge=p.locator('[data-adventure-problem] .main-challenge-screen');await challenge.locator('.basic-challenge-question h3').waitFor();
  const unit=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');if(await unit.isVisible())await click(unit.locator('button[data-gamepad-back]').first());
  const sum=(await challenge.locator('.basic-challenge-question h3').innerText()).match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,'arithmetic prompt');await click(challenge.locator('.basic-challenge-options').getByRole('button',{name:String(+sum[1]+ +sum[2]),exact:true}));
  await challenge.waitFor({state:'hidden'});assert.equal((await read(p)).counters.lessons,afterWork.counters.lessons+1);await shot('work-and-lesson');
  await click(p.locator('.sa-nav').getByRole('button',{name:local('Explore','探索'),exact:true}));if(await button('Town activities','町の案内').isVisible())await click(button('Town activities','町の案内'));
  await click(button('Enter the ruins','遺跡へ入る'));await click(button('Explore options','探索メニュー'));await noFree();
  await p.getByRole('dialog').getByRole('button',{name:local('Auto-explore','未踏の道を探す'),exact:true}).waitFor();await shot('explore-options');await close();
  const route=await p.evaluate(s=>window.nearestEncounter(s),await read(p));
  const directions=['.sa-step-front','.sa-turn-right','.sa-step-back','.sa-turn-left'];
  for(const d of route){
   if((await read(p)).delve.encounter)break;
   const next=p.locator('.sa-dpad '+directions[d]);
   if(!await next.isEnabled()){
    await click(button('Explore options','探索メニュー'));await noFree();
    if(await button('Disarm mechanism','仕掛けを解除').isVisible())await click(button('Disarm mechanism','仕掛けを解除'));
    else if(await button('Force through','力で突破').isVisible())await click(button('Force through','力で突破'));
    await close();
   }
   if((await read(p)).delve?.encounter)break;
   await click(next);
  }
  if(!(await read(p)).delve.encounter){await click(button('Confront','対峙する'))}
  await p.locator('[data-quarter-combat]').waitFor();if(await continueButton.isVisible())await click(continueButton);
  const pause=button('Pause','一時停止');if(await pause.isVisible())await click(pause);
  await click(button('Battle options','戦闘メニュー'));await noFree();assert.equal(await p.getByRole('dialog').locator('textarea').count(),0);
  const bypass=p.locator('[data-encounter-bypass]');await bypass.waitFor();const boosted=bypass.locator('[data-bypass-inspired]'),normal=bypass.locator('[data-bypass-normal]');
  await normal.scrollIntoViewIfNeeded();await shot('contextual-battle');
  const before=await read(p),useInspiration=await boosted.isEnabled();await click(useInspiration?boosted:normal);
  await p.waitForFunction(({k,r})=>JSON.parse(localStorage.getItem(k)).slots[0].revision>r,{k:KEY,r:before.revision});
  const after=await read(p);
  const entry=after.journal.find(j=>j.check?.stat==='finesse'&&(j.text[1].includes('slip past')||j.text[1].includes('detected')));
  assert(entry,'a concrete check and outcome must be recorded');
  assert.equal(entry.check.inspiration,useInspiration);
  if(useInspiration)assert.equal(entry.check.faces.length,2);
  if(after.delve?.encounter){assert(after.delve.encounter.turn>before.delve.encounter.turn);assert.equal(after.gold,before.gold)}
  else {assert(after.gold>before.gold);assert.deepEqual(after.journey.guardianTrophies,before.journey.guardianTrophies)}
  await restore();await noFree();await shot('save-restored');
  assert.deepEqual(errors,[]);console.log('PASS actual game title/start/tutorial/town job/learning/explore/context action/restore',width,height,'result',entry.check.outcome,'inspiration',useInspiration,'route',route.length);await context.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
