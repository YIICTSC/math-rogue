import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const base='/math-rogue/',cache=await mkdtemp(join(tmpdir(),'laser-maze-qa-'));
const [core,notice,solutions]=await Promise.all([
 readFile('public/arcade/laser-maze/core.wasm'),readFile('public/licenses/frank-van-de-ven-laser-maze-MIT.txt'),
 readFile('scripts/fixtures/pocket-laser-maze-solutions.json','utf8').then(JSON.parse)]);
const server=await createServer({base,configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:cache,
 server:{host:'127.0.0.1',port:0,watch:null,hmr:false},plugins:[{
 name:'greenhouse-subpath-proof',configureServer(s){
  s.middlewares.use(base+'arcade/laser-maze/core.wasm',(_,res)=>{res.setHeader('Content-Type','application/wasm');res.end(core);});
  s.middlewares.use(base+'licenses/frank-van-de-ven-laser-maze-MIT.txt',(_,res)=>{res.setHeader('Content-Type','text/plain');res.end(notice);});
  s.middlewares.use(base+'greenhouse-check',async (_,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml(base+'greenhouse-check','<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-laser-maze-browser.tsx"></script></html>'));
  });
 }}]});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const N={U:1,L:2,D:4,R:8,A:16,B:32},key={U:'ArrowUp',L:'ArrowLeft',D:'ArrowDown',R:'ArrowRight',A:'z',B:'x'};
try{
 await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
 for(const [w,h,touch,embedded,en] of [[390,844,true,false,false],[568,320,true,true,false],[320,568,true,true,false],[1024,768,false,false,true]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const errs=[],requests=[];page.on('pageerror',e=>errs.push(e.message));page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(origin+base+'greenhouse-check'+(embedded?'?rush=1':en?'?en=1':''));
  const host=page.locator('.lg-pilot'),flag=n=>host.getAttribute('data-lg-'+n);
  const cdp=touch?await page.context().newCDPSession(page):null;
  async function tap(letter,hold=0){
   if(!cdp){await page.keyboard.down(key[letter]);if(hold)await page.waitForTimeout(hold);await page.keyboard.up(key[letter]);return;}
   const a=await host.locator(`[data-lg-button="${N[letter]}"]`).boundingBox();assert(a);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width*.5,y:a.y+a.height*.5}]});
   if(hold)await page.waitForTimeout(hold);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function word(id,ja,english){
   const n=host.locator(`[data-lg-lcd-word="${id}"]`);await n.waitFor();
   if(en){assert.equal(await n.textContent(),english);return;}
   assert.equal(await n.getAttribute('data-lg-lcd-ja'),ja);
   assert(await n.evaluate(p=>{const a=p.getBBox();return a.width>7&&a.height>=6&&a.x>=0&&a.y>=0&&a.x+a.width<=128&&a.y+a.height<=64;}));
  }
  async function capture(label){
   if(!process.env.QA_OUTPUT)return;
   await mkdir(process.env.QA_OUTPUT,{recursive:true});
   await page.screenshot({path:join(process.env.QA_OUTPUT,`greenhouse-${w}x${h}-${label}.png`),clip:await host.boundingBox()});
  }
  await word('ready','スタート','START');
  assert.equal(await page.locator('html').getAttribute('data-lg-missing'),'');
  assert(requests.includes(base+'arcade/laser-maze/core.wasm'));
  assert.deepEqual(await host.locator('.arduboy-ab button').allTextContents(),['A','B']);
  const lcd=await host.locator('.arduboy-display').boundingBox(),cab=await host.locator('.arduboy-console').boundingBox();
  if(w>h)assert(Math.abs(lcd.x+lcd.width*.5-cab.x-cab.width*.5)<=1);
  for(const n of await host.locator('.arduboy-ab button,.arduboy-dpad button').all()){
   const a=await n.boundingBox();assert(a&&a.width>=44&&a.height>=44&&a.y+a.height<=h+1,JSON.stringify(a));
  }
  const events=page.locator('[data-lg-events]');assert.equal(await events.innerText(),'');
  await tap('B');assert.equal(await flag('phase'),'ready','B does not invent alternate game-start behavior');
  if(!embedded){
   const href=await host.getByRole('link',{name:'MIT',exact:true}).getAttribute('href');
   assert.equal(new URL(href).pathname,base+'licenses/frank-van-de-ven-laser-maze-MIT.txt');
   assert((await(await page.request.get(href)).text()).includes('Copyright (c) 2025 FrankVanDeVen'));
  }
  await tap('A');await word('title','ひかり','LIGHT');assert.equal(await flag('phase'),'active');
  await tap('B');assert.equal(await flag('remaining'),'1');await word('wrong','まだ','MISS');
  assert.equal(await host.locator('[data-lg-ray="solid"]').count(),1);
  await tap('L');await tap('B');assert.equal(await host.locator('[data-lg-pointer]').getAttribute('data-lg-pointer'),'5');
  await page.locator('[data-lg-pause]').evaluate(n=>n.click());await word('pause','ていし','PAUSE');
  await page.keyboard.press(key.L);assert.equal(await host.locator('[data-lg-pointer]').getAttribute('data-lg-pointer'),'5');
  await page.locator('[data-lg-pause]').evaluate(n=>n.click());await word('rays','あかり','RAY');
  await tap('L',240);assert.equal(await host.locator('[data-lg-pointer]').getAttribute('data-lg-pointer'),'4','held direction produces one cursor edge');
  for(const c of solutions[0].inputs.slice(1))await tap(c);
  await word('solved','クリア','CLEAR');assert.equal(await flag('remaining'),'0');assert.equal(await flag('clear'),'true');
  assert.equal(await host.locator('[data-lg-cell="3"][data-lit]').count(),1,'real target cell is illuminated');
  await capture('clear-mono');
  await page.locator('[data-lg-color]').evaluate(n=>n.click());
  await host.locator('[data-lg-palette="pocket"]').waitFor();
  assert.equal(await flag('clear'),'true','color change does not reset the real kernel');
  await capture('clear-color');
  if(embedded){
   assert.equal(await events.innerText(),'start,score:0,score:1,win');assert.equal(await host.locator('[data-lg-button="32"]').isDisabled(),true);
  }else{
   await word('next','つぎ','NEXT');await tap('B');assert.equal(await flag('stage'),'1');
   if(!touch){
    for(let i=1;i<solutions.length;i++){
     for(const c of solutions[i].inputs)await tap(c);
     assert.equal(await flag('clear'),'true',solutions[i].en);assert.equal(await flag('remaining'),'0');
     if(i===3){assert.equal(await host.locator('[data-lg-ray="dotted"]').count(),1);await capture('prism');}
     await tap('B');
    }
    await word('finish','おしまい','DONE');assert.equal(await flag('finish'),'true');
    await tap('A');assert.equal(await flag('stage'),'0');
   }
  }
  assert.deepEqual(errs,[]);
  console.log(`PASS ${w}×${h} ${embedded?'Rush':'full'} ${en?'EN':'kana'}: real WASM, pause, palette, A/B, input and license path`);
  await cdp?.detach();await page.close();
 }
}finally{await server.close();await browser.close();await rm(cache,{recursive:true,force:true});}
