import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const scratch=await mkdtemp(join(tmpdir(),'pocket-flappy-ball-'));
const wasm=await readFile('public/arcade/flappy-ball/core.wasm');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const server=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:scratch,logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false},plugins:[{
 name:'flappy-ball-isolated-browser-qa',
 configureServer(s){
  s.middlewares.use('/arcade/flappy-ball/core.wasm',(_,res)=>{res.setHeader('content-type','application/wasm');res.end(wasm);});
  s.middlewares.use('/flappy-ball-check',async (_,res)=>{
   res.setHeader('content-type','text/html');res.end(await s.transformIndexHtml('/flappy-ball-check','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Flappy Ball check</title><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-flappy-ball-browser.tsx"></script></html>'));
  });
 },
}]});
const runs=[{w:390,h:844,touch:true,embedded:false},{w:568,h:320,touch:true,embedded:false},{w:320,h:568,touch:true,embedded:true},{w:1024,h:768,touch:false,embedded:true}];
try {
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 for(const {w,h,touch,embedded} of runs){
  const page=await browser.newPage({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await page.goto(base+'/flappy-ball-check'+(embedded?'?rush=1':''));
  const host=page.locator('.fb-pilot'), sig=page.locator('[data-fb-signals]');
  const status=()=>host.getAttribute('data-fb');
  await page.locator(embedded?'[data-fb="paused"]':'[data-fb="ready"]').waitFor({timeout:10000});
  assert.equal(await host.locator('.arduboy-ab button').count(),2);
  assert.deepEqual(await host.locator('.arduboy-ab button').allTextContents(),['A','B']);
  const lcd=await host.locator('.arduboy-display').boundingBox(),cab=await host.locator('.arduboy-console').boundingBox();
  assert(lcd?.height>55&&cab.y+cab.height<=h+1,'game and shell must fit each viewport');
  if(w>h)assert(Math.abs(lcd.x+lcd.width*.5-cab.x-cab.width*.5)<=1,'LCD is centered horizontally');
  for(const locator of await host.locator('.arduboy-ab button').all()){
    const box=await locator.boundingBox();
    assert(box?.width>=44&&box.height>=44&&box.y+box.height<=h+1,'A/B controls stay tappable');
  }
  assert.equal(await host.locator('[data-fb-lcd]').getAttribute('data-fb-lcd'),'original');
  assert.deepEqual((await host.locator('[data-fb-lcd]').evaluate(svg=>Array.from(new Set(
    Array.from(svg.querySelectorAll('[fill],[stroke]')).flatMap(n=>[n.getAttribute('fill'),n.getAttribute('stroke')]).filter(v=>v&&v!=='none')
  )))).sort(),['#000','#fff'],'original palette uses only black and white paint');
  const at=async()=>Number(await host.getAttribute('data-fb-frame'));
  const reach=async n=>{
    for(let i=0;await at()<n&&['ready','active'].includes(await status())&&i<240;i++)await page.clock.runFor(16);
  };
  const screenshot=async suffix=>{
    if(!process.env.QA_OUTPUT)return;
    await mkdir(process.env.QA_OUTPUT,{recursive:true});
    const clip=await host.boundingBox();
    await page.screenshot({clip,path:join(process.env.QA_OUTPUT,`flappy-${embedded?'rush':'full'}-${w}x${h}-${suffix}.png`)});
  };
  const a=host.locator('[data-fb-button="16"]'),b=host.locator('[data-fb-button="32"]');
  const press=async(locator,key)=>{
    if(touch){
      const box=await locator.boundingBox();
      const day=await page.context().newCDPSession(page);
      await day.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      await day.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await day.detach();
    }else await page.keyboard.press(key);
  };
  if(embedded){
    assert.equal(await sig.innerText(),'','a READY display does not count as play');
    await page.clock.runFor(230);
    assert.equal(await at(),0,'initial host pause freezes wasm clock');
    assert.equal(await host.locator('button:enabled').count(),0);
    await page.locator('[data-host-pause]').evaluate(el=>el.click());
    await host.locator('[data-fb-message="ready"]').waitFor();
    for(const when of [0,23,41,59,77]){
      await reach(when);assert.equal(await status(),when===0?'ready':'active');
      if(when===41){
        await page.locator('[data-host-pause]').evaluate(el=>el.click());
        await host.locator('[data-fb-message="paused"]').waitFor();
        await page.clock.runFor(250);
        assert.equal(await at(),41,'mid-flight pause preserves elapsed native frames');
        await page.locator('[data-host-pause]').evaluate(el=>el.click());
        await page.locator('[data-fb="active"]').waitFor();
      }
      if(when===77)await screenshot('flying');
      await press(a,'z');
    }
    await reach(87);
    assert.equal(await status(),'complete');
    assert.equal(await sig.innerText(),'ready,score:1,win');
    assert.equal(await host.locator('[data-fb-score]').innerText(),'1');
    assert.equal(await at(),87);
    await page.clock.runFor(300);assert.equal(await at(),87,'no game frames/callback after native victory');
    assert.equal(await sig.innerText(),'ready,score:1,win');
  }else{
    await press(w===390?b:a,w===390?'x':'z');
    await reach(1);
    assert.equal(await status(),'active');
    assert(Number(await host.locator('[data-fb-avatar]').getAttribute('data-fb-avatar'))<31,'original A and B initiate flight');
    const f=await at();
    await page.locator('[data-host-palette]').evaluate(el=>el.click());
    await host.locator('[data-fb-lcd="pocket"]').waitFor();
    assert.equal(await at(),f,'changing palette never restarts or advances the native core');
    for(const when of [23,41,59,77]){
      await reach(when);
      assert.equal(await status(),'active');
      if(when===77)await screenshot('flying');
      await press(w===390?b:a,w===390?'x':'z');
    }
    await reach(88);assert.equal(await host.locator('[data-fb-score]').innerText(),'1');
    await page.clock.runFor(4000);
    assert.equal(await status(),'over');assert.equal(await host.locator('[data-fb-best]').innerText(),'1');
    await screenshot('result');
    await press(b,'x');await page.clock.runFor(130);
    assert.equal(await status(),'ready','the next source A/B input returns to the full-run ready screen');
    assert.equal(await host.locator('[data-fb-score]').innerText(),'0');
    assert.equal(await host.locator('[data-fb-best]').innerText(),'1');
  }
  if(embedded)await screenshot('result');
  assert.deepEqual(errors,[]);
  console.log(`PASS ${w}×${h}: ${embedded?'native one-gate Rush challenge and one-shot victory':'native controls, palette continuity and Game Over'}, A/B and fitting LCD`);
  await page.close();
 }
}finally{await server.close();await browser.close();await rm(scratch,{recursive:true,force:true});}
