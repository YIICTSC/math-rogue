import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.FANTASIA_WAYFORK_SHOTS||'qa-wayfork';
await mkdir(out,{recursive:true});
const fixture='/fantasia-wayfork-qa',key='gakuro-fantasia:save:v1';
const server=await createServer({configFile:false,cacheDir:join(out,'vite-browser'),appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'fantasia-wayfork-entry',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-request-entry.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port+fixture;
 for(const [lang,width,height,touch] of [['ja',1200,760,false],['en',390,844,true],['hi',844,390,true]]){
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
   '--no-sandbox','--disable-dev-shm-usage','--no-zygote','--use-gl=angle','--use-angle=swiftshader',
   '--enable-unsafe-swiftshader','--num-raster-threads=1','--renderer-process-limit=1',
  ]});
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/))/,r=>r.abort());
  if(touch)await ctx.addInitScript(key=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,position:{x:0,z:5.3,yaw:0,pitch:-.1},
    view:'first',hero:'magic-akari',worldMinute:625,villageRequest:'inspected',discoveries:['inscription','lookout']}));
  },key);
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(26000);
  const entry=p.locator('[data-mini-game-id=GAKURO_FANTASIA]'), canvas=p.getByTestId('gakuro-fantasia-canvas');
  const dlg=p.locator('[data-wayfork-dialog]'),to=t=>p.locator(`[data-fantasia-interact=wayfork-${t}]`);
  const state=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),key);
  const hit=e=>touch?e.tap():e.click();
  const act=name=>hit(dlg.locator(`[data-wayfork-action=${name}]`));
  const close=async()=>{await hit(dlg.locator('[data-wayfork-close]'));await dlg.waitFor({state:'detached'});};
  const open=async target=>{
   await to(target).waitFor();
   if(touch)await hit(to(target));else{await canvas.focus();await p.keyboard.press('r');}
   await p.locator(`[data-wayfork-dialog=wayfork-${target}]`).waitFor();
   const buttons=await dlg.locator('button').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));
   assert(buttons.every(b=>b.x>=0&&b.right<=width+1&&b.y>=0&&b.bottom<=height+1));
  };
  const cdp=touch?await ctx.newCDPSession(p):null;
  const drive=async (dir,goal)=>{
   if(touch){
    const b=await p.locator('.gf-stick').boundingBox();assert(b);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width*.5,y:b.y+b.height*(dir==='w'?.15:.85),id:1}]});
   }else{await canvas.focus();await p.keyboard.down(dir);}
   try{
    await p.waitForFunction(({dir,goal})=>{
     const z=Number(document.querySelector('.gf-world')?.dataset.fantasiaZ);
     return dir==='w'?z<=goal:z>=goal;
    },{dir,goal});
   }finally{
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else await p.keyboard.up(dir);
   }
  };
  if(lang==='ja'){
   await p.goto(base,{waitUntil:'commit'});await p.locator('.mini-game-select-grid').waitFor();assert.equal(await entry.count(),0);
   await p.goto(base+'?direct',{waitUntil:'commit'});await p.locator('[data-fantasia-unavailable]').waitFor();
  }
  const url=base+'?debug=1&lang='+lang;
  await p.goto(url,{waitUntil:'commit'});await hit(entry);await hit(p.locator(touch?'[data-fantasia-continue]':'[data-fantasia-start]'));await canvas.waitFor();
  assert.equal(await to('landmark').count(),0);assert.equal(await to('resident').count(),0);
  await drive('w',2.62);await open('resident');
  assert.match(await dlg.locator('h2').innerText(),lang==='en'?/Towa/:/トワ/);
  assert(!((await state())?.wayforkRequest));
  await close();assert(!((await state())?.wayforkRequest),'Later writes nothing');
  await open('resident');if(lang==='ja')await p.screenshot({path:join(out,'wayfork-towa-ja.png')});
  await act('accept');await dlg.waitFor({state:'detached'});
  assert.equal((await state()).wayforkRequest.stage,'accepted');
  await open('resident');
  assert.equal(await dlg.locator('[data-wayfork-action=report]').count(),0,'Cannot report before visiting');
  if(lang==='ja'){
   await act('abandon');await dlg.waitFor({state:'detached'});assert.equal((await state()).wayforkRequest,undefined);
   await open('resident');await act('accept');await dlg.waitFor({state:'detached'});
  }else await close();
  await drive('w',-2.6);await open('landmark');
  assert.match(await dlg.locator('h2').innerText(),{ja:/分かれ道/,en:/fork/,hi:/わかれみち/}[lang]);
  if(lang==='en')await p.screenshot({path:join(out,'wayfork-landmark-en.png')});
  await act('observe');assert.equal((await state()).wayforkRequest.stage,'observed');await close();
  await drive('s',2.58);await open('resident');
  if(lang==='ja'){
   await p.evaluate(key=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k===key&&window.wayforkQuota)throw new Error('test quota');return set.call(this,k,v);};
    window.wayforkQuota=true;
   },key);
   const old=await state();await act('report');await dlg.locator('[data-wayfork-save-error]').waitFor();
   assert.deepEqual(await state(),old);assert.equal(await dlg.locator('[data-wayfork-complete]').count(),0);
   await p.evaluate(()=>window.wayforkQuota=false);
  }
  await act('report');await dlg.locator('[data-wayfork-complete]').waitFor();
  const saved=await state();assert.deepEqual(saved.wayforkRequest,{id:'village-east-fork',stage:'completed'});
  if(touch){assert.equal(saved.hero,'magic-akari');assert.equal(saved.villageRequest,'inspected');assert.deepEqual(saved.discoveries,['inscription','lookout']);}
  if(lang==='hi')await p.screenshot({path:join(out,'wayfork-complete-hi.png')});
  await close();
  if(lang==='ja'){
   await p.reload({waitUntil:'commit'});await hit(entry);await hit(p.locator('[data-fantasia-continue]'));await canvas.waitFor();
   await open('resident');await dlg.locator('[data-wayfork-complete]').waitFor();
   assert.equal(await dlg.locator('[data-wayfork-action=report]').count(),0);
  }
  assert.deepEqual(errors,[]);
  console.log(`PASS ${lang} ${width}×${height} ${touch?'CDP true touch from legacy saved road position':'keyboard from original spawn'}, Later, walking to real fork, return, durable report`);
  await ctx.close();await browser.close().catch(()=>{});browser=undefined;
 }
}finally{await browser?.close();await server.close();}
