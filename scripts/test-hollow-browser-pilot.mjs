import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const wasm=await readFile(process.argv[2]??'public/arcade/hollow-pilot/core.wasm');
const base='/math-rogue/', output=process.env.HOLLOW_PROOF, temp=await mkdtemp(join(tmpdir(),'hollow-web-'));
if(output)await mkdir(output,{recursive:true});
const component=resolve('src/mini-games/after-school-rush/pocket/hollow/HollowPilot.tsx');
const device=process.env.HOLLOW_DEVICE_FRAME?resolve(process.env.HOLLOW_DEVICE_FRAME):undefined;
const embedded=process.env.HOLLOW_RUSH_EMBEDDED==='1';
const colorCheck=process.env.HOLLOW_PALETTE_CHECK==='1';
const source=[
 "import React from 'react';",
 device?"import {PocketDeviceFrame} from "+JSON.stringify(device)+";":'',
 "import {createRoot} from 'react-dom/client';",
 "import {HollowPilot} from "+JSON.stringify(component)+";",
 "const params=new URLSearchParams(location.search), root=document.querySelector('#root');",
 "function Fixture(){ const [paused,pause]=React.useState(false);const [palette,setPalette]=React.useState('original'); return <>",
 embedded?'<button id="outer-pause" onClick={()=>pause(x=>!x)}>Rush pause</button>':'',
 colorCheck?'<button id="palette-test" onClick={()=>setPalette(x=>x==="original"?"pocket":"original")}>Switch palette</button>':'',
 " <HollowPilot seed={Number(params.get('seed')||1)} palette={palette}",
 embedded?' embedded paused={paused} goalScore={12} onEnd={win=>{root.dataset.result=String(win);root.dataset.ends=String(Number(root.dataset.ends||0)+1);}}':'',
 device?' renderDevice={slots=><PocketDeviceFrame {...slots}/>}':'',
 " onScore={score=>root.dataset.score=String(score)}",
 " onPlayable={()=>{root.dataset.playable='true';root.dataset.starts=String(Number(root.dataset.starts||0)+1);}}/>",
 " </>;} createRoot(root).render(<Fixture/>);",
].join('\n');
const built=await build({stdin:{contents:source,resolveDir:process.cwd(),loader:'tsx'},bundle:true,jsx:'automatic',
  outdir:temp,nodePaths:[resolve('node_modules')],entryNames:'fixture',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(base)}});
const jsx=built.outputFiles.find(x=>x.path.endsWith('.js')).contents,css=built.outputFiles.find(x=>x.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://local/').pathname;
  if(path===base+'arcade/hollow-pilot/core.wasm'){res.setHeader('Content-Type','application/wasm');return res.end(wasm);}
  if(path===base+'fixture.js'){res.setHeader('Content-Type','text/javascript');return res.end(jsx);}
  if(path===base+'fixture.css'){res.setHeader('Content-Type','text/css');return res.end(css);}
  if(path!==base){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#111;color:#fff;font-family:sans-serif}</style><link rel="stylesheet" href="'+base+'fixture.css"><div id="root"></div><script defer src="'+base+'fixture.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const logs=[];
try{
 const url='http://127.0.0.1:'+server.address().port+base;
 if(embedded){
  for(const {win,touch} of [{win:true,touch:false},{win:false,touch:false},{win:true,touch:true}]){
    const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch,isMobile:touch});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    const date=new Date('2026-01-01T00:00:00Z');await page.clock.install({time:date});
    await page.clock.pauseAt(new Date(date.getTime()+1_000));
    await page.goto(url+'?seed=1',{waitUntil:'domcontentloaded'});
    const root=page.locator('#root'),box=page.locator('.pocket-hollow');
    await page.locator('[data-hollow-ready="true"]').waitFor();
    assert.equal(await box.locator('.arduboy-case-reset, header, [data-hollow-retry]').count(),0,
      'embedded host is the only menu and pause owner');
    if(device){
      const buttons=box.locator('[data-hollow-action]');
      assert.deepEqual(await buttons.evaluateAll(list=>list.map(x=>[x.dataset.hollowAction,x.disabled])),[['A',true],['B',true]],
        'both physical faces stay visible in Rush, with no source-reset action during one-shot runs');
      assert.equal(await box.locator('[data-hollow-action]:visible').count(),2);
    }
    assert(await box.evaluate(n=>n.contains(document.activeElement)),'the game acquires keyboard focus without any click');
    await page.locator('#outer-pause').click({force:true});
    await page.clock.runFor(160);
    assert.equal(await root.getAttribute('data-starts'),null,'paused Ready does not advance source input');
    await page.locator('#outer-pause').click({force:true});
    assert(await box.evaluate(n=>n.contains(document.activeElement)),'resuming the outer pause restores game focus');
    const phase=()=>box.getAttribute('data-hollow-phase'),score=async()=>Number(await box.getAttribute('data-hollow-score'));
    const cycle=async()=>Number(await box.getAttribute('data-hollow-cycle'));
    for(let i=0;i<180&&(await phase())==='0';i++)await page.clock.runFor(16);
    assert.equal(await phase(),'1');assert.equal(await root.getAttribute('data-starts'),'1');assert.equal(await cycle(),1);
    const rect=await page.getByRole('button',{name:'右',exact:true}).boundingBox();assert(rect);
    const session=touch?await page.context().newCDPSession(page):null;
    if(touch)await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
    else await page.keyboard.down('ArrowRight');
    if(win){
      for(let i=0;i<270&&(await score())<12;i++)await page.clock.runFor(16);
      assert.equal(await score(),12);
      assert.equal(await cycle(),1);
      assert.equal(await root.getAttribute('data-result'),null,'a score before the actual squeeze cannot clear');
      if(touch)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.keyboard.up('ArrowRight');
      if(colorCheck){
        const outer=page.locator('#outer-pause'),palette=page.locator('#palette-test');
        await outer.click({force:true});await page.clock.runFor(32);
        const lcd=page.locator('canvas');
        const sample=()=>lcd.evaluate(el=>Array.from(el.getContext('2d').getImageData(0,0,128,64).data));
        const original=await sample();
        await palette.click({force:true});await page.clock.runFor(32);
        const colored=await sample();
        assert.equal(await score(),12,'palette switch must not reset source progress');
        assert.equal(await cycle(),1);
        assert(colored.some((x,i)=>i%4===0&&x!==colored[i+1]),'pocket LCD contains true colors');
        await palette.click({force:true});await page.clock.runFor(32);
        assert.deepEqual(await sample(),original,'switching back restores the exact same raster at the same paused state');
        await palette.click({force:true});await outer.click({force:true});
        await page.clock.runFor(40);
        if(output)await page.screenshot({path:join(output,touch?'pocket-color-portrait.png':'pocket-color-landscape.png')});
      }
    }
    for(let i=0;i<650&&(await root.getAttribute('data-result'))===null;i++)await page.clock.runFor(16);
    if(!win)await page.keyboard.up('ArrowRight');
    assert.equal(await root.getAttribute('data-result'),String(win));assert.equal(await cycle(),2);
    assert.equal(await score(),win?12:43);
    assert.equal(await phase(),win?'clear':'2');
    await page.clock.runFor(1500);
    assert.equal(await root.getAttribute('data-starts'),'1');
    assert.equal(await root.getAttribute('data-ends'),'1');
    assert.deepEqual(errors,[]);
    if(output)await page.screenshot({path:join(output,'rush-'+(win?'clear':'crushed')+(touch?'-touch':'-keyboard')+'.png')});
    await page.close();
    const row={embedded:true,win,touch};logs.push(row);console.log('PASS embedded focus, sole outer menu, original squeeze and one-shot callbacks:',row);
  }
 }else for(const {width,height,touch} of [{width:1280,height:800,touch:false},{width:390,height:844,touch:true},{width:320,height:568,touch:true},{width:568,height:320,touch:true}]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const fails=[];page.on('pageerror',e=>fails.push(String(e)));
  await page.clock.install();await page.goto(url+'?seed=1',{waitUntil:'domcontentloaded'});
  const box=page.locator('.pocket-hollow'),root=page.locator('#root'),canvas=page.locator('canvas');
  await page.locator('[data-hollow-ready="true"]').waitFor();
  const screenshot=async name=>{if(output)await page.screenshot({path:join(output,name+'-'+width+'x'+height+'.png')});};
  const state=()=>box.getAttribute('data-hollow-phase');
  const bit=()=>canvas.evaluate(c=>c.getContext('2d').getImageData(0,0,128,64).data.join(','));
  const score=async()=>Number(await root.getAttribute('data-score')||'0');
  const tap=locator=>touch?locator.tap():locator.click();
  assert.equal(await state(),'0');
  assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[128,64]);
  if(device){
    const dpad=page.locator('.arduboy-dpad');
    assert.equal(await dpad.locator('button').count(),4,'physical slots stay in authored order');
    assert.equal(await dpad.locator('button:visible').count(),2,'only allowed left and right are real targets');
    assert.deepEqual(await dpad.locator('button:visible').evaluateAll(nodes=>nodes.map(x=>x.getAttribute('aria-label'))),['左','右']);
  }
  await screenshot('ready');
  if(device){
    const ab=box.locator('[data-hollow-action]');
    assert.deepEqual(await ab.evaluateAll(list=>list.map(x=>x.dataset.hollowAction)),['A','B']);
    assert.equal(await box.locator('[data-hollow-action]:visible').count(),2);
  }
  const bounds=await canvas.boundingBox();
  assert(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+.5&&bounds.y+bounds.height<=height+.5);
  const all=await box.boundingBox();
  assert(all&&all.y>=0&&all.y+all.height<=height+.5,'entire cabinet including controls fits');
  if(device){
    const lcd=await page.locator('.arduboy-display').boundingBox();
    assert(lcd&&bounds.y-lcd.y<=6&&lcd.height-bounds.height<=12,'one native LCD, no iframe-sized filler band');
    const cabinet=await page.locator('.arduboy-console').boundingBox();assert(cabinet);
    if(width>height)assert(Math.abs((lcd.x+lcd.width/2)-(cabinet.x+cabinet.width/2))<=1,
      'left and right hardware gutters keep the LCD centered');
    assert(cabinet.x>=0&&cabinet.x+cabinet.width<=width+.5&&cabinet.y+cabinet.height<=height+.5,
      'portrait/landscape housing fits inside the phone viewport');
  }
  await page.clock.runFor(2100);
  assert.equal(await state(),'1');assert.equal(await root.getAttribute('data-playable'),'true');
  if(device){
    // A and B are wired the same way as the original: neither triggers an
    // action while alive, but both are live physical buttons.
    for(const name of ['A','B']){
      const button=box.locator('[data-hollow-action='+name+']'),r=await button.boundingBox();
      assert(r&&r.width>=44&&r.height>=44&&r.x>=0&&r.x+r.width<=width+.5&&r.y>=0&&r.y+r.height<=height+.5);
      assert.equal(await button.textContent(),name);
      await tap(button);await page.clock.runFor(35);assert.equal(await state(),'1');assert.equal(await score(),0);
    }
  }
  const before=await bit();
  const stop=page.getByRole('button',{name:'休止',exact:true});
  await tap(stop);await page.clock.runFor(20);const paused=await bit();
  assert.notEqual(before,paused);
  await page.clock.runFor(800);assert.equal(await bit(),paused);
  await tap(page.getByRole('button',{name:'再開',exact:true}));
  let touchSession;
  const motion=async(down)=>{
    if(!touch){await box.focus();return down?page.keyboard.down('ArrowRight'):page.keyboard.up('ArrowRight');}
    touchSession??=await page.context().newCDPSession(page);
    const rect=await page.getByRole('button',{name:'右',exact:true}).boundingBox();
    assert(rect&&rect.height>=44&&rect.width>=44&&rect.y>=0&&rect.y+rect.height<=height+.5);
    await touchSession.send('Input.dispatchTouchEvent',down?{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]}:{type:'touchEnd',touchPoints:[]});
  };
  const btn=page.getByRole('button',{name:'右',exact:true}), initialRight=await btn.boundingBox();
  await motion(true);
  await page.clock.runFor(3500);assert((await score())>0,'holding right advances actual upstream score');
  await screenshot('play');
  for(let i=0;i<5&&(await state())==='1';i++)await page.clock.runFor(5000);
  const atDeath=await btn.boundingBox();
  assert.deepEqual(atDeath,initialRight,'death must not shift a held direction onto Retry');
  await motion(false);
  await page.clock.runFor(20);
  assert.equal(await state(),'2','actual source collision must reach over; fixture never injects state');
  await screenshot('over');
  if(device){
    const chosen=width<500?'A':'B';
    assert.equal(await box.locator('[data-hollow-action]:visible').count(),2,'physical faces still visible at death');
    await tap(box.locator('[data-hollow-action='+chosen+']'));
  }else if(touch)await tap(page.getByRole('button',{name:'もう一度',exact:true}));
  else{await box.focus();await page.keyboard.press('x');}
  await page.clock.runFor(35);assert.equal(await state(),'0');assert.equal(await score(),0);
  await page.clock.runFor(2100);assert.equal(await state(),'1');
  assert.deepEqual(fails,[]);
  await page.close();logs.push({width,height,touch});console.log('PASS real React/WASM pilot ready > play, timed pause, hold, crush, retry:',logs.at(-1));
 }
 if(output)await writeFile(join(output,'verification.json'),JSON.stringify(logs,null,2)+'\n');
}finally{await browser.close();await new Promise(r=>server.close(r));await rm(temp,{recursive:true,force:true});}
