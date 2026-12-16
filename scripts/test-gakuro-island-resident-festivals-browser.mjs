import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'resident-festival-proof-'));
await mkdir(output,{recursive:true});
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'phase5-festival-proof',configureServer(s){
  s.middlewares.use('/festival-proof',async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/festival-proof',
    '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const key='gakuro-island-save-v1',now=Date.parse('2026-04-07T10:00:00+09:00');
 const caseId=process.env.FESTIVAL_CASE??'ja',touch=caseId!=='ja';
 const dims=caseId==='en'?{width:390,height:844}:caseId==='hi'?{width:844,height:390}:{width:1200,height:760};
 const context=await browser.newContext({viewport:dims,hasTouch:touch,timezoneId:'Asia/Tokyo'});
 await disableCivicWebgl(context);
 await context.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start;
  window.recordedResidentBuffers=0;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.sampleRate===22050)window.recordedResidentBuffers++;
   return start.apply(this,args);
  };
 });
 const page=await context.newPage();page.setDefaultTimeout(45000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(now);
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/festival-proof?lang='+caseId;
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.evaluate(async({now,key})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
  const state=e.createIsland({seed:'ribbon-river',mode:'real',name:'祭の島',playerName:'旅人',avatar:'magic-minato'},now);
  const progression=await import('/src/mini-games/gakuro-island/islandResidentProgression.ts');
  state.residentProgression=progression.newIslandResidentProgression();
  const {RETAIL_FURNITURE}=await import('/src/mini-games/gakuro-island/islandRetailData.ts');
  const {FESTIVAL_FURNITURE_IDS}=await import('/src/mini-games/gakuro-island/islandFestivalFurniture.ts');
  if(FESTIVAL_FURNITURE_IDS.some(id=>Object.hasOwn(RETAIL_FURNITURE,id)))throw Error('Seasonal rewards must not be in the ordinary shop');
  state.position=h.homeEntrance(state);state.coins=17;state.inventory.lantern=1;
  localStorage.setItem(key,e.writeIslandSave(state));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',touchQuality());
  function touchQuality(){return matchMedia('(pointer:coarse)').matches?'low':'normal';}
 },{now,key});
 const act=l=>touch?l.tap():l.click(),btn=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'});
 const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,key);
 const enter=async()=>{
  await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const p=page.locator('[data-island-problem-entry]');
  await act(btn(/^(?:計算|けいさん|Math)$/,p));await act(btn(/1(?:けた|ケタ)のたし算|Math G1: Addition and Subtraction/,p).first());
  await act(btn(/この条件で開始|この\s*じょうけんで\s*(?:はじめる|かいし)|Start with These Settings/,p));await act(btn(/つづきから|Continue/));
 };
 const book=async()=>{
  await act(btn(/^(アイランドノート|Island notebook)$/));
  await act(btn(/^(島の行事カレンダー|Island event calendar|しまの ぎょうじ カレンダー)$/));
 };
 const calendar=page.locator('[data-island-festival]'),select=id=>calendar.locator('[data-festival-event='+id+']');
 const choose=n=>calendar.locator('[data-festival-input="'+n+'"]');
 const view=id=>calendar.locator('[data-festival-view='+id+']');

 const event='resident-spring-seeds',later='resident-spring-petals';
 await enter();await book();
 await select(event).waitFor();
 assert.equal(await select('resident-summer-shells').count(),0);
 await act(view('resident'));
 assert.equal(await calendar.locator('[data-festival-resident-schedule]').count(),8);
 assert(await select(event).isEnabled());assert(await select(later).isDisabled());
 assert.match(await select(later).textContent(),/引っ越していません|has not moved in|まだ いない/);
 await civicScreenshot(context,page,output,'resident-festivals-schedule-'+caseId);
 await act(select(event));
 await calendar.locator('[data-festival-host-mood]').waitFor();
 const hear=calendar.locator('[data-festival-host-voice]');
 assert(await hear.isEnabled());
 await act(hear);await page.waitForFunction(()=>window.recordedResidentBuffers===1);
 assert.equal(await hear.getAttribute('aria-pressed'),'true');
 await act(hear);assert.equal(await hear.getAttribute('aria-pressed'),'false');
 const before=await read();
 for(const n of [2,0,1])await act(choose(n));
 await calendar.locator('[data-festival-result=retry]').waitFor();
 assert.equal((await read()).festivalJournal,undefined);
 await act(calendar.locator('[data-festival-again]'));
 await page.clock.setFixedTime(now-60*60*1000*24);
 await page.waitForTimeout(1400);
 for(const n of [0,1,2])await act(choose(n));
 await calendar.locator('[data-festival-result=stale]').waitFor();
 assert.equal((await read()).festivalJournal,undefined);
 await page.clock.setFixedTime(now);
 await page.waitForTimeout(1400);
 await act(calendar.locator('[data-festival-back]'));
 await act(select(event));
 for(const n of [0,1,2])await act(choose(n));
 await calendar.locator('[data-festival-result=recorded]').waitFor();
 assert.deepEqual((await read()).festivalJournal.stamps,[event]);assert.equal((await read()).coins,before.coins);
 await civicScreenshot(context,page,output,'resident-festivals-cleared-'+caseId);
 await act(calendar.locator('[data-festival-again]'));
 for(const n of [0,1,2])await act(choose(n));
 await calendar.locator('[data-festival-result=replayed]').waitFor();
 assert.equal((await read()).coins,before.coins);
 await page.reload({waitUntil:'domcontentloaded'});await enter();await book();
 await act(view('resident'));await act(select(event));
 assert.match(await calendar.textContent(),/スタンプ獲得済み|Stamp earned|スタンプ あり/);
 assert.equal((await read()).coins,before.coins);
 assert.deepEqual(errors,[]);
 console.log('Resident festivals: '+caseId+' schedule, unarrived host, retry, rewind, clear, replay and reload passed. '+output);
}finally{
 await browser?.close();
 await server.close();
}
