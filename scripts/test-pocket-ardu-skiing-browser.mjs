import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const base='/math-rogue/',cache=await mkdtemp(join(tmpdir(),'ardu-skiing-qa-'));
const [core,notice]=await Promise.all([readFile('public/arcade/ardu-skiing/core.wasm'),
 readFile('public/licenses/frank-van-de-ven-ardu-skiing-MIT.txt')]);
const server=await createServer({base,configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:cache,
 server:{host:'127.0.0.1',port:0,watch:null,hmr:false},plugins:[{
 name:'ski-proof-at-pages-base',configureServer(s){
  s.middlewares.use(base+'arcade/ardu-skiing/core.wasm',(_,res)=>{res.setHeader('Content-Type','application/wasm');res.end(core);});
  s.middlewares.use(base+'licenses/frank-van-de-ven-ardu-skiing-MIT.txt',(_,res)=>{res.setHeader('Content-Type','text/plain');res.end(notice);});
  s.middlewares.use(base+'ski-check',async (_,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml(base+'ski-check','<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-ardu-skiing-browser.tsx"></script></html>'));
  });
 }}]});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const N={L:1,R:2,U:4,D:8,A:16,B:32},code={U:'ArrowUp',L:'ArrowLeft',D:'ArrowDown',R:'ArrowRight',A:'z',B:'x'};
try{
 await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
 for(const [w,h,touch,embedded,en,missFirst,lose] of [[390,844,true,false,false,false],[568,320,true,true,false,true],[320,568,true,true,false,false],[1024,768,false,false,true,false],[844,390,true,true,false,false,true]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-12-19T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-19T00:00:02Z'));
  await page.goto(origin+base+'ski-check'+(embedded?'?rush=1':en?'?en=1':''));
  const host=page.locator('.ski-pilot'),flag=n=>host.getAttribute('data-sk-'+n),value=async n=>Number(await flag(n)),mode=()=>flag('mode');
  const cdp=touch?await page.context().newCDPSession(page):null;
  async function tap(k,ms=25){
   if(!cdp){await page.keyboard.down(code[k]);await page.clock.runFor(ms);await page.keyboard.up(code[k]);return;}
   const a=await host.locator(`[data-sk-button="${N[k]}"]`).boundingBox();assert(a);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width*.5,y:a.y+a.height*.5}]});
   await page.clock.runFor(ms);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function word(id,ja,english){
   const n=host.locator(`[data-sk-word="${id}"]`);await n.waitFor();
   if(en){assert.equal(await n.textContent(),english);return;}
   assert.equal(await n.getAttribute('data-sk-lcd-ja'),ja);assert(await n.evaluate(p=>{
    const a=p.getBBox();return a.width>7&&a.height>=6&&a.x>=0&&a.y>=0&&a.x+a.width<=128&&a.y+a.height<=64;
   }));
  }
  async function shot(label){
   if(!process.env.QA_OUTPUT)return;
   await mkdir(process.env.QA_OUTPUT,{recursive:true});
   await page.screenshot({path:join(process.env.QA_OUTPUT,`ski-${w}x${h}-${label}.png`),clip:await host.boundingBox()});
  }
  async function untilAttempt(n){
   for(let i=0;i<20&&(await value('attempts'))<n;i++)await page.clock.runFor(75);
   assert.equal(await value('attempts'),n,'expected exactly one new timed gate result');
  }
  await word('title','スキー','ARDU SKIING');assert.equal(await page.locator('html').getAttribute('data-sk-missing'),'');
  assert(requests.includes(base+'arcade/ardu-skiing/core.wasm'));
  assert.deepEqual(await host.locator('.arduboy-ab button').allTextContents(),['A','B']);
  const lcd=await host.locator('.arduboy-display').boundingBox(),cab=await host.locator('.arduboy-console').boundingBox();
  if(w>h)assert(Math.abs(lcd.x+lcd.width*.5-cab.x-cab.width*.5)<=1);
  for(const n of await host.locator('.arduboy-ab button,.arduboy-dpad button').all()){
   const a=await n.boundingBox();assert(a&&a.width>=44&&a.height>=44&&a.y+a.height<=h+1,JSON.stringify(a));
  }
  if(!embedded){
   const href=await host.getByRole('link',{name:'MIT',exact:true}).getAttribute('href');
   assert.equal(new URL(href).pathname,base+'licenses/frank-van-de-ven-ardu-skiing-MIT.txt');
   assert((await(await page.request.get(href)).text()).includes('Copyright (c) 2026 FrankVanDeVen'));
   await tap('A');await word('course','コース','COURSE');await tap('R');assert.equal(await value('course'),1);await tap('L');
  }
  await tap('A');await word('count','よーい','READY');const events=page.locator('[data-sk-events]');
  assert.equal(await events.innerText(),'');await page.clock.runFor(embedded?1530:5030);assert.equal(await mode(),'play');
  assert.equal(await value('x'),150);
  if(lose){
   await page.clock.runFor(3540);assert.equal(await value('attempts'),3);assert.equal(await value('passes'),1);
   await word('miss','おしまい','FINISH');assert.equal(await events.innerText(),'start,score:1,loss');assert.deepEqual(errors,[]);
   console.log('PASS 844×390 Rush kana: fewer than 2 actual passes records a real loss');
   await cdp?.detach();await page.close();continue;
  }
  if(!missFirst){await tap('R',150);const pos=await value('x');assert(pos>=166&&pos<=182,'actual hold moves the native skier right');}
  await shot('mono');
  await untilAttempt(1);
  assert.equal(await value('score'),missFirst?-1:1);
  assert.equal(await value('passes'),missFirst?0:1);
  await page.locator('[data-sk-pause]').evaluate(n=>n.click());await word('pause','ていし','PAUSED');
  const stopped=await value('frame');await page.keyboard.press(code.R);await page.clock.runFor(330);
  assert.equal(await value('frame'),stopped);
  await page.locator('[data-sk-pause]').evaluate(n=>n.click());
  await page.locator('[data-sk-color]').evaluate(n=>n.click());await host.locator('[data-sk-palette="pocket"]').waitFor();
  assert.equal(await value('frame'),stopped,'palette does not restart the actual engine');
  await tap('L',missFirst?25:175);
  await untilAttempt(2);assert.equal(await value('passes'),missFirst?1:2);assert.equal(await value('score'),missFirst?0:2);
  await tap('R',325);await shot('color');
  await untilAttempt(3);assert.equal(await value('passes'),missFirst?2:3);
  if(embedded){
   await word('win','クリア','CLEAR');
   assert.equal(await events.innerText(),missFirst?'start,score:1,score:2,win':'start,score:1,score:2,score:3,win');
  }else{
   await tap('B');await word('pause','ていし','PAUSED');await tap('A');assert.equal(await mode(),'play');
   await tap('B');await word('pause','ていし','PAUSED');await tap('B');await word('course','コース','COURSE');
  }
  assert.deepEqual(errors,[]);
  console.log(`PASS ${w}×${h} ${embedded?'Rush':'full'} ${en?'EN':'kana'}: real native hold, slalom gates, A/B, license and ${missFirst?'miss/recovery':'clear'}`);
  await cdp?.detach();await page.close();
 }
}finally{await server.close();await browser.close();await rm(cache,{recursive:true,force:true});}
