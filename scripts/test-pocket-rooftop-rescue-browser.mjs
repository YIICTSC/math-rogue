import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const temp=await mkdtemp(join(tmpdir(),'rooftop-port-'));
const data=await readFile('public/arcade/rooftop-rescue/core.wasm');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const server=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:temp,logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false},plugins:[{
 name:'isolated-rooftop-rescue',
 configureServer(s){
   s.middlewares.use('/arcade/rooftop-rescue/core.wasm',(_,res)=>{res.setHeader('content-type','application/wasm');res.end(data);});
   s.middlewares.use('/roof-check',async (_,res)=>{
    res.setHeader('content-type','text/html');
    res.end(await s.transformIndexHtml('/roof-check','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Rooftop rescue</title><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-rooftop-rescue-browser.tsx"></script></html>'));
   });
 }
}]});
const screens=[[390,844,false,false],[568,320,true,false],[1024,768,false,true]];
const binding={1:'ArrowUp',2:'ArrowLeft',4:'ArrowDown',8:'ArrowRight',16:'z',32:'x'};
try{
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 for(const [width,height,embedded,en] of screens){
  const touch=!en;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await page.goto(base+'/roof-check'+(embedded?'?rush=1':en?'?en=1':''));
  const host=page.locator('.rr-pilot'),events=page.locator('[data-rr-events]');
  const attr=q=>host.getAttribute('data-rr-'+q);
  const controls=n=>host.locator(`[data-rr-key="${n}"]`);
  async function hold(n){
    if(!touch){await page.keyboard.down(binding[n]);return async()=>{await page.keyboard.up(binding[n]);};}
    const box=await controls(n).boundingBox(),client=await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
    return async()=>{await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await client.detach();};
  }
  async function tap(n){const release=await hold(n);await page.clock.runFor(20);await release();}
  async function reach(f,test,limit=200){
    for(let i=0;i<limit;i++){if(await f())return;await page.clock.runFor(30);}
    assert(await f(),test);
  }
  async function screenshot(label){
    if(!process.env.QA_OUTPUT)return;
    await mkdir(process.env.QA_OUTPUT,{recursive:true});
    await page.screenshot({clip:await host.boundingBox(),path:join(process.env.QA_OUTPUT,`rooftop-${width}x${height}-${label}.png`)});
  }
  await page.locator('[data-rr-phase="ready"]').waitFor();
  assert.equal(await page.locator('html').getAttribute('data-rr-missing'),'');
  assert.deepEqual(await host.locator('.arduboy-ab button').allTextContents(),['A','B']);
  const box=await host.locator('.arduboy-display').boundingBox(),cab=await host.locator('.arduboy-console').boundingBox();
  if(width>height)assert(Math.abs(box.x+box.width*.5-cab.x-cab.width*.5)<=1);
  for(const target of await host.locator('.arduboy-ab button,.arduboy-dpad button').all()){
    const b=await target.boundingBox();assert(b?.width>=44&&b.height>=44&&b.y+b.height<=height+1);
  }
  const sign=host.locator('[data-rr-word="ready"]');
  if(en)assert.equal((await sign.innerText()).trim(),'Start game');
  else assert.equal(await sign.getAttribute('aria-label'),'はじめる');
  const signBox=await sign.boundingBox();assert(signBox.width>27&&signBox.y>=box.y&&signBox.y+signBox.height<=box.y+box.height);
  await screenshot('ready');
  if(!embedded){
    await tap(32);assert.equal(await attr('phase'),'menu');
    await host.locator('[data-rr-word="soundOff"]').waitFor();
    await tap(32);assert.equal(await attr('phase'),'ready');
  }
  await tap(16);
  await reach(async()=>await attr('phase')==='active','full native foreplay then play');
  if(embedded)assert.equal((await events.innerText()).trim(),'start');
  const survivor=host.locator('[data-rr-person][data-person-state="3"]').first();
  await reach(()=>survivor.isVisible(),'survivor is spawned by actual original timer');
  const roof=await survivor.getAttribute('data-rr-person');
  assert.equal(roof,'1','fixed seed gives an actual second roof rescue');
  let release=await hold(2);
  await reach(async()=>await attr('stop')===roof,'captain navigates to the original roof stop');
  await release();
  await reach(async()=>await attr('moving')==='false','original easing reaches the stop');
  await tap(4);
  await reach(async()=>Number(await attr('rope-length'))>=2,'native line lowers');
  if(!embedded){
   const f=await attr('frame');
   await page.locator('[data-rr-palette]').evaluate(e=>e.click());
   await host.locator('[data-rr-lcd="pocket"]').waitFor();
   assert.equal(await attr('frame'),f,'palette changes are presentation-only');
  }else{
   await page.locator('[data-rr-pause]').evaluate(e=>e.click());await page.locator('[data-rr-phase="paused"]').waitFor();
   const l=await attr('rope-length');
   await page.clock.runFor(280);assert.equal(await attr('rope-length'),l,'host pause stops the moving rope');
   await page.locator('[data-rr-pause]').evaluate(e=>e.click());await page.locator('[data-rr-phase="active"]').waitFor();
  }
  await reach(async()=>await attr('grabbed')==='true','the native roof resident grabs the line');
  await screenshot('grabbed');
  release=await hold(1);
  await reach(async()=>Number(await attr('onboard'))===1,'the line is fully retracted to board');
  await release();assert.equal(await attr('rope-length'),'0');
  release=await hold(8);
  await reach(async()=>await attr('stop')==='4','rightmost original drop-off');
  await release();
  await reach(async()=>Number(await host.locator('[data-rr-score]').innerText())===1,'only drop-off earns native score');
  assert.equal(await attr('onboard'),'0');
  if(embedded){
    await page.locator('[data-rr-phase="won"]').waitFor();
    assert.equal((await events.innerText()).trim(),'start,score:1,win');
    await page.clock.runFor(250);assert.equal((await events.innerText()).trim(),'start,score:1,win');
  }else assert.equal(await attr('phase'),'active','full game continues beyond one rescue');
  await screenshot('rescue');assert.deepEqual(errors,[]);
  console.log(`PASS ${width}×${height} (${en?'EN':'kana'}): ${embedded?'one native rescue in Rush':'one native rescue, game continues'}, both buttons and readable LCD`);
  await page.close();
 }
}finally{await server.close();await browser.close();await rm(temp,{recursive:true,force:true});}
