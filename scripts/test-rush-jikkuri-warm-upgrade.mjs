import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {preview} from 'vite';
import {chooseRushProblems,openRushLauncher} from './fixtures/rush-title-navigation.mjs';
import {EXPECTED_RUSH_SHELVES} from './fixtures/pocket-native-expectations.mjs';
import {wordDriver,wordKeys,wordSave} from './fixtures/word-window-archive-rush-driver.mjs';
import {wordRiddles} from './fixtures/word-window-riddles.mjs';

const legacyCommit='466ab396992eb9bdb6fd2312c134d9f77487b06d';
const knownKey='learning-rogue:licensed-pocket-wave:v1';
const hostBest='learning-rogue:after-school-rush:best:v1';
const archive='lab/pocket-word-window-archive';
const prefix='/math-rogue/';
const relative='arcade/word-window-archive/core.wasm';
const legacyPath=prefix+relative;
const versionQuery='?rush-core=jikkuri-abi-2-v1';
const oldCore=execFileSync('git',['show',legacyCommit+':public/'+relative]);
const newCore=await readFile(join('dist',relative));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const oldDigest=digest(oldCore), currentDigest=digest(newCore);
assert.notEqual(oldDigest,currentDigest,'upgrade must exercise physically different pre/post WASM bytes');
const seen=Object.fromEntries(EXPECTED_RUSH_SHELVES.puzzle.filter(k=>k!==archive).map(k=>[k,{best:7}]));
assert.equal(Object.keys(seen).length,EXPECTED_RUSH_SHELVES.puzzle.length-1);
const requests=[];
let current=false, app, browser;
try{
 // Use ordinary cacheable HTTP; a Playwright route would disable the cache.
 app=await preview({configFile:false,base:prefix,build:{outDir:'dist'},preview:{host:'127.0.0.1',port:0,strictPort:true},
  plugins:[{name:'rush-exact-previous-binary',configurePreviewServer(server){
   server.middlewares.use((req,res,next)=>{
    const request=new URL(req.url,'http://cache.local');
    if(request.pathname!==legacyPath)return next();
    const body=current?newCore:oldCore;
    requests.push({query:request.search,sha:digest(body)});
    res.writeHead(200,{'Content-Type':'application/wasm','Content-Length':body.length,'Cache-Control':'public, max-age=86400, immutable'});
    res.end(body);
   });
  }}]});
 const addr=app.httpServer.address();
 assert(addr&&typeof addr!=='string'&&addr.port);
 const origin='http://127.0.0.1:'+addr.port, url=origin+prefix;
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce',locale:'ja-JP'});
 const page=await context.newPage();
 page.setDefaultTimeout(45_000);
 await page.addInitScript(({knownKey,hostBest,entries})=>{
  if(!localStorage.getItem(knownKey))localStorage.setItem(knownKey,JSON.stringify({v:1,entries}));
  if(!localStorage.getItem(hostBest))localStorage.setItem(hostBest,'789');
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
  localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
  localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
  localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
 },{knownKey,hostBest,entries:seen});
 await page.goto(url,{waitUntil:'domcontentloaded'});
 const browserDigest=path=>page.evaluate(async u=>{
  const response=await fetch(u);
  if(!response.ok)throw Error('Cache probe fetch '+response.status+' '+u);
  const sum=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
  return Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('');
 },path);
 assert.equal(await browserDigest(legacyPath),oldDigest);
 assert.deepEqual(requests,[{query:'',sha:oldDigest}]);
 current=true;
 assert.equal(await browserDigest(legacyPath),oldDigest,'real HTTP cache still retains the exact pre-update bytes');
 assert.equal(requests.length,1,'Second legacy read must hit browser cache, not the updated server');

 await openRushLauncher(page);
 await page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]').click();
 await chooseRushProblems(page);
 await page.locator('[data-asr-open-start]').click();
 await page.locator('[data-asr-mode-choice="jikkuri"]').click();
 const t0=new Date('2026-12-01T00:00:00Z');
 await page.clock.install({time:t0});await page.clock.pauseAt(new Date(t0.getTime()+3000));
 await page.locator('[data-pocket-stage="puzzle"]').click();
 const advance=ms=>page.clock.runFor(ms);
 const reach=async(cause,error)=>{
  for(let i=0;i<170;i++){if(await cause())return;await advance(45);if(i%12===0)await new Promise(r=>setTimeout(r,15));}
  assert(await cause(),error);
 };
 const round=page.locator('[data-asr-entry]');
 await reach(async()=>await round.count()>0&&(await round.getAttribute('data-asr-entry'))===archive,'Jikkuri must draw the only undiscovered puzzle from real title');
 const readyImage=round.locator('.asr-round-showcase img.asr-game-thumb');
 await readyImage.waitFor();await readyImage.evaluate(img=>img.decode());
 assert.match(await readyImage.evaluate(img=>img.currentSrc),/lab--pocket-word-window-archive\.webp$/);
 const cabinet=page.locator('.word-window-archive');
 await reach(async()=>await cabinet.count()>0,'active cabinet must mount after the actual ready frame');
 const d=wordDriver({host:cabinet,hold:async key=>{await cabinet.focus();await page.keyboard.down(wordKeys[key]);return ()=>page.keyboard.up(wordKeys[key]);},reach,advance});
 await d.want('phase',0);
 await d.want('left',0);
 assert.deepEqual(requests,[{query:'',sha:oldDigest},{query:versionQuery,sha:currentDigest}],'the real cabinet fetched only the new mode-2 key while the old unversioned core remained cached');
 assert.equal(await browserDigest(legacyPath),oldDigest,'Jikkuri did not invalidate existing ordinary/full cache key');
 assert.equal(requests.length,2);
 const saved=()=>page.evaluate(([k,title])=>JSON.parse(localStorage.getItem(k)).entries[title]??null,[knownKey,archive]);
 const snapshot=label=>process.env.QA_OUTPUT?page.screenshot({path:join(process.env.QA_OUTPUT,'jikkuri-warm-'+label+'.png'),animations:'disabled'}):Promise.resolve();
 if(process.env.QA_OUTPUT)await mkdir(process.env.QA_OUTPUT,{recursive:true});
 await advance(31_000);
 assert.equal(await page.locator('[data-asr-clock]').count(),0);
 await page.locator('[data-asr-untimed]').waitFor();
 await d.want('phase',0);await d.want('left',0);
 assert.equal(await saved(),null,'remaining open does not unlock a cabinet');
 await snapshot('real-active-after-31s');
 const [a,b,c]=wordRiddles[8].answer;
 await d.guess(a);await d.want('revealed',9);
 await d.guess(b);await d.want('revealed',11);assert.equal(await saved(),null,'partial answer remains locked');
 await d.guess(c);await page.locator('[data-asr-outcome="clear"]').waitFor();
 assert.deepEqual(await saved(),{best:0});assert.equal(await page.evaluate(key=>localStorage.getItem(key),wordSave),null);
 await snapshot('real-clear');
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),hostBest),'789');
 console.log('PASS warm pre-update Word WASM retained for ordinary paths; real /math-rogue/ Jikkuri versioned fetch, 31s still playable, authentic kana clear/unlock, prior storage unchanged.');
}finally{
 await browser?.close();
 if(app)await new Promise(resolve=>app.httpServer.close(resolve));
}
