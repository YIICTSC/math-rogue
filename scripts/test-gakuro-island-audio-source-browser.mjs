import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';

const output=await mkdtemp(join(tmpdir(),'island-museum-music-'));
const now=Date.parse('2026-12-05T10:00:00+09:00');
// Loopback-only synthetic PCM; Chromium runs the actual Web Audio lifecycle.
const wav=Buffer.alloc(16044);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
for(let i=0;i<8000;i++)wav.writeInt16LE(Math.round(400*Math.sin(i*Math.PI*440/4000)),44+i*2);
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
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const context=await browser.newContext({viewport:{width:1200,height:760},timezoneId:'Asia/Tokyo',locale:'ja-JP'});
 await disableCivicWebgl(context);
 await context.route('**/bgm-new/*.mp3*',route=>{
  if(new URL(route.request().url()).hostname!=='127.0.0.1')return route.abort();
  return route.fulfill({body:wav,contentType:'audio/wav'});
 });
 await context.addInitScript(()=>{
  const probe={started:new WeakSet(),stopped:new WeakSet(),loopStarts:0};
  const proto=AudioBufferSourceNode.prototype;
  for(const [method,key] of [['start','started'],['stop','stopped']]){
   const original=proto[method];
   proto[method]=function(...args){
    const result=original.apply(this,args);
    probe[key].add(this);
    if(method==='start'&&this.loop)probe.loopStarts++;
    return result;
   };
  }
  globalThis.islandAudioProbe=probe;
 });
 const page=await context.newPage(),requests=new Map(),errors=[];
 page.setDefaultTimeout(35000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',response=>{
  const track=new URL(response.url()).pathname.match(/\/bgm-new\/(rest|dungeon_library|math)\.mp3$/)?.[1];
  if(track&&response.ok())requests.set(track,true);
 });
 await page.clock.setFixedTime(now);
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/museum-music',{waitUntil:'domcontentloaded'});
 await page.evaluate(async time=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'しおかぜ島',playerName:'ひなた',avatar:'magic-minato'},time);
  s.position=e.islandFacilityDoor(e.getIslandForState(s),'facility-museum');
  localStorage.setItem('gakuro-island-save-v1',e.writeIslandSave(s));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
  globalThis.museumMusicProbe=(await import('/src/services/audioService.ts')).audioService;
 },now);
 const b=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'});
 const waitTrack=type=>page.waitForFunction(type=>{
  const audio=globalThis.museumMusicProbe, state=audio.getCurrentBgmPlayback();
  return state?.type===type&&!state.paused&&state.loop&&audio.ctx?.state==='running'
    &&Boolean(audio.currentSource?.buffer&&globalThis.islandAudioProbe.started.has(audio.currentSource));
 },type);
 await page.evaluate(async()=>{const audio=globalThis.museumMusicProbe;await audio.unlockAudio();await audio.playBGM('menu',true);});
 await waitTrack('menu');
 const generation=()=>page.evaluate(()=>globalThis.museumMusicProbe.playbackGeneration);
 await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
 const picker=page.locator('[data-island-problem-entry]');
 await b('計算',picker).click();await b(/1(?:けた|ケタ)のたし算/,picker).first().click();
 await b(/この条件で開始/,picker).click();await b(/つづきから/).click();
 await waitTrack('rest');
 const museum=page.locator('[data-island-museum]');
 await page.locator('[data-island-facility-entry=facility-museum]').click();
 await museum.waitFor();await waitTrack('dungeon_library');
 const hallGeneration=await generation();
 // Entering a wing does not restart the museum track.
 await museum.locator('[data-museum-history-open]').click();
 const wing=page.locator('[data-island-museum-wing=history]');
 await wing.waitFor();assert.equal(await generation(),hallGeneration);
 await wing.locator('[data-museum-study=history]').click();
 const study=page.locator('[data-island-study]');
 await study.waitFor();await waitTrack('math');
 await study.locator(':scope > header > button').click();
 await study.waitFor({state:'detached'});await wing.waitFor();await waitTrack('dungeon_library');
 await b('島へ出る').click();await wing.waitFor({state:'detached'});await waitTrack('rest');
 assert.deepEqual([...requests.keys()].sort(),['dungeon_library','math','rest'],'the three game routes fetched and decoded synthetic audio');
 const outsideGeneration=await generation();
 await page.locator('.island-core-actions .island-study-start').click();
 await study.waitFor();assert.equal(await generation(),outsideGeneration,'study outside the museum keeps its existing music behavior');
 await study.locator(':scope > header > button').click();
 await study.waitFor({state:'detached'});
 await b('島のタイトルへ').click();
 await b('設定').click();
 await waitTrack('rest');
 const counts=()=>page.evaluate(()=>globalThis.islandAudioProbe.loopStarts);
 const beforeMute=await counts();
 await page.evaluate(()=>{globalThis.sourceBeforeMute=globalThis.museumMusicProbe.currentSource;});
 await page.getByRole('checkbox',{name:'音楽と効果音'}).uncheck();
 await waitSilent();
 await page.waitForFunction(()=>globalThis.islandAudioProbe.stopped.has(globalThis.sourceBeforeMute));
 await b('閉じる').click();
 await b(/つづきから/).click();
 await page.locator('[data-island-facility-entry=facility-museum]').click();
 await waitSilent();
 await museum.locator('[data-museum-study=walk]').click();
 await study.waitFor();await waitSilent();
 await study.locator(':scope > header > button').click();
 await study.waitFor({state:'detached'});await waitSilent();
 await b('島へ出る').click();await museum.waitFor({state:'detached'});await waitSilent();
 assert.equal(await counts(),beforeMute,'no looping Web Audio source starts while muted');
 await b('島のタイトルへ').click();
 await b('設定').click();
 await page.getByRole('checkbox',{name:'音楽と効果音'}).check();
 await waitTrack('rest');
 assert.equal(await counts(),beforeMute+1);
 await b('閉じる').click();
 await b('ミニゲームへ戻る').click();
 await waitTrack('menu');
 assert.equal(await counts(),beforeMute+2);
 assert.deepEqual(errors,[]);
 console.log('PASS Chromium actual Island UI: rest → museum → math → outdoor; mute stops prior Web Audio source, no new looping source under STUDY lease, re-enable starts rest and exit restores menu.');
 async function waitSilent(){
   await page.waitForFunction(()=>{
    const audio=globalThis.museumMusicProbe;
    return audio.getCurrentBgmPlayback()?.options?.mode==='STUDY'&&!audio.currentSource&&!audio.currentHtmlAudio;
   });
 }
}finally{await browser?.close();await server?.close();}
