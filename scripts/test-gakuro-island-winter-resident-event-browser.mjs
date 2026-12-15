import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=await mkdtemp(join(tmpdir(),'island-winter-'));
const screens=process.env.ISLAND_WINTER_SHOTS||output;
await mkdir(screens,{recursive:true});
const urlPath='/island-winter-event';
const errors=[];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'winter-entry-fixture',configureServer(s){s.middlewares.use(urlPath,async(_req,res)=>{
  res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(urlPath,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
 });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const origin='http://127.0.0.1:'+vite.httpServer.address().port+urlPath;
 for(const [mode,season,width,height,broken] of [
  ['real','winter',1280,800,false],['play','winter',390,844,true],['real','spring',844,390,false],
 ]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
  page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
  const kana=height===390;
  const date=new Date(season==='winter'?'2026-12-19T10:00:00+09:00':'2027-03-01T10:00:00+09:00');
  await page.clock.setFixedTime(date);
  const key='gakuro-island-save-v1'+(mode==='play'?':play':'');
  const choose=async()=>{
   await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:kana?'けいさん':'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:kana?/この\s*じょうけんで\s*(?:はじめる|かいし)/:'この条件で開始',exact:!kana}).click();
   await page.getByRole('button',{name:mode==='play'?'練習の島':/つづきから/}).click();
   await page.locator('[data-island-talk="komugi"]').click();
   await page.locator('[data-island-resident="komugi"]').waitFor();await page.locator('.island-resident-details:not([open]) > summary').click();
  };
  await page.goto(origin+(kana?'?lang=hi':'?lang=ja'));
  await page.evaluate(async({mode,key})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const f=await import('/src/mini-games/gakuro-island/friendship.ts');
    let s=e.createIsland({mode,name:'こもれび島',playerName:'ひなた',seed:'ribbon-river'});
    if(mode==='play')s.clockMinutes=21*1440+10*60;
    const npc=e.getResidents(s).find(r=>r.id==='komugi');
    s.position={x:npc.x,z:npc.z};s=f.talkToResident(s,npc.id).state;
    localStorage.setItem(key,e.writeIslandSave(s));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
  },{mode,key});
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  await choose();
  const event=page.locator('[data-island-winter-event]'), hear=page.locator('[data-island-winter-hear]');
  if(season==='spring'){
   assert.equal(await event.count(),0);
   await page.close();continue;
  }
  await hear.waitFor();
  const before=await read();
  if(broken){
   await page.evaluate(k=>{
    const put=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(name===k&&JSON.parse(value).state?.winterResidentEvent)throw new DOMException('Test storage error','QuotaExceededError');
      return put.call(this,name,value);
    };
    window.restoreIslandWinterPut=()=>{Storage.prototype.setItem=put;};
   },key);
   await hear.tap();
   await page.locator('[data-island-winter-event="save-failed"]').waitFor();
   assert.equal((await read()).winterResidentEvent,undefined);
   await page.evaluate(()=>window.restoreIslandWinterPut());
  }
  await hear.click();
  await page.locator('[data-island-winter-event="heard"]').waitFor();
  await event.getByText(/寒い日は足あとが/).waitFor();
  const after=await read();
  assert(after.winterResidentEvent.completed);
  for(const field of ['energy','coins','inventory','friendships','residentErrands'])assert.deepEqual(after[field],before[field]);
  assert.equal(await hear.count(),0);
  await page.screenshot({path:join(screens,`winter-conversation-${mode}-${width}.png`)});
  await page.reload();
  await choose();
  assert.equal(await event.count(),0);
  assert.deepEqual((await read()).winterResidentEvent,after.winterResidentEvent);
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS Island launcher / learning picker / resident: real and practice winter, spring, failure/retry, save isolation and reload');
}finally{await browser?.close();await vite?.close();}
