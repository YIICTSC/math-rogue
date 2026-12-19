import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const directory=await mkdtemp(join(tmpdir(),'breakout-v-ui-'));
const wasmFile=process.argv[2]||'public/arcade/breakout-v/core.wasm';
const wasm=await readFile(wasmFile);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const server=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:directory,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{
  name:'isolated-breakout-v-playtest',
  configureServer(s){
    s.middlewares.use('/arcade/breakout-v/core.wasm',(_,res)=>{res.setHeader('content-type','application/wasm');res.end(wasm);});
    s.middlewares.use('/breakout-v-preview',async (_,res)=>{
      res.setHeader('content-type','text/html');res.end(await s.transformIndexHtml('/breakout-v-preview','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Breakout V pilot</title><div id="root"></div><script type="module" src="/scripts/fixtures/pocket-breakout-v-browser.tsx"></script></html>'));
    });
  },
}]});
const sizes=[[1024,768,false,false],[390,844,true,true],[568,320,true,false]];
try{
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 for(const [width,height,touch,upright] of sizes){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.goto(base+'/breakout-v-preview');
  const ui=page.locator('[data-bv]');
  await page.waitForFunction(()=>document.querySelector('[data-bv-phase="ready"]'));
  assert.equal(await ui.locator('[data-pocket-native] .arduboy-console').count(),1,'the existing frame is used');
  assert.equal(await ui.locator('.arduboy-dpad button.arduboy-control').count(),4);
  assert.equal(await ui.locator('.arduboy-ab button.arduboy-control').count(),2);
  assert.deepEqual(await ui.locator('.arduboy-ab button').allTextContents(),['A','B'],'both physical buttons are labeled');
  const lcd=await ui.locator('.arduboy-display').boundingBox(), cabinet=await ui.locator('.arduboy-console').boundingBox();
  assert(lcd?.height>50,'native LCD has a visible nonzero-height area');
  if(width>height)assert(Math.abs(lcd.x+lcd.width*.5-cabinet.x-cabinet.width*.5)<=1,'landscape LCD is centered');
  for(const action of await ui.locator('.arduboy-ab button').all()){
    const box=await action.boundingBox();
    assert(box?.width>=44&&box.height>=44&&box.y+box.height<=height+1,'physical A/B both fit the viewport');
  }
  assert(await page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight+2),'hardware and setup fit first the viewport');
  await page.getByRole('button',{name:'表示と速度の設定',exact:true}).click();
  if(upright)await page.getByRole('button',{name:'縦向き',exact:true}).click();
  if(width===1024)await page.getByRole('button',{name:'2倍',exact:true}).click();
  const silence=width===568;
  if(!silence)await page.getByRole('button',{name:'音あり',exact:true}).click();
  await page.locator('[data-bv-button='+ (silence?'b':'a') +']').click();
  assert.equal(await ui.getAttribute('data-bv-audio'),'off','original silent start on B, or host mute on A');
  const style=upright?'vertical':'cabinet';
  assert.equal(await ui.getAttribute('data-bv'),style);
  assert.equal(await ui.getAttribute('data-bv-fps'),width===1024?'60':'30');
  await page.locator('[data-bv-brick="49"]').waitFor();
  assert.equal(await page.locator('[data-bv-brick]').count(),50);
  assert.equal((await page.locator('[data-bv-lives]').innerText()).trim(),'5 / 5');
  const pad=page.locator('[data-bv-racket]'), axis=upright?'x':'y';
  const move=page.locator('[data-bv-steer="forward"]'), box=await move.boundingBox();
  assert(box?.width>=44&&box.height>=44&&box.y+box.height<=height+1,JSON.stringify({width,height,box}));
  assert((await page.locator('[data-bv-steer="back"]').boundingBox()).height>=44);
  const before=Number(await pad.getAttribute(axis));
  if(touch){
    await move.scrollIntoViewIfNeeded();
    const point=await move.boundingBox(), client=await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x+point.width*.5,y:point.y+point.height*.5}]});
    await page.waitForFunction(a=>Number(document.querySelector('[data-bv-racket]')?.getAttribute(a) ?? 100)<5,axis);
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(a=>Number(document.querySelector('[data-bv-racket]').getAttribute(a))<5,axis);
    await page.keyboard.up('ArrowUp');
  }
  const after=Number(await pad.getAttribute(axis));
  assert(after<before&&after<=4);
  await page.waitForTimeout(130);assert.equal(Number(await pad.getAttribute(axis)),after,'release holds position');
  await page.getByRole('button',{name:'一時停止',exact:true}).click();
  const ball = page.locator('[data-bv-ball]');
  const frozen=await ball.getAttribute('x');
  await page.waitForTimeout(180);assert.equal(await ball.getAttribute('x'),frozen,'pause does not advance native frames');
  await page.getByRole('button',{name:'つづける',exact:true}).click();
  assert(await page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight+2),'nothing is clipped below the game viewport');
  if(process.env.QA_OUTPUT){
    await mkdir(process.env.QA_OUTPUT,{recursive:true});
    await page.screenshot({path:join(process.env.QA_OUTPUT,`breakout-v-${style}-${width}x${height}.png`)});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS '+style+' '+width+'x'+height+' board, 50 bricks / 5 balls, '+(touch?'real touch':'keyboard')+' hold/release, pause, ⩾44px.');
  await page.close();
 }

 for(const [width,height,touch] of [[1024,768,false],[320,568,true],[568,320,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.goto(base+'/breakout-v-preview?rush=1');
  const ui=page.locator('[data-bv-embedded]'), signals=page.locator('[data-rush-signals]');
  const pause=page.getByRole('button',{name:'Host pause toggle'});
  await page.waitForFunction(()=>document.querySelector('[data-bv-phase="paused"]')&&document.querySelector('[data-rush-signals]')?.textContent==='ready');
  assert.equal(await ui.getAttribute('data-bv'),'cabinet');
  assert.equal(await ui.getAttribute('data-bv-fps'),'30');
  assert.equal(await ui.getAttribute('data-bv-audio'),'off');
  assert.equal(await ui.locator('[data-pocket-compact]').count(),1);
  assert.equal(await ui.locator('[data-bv-brick]').count(),50);
  assert.equal(await ui.locator('.arduboy-case-reset,[data-bv-button]').count(),0,'embedded has no interactive action or menu buttons');
  assert.deepEqual(await ui.locator('.arduboy-ab button').allTextContents(),['A','B'],'both physical buttons are labeled');
  const lcd=await ui.locator('.arduboy-display').boundingBox(), cabinet=await ui.locator('.arduboy-console').boundingBox();
  assert(lcd?.height>50,'native LCD has a visible nonzero-height area');
  if(width>height)assert(Math.abs(lcd.x+lcd.width*.5-cabinet.x-cabinet.width*.5)<=1,'landscape LCD is centered');
  for(const action of await ui.locator('.arduboy-ab button').all()){
    const box=await action.boundingBox();
    assert(box?.width>=44&&box.height>=44&&box.y+box.height<=height+1,'physical A/B both fit the viewport');
  }
  assert.deepEqual(await ui.locator('button:enabled').count(),0,'parent pause disables controls');
  const axis='y', ball=ui.locator('[data-bv-ball]'), ballBefore=await ball.getAttribute('x');
  const pad=ui.locator('[data-bv-racket]'), before=Number(await pad.getAttribute(axis));
  await page.keyboard.press('ArrowUp');await page.waitForTimeout(170);
  assert.equal(await ball.getAttribute('x'),ballBefore,'pause freezes native frames at entry');
  assert.equal(Number(await pad.getAttribute(axis)),before,'no queued input while paused');
  await pause.click();
  assert.equal(await ui.locator('button:enabled').count(),2,'only real Up/Down controls remain');
  const up=ui.locator('[data-bv-dir=up]'), down=ui.locator('[data-bv-dir=down]');
  const [upBox,downBox]=await Promise.all([up.boundingBox(),down.boundingBox()]);
  for(const box of [upBox,downBox])assert(box?.width>=44&&box.height>=44&&box.y+box.height<=height+1);
  assert(await page.evaluate(()=>document.documentElement.scrollHeight<=window.innerHeight+2),'compact challenge fits');
  if(width!==568){
    if(touch){
      const point=await up.boundingBox(), client=await page.context().newCDPSession(page);
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x+point.width*.5,y:point.y+point.height*.5}]});
      await page.waitForFunction(()=>Number(document.querySelector('[data-bv-racket]')?.getAttribute('y')??100)<=8);
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      await page.keyboard.down('ArrowUp');
      await page.waitForFunction(()=>Number(document.querySelector('[data-bv-racket]')?.getAttribute('y')??100)<=8);
      await page.keyboard.up('ArrowUp');
    }
    await page.waitForFunction(()=>document.querySelector('[data-bv-phase="complete"]')&&document.querySelector('[data-rush-signals]')?.textContent==='ready,score:1,win',{},{timeout:5500});
    assert.equal(await ui.locator('[data-bv-brick]').count(),49,'native collision removes exactly one brick');
    assert.equal((await ui.locator('[data-bv-lives]').innerText()).trim(),'5 / 5');
    assert.equal(await ui.locator('[data-bv-score]').innerText(),'1');
    const finishedBall=await ball.getAttribute('x');
    await page.keyboard.press('z');await page.waitForTimeout(170);
    assert.equal(await ball.getAttribute('x'),finishedBall,'no additional ticks or restart after winning');
    assert.equal(await signals.innerText(),'ready,score:1,win');
  }else{
    await page.waitForFunction(()=>document.querySelector('[data-bv-phase="over"]')&&document.querySelector('[data-rush-signals]')?.textContent==='ready,loss',{},{timeout:21000});
    assert.equal(await ui.locator('[data-bv-brick]').count(),50);
    assert.equal((await ui.locator('[data-bv-lives]').innerText()).trim(),'0 / 5');
    await page.waitForTimeout(160);assert.equal(await signals.innerText(),'ready,loss');
  }
  assert.deepEqual(errors,[]);
  console.log(`PASS embedded ${width}x${height}, ${width===568?'native five-ball loss':'native hit with '+(touch?'physical touch':'keyboard')}, no duplicate callbacks, pause, true compact device.`);
  await page.close();
 }
} finally { await server.close();await browser.close();await rm(directory,{recursive:true,force:true});}
