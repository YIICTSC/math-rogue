import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';

const output=await mkdtemp(join(tmpdir(),'island-ace-music-'));
const day=Date.parse('2026-12-05T10:00:00+09:00'),night=Date.parse('2026-12-05T21:00:00+09:00');
const forceMp3=process.env.ISLAND_ACE_FORCE_MP3==='1';
const iosMp3=process.env.VITE_APP_PLATFORM==='ios';
const dedicated=cue=>'bgm-new/island/ace/'+cue+'.mp3';
let browser,server;
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-museum-music',configureServer(vite){
   vite.middlewares.use('/museum-music',async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await vite.transformIndexHtml('/museum-music','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1200,height:760},timezoneId:'Asia/Tokyo',locale:'ja-JP'});
 await disableCivicWebgl(context);
 const page=await context.newPage(),requests=new Set(),responses=new Set(),errors=[];
 page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));
 const isMusic=path=>/\/bgm(?:-new)?\/(?:island\/ace\/|elementary\/)?(?:rest|menu|dungeon_library|math|0[1-4]-[a-z]+)\.(?:mp3|ogg)$/.test(path);
 page.on('request',request=>{const path=new URL(request.url()).pathname;if(isMusic(path))requests.add(path);});
 page.on('response',response=>{const path=new URL(response.url()).pathname;if(response.ok()&&isMusic(path))responses.add(path);});
 if(forceMp3)await page.route('**/web-audio/bgm-new/island/ace/*.ogg*',route=>route.abort('failed'));
 await page.clock.setFixedTime(day);
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/museum-music',{waitUntil:'domcontentloaded'});
 await page.evaluate(async time=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'しおかぜ島',playerName:'ひなた',avatar:'magic-minato'},time);
  s.position=e.islandFacilityDoor(e.getIslandForState(s),'facility-museum');
  localStorage.setItem('gakuro-island-save-v1',e.writeIslandSave(s));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
  globalThis.museumMusicProbe=(await import('/src/services/audioService.ts')).audioService;
 },day);
 const b=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'});
 const waitTrack=(type,asset)=>page.waitForFunction(({type,asset})=>{
  const audio=globalThis.museumMusicProbe,state=audio.getCurrentBgmPlayback();
  return state?.type===type&&!state.paused&&state.loop&&audio.ctx?.state==='running'
    &&String(state.options?.newModeAsset??'')===String(asset??'')
    &&Boolean(audio.currentSource?.buffer||(audio.currentHtmlAudio?.readyState>=2&&!audio.currentHtmlAudio.paused));
 },{type,asset});
 const waitDedicated=(cue,type='rest')=>waitTrack(type,dedicated(cue));
 const waitLegacy=type=>page.waitForFunction(type=>{
  const audio=globalThis.museumMusicProbe,state=audio.getCurrentBgmPlayback();
  return state?.type===type&&audio.getBgmMode()==='OLD'&&audio.ctx?.state==='running'
    &&Boolean(audio.currentSource?.buffer||(audio.currentHtmlAudio?.readyState>=2&&!audio.currentHtmlAudio.paused))
    &&!(audio.currentHtmlAudio?.currentSrc||'').includes('/island/ace/');
 },type);
 const waitSilent=()=>page.waitForFunction(()=>{
  const audio=globalThis.museumMusicProbe;
  return !audio.currentSource&&!audio.currentHtmlAudio&&audio.activeBgmHtmlAudios.size===0;
 });
 const generation=()=>page.evaluate(()=>globalThis.museumMusicProbe.playbackGeneration);
 const starts=mode=>page.evaluate(mode=>globalThis.museumMusicProbe.setBgmMode(mode),mode);
 // Give the actual app a prior playing owner, then enter Island through the normal problem picker.
 await page.mouse.click(5,5);
 await page.evaluate(async()=>{
  const audio=globalThis.museumMusicProbe;
  audio.setBgmMode('NEW');audio.setBgmVolume(.61);
  await audio.unlockAudio();
  await audio.playBGM('menu',true,{theme:'elementary'});
 });
 await waitTrack('menu');
 const before=await page.evaluate(()=>globalThis.museumMusicProbe.getCurrentBgmPlayback());
 await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
 const picker=page.locator('[data-island-problem-entry]');
 await b('計算',picker).click();await b(/1(?:けた|ケタ)のたし算/,picker).first().click();
 await b(/この条件で開始/,picker).click();
 await waitDedicated('01-title');
 const titleGeneration=await generation();
 await b('はじめから').click();
 await page.locator('[data-island-phase="setup"]').waitFor();
 assert.equal(await generation(),titleGeneration,'setup retains title music');
 await b('タイトルへ').click();
 await b(/つづきから/).click();
 await waitDedicated('02-day');
 await page.clock.setFixedTime(night);
 await waitDedicated('03-night');
 await page.clock.setFixedTime(day);
 await waitDedicated('02-day');

 const museum=page.locator('[data-island-museum]');
 await page.locator('[data-island-facility-entry=facility-museum]').click();
 await museum.waitFor();await waitDedicated('04-facility','dungeon_library');
 const hallGeneration=await generation();
 // Entering a wing does not restart the facility track.
 await museum.locator('[data-museum-history-open]').click();
 const wing=page.locator('[data-island-museum-wing=history]');
 await wing.waitFor();assert.equal(await generation(),hallGeneration);
 // Day/night changes under an open facility must not interrupt its current music.
 await page.clock.setFixedTime(night);
 await page.waitForTimeout(1300);assert.equal(await generation(),hallGeneration);
 await wing.locator('[data-museum-study=history]').click();
 const study=page.locator('[data-island-study]');
 await study.waitFor();await waitTrack('math');
 await study.locator(':scope > header > button').click();
 await study.waitFor({state:'detached'});await wing.waitFor();await waitDedicated('04-facility','dungeon_library');
 await b('島へ出る').click();await wing.waitFor({state:'detached'});await waitDedicated('03-night');
 await page.clock.setFixedTime(day);await waitDedicated('02-day');
 const outsideGeneration=await generation();
 await page.locator('.island-core-actions .island-study-start').click();
 await study.waitFor();assert.equal(await generation(),outsideGeneration,'study outside the museum keeps its existing music behavior');
 await study.locator(':scope > header > button').click();
 await study.waitFor({state:'detached'});

 // The global old mode continues the original routes, and changing mode must
 // not touch the user's volume or cause a third-party soundtrack request.
 const newRequests=()=>[...requests].filter(x=>x.includes('/island/ace/')).sort();
 const countBefore=newRequests();
 await starts('OLD');await waitLegacy('rest');
 await page.locator('[data-island-facility-entry=facility-museum]').click();await museum.waitFor();
 await waitLegacy('dungeon_library');
 assert.deepEqual(newRequests(),countBefore);
 assert([...responses].some(x=>/\/bgm\/(?:elementary\/)?rest.mp3$/.test(x)),'actual legacy room music requested');
 assert([...responses].some(x=>/\/bgm\/(?:elementary\/)?dungeon_library.mp3$/.test(x)),'actual legacy facility music requested');
 await starts('STUDY');await waitSilent();
 await b('島へ出る').click();await museum.waitFor({state:'detached'});await waitSilent();
 await starts('NEW');await waitDedicated('02-day');

 // Island preference has priority over global NEW; all nested leases mute,
 // do not start a facility or math track, and release the original owner cleanly.
 await b('島のタイトルへ').click();await waitDedicated('01-title');
 await b('設定').click();
 await page.getByRole('checkbox',{name:'音楽と効果音'}).uncheck();await waitSilent();
 await b('閉じる').click();
 await b(/つづきから/).click();
 await page.locator('[data-island-facility-entry=facility-museum]').click();await museum.waitFor();await waitSilent();
 await museum.locator('[data-museum-study=walk]').click();
 await study.waitFor();await waitSilent();
 await study.locator(':scope > header > button').click();
 await study.waitFor({state:'detached'});await waitSilent();
 await b('島へ出る').click();await museum.waitFor({state:'detached'});await waitSilent();
 await b('島のタイトルへ').click();await waitSilent();
 await b('設定').click();
 await page.getByRole('checkbox',{name:'音楽と効果音'}).check();
 await waitDedicated('01-title');await b('閉じる').click();
 assert.equal(await page.evaluate(()=>globalThis.museumMusicProbe.getBgmVolume()),.61);
 assert.equal(await page.evaluate(()=>globalThis.museumMusicProbe.getBgmMode()),'NEW');
 await b('ミニゲームへ戻る').click();
 await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor();
 await waitTrack(before.type,before.options?.newModeAsset);
 assert.deepEqual(await page.evaluate(()=>globalThis.museumMusicProbe.getCurrentBgmPlayback()),before,'the pre-island playback owner is restored');

 // All four actual game routes fetched and decoded; the second workflow leg
 // rejects only the dedicated OGG streams and must genuinely use MP3 instead.
 for(const cue of ['01-title','02-day','03-night','04-facility']){
  const ogg='/web-audio/bgm-new/island/ace/'+cue+'.ogg';
  const mp3='/bgm-new/island/ace/'+cue+'.mp3';
  if(iosMp3)assert(!requests.has(ogg),'iOS store build must request MP3 directly: '+cue);
  else assert(requests.has(ogg),'OGG must be attempted first: '+cue);
  assert(responses.has(forceMp3||iosMp3?mp3:ogg),'a playable dedicated audio response for '+cue);
  if(forceMp3||iosMp3)assert(!responses.has(ogg),'the MP3 route did not load OGG');
 }
 assert([...responses].some(x=>/\/bgm-new\/math.mp3$/.test(x)),'museum learning retains the shared math BGM');
 assert.deepEqual(errors,[]);
 console.log('PASS Island ACE '+(iosMp3?'iOS MP3':forceMp3?'MP3 fallback':'OGG playback')+': four scenes, clock boundary, museum math, stable title/wing/facility, OLD routes, global STUDY and Island mute, volume, original owner restoration.');
}finally{await browser?.close();await server?.close();}
