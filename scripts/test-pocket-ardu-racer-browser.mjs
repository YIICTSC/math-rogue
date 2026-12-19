import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const base='/math-rogue/',cache=await mkdtemp(join(tmpdir(),'ardu-racer-qa-'));
const [core,notice]=await Promise.all([
 readFile('public/arcade/ardu-racer/core.wasm'),readFile('public/licenses/tony-mamacos-ardu-racer-MIT.txt')]);
const server=await createServer({base,configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:cache,
 server:{host:'127.0.0.1',port:0,watch:null,hmr:false},plugins:[{
 name:'rally-subpath-proof',configureServer(s){
  s.middlewares.use(base+'arcade/ardu-racer/core.wasm',(_,res)=>{res.setHeader('Content-Type','application/wasm');res.end(core);});
  s.middlewares.use(base+'licenses/tony-mamacos-ardu-racer-MIT.txt',(_,res)=>{res.setHeader('Content-Type','text/plain');res.end(notice);});
  s.middlewares.use(base+'rally-check',async (_,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml(base+'rally-check','<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-ardu-racer-browser.tsx"></script></html>'));
  });
 }}]});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const N={U:16,L:1,D:32,R:2,A:4,B:8},code={U:'ArrowUp',L:'ArrowLeft',D:'ArrowDown',R:'ArrowRight',A:'z',B:'x'};
try{
 await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
 for(const [w,h,touch,embedded,en] of [[390,844,true,false,false],[568,320,true,true,false],[320,568,true,true,false],[1024,768,false,false,true]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-12-19T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-19T00:00:02Z'));
  await page.goto(origin+base+'rally-check'+(embedded?'?rush=1':en?'?en=1':''));
  const host=page.locator('.ar-pilot'),flag=n=>host.getAttribute('data-ar-'+n),mode=()=>flag('mode');
  const value=async n=>Number(await flag(n));
  const cdp=touch?await page.context().newCDPSession(page):null;
  async function hold(letters,ms=32){
   const t=[...letters];
   if(!cdp){for(const k of t)await page.keyboard.down(code[k]);await page.clock.runFor(ms);for(const k of t.reverse())await page.keyboard.up(code[k]);return;}
   const points=await Promise.all(t.map(async(k,i)=>{
    const a=await host.locator(`[data-ar-button="${N[k]}"]`).boundingBox();assert(a);
    return {x:a.x+a.width*.5,y:a.y+a.height*.5,id:i};
   }));
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   await page.clock.runFor(ms);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function word(id,ja,enText){
   const n=host.locator(`[data-ar-word="${id}"]`);await n.waitFor();
   if(en){assert((await n.textContent()).includes(enText));return;}
   const t=n.locator('[data-ar-ja]');assert.equal(await t.getAttribute('data-ar-ja'),ja);
   assert(await t.evaluate(p=>{const a=p.getBBox();return a.width>7&&a.height>=6&&a.x>=0&&a.y>=0&&a.x+a.width<=128&&a.y+a.height<=64;}));
  }
  async function capture(label){
   if(!process.env.QA_OUTPUT)return;
   await mkdir(process.env.QA_OUTPUT,{recursive:true});
   await page.screenshot({path:join(process.env.QA_OUTPUT,`rally-${w}x${h}-${label}.png`),clip:await host.boundingBox()});
  }
  await word('intro','スタート','START');
  assert.equal(await page.locator('html').getAttribute('data-ar-missing'),'');
  assert(requests.includes(base+'arcade/ardu-racer/core.wasm'));
  assert.deepEqual(await host.locator('.arduboy-ab button').allTextContents(),['A','B']);
  const lcd=await host.locator('.arduboy-display').boundingBox(),cab=await host.locator('.arduboy-console').boundingBox();
  if(w>h)assert(Math.abs(lcd.x+lcd.width*.5-cab.x-cab.width*.5)<=1);
  for(const n of await host.locator('.arduboy-ab button,.arduboy-dpad button').all()){
   const a=await n.boundingBox();assert(a&&a.width>=44&&a.height>=44&&a.y+a.height<=h+1,JSON.stringify(a));
  }
  const events=page.locator('[data-ar-events]');assert.equal(await events.innerText(),'');
  if(!embedded){
   const href=await host.getByRole('link',{name:'MIT',exact:true}).getAttribute('href');
   assert.equal(new URL(href).pathname,base+'licenses/tony-mamacos-ardu-racer-MIT.txt');
   assert((await(await page.request.get(href)).text()).includes('Copyright (c) 2020 Tony Mamacos'));
   await hold('A');await word('select','コース','COURSE');
   await hold('R');assert.equal(await flag('stage'),'1');
   await hold('A');await word('select','コース','COURSE');
   await hold('L');assert.equal(await flag('stage'),'0');
  }
  await hold('A');await word('count','よーい','READY');assert.equal(await events.innerText(),'');
  await page.clock.runFor(2800);assert.equal(await mode(),'drive');
  const start=await value('x');
  await hold('A',960);assert((await value('x'))>start+97);assert.equal(await value('gates'),1);
  const rotation=await value('heading');
  await hold('AL',180);assert((await value('heading'))<rotation-.4);
  await hold('A',740);assert.equal(await value('gates'),2,'genuine second checkpoint hit via simultaneous steering and throttle');
  const at=await value('x');
  if(embedded){
   await word('clear','クリア','CLEAR');assert.equal(await events.innerText(),'start,score:1,score:2,win');
  }else{
   await hold('U');await word('pause','ていし','PAUSED');
   await page.clock.runFor(400);assert.equal(await value('x'),at);
   await hold('A');assert.equal(await mode(),'drive');
   const before=await value('speed'),nx=await value('x');await hold('B',1800);
   assert((await value('speed'))<before-1);assert((await value('x'))<nx+30,'breathing room to observe reverse path');
  }
  await capture('mono');
  const just=await value('gates');
  await page.locator('[data-ar-palette="original"]').waitFor();
  await page.locator('[data-ar-color]').evaluate(n=>n.click());
  await page.locator('[data-ar-palette="pocket"]').waitFor();
  assert.equal(await value('gates'),just);await capture('color');
  if(!embedded){
   await page.locator('[data-ar-pause]').evaluate(n=>n.click());await word('pause','ていし','PAUSED');
   const pausedMs=await value('ms');await page.clock.runFor(330);assert.equal(await value('ms'),pausedMs);
   await page.locator('[data-ar-pause]').evaluate(n=>n.click());await hold('U');
   await word('pause','ていし','PAUSED');await hold('D');await word('select','コース','COURSE');
  }
  assert.deepEqual(errors,[]);
  console.log(`PASS ${w}×${h} ${embedded?'Rush':'full'} ${en?'EN':'kana'}: real WASM, held controls, directional checkpoints, A/B and license path`);
  await cdp?.detach();await page.close();
 }
}finally{await server.close();await browser.close();await rm(cache,{recursive:true,force:true});}
