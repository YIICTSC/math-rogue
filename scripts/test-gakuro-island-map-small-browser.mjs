import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-map-small-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1';
const cases=[
 {lang:'en',w:320,h:568,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:568,h:320,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
const baseline=process.env.MAP_BASELINE==='1';
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-map-small',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
 }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of cases){
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:true,locale:q.lang==='en'?'en-US':'ja-JP',timezoneId:'Asia/Tokyo'});
  try{
   await disableCivicWebgl(context);
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(80000);
   const time=Date.parse('2026-12-05T11:00:00+09:00');
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   await page.evaluate(async({key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.createIsland({mode:'real',seed:'ribbon-river',name:'Preview isle',playerName:'Guest',avatar:'magic-minato'},time);
    state.energy=17;state.coins=104;
    localStorage.setItem(key,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
   },{key,time});
   const resume=async()=>{
    await page.locator('[data-mini-game-id=GAKURO_ISLAND]').tap();
    const entry=page.locator('[data-island-problem-entry]');
    await entry.getByRole('button',{name:q.math,exact:true}).tap();
    await entry.getByRole('button',{name:q.unit}).first().tap();
    await entry.getByRole('button',{name:q.start}).tap();
    await page.getByRole('button',{name:q.resume}).tap();
    await page.locator('[data-island-phase=field]').waitFor();
   };
   await resume();
   const save=()=>page.evaluate(key=>{
    const s=JSON.parse(localStorage.getItem(key)).state;
    return {position:s.position,energy:s.energy,coins:s.coins,inventory:s.inventory,seed:s.seed};
   },key);
   const before=await save();
   const opener=page.locator('.island-hud-actions button').first();
   await opener.tap();
   const dialog=page.locator('.island-sheet[role=dialog]').filter({has:page.locator('canvas.island-map')});
   const map=dialog.locator('canvas.island-map');
   const geometry=()=>map.evaluate(el=>{
    const r=el.getBoundingClientRect(),sheet=el.closest('.island-sheet');
    const y=r.top+r.height/2,x=r.left+r.width/2;
    return {top:Math.round(r.top),bottom:Math.round(r.bottom),height:Math.round(r.height),scroll:sheet.scrollTop,
      hit:document.elementFromPoint(x,y)===el,h:innerHeight};
   });
   const first=await geometry();
   if(process.env.QA_OUTPUT)await civicScreenshot(context,page,output,'island-map-'+(baseline?'before':'after')+'-'+q.lang);
   if(baseline){assert(!first.hit&&first.top>=first.h,'Main map is not in the opening viewport'); console.log('REPRO',q.lang,first);continue;}
   assert(first.hit&&first.top>=0&&first.bottom<=first.h&&first.height>=100&&first.scroll===0,JSON.stringify(first));
   const legend=dialog.locator('details.island-facility-legend');
   await legend.waitFor();
   assert.equal(await legend.evaluate(el=>el.open),false);
   await legend.locator('summary').tap();
   assert.equal(await legend.evaluate(el=>el.open),true);
   await legend.locator('[data-island-facility-marker]').first().waitFor();
   await legend.locator('summary').press('Enter');
   assert.equal(await legend.evaluate(el=>el.open),false);
   await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
   assert(await opener.evaluate(el=>document.activeElement===el),'Map restores its opener focus');
   assert.deepEqual(await save(),before);
   await page.reload({waitUntil:'domcontentloaded'});await resume();
   assert.deepEqual(await save(),before);
   await opener.tap();
   assert.deepEqual(await geometry(),first,'Reopened map still fits the initial viewport');
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,first,'touch open, legend touch+keyboard, Escape/focus, island save and reopen');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
