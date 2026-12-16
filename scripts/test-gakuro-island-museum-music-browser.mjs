import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';

const output=await mkdtemp(join(tmpdir(),'island-museum-music-'));
const now=Date.parse('2026-12-05T10:00:00+09:00');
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
    &&Boolean(audio.currentSource?.buffer||audio.currentHtmlAudio?.readyState>=2);
 },type);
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
 assert.deepEqual([...requests.keys()].sort(),['dungeon_library','math','rest'],'the three original game tracks were fetched and decoded');
 const outsideGeneration=await generation();
 await page.locator('.island-core-actions .island-study-start').click();
 await study.waitFor();assert.equal(await generation(),outsideGeneration,'study outside the museum keeps its existing music behavior');
 await study.locator(':scope > header > button').click();
 await study.waitFor({state:'detached'});
 await b('島のタイトルへ').click();
 await b('設定').click();
 await page.getByRole('checkbox',{name:'音楽と効果音'}).uncheck();
 await page.waitForFunction(()=>globalThis.museumMusicProbe.getCurrentBgmPlayback()===null);
 await b('閉じる').click();
 await b(/つづきから/).click();
 await page.locator('[data-island-facility-entry=facility-museum]').click();
 await waitSilent();
 await museum.locator('[data-museum-study=walk]').click();
 await study.waitFor();await waitSilent();
 await study.locator(':scope > header > button').click();
 await study.waitFor({state:'detached'});await waitSilent();
 await b('島へ出る').click();await museum.waitFor({state:'detached'});await waitSilent();
 assert.deepEqual(errors,[]);
 console.log('PASS Island rest → museum MP3 → history without restart → math MP3 → museum → outdoor; the existing island mute preference stays honored.');
 async function waitSilent(){
   await page.waitForFunction(()=>globalThis.museumMusicProbe.getCurrentBgmPlayback()===null);
 }
}finally{await browser?.close();await server?.close();}
