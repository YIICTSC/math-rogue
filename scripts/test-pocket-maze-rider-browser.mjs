import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const temp=await mkdtemp(join(tmpdir(),'maze-native-ui-'));
const [bytes,notice]=await Promise.all(['public/arcade/maze-rider/core.wasm','public/licenses/freezingsnail-maze-rider-MIT.txt'].map(f=>readFile(f)));
const basePath='/math-rogue/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const server=await createServer({base:basePath,configFile:false,esbuild:{jsx:'automatic'},cacheDir:temp,logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false},plugins:[{
 name:'maze-rider-release-subpath-proof',
 configureServer(s){
  s.middlewares.use(basePath+'arcade/maze-rider/core.wasm',(_,res)=>{res.setHeader('content-type','application/wasm');res.end(bytes);});
  s.middlewares.use(basePath+'licenses/freezingsnail-maze-rider-MIT.txt',(_,res)=>{res.setHeader('content-type','text/plain');res.end(notice);});
  s.middlewares.use(basePath+'maze-check',async (_,res)=>{
   res.setHeader('content-type','text/html');
   res.end(await s.transformIndexHtml(basePath+'maze-check','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Maze-Rider check</title><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-maze-rider-browser.tsx"></script></html>'));
  });
 },
}]});
const sizes=[[390,844,true,false,false],[568,320,true,true,false],[320,568,true,true,false],[1024,768,false,false,true]];
const key={1:'ArrowUp',2:'ArrowLeft',4:'ArrowDown',8:'ArrowRight',16:'z',32:'x'};
try{
 await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
 for(const [w,h,touch,embedded,en] of sizes){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const problems=[],requests=[];page.on('pageerror',e=>problems.push(e.message));page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await page.goto(origin+basePath+'maze-check'+(embedded?'?rush=1':en?'?en=1':''));
  const host=page.locator('.mr-pilot'),phase=()=>host.getAttribute('data-mr-phase'),get=q=>host.getAttribute('data-mr-'+q),event=page.locator('[data-mr-events]');
  async function hold(n){
   if(!touch){await page.keyboard.down(key[n]);return async()=>await page.keyboard.up(key[n]);}
   const box=await host.locator(`[data-mr-key="${n}"]`).boundingBox(),cdp=await page.context().newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
   return async()=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();};
  }
  async function tap(n){const release=await hold(n);await page.clock.runFor(44);await release();await page.clock.runFor(44);}
  async function picture(label){
   if(!process.env.QA_OUTPUT)return;
   await mkdir(process.env.QA_OUTPUT,{recursive:true});
   await page.screenshot({clip:await host.boundingBox(),path:join(process.env.QA_OUTPUT,`maze-${w}x${h}-${label}.png`)});
  }
  async function word(id,j,e){
   const loc=host.locator(`[data-mr-word="${id}"]`);await loc.waitFor();
   if(en){assert.equal((await loc.innerText()).trim(),e);return;}
   assert.equal(await loc.getAttribute('aria-label'),j);
   const fits=await loc.evaluate(n=>{
    const a=n.getBoundingClientRect(), b=n.closest('.mr-screen').getBoundingClientRect();
    return a.width>=17&&a.height>=10&&a.x>=b.x&&a.x+a.width<=b.x+b.width&&a.y>=b.y&&a.y+a.height<=b.y+b.height&&n.querySelector('path').getBBox().height>0;
   });
   assert(fits,'known kana outlines remain inside the LCD');
  }
  await page.locator(`[data-mr-phase="${embedded?'select':'title'}"]`).waitFor();
  assert.equal(await page.locator('html').getAttribute('data-mr-missing'),'');
  assert(requests.includes(basePath+'arcade/maze-rider/core.wasm'),'binary is fetched on the real Pages subpath');
  assert.deepEqual(await host.locator('.arduboy-ab button').allTextContents(),['A','B']);
  const lcd=await host.locator('.arduboy-display').boundingBox(),cab=await host.locator('.arduboy-console').boundingBox();
  if(w>h)assert(Math.abs(lcd.x+lcd.width*.5-cab.x-cab.width*.5)<=1);
  for(const control of await host.locator('.arduboy-ab button,.arduboy-dpad button').all()){
   const b=await control.boundingBox();assert(b?.width>=44&&b.height>=44&&b.y+b.height<=h+1);
  }
  if(!embedded){
   await word('title','はじめる','Press A');
   const license=await host.getByRole('link',{name:'MIT',exact:true}).getAttribute('href');
   assert.equal(license,basePath+'licenses/freezingsnail-maze-rider-MIT.txt');
   const res=await page.request.get(origin+license);
   assert.equal(res.ok(),true);assert((await res.text()).includes('Copyright (c) 2018 FreezingSnail'));
   await tap(16);assert.equal(await phase(),'select');
   await tap(32);assert.equal(await phase(),'select','B does not start a maze');
   await tap(4);await word('locked','まだ','Locked');
   await tap(16);assert.equal(await phase(),'select','locked original mode cannot launch');
   await tap(1);
  }
  await word('select','めんをえらぶ','Select maze');
  await tap(16);assert.equal(await phase(),'active');
  assert.equal(await host.locator('[data-mr-pawn]').getAttribute('data-mr-pawn'),'73');
  const right=await hold(8);await page.clock.runFor(270);await right();await page.clock.runFor(40);
  assert.equal(await get('step'),'1','holding does not repeat a native tile');
  await tap(8);assert.equal(await get('parts'),'1');
  await tap(2);assert.equal(await get('step'),'2','one-way entry blocks the reverse step');
  if(!embedded){
   await tap(16);assert.equal(await phase(),'pause');await word('pause','いちじていし','Paused');
   await tap(32);assert.equal(await phase(),'active');
   await page.locator('[data-mr-palette]').evaluate(e=>e.click());await host.locator('[data-mr-lcd="pocket"]').waitFor();
   assert.equal(await get('step'),'2','palette does not change native state');
  }else{
   await page.keyboard.press('z');await page.clock.runFor(65);assert.equal(await phase(),'active','Rush leaves A/B inert once playing');
   await page.locator('[data-mr-pause]').evaluate(e=>e.click());await page.locator('[data-mr-phase="pause"]').waitFor();
   await page.keyboard.press('ArrowDown');await page.clock.runFor(180);assert.equal(await get('step'),'2');
   await page.locator('[data-mr-pause]').evaluate(e=>e.click());await page.locator('[data-mr-phase="active"]').waitFor();
  }
  await tap(4);assert.equal(await host.locator('[data-mr-cell="97"]').getAttribute('data-mr-tile'),'#','original switch opens the authored route');
  await picture('gate');
  await tap(8);await tap(8);await tap(1);
  assert.equal(await get('floor'),'1','the original stair updates to the lower floor');
  assert.equal(await get('parts'),'5','2 completed components survive the stair');
  await tap(8);await tap(4);await tap(8);await word('next','クリア','Maze clear');
  assert.equal(await get('clears'),'1');
  if(embedded){
   assert.equal((await event.innerText()).trim(),'start,score:1,score:2,score:3,score:4,score:5,win');
   await page.clock.runFor(270);assert.equal(await get('clears'),'1');
  }else{
   await tap(16);assert.equal(await phase(),'active');assert.equal(await get('chapter'),'1');
  }
  await picture('after-clear');assert.deepEqual(problems,[]);
  console.log(`PASS ${w}×${h} ${embedded?'Rush':'whole game'} ${en?'EN':'kana'}: real move/one-way/switch/stair/5 parts, licensed /math-rogue/ path`);
  await page.close();
 }
}finally{await server.close();await browser.close();await rm(temp,{recursive:true,force:true});}
