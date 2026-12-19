import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const scratch=await mkdtemp(join(tmpdir(),'pocket-pawn-path-'));
const wasm=await readFile('public/arcade/pawn-path/core.wasm');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const server=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:scratch,logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false},plugins:[{
 name:'pawn-path-isolated-preview',
 configureServer(s){
  s.middlewares.use('/arcade/pawn-path/core.wasm',(_,res)=>{res.setHeader('content-type','application/wasm');res.end(wasm);});
  s.middlewares.use('/pawn-path-check',async(_,res)=>{res.setHeader('content-type','text/html');
   res.end(await s.transformIndexHtml('/pawn-path-check','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Pawn Path check</title><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-pawn-path-browser.tsx"></script></html>'));
  });
 },
}]});
const runs=[[1024,768,false,false,false],[390,844,true,false,false],[568,320,true,false,false],[320,568,true,true,false],[1024,768,false,false,true]];
const bindings={8:'ArrowRight',4:'ArrowDown',2:'ArrowLeft',1:'ArrowUp',16:'z',32:'x'};
try {
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 for(const [w,h,touch,embedded,en] of runs){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await page.goto(base+'/pawn-path-check'+(embedded?'?rush=1':en?'?en=1':''));
  const host=page.locator('[data-pp]'),mode=()=>host.getAttribute('data-pp-mode'),status=()=>host.getAttribute('data-pp');
  const pressed=async n=>{
   if(touch){const box=await host.locator(`[data-pp-key="${n}"]`).boundingBox(),cdp=await page.context().newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   }else await page.keyboard.press(bindings[n]);
   await page.clock.runFor(145);
  };
  const proof=async suffix=>{
   if(!process.env.QA_OUTPUT)return;await mkdir(process.env.QA_OUTPUT,{recursive:true});
   await page.screenshot({clip:await host.boundingBox(),path:join(process.env.QA_OUTPUT,`pawn-${w}x${h}-${en?'en':'ja'}-${suffix}.png`)});
  };
  await page.locator('[data-pp="title"]').waitFor();
  const tag=(name)=>host.locator(`.pp-screen [data-pp-lcd-word="${name}"]`);
  async function word(name,kana,english){
   const loc=tag(name);await loc.waitFor();
   if(en){assert.equal((await loc.innerText()).trim(),english);assert.equal(await loc.getAttribute('data-pp-kana'),null);return;}
   assert.equal(await loc.getAttribute('aria-label'),kana);
   const fit=await loc.evaluate(el=>{
    const a=el.getBoundingClientRect(), lcd=el.closest('.pp-screen').getBoundingClientRect(), path=el.querySelector('path').getBBox(), view=el.viewBox.baseVal;
    return {inside:a.width>=25&&a.height>=9&&a.left>=lcd.left&&a.right<=lcd.right&&a.top>=lcd.top&&a.bottom<=lcd.bottom,
      ink:path.width>0&&path.height>=4&&path.x>=0&&path.y>=0&&path.x+path.width<=view.width&&path.y+path.height<=view.height};
   });
   assert(fit.inside&&fit.ink,`${name}: ${JSON.stringify(fit)}`);
  }
  assert.equal(await page.locator('html').getAttribute('data-pp-missing-kana'),'','all LCD terms are fully covered by offline kana glyphs');
  assert.equal(await host.locator('[data-pp-lcd]').getAttribute('data-pp-lcd'),'original');
  await word(embedded?'task':'endless',embedded?'はたをつけよう':'エンドレス',embedded?'Light all flags':'ENDLESS');
  if(!en&&!embedded)await word('select','えらぶ','Left/right: mode');
  await word(embedded||!en?'start':'advanceHint','はじめる',embedded?'A to start':'Left/right: mode · A: start');
  await proof('lcd-title');

  assert.equal(await mode(),embedded?'CLASSIC':'ENDLESS');
  assert.deepEqual(await host.locator('.arduboy-ab button').allTextContents(),['A','B']);
  const lcd=await host.locator('.arduboy-display').boundingBox(),cab=await host.locator('.arduboy-console').boundingBox();
  if(w>h)assert(Math.abs(lcd.x+lcd.width*.5-cab.x-cab.width*.5)<=1,'landscape LCD center');
  for(const locator of await host.locator('.arduboy-ab button,.arduboy-dpad button').all()){
   const box=await locator.boundingBox();
   assert(box?.width>=44&&box.height>=44&&box.y+box.height<=h+1,'actual cabinet controls fit');
  }
  if(!embedded){
   await pressed(8);assert.equal(await mode(),'CLASSIC');await word('classic','クラシック','CLASSIC');
   await pressed(8);assert.equal(await mode(),'ADVANCE');await word('advance','アドバンス','ADVANCE');
   await pressed(2);assert.equal(await mode(),'CLASSIC');
  }
  await pressed(16);assert.equal(await status(),'active');
  const initial=await host.locator('[data-pp-pawn]').getAttribute('data-pp-pawn');
  const [x,y]=initial.split(',').map(Number);
  await pressed(1);assert.equal(await host.locator('[data-pp-pawn]').getAttribute('data-pp-pawn'),initial,'blocked move changes nothing');
  await pressed(8);
  assert.equal(await host.locator('[data-pp-pawn]').getAttribute('data-pp-pawn'),`${x+1},${y}`);
  assert.equal(await host.locator(`[data-x="${x}"][data-y="${y}"]`).getAttribute('data-pp-cell'),'1','original fragile floor spent on leaving');
  const getScore=async()=>Number(await host.locator('[data-pp-score]').innerText());
  await pressed(8);assert.equal(await getScore(),5);
  if(!embedded){
   await pressed(32);assert.equal(await status(),'pause');
   await word('continue','つづける','Continue');await word('unmute','おとをだす','Unmute');await word('menu','タイトルへ','Main menu');
   const before=await host.locator('[data-pp-pawn]').getAttribute('data-pp-pawn');
   await pressed(1);assert.equal(await host.locator('[data-pp-pawn]').getAttribute('data-pp-pawn'),before,'pause uses menu only');
   await page.locator('[data-parent-palette]').evaluate(el=>el.click());
   await host.locator('[data-pp-lcd="pocket"]').waitFor();await word('continue','つづける','Continue');await proof('lcd-colour-pause');
   assert.equal(await getScore(),5);
   await pressed(32);assert.equal(await status(),'active');
  }else{
   assert.equal(await page.locator('[data-pp-signals]').innerText(),'ready,score:5');
   await page.locator('[data-parent-pause]').evaluate(el=>el.click());
   await page.locator('[data-pp="paused"]').waitFor();await word('paused','いちじていし','Paused');
   await page.keyboard.press('ArrowDown');await page.clock.runFor(155);
   assert.equal(await getScore(),5);
   await page.locator('[data-parent-pause]').evaluate(el=>el.click());
   await page.locator('[data-pp="active"]').waitFor();
  }
  await proof('in-progress');
  for(const d of [4,8,8,1])await pressed(d);
  assert.equal(await host.locator('[data-pp-level]').getAttribute('data-pp-level'),'1','three flags move into the second authored level');
  assert.equal((await host.locator('[data-pp-level]').innerText()).trim(),embedded?'1':'2','the visible full-game floor number is 1-based');
  assert.equal(await getScore(),15);
  if(embedded){
   assert.equal(await status(),'won');await word('won','クリア','Path complete!');const values=await page.locator('[data-pp-signals]').innerText();
   assert.equal(values,'ready,score:5,score:10,score:15,win');
   await page.clock.runFor(300);assert.equal(await page.locator('[data-pp-signals]').innerText(),values,'trial completes exactly once');
  }else assert.equal(await status(),'active','standalone continues into its full campaign');
  await proof('stage-clear');
  assert.deepEqual(errors,[]);
  console.log(`PASS ${w}×${h} (${en?'EN':'kana'}): ${embedded?'genuine three-flag Rush victory and paused input':'mode selection, original durability, B pause, palette continuity and stage transition'}`);
  await page.close();
 }
}finally{await server.close();await browser.close();await rm(scratch,{recursive:true,force:true});}
