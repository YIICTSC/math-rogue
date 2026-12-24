import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const out=await mkdtemp(join(tmpdir(),'flight-ace-proof-'));
const forceMp3=process.env.FLIGHT_ACE_FORCE_MP3==='1',ios=process.env.VITE_APP_PLATFORM==='ios';
const asset=cue=>'bgm-new/flight-school/ace/'+cue+'.mp3';
const media=cue=>ios||forceMp3?'/'+asset(cue):'/web-audio/bgm-new/flight-school/ace/'+cue+'.ogg';
let server,browser;
try{
 server=await createServer({cacheDir:join(out,'vite'),logLevel:'error',
   optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react','@capacitor/core']},
   server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{
    name:'flight-ace-result-proof',enforce:'pre',
    transform(code,id){
      // Exercise real result rendering, without making an automated player fly
      // every complete course. This test-only receipt follows the existing
      // FlightSchool result QA pattern; all quiz and scene entry is real.
      if(!id.endsWith('/flight-school/FlightDeck.tsx'))return;
      const point='callbacks.current = { onRadio, onRadioStop, onPatrolLost };';
      assert(code.includes(point));
      return code.replace(point,point+' (window as any).flightAceFinish = (report:any) => { s.result=report; };');
    },
    configureServer(vite){vite.middlewares.use('/flight-ace-check',async(_req,res)=>{
      res.setHeader('Content-Type','text/html');
      res.end(await vite.transformIndexHtml('/flight-ace-check','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{margin:0;height:100%;overflow:hidden}#root{height:100dvh;position:relative}h1,h2,p{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/flight-school-ace.tsx"></script>'));
    });}
   }]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const page=await ctx.newPage();page.setDefaultTimeout(90000);
 const requests=new Set(),responses=new Set(),errors=[],shader=[];
 const isMusic=s=>s.startsWith('/bgm-new/flight-school/ace/')||s.startsWith('/web-audio/bgm-new/flight-school/ace/');
 page.on('request',r=>{const p=new URL(r.url()).pathname;if(isMusic(p))requests.add(p)});
 page.on('response',r=>{const p=new URL(r.url()).pathname;if(r.ok()&&isMusic(p))responses.add(p)});
 page.on('pageerror',e=>{errors.push(e.message);console.error('BROWSER',e.message)});
 page.on('console',m=>{if(m.text().includes('Shader Error'))shader.push(m.text().slice(0,500))});
 if(forceMp3)await page.route('**/web-audio/bgm-new/flight-school/ace/*.ogg*',r=>r.abort('failed'));
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/flight-ace-check',{waitUntil:'domcontentloaded'});
 const open=page.locator('#flight-ace-open'),stage=id=>page.locator('[data-flight-screen="'+id+'"]'),b=(name,scope=page)=>scope.getByRole('button',{name,exact:true});
 await open.waitFor();await page.mouse.click(380,820);
 await page.evaluate(async()=>{
   const a=globalThis.flightAceProbe;
   a.setBgmMode('NEW');a.setBgmVolume(.61);a.setSfxVolume(.42);a.setVoiceVolume(.53);
   await a.unlockAudio();await a.playBGM('menu',true,{theme:'elementary'});
 });
 const state=()=>page.evaluate(()=>globalThis.flightAceProbe.getCurrentBgmPlayback());
 const generation=()=>page.evaluate(()=>globalThis.flightAceProbe.playbackGeneration);
 const setMode=m=>page.evaluate(m=>globalThis.flightAceProbe.setBgmMode(m),m);
 const waitLegacy=(track,mode='NEW')=>page.waitForFunction(({track,mode})=>{
   const a=globalThis.flightAceProbe,s=a.getCurrentBgmPlayback();
   return a.getBgmMode()===mode&&s?.type===track&&s.loop&&!s.paused&&a.ctx?.state==='running'&&(
    mode==='OSCILLATOR'?Boolean(a.timerID):Boolean(a.currentSource?.buffer||(a.currentHtmlAudio?.readyState>=2&&!a.currentHtmlAudio.paused))
   )&&!(a.currentHtmlAudio?.currentSrc||'').includes('/flight-school/ace/');
 },{track,mode});
 const waitSilent=()=>page.waitForFunction(()=>{const a=globalThis.flightAceProbe;return !a.currentSource&&!a.currentHtmlAudio&&!a.timerID&&a.activeBgmHtmlAudios.size===0});
 async function dedicated(cue){
   await page.waitForFunction(({asset,url})=>{
    const a=globalThis.flightAceProbe,s=a.getCurrentBgmPlayback(),h=a.currentHtmlAudio;
    return a.getBgmMode()==='NEW'&&s?.options?.newModeAsset===asset&&s.loop&&!s.paused
      &&a.ctx?.state==='running'&&h?.readyState>=2&&!h.paused&&h.loop&&h.duration>179&&new URL(h.currentSrc).pathname===url;
   },{asset:asset(cue),url:media(cue)});
   console.log('real BGM',cue,await page.evaluate(()=>new URL(globalThis.flightAceProbe.currentHtmlAudio.currentSrc).pathname));
 }
 await waitLegacy('menu');const initial=await state();
 // The illustrated cover is a real user-visible entry, not the direct hangar.
 // A non-flight cover still inherits host music exactly as before.
 const other=page.locator('[data-gamepad-initial-scope="illustrated-chess"]');
 await page.locator('#chess-cover-open').click();await other.waitFor();await waitLegacy('menu');
 assert.deepEqual(await state(),initial,'unrelated illustrated cover leaves host selection unchanged');
 await b('Back to games',other).click();await open.waitFor();await waitLegacy('menu');
 const cover=page.locator('[data-gamepad-initial-scope="illustrated-flight-school"]');
 await open.click();await cover.waitFor();await dedicated('01-title');
 await setMode('OLD');await waitLegacy('paper_plane_setup','OLD');
 await setMode('OSCILLATOR');await waitLegacy('paper_plane_setup','OSCILLATOR');
 await setMode('STUDY');await waitSilent();
 await setMode('NEW');await dedicated('01-title');
 await b('Back to games',cover).click();await open.waitFor();await waitLegacy('menu');
 assert.deepEqual(await state(),initial,'cover-only exit restores the exact host selection');
 await open.click();await cover.waitFor();await dedicated('01-title');
 const coverGeneration=await generation();
 await b('Start',cover).click();await stage('hangar').waitFor();await dedicated('01-title');
 assert.equal(await generation(),coverGeneration,'illustrated cover and hangar keep the same NEW playhead');
 const g0=await generation();
 await b('Flight logbook').click();await stage('log').waitFor();await dedicated('01-title');
 assert.equal(await generation(),g0,'hangar/log share uninterrupted theme');
 await stage('log').locator('.fs-nav button').first().tap();await stage('hangar').waitFor();await dedicated('01-title');
 assert.equal(await generation(),g0,'return to hangar preserves the title playback');
 await page.evaluate(()=>globalThis.flightAceProbe.toggleMute());
 await page.waitForFunction(()=>{const a=globalThis.flightAceProbe;return a.getRhythmAudioState().volume===0&&a.currentHtmlAudio?.muted});
 assert.equal(await generation(),g0);
 await page.evaluate(()=>globalThis.flightAceProbe.toggleMute());
 await page.waitForFunction(()=>{const a=globalThis.flightAceProbe;return a.getRhythmAudioState().volume===.61&&!a.currentHtmlAudio?.muted});
 assert.equal(await generation(),g0);

 const start=()=>b('Ground school & flight test').tap();
 async function study(){
   await page.locator('.fs-quiz').waitFor();await dedicated('02-study');
   for(let i=0;i<3;i++){
    const q=page.locator('[data-gamepad-initial-scope="math-challenge-'+i+'"] .basic-challenge-question h3');
    await q.waitFor();
    const board=page.locator('[data-gamepad-initial-scope^="unit-board-"]');
    if(i===0)await board.waitFor({state:'visible',timeout:1000}).catch(()=>{});
    if(await board.isVisible())await board.locator('[data-gamepad-zone=unit-board-return]').tap();
    const question=await q.innerText(),m=question.match(/(\d+)\s*\+\s*(\d+)/);
    assert(m,'real addition question: '+question);
    const answer=String(Number(m[1])+Number(m[2]));
    await page.locator('[data-gamepad-zone=challenge-options]').filter({hasText:new RegExp('^'+answer+'$')}).tap();
   }
   await page.locator('.fs-deck').waitFor();
 }
 async function pauseBack(name){
   await b('Pause').tap();await b(name).tap();
   await page.locator('.fs-deck').waitFor({state:'detached'});
 }
 async function result(passed){
   const report={reason:passed?'landed':'timeout',medal:passed?'gold':null,score:passed?98:30,rings:passed?40:12,precision:passed?32:8,handling:passed?26:10,distance:passed?3:100,sink:1,time:168};
   await page.waitForFunction(()=>typeof globalThis.flightAceFinish==='function');
   await page.evaluate(report=>globalThis.flightAceFinish(report),report);
   await stage('result').waitFor();await dedicated('07-results');
   await b('Choose another course').tap();await stage('hangar').waitFor();await dedicated('01-title');
 }
 for(const [name,cue] of [['Parachute','03-parachute'],['Hang glider','04-glider'],['Rocket belt','05-jetpack'],['Light plane','06-airplane']]){
   await b(name,stage('hangar')).tap();await start();await study();await dedicated(cue);
   if(cue==='04-glider'){
     await setMode('OLD');await waitLegacy('paper_plane_vacation','OLD');
     await setMode('OSCILLATOR');await waitLegacy('star_tide_sky','OSCILLATOR');
     await setMode('STUDY');await waitSilent();
     await setMode('NEW');await dedicated(cue);
   }
   if(cue==='03-parachute'||cue==='06-airplane')await result(cue==='06-airplane');
   else{await pauseBack('Back to hangar');await stage('hangar').waitFor();await dedicated('01-title');}
 }
 // Actual route planning -> quiz -> route imagery -> real plane cabin.
 await b('Airport routes').tap();await stage('routes').locator('.fs-route-plan').waitFor();await dedicated('02-study');
 const prep=await generation();
 await start();await page.locator('.fs-quiz').waitFor();await dedicated('02-study');
 assert.equal(await generation(),prep,'route planning and study share the dedicated playhead');
 await study();await dedicated('06-airplane');
 await pauseBack('Route selection');await stage('routes').locator('.fs-route-plan').waitFor();await dedicated('02-study');
 await stage('routes').locator('.fs-nav button').first().tap();await stage('hangar').waitFor();await dedicated('01-title');

 // Enter the fictional training stage and check its score, without exercising
 // weapon mechanics. The regular game UI and audio service are unmodified.
 await b('Combat training').tap();await stage('combat').locator('.fs-sorties').waitFor();await dedicated('02-study');
 const trainingPrep=await generation();
 await start();await page.locator('.fs-quiz').waitFor();await dedicated('02-study');
 assert.equal(await generation(),trainingPrep,'training briefing and study share the dedicated playhead');
 await study();await dedicated('08-training');
 await pauseBack('Mission select');await stage('combat').locator('.fs-sorties').waitFor();await dedicated('02-study');
 await stage('combat').locator('.fs-nav button').first().tap();await stage('hangar').waitFor();await dedicated('01-title');
 await b('Mini-games',stage('hangar')).tap();await open.waitFor();await waitLegacy('menu');
 assert.deepEqual(await state(),initial,'prior owner survives all parent and nested exits');
 assert.deepEqual(await page.evaluate(()=>{const a=globalThis.flightAceProbe;return [a.getBgmVolume(),a.getSfxVolume(),a.getVoiceVolume()]}),[.61,.42,.53]);
 assert((await page.evaluate(()=>globalThis.flightSfxCalls.filter(s=>s==='start').length))>=6,'original flight start SFX still called');
 for(const cue of ['01-title','02-study','03-parachute','04-glider','05-jetpack','06-airplane','07-results','08-training']){
   const ogg='/web-audio/bgm-new/flight-school/ace/'+cue+'.ogg',mp3='/'+asset(cue);
   if(ios)assert(!requests.has(ogg),'iOS should go directly to MP3 '+cue);
   else assert(requests.has(ogg),'OGG attempted first '+cue);
   if(forceMp3||ios)assert(responses.has(mp3),'real MP3 '+cue);
   else assert(responses.has(ogg),'real OGG '+cue);
 }
 assert.deepEqual(shader,[]);assert.deepEqual(errors,[]);
 console.log('PASS actual illustrated flight cover, unaffected chess cover, OLD/STUDY/OSC and exit on cover, uninterrupted cover-to-hangar, real title/log, all six true addition quizzes, four standard aircraft and a real route/fictional training entry, two seeded report outcomes rendered, nested scene restoration, global audio modes/mute/levels, 8 streamed cues, existing SFX callbacks. '+(process.env.VITE_APP_PLATFORM??'web')+' '+(ios||forceMp3?'MP3':'OGG'));
}finally{await browser?.close();await server?.close()}
