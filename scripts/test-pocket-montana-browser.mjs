import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const base='/math-rogue/',cache=await mkdtemp(join(tmpdir(),'montana-qa-'));
const [core,notice,solutions]=await Promise.all([
 readFile('public/arcade/montana/core.wasm'),readFile('public/licenses/frank-van-de-ven-montana-MIT.txt'),
 readFile('scripts/fixtures/pocket-montana-solutions.json','utf8').then(JSON.parse)]);
const server=await createServer({base,configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:cache,
 server:{host:'127.0.0.1',port:0,watch:null,hmr:false},plugins:[{
 name:'montana-subpath-proof',configureServer(s){
  s.middlewares.use(base+'arcade/montana/core.wasm',(_,res)=>{res.setHeader('Content-Type','application/wasm');res.end(core);});
  s.middlewares.use(base+'licenses/frank-van-de-ven-montana-MIT.txt',(_,res)=>{res.setHeader('Content-Type','text/plain');res.end(notice);});
  s.middlewares.use(base+'montana-check',async (_,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml(base+'montana-check','<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-montana-browser.tsx"></script></html>'));
  });
 }}]});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const N={U:1,L:2,D:4,R:8,A:16,B:32},code={U:'ArrowUp',L:'ArrowLeft',D:'ArrowDown',R:'ArrowRight',A:'z',B:'x'};
try{
 await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
 for(const [w,h,touch,embedded,en] of [[390,844,true,false,false],[568,320,true,true,false],[320,568,true,true,false],[1024,768,false,false,true]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(origin+base+'montana-check'+(embedded?'?rush=1':en?'?en=1':''));
  const host=page.locator('.mt-pilot'),flag=n=>host.getAttribute('data-mt-'+n),mode=()=>flag('mode');
  const value=async n=>Number(await flag(n));
  const cdp=touch?await page.context().newCDPSession(page):null;
  async function tap(k,ms=0){
   if(!cdp){await page.keyboard.down(code[k]);if(ms)await page.waitForTimeout(ms);await page.keyboard.up(code[k]);return;}
   const a=await host.locator(`[data-mt-button="${N[k]}"]`).boundingBox();assert(a);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width*.5,y:a.y+a.height*.5}]});
   if(ms)await page.waitForTimeout(ms);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function word(id,jpn,eng){
   const n=host.locator(`[data-mt-lcd-word="${id}"]`);await n.waitFor();
   if(en){assert.equal(await n.textContent(),eng);return;}
   assert.equal(await n.getAttribute('data-mt-kana'),jpn);
   assert(await n.evaluate(p=>{const a=p.getBBox();return a.width>7&&a.height>=6&&a.x>=0&&a.y>=0&&a.x+a.width<=128&&a.y+a.height<=64;}));
  }
  async function shot(label){
   if(!process.env.QA_OUTPUT)return;
   await mkdir(process.env.QA_OUTPUT,{recursive:true});
   await page.screenshot({path:join(process.env.QA_OUTPUT,`montana-${w}x${h}-${label}.png`),clip:await host.boundingBox()});
  }
  await word('title','モンタナ','MONTANA');
  assert.equal(await page.locator('html').getAttribute('data-mt-missing'),'');
  assert(requests.includes(base+'arcade/montana/core.wasm'));
  assert.deepEqual(await host.locator('.arduboy-ab button').allTextContents(),['A','B']);
  const lcd=await host.locator('.arduboy-display').boundingBox(),cab=await host.locator('.arduboy-console').boundingBox();
  if(w>h)assert(Math.abs(lcd.x+lcd.width*.5-cab.x-cab.width*.5)<=1);
  for(const n of await host.locator('.arduboy-ab button,.arduboy-dpad button').all()){
   const a=await n.boundingBox();assert(a&&a.width>=44&&a.height>=44&&a.y+a.height<=h+1,JSON.stringify(a));
  }
  const events=page.locator('[data-mt-events]');assert.equal(await events.innerText(),'');
  if(!embedded){
   const href=await host.getByRole('link',{name:'MIT',exact:true}).getAttribute('href');
   assert.equal(new URL(href).pathname,base+'licenses/frank-van-de-ven-montana-MIT.txt');
   assert((await(await page.request.get(href)).text()).includes('Copyright (c) 2026 FrankVanDeVen'));
   await tap('A');await word('select','ふだをえらぶ','SELECT DECK');
  }
  await tap('A');assert.equal(await mode(),'play');assert.equal(await value('cursor-pos'),25);assert.equal(await value('matched'),36);
  assert.equal(await host.locator('[data-mt-cell]').count(),52);
  await shot('mono');
  await tap('A');assert.equal(await value('to'),0);assert.equal(await value('moves'),1);
  await tap('A');await word('help','ヒント','HINT');
  assert.equal(await host.locator('[data-mt-hint]').count(),1,'only the genuine successor is hinted');
  assert.equal(await host.locator('[data-mt-cell="38"][data-mt-hint]').count(),1);
  await tap('A');
  await page.locator('[data-mt-pause]').evaluate(n=>n.click());await word('pause','ていし','PAUSED');
  await page.keyboard.press(code.D);assert.equal(await value('cursor-pos'),25);
  await page.locator('[data-mt-pause]').evaluate(n=>n.click());
  await tap('D',200);assert.equal(await value('cursor-pos'),38,'holding makes one native cursor edge');
  await tap('A');assert.equal(await value('to'),1);
  await page.locator('[data-mt-color]').evaluate(n=>n.click());await host.locator('[data-mt-palette="pocket"]').waitFor();
  assert.equal(await value('moves'),2);
  await shot('color');
  await tap('D');await tap('A');await word('win','クリア','CLEAR');assert.equal(await value('matched'),48);
  if(embedded){
    assert.equal(await events.innerText(),'start,score:1,score:2,score:3,win');
    assert.equal(await host.locator('[data-mt-button="32"]').isDisabled(),true);
  }else{
   if(!touch){
    for(let i=1;i<solutions.length;i++){
      await tap('A');assert.equal(await mode(),'play');
      for(const [src,dst] of solutions[i].moves){
        let cur=await value('cursor-pos');
        while(Math.floor(cur/13)<Math.floor(src/13)){await tap('D');cur+=13;}
        while(Math.floor(cur/13)>Math.floor(src/13)){await tap('U');cur-=13;}
        while(cur%13<src%13){await tap('R');cur++;}
        while(cur%13>src%13){await tap('L');cur--;}
        await tap('A');assert.equal(await value('to'),dst);
      }
      await word('win','クリア','CLEAR');assert.equal(await value('matched'),48);
    }
   }
   await tap('B');assert.equal(await mode(),'select');
   for(let i=0;i<7;i++){if(await value('chapter')===6)break;await tap('L');}
   await word('free','フリー','FREE PLAY');await tap('A');await word('hint','ヒント','HINTS');
   await tap('A');await word('limit','かいすう','DEALS LIMIT');await tap('A');assert.equal(await value('deals'),3);
   const first=await host.locator('[data-mt-card]').evaluateAll(ns=>ns.map(n=>n.getAttribute('data-mt-card')).join(','));
   await tap('B');assert.equal(await value('deals'),2);
   const after=await host.locator('[data-mt-card]').evaluateAll(ns=>ns.map(n=>n.getAttribute('data-mt-card')).join(','));
   assert.notEqual(after,first,'real fresh shuffle preserves required deck structure');
   await tap('B');assert.equal(await value('deals'),1);await tap('B');await word('end','おしまい','NO DEALS');
  }
  assert.deepEqual(errors,[]);
  console.log(`PASS ${w}×${h} ${embedded?'Rush':'full'} ${en?'EN':'kana'}: native cards, authentic hints/redeal, A/B and license path`);
  await cdp?.detach();await page.close();
 }
}finally{await server.close();await browser.close();await rm(cache,{recursive:true,force:true});}
