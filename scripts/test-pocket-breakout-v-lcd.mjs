import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const scratch=await mkdtemp(join(tmpdir(),'breakout-kana-'));
const wasm=await readFile('public/arcade/breakout-v/core.wasm');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const server=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:scratch,logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false},plugins:[{
 name:'breakout-v-lcd-qa',
 configureServer(s){
  s.middlewares.use('/arcade/breakout-v/core.wasm',(_,res)=>{res.setHeader('content-type','application/wasm');res.end(wasm);});
  s.middlewares.use('/breakout-v-lcd-qa',async (_,res)=>{
    res.setHeader('content-type','text/html');
    res.end(await s.transformIndexHtml('/breakout-v-lcd-qa','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Breakout-V LCD</title><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-breakout-v-lcd.tsx"></script></html>'));
  });
 },
}]});
try{
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 for(const [w,h,mono,en] of [[390,844,true,false],[568,320,false,false],[1024,768,false,true]]){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:!en,isMobile:!en,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await page.goto(base+'/breakout-v-lcd-qa'+(en?'?en=1':mono?'?mono=1':''));
  const host=page.locator('.bv-pilot'),lcd=host.locator('.bv-screen');
  await page.locator('[data-bv-phase="ready"]').waitFor();
  assert.equal(await page.locator('html').getAttribute('data-bv-missing-kana'),'','each LCD kana label has a complete offline glyph set');
  if(mono){
   await page.getByRole('button',{name:'表示と速度の設定'}).evaluate(e=>e.click());
   await page.getByRole('button',{name:'縦向き',exact:true}).evaluate(e=>e.click());
   await page.locator('[data-bv="vertical"]').waitFor();
   assert((await lcd.evaluate(e=>getComputedStyle(e).filter)).includes('grayscale'));
   await page.getByRole('button',{name:'表示と速度の設定'}).evaluate(e=>e.click());
  }
  const picture=async kind=>{
    if(!process.env.QA_OUTPUT)return;
    await mkdir(process.env.QA_OUTPUT,{recursive:true});const clip=await host.boundingBox();
    await page.screenshot({clip,path:join(process.env.QA_OUTPUT,`breakout-lcd-${w}x${h}-${kind}.png`)});
  };
  async function check(state,kana,english){
    const tag=lcd.locator(`[data-bv-lcd-word="${state}"]`);
    await tag.waitFor({timeout:4000});
    if(en){assert.equal((await tag.innerText()).trim(),english);assert.equal(await tag.getAttribute('data-bv-kana'),null);return;}
    assert.equal(await tag.getAttribute('data-bv-kana'),kana);
    assert.equal(await tag.getAttribute('aria-label'),kana);
    const r=await tag.evaluate(e=>{
      const b=e.getBoundingClientRect(), crop=e.closest('.bv-screen').getBoundingClientRect();
      const shape=e.querySelector('path').getBBox(), v=e.viewBox.baseVal;
      return {w:b.width,h:b.height,inside:b.left>=crop.left&&b.right<=crop.right&&b.top>=crop.top&&b.bottom<=crop.bottom,
        shapeFits:shape.width>0&&shape.height>=5&&shape.x>=0&&shape.y>=0&&shape.x+shape.width<=v.width&&shape.y+shape.height<=v.height,
        width:shape.width,colors:getComputedStyle(e).color};
    });
    assert(r.w>=40&&r.h>=11&&r.inside&&r.shapeFits,JSON.stringify({state,kana,r}));
    assert.equal(r.colors,'rgb(255, 255, 255)');
  }
  await check('ready','スタート','Break all 50 crystals');await picture('ready');
  await host.locator('[data-bv-button="b"]').evaluate(e=>e.click());
  await page.clock.runFor(70);
  const pause=page.getByRole('button',{name:en?'Pause':'一時停止',exact:true});
  await pause.evaluate(e=>e.click());
  await check('paused','いちじていし','Paused');await picture('paused');
  const resume=page.getByRole('button',{name:en?'Resume':'つづける',exact:true});
  await resume.evaluate(e=>e.click());
  if(!en){
    await page.clock.runFor(1400);
    await check('next','つぎのたま','Next ball…');
    await page.clock.runFor(12300);
    await check('over','しゅうりょう','Game over');
    const clears=lcd.locator('[data-bv-lcd-word="clears"]');
    await clears.waitFor();
    assert.equal(await clears.getAttribute('aria-label'),'クリア');
    assert.equal((await lcd.locator('.bv-lcd-count span').innerText()).trim(),'0','original numeric score line stays unambiguous');
    await picture('over');
  }
  assert.deepEqual(errors,[]);
  console.log(`PASS ${w}×${h}: ${en?'English intact':mono?'upright kana with the LCD proof filter':'native sideways kana'} in the LCD.`);
  await page.close();
 }
}finally{await server.close();await browser.close();await rm(scratch,{recursive:true,force:true});}
