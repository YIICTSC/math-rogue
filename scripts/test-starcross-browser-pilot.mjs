import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const bytes=await readFile(process.argv[2]??'public/arcade/starcross-pilot/core.wasm');
const license=await readFile('public/arcade/starcross-pilot/COPYING.txt');
const shell=resolve('src/mini-games/arduboy/PocketDeviceFrame.tsx'),art=resolve('src/mini-games/after-school-rush/pocket/starcross/starcrossVisual.ts');
const program=resolve('src/mini-games/after-school-rush/pocket/starcross/StarCrossPilot.tsx');
const root='/math-rogue/',out=process.env.STARCROSS_PROOF,keySave='learning-rogue:starcross:v1';
if(out)await mkdir(out,{recursive:true});
const source=[
 "import React from 'react';import {createRoot} from 'react-dom/client';",
 "import {PocketDeviceFrame} from "+JSON.stringify(shell)+";",
 "import {StarCrossPilot} from "+JSON.stringify(program)+";",
 "import {starKanaComplete} from "+JSON.stringify(art)+";if(!starKanaComplete())throw Error('Incomplete native Starcross kana');",
 "const opts=new URLSearchParams(location.search),trial=opts.has('trial');window.result={play:0,won:[],score:[]};",
 "function Pilot(){const [mode,lang]=React.useState(opts.has('en')?'ENGLISH':'HIRAGANA'),[ink,palette]=React.useState('original');return <>",
 "<button id='tint' onClick={()=>palette(v=>v==='original'?'pocket':'original')}>Tint</button><button id='locale' onClick={()=>lang(v=>v==='ENGLISH'?'HIRAGANA':'ENGLISH')}>Language</button>",
 "<StarCrossPilot languageMode={mode} palette={ink} embedded={trial} onPlayable={()=>window.result.play++} onScore={v=>window.result.score.push(v)} onTrialEnd={trial?(won=>window.result.won.push(won)):undefined} renderDevice={slots=><PocketDeviceFrame {...slots}/>}/></>};",
 "createRoot(document.querySelector('#root')).render(<Pilot/>);",
].join('\n');
const bundle=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/starcross-fixture-bundle',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 if(p===root+'arcade/starcross-pilot/core.wasm'){res.setHeader('Content-Type','application/wasm');return res.end(bytes);}
 if(p===root+'arcade/starcross-pilot/COPYING.txt'){res.setHeader('Content-Type','text/plain');return res.end(license);}
 if(p===root+'game.js'){res.setHeader('Content-Type','text/javascript');return res.end(js);}
 if(p===root+'game.css'){res.setHeader('Content-Type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#111;font-family:sans-serif}#tint,#locale{width:16px;height:16px;position:absolute;top:0;left:0;z-index:99;opacity:.01}#locale{left:22px}</style><link rel="stylesheet" href="'+root+'game.css"><div id="root"></div><script defer src="'+root+'game.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const uri='http://127.0.0.1:'+server.address().port+root,keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const answer=['..#..','.###.','####.','..###','.#.#.'];
try{
 for(const scenario of [
  {width:1280,height:800,touch:false,trial:false,verifyResume:true},
  {width:390,height:844,touch:true,trial:false,verifyResume:true},
  {width:568,height:320,touch:true,trial:true,verifyResume:false},
  {width:320,height:568,touch:true,trial:false,verifyResume:false},
  {width:390,height:844,touch:true,trial:false,verifyResume:false,large:true},
 ]){
  const {width,height,touch,trial,verifyResume,large=false}=scenario;
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(({large,keySave})=>{
   let time=1000,id=0;const callbacks=new Map();
   window.requestAnimationFrame=f=>{callbacks.set(++id,f);return id};window.cancelAnimationFrame=i=>callbacks.delete(i);
   window.starReady=()=>callbacks.size>0;
   window.starTick=n=>{for(let i=0;i<n;i++){time+=1000/60+.00001;const run=[...callbacks.values()];callbacks.clear();for(const f of run)f(time);}};
   if(large)localStorage.setItem(keySave,JSON.stringify({unlocked:12,boards:{}}));
  },{large,keySave});
  await page.goto(uri+(trial?'?trial=1':touch?'':'?en=1'));
  const ui=page.locator('.starcross-pilot'),canvas=page.locator('canvas'),caseFrame=page.locator('.arduboy-console');
  const ready=()=>page.waitForFunction(()=>window.starReady?.(),null,{polling:10});
  const step=n=>page.evaluate(n=>window.starTick(n),n);
  const read=k=>ui.getAttribute('data-starcross-'+k).then(Number);
  const check=(k,value)=>page.waitForFunction(([k,want])=>Number(document.querySelector('.starcross-pilot')?.getAttribute('data-starcross-'+k))===want,[k,value],{polling:10,timeout:4200});
  const readSave=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)??'null'),keySave);
  const snap=()=>canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  const shot=async (tag)=>{if(out){const clip=await ui.boundingBox();if(clip)await page.screenshot({path:join(out,tag+'-'+width+'x'+height+'.png'),clip});}};
  await ready();await step(1);await check('phase',trial?2:0);await ui.focus();
  const fitted=await ui.boundingBox(),g=await caseFrame.boundingBox(),s=await canvas.boundingBox();
  assert(fitted&&g&&s&&fitted.y>=0&&fitted.y+fitted.height<=height+.5&&g.x>=0&&g.x+g.width<=width+.5);
  assert(Math.abs(s.width/s.height-2)<.01);
  if(width>height)assert(Math.abs(s.x+s.width/2-g.x-g.width/2)<=1);
  const cdp=touch?await page.context().newCDPSession(page):null;
  const box=async k=>{
    const b=await ui.locator('[data-starcross-button="'+k+'"]').boundingBox();
    assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5);
    return b;
  };
  for(const k of [1,2,4,8,16,32])await box(k);
  const points=async bits=>{const all=[];for(const id of bits){const v=await box(id);all.push({id,x:v.x+v.width/2,y:v.y+v.height/2});}return all;};
  const press=async m=>{
    const ids=[16,32,1,2,4,8].filter(k=>m&k);
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await points(ids)});
    else for(const k of ids)await page.keyboard.down(keys[k]);
  };
  const lift=async m=>{
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else for(const k of [1,2,4,8,16,32].filter(k=>m&k))await page.keyboard.up(keys[k]);
  };
  const tap=async (m,ticks=1)=>{await press(m);await step(ticks);await lift(m);await step(1);};
  const go=async (x,y)=>{
    for(let i=0;i<16;i++){const before=await read('x');if(x===before)break;const d=x<before?-1:1;await tap(d<0?1:2);await check('x',before+d);}
    for(let i=0;i<16;i++){const before=await read('y');if(y===before)break;const d=y<before?-1:1;await tap(d<0?4:8);await check('y',before+d);}
    assert.deepEqual([await read('x'),await read('y')],[x,y]);
  };
  if(!trial){
   const href=await page.getByRole('link',{name:'BSD-3-Clause',exact:true}).getAttribute('href');
   assert.equal(href,new URL('arcade/starcross-pilot/COPYING.txt',uri).href);
   assert.match(await page.request.get(href).then(r=>r.text()),/Copyright \(c\) 2019, Press Play On Tape/);
   assert.match(await ui.locator('footer a').nth(1).getAttribute('href'),/4dfa904678b4cd625d37e93fbd068e89763a4872\/PiCross\/src\/entities\/Puzzle\.cpp$/);
   await tap(16);await check('phase',1);
   if(large)for(let i=1;i<12;i++){await tap(2);await check('stage',i+1);}
   await tap(16);await check('phase',2);
  }
  await shot(large?'large-view-top':'new-board');
  if(large){
    await check('n',12);
    const cueSpacing=await canvas.evaluate(c=>{
      const ctx=c.getContext('2d'),seen=[];
      // The stage-12 clues reach two runs; the first glyph row is therefore y=16 at 128x64.
      const light=(y)=>Array.from(ctx.getImageData(1,y,15,1).data).some((v,i)=>i%4===0&&v>155);
      for(let y=21;y<59;y+=6)seen.push(light(y));
      return {first:light(16)||light(17),blank:seen.every(v=>!v)};
    });
    assert.deepEqual(cueSpacing,{first:true,blank:true},'Native LCD keeps a dark scanline between neighboring clue labels.');
    const old=await read('scroll-row');
    await go(11,11);assert((await read('scroll-row'))>old);
    await shot('large-view-scrolled');
    assert.deepEqual(errors,[]);await page.close();continue;
  }
  if(verifyResume){
    await press(16);await step(1);await check('lit',1);
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await points([16,2])});
    else await page.keyboard.down('ArrowRight');
    await step(1);await check('x',1);await check('lit',2);
    await lift(16|2);await step(1);
    await tap(32);await check('lit',1);
    await go(0,0);await tap(16);await check('lit',0);
    await go(3,2);await tap(16);await check('lit',1);
    const saved=await readSave();
    assert.deepEqual([saved.boards['1'].x,saved.boards['1'].y,saved.boards['1'].cells[13]],[3,2,1]);
    const normal=await snap(),originalLang=await ui.getAttribute('lang');
    await page.mouse.click(27,7);await page.locator('.starcross-pilot:not([lang="'+originalLang+'"])').waitFor();await step(1);assert.notDeepEqual(await snap(),normal);
    await page.mouse.click(27,7);await page.locator('.starcross-pilot[lang="'+originalLang+'"]').waitFor();await step(1);assert.deepEqual(await snap(),normal);
    await page.mouse.click(8,7);await step(1);assert((await snap()).some((c,i,a)=>i%4===0&&c!==a[i+1]));
    await ui.focus();await press(16|32);await step(63);await check('phase',2);
    await step(1);await check('phase',3);await lift(16|32);await step(1);
    await tap(32);await check('phase',2);await check('lit',1);
    await page.reload({waitUntil:'domcontentloaded'});await ready();await step(1);await check('phase',0);await ui.focus();
    await tap(16);await check('phase',1);await tap(16);await check('phase',2);
    await check('x',3);await check('y',2);await check('lit',1);
    await shot('resumed-old-board');
  }
  const initial=Number(await read('lit'));
  for(let y=0;y<5;y++)for(let x=0;x<5;x++)if(answer[y][x]==='#'&&!(initial===1&&x===3&&y===2)){
    await go(x,y);const marked=await read('lit');
    await tap(16);await check('lit',marked+1);
  }
  await check('phase',4);await check('matched',10);await shot(trial?'rush-clear':'full-clear');
  if(trial){
    await tap(32);await tap(16);await step(45);await check('phase',4);
    assert.deepEqual(await page.evaluate(()=>window.result),{play:1,won:[true],score:[13]});assert.equal(await readSave(),null);
  }else{
    await tap(16);await check('stage',2);await check('unlocked',2);
    assert.equal((await readSave()).unlocked,2);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS actual native PiCross patterns and shared cabinet',JSON.stringify({width,height,touch,trial,verifyResume}));
  await page.close();
 }
 console.log('PASS 12x12 separated clue strips remain visible; cursor pans the larger board, actual host route /math-rogue/');
}finally{await browser.close();await new Promise(r=>server.close(r));}
