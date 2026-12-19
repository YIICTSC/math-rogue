import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const bytes=await readFile(process.argv[2]??'public/arcade/waterline-pilot/core.wasm');
const cabinet=resolve('src/mini-games/arduboy/PocketDeviceFrame.tsx');
const dock=resolve('src/mini-games/after-school-rush/pocket/waterline/WaterlinePilot.tsx');
const root='/math-rogue/', out=process.env.WATERLINE_PROOF;
if(out)await mkdir(out,{recursive:true});
const source=[
  "import React from 'react';",
  "import {createRoot} from 'react-dom/client';",
  "import {PocketDeviceFrame} from "+JSON.stringify(cabinet)+";",
  "import {WaterlinePilot} from "+JSON.stringify(dock)+";",
  "function Pilot(){const [value,set]=React.useState('original');return <>",
  " <button id='palette-test' onClick={()=>set(v=>v==='original'?'pocket':'original')}>Switch color</button>",
  " <WaterlinePilot seed={31} palette={value} renderDevice={slots=><PocketDeviceFrame {...slots}/>}/>",
  " </>};createRoot(document.querySelector('#root')).render(<Pilot/>);",
].join('\n');
const bundle=await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},bundle:true,
  jsx:'automatic',outdir:'/tmp/waterline-test-browser-build',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).contents, css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://local').pathname;
  if(path===root+'arcade/waterline-pilot/core.wasm'){res.setHeader('Content-Type','application/wasm');return res.end(bytes);}
  if(path===root+'pilot.js'){res.setHeader('Content-Type','text/javascript');return res.end(js);}
  if(path===root+'pilot.css'){res.setHeader('Content-Type','text/css');return res.end(css);}
  if(path!==root){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#111;font-family:sans-serif}#palette-test{position:absolute;top:0;left:0;z-index:99;opacity:0.01;font-size:1px;width:12px;height:12px}</style><link rel="stylesheet" href="'+root+'pilot.css"><div id="root"></div><script defer src="'+root+'pilot.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const executablePath=process.env.CHROMIUM_PATH||undefined;
const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const boards=[[13,5,1,7,9,5,7,13,1,6,13,2,9,7,13,0,7,9,6,8,7,13,0,5,0,5,4,7,13,4,3,12,1,1,7,9,5,4,3,14,8,7,12,7,13,4,7,12,7],[11,9,3,9,3,11,11,8,6,10,10,12,2,10,14,11,8,0,3,14,10,11,8,6,10,14,9,2,8,2,11,10,9,2,14,14,10,8,0,2,8,3,13,6,14,14,14,14,14],[13,5,5,5,5,5,3,9,5,5,5,5,3,10,10,9,5,5,3,10,10,10,10,9,7,10,10,10,10,10,12,5,6,10,10,10,12,5,5,5,6,10,12,5,5,5,5,5,6]];
try{
 const url='http://127.0.0.1:'+server.address().port+root;
 for(const [width,height,touch,full] of [[1280,800,false,true],[390,844,true,true],[568,320,true,false],[320,568,true,false]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const ui=page.locator('.waterline-pilot'),canvas=page.locator('canvas'),housing=page.locator('.arduboy-console'),lcd=page.locator('.arduboy-display');
  await page.locator('[data-waterline-phase="0"]').waitFor();
  await page.waitForFunction(()=>document.querySelector('.waterline-pilot')?.contains(document.activeElement));
  const take=async name=>{if(out)await ui.screenshot({path:join(out,name+'-'+width+'x'+height+'.png')});};
  const b=await ui.boundingBox(),g=await housing.boundingBox(),l=await lcd.boundingBox(),screen=await canvas.boundingBox();
  assert(b&&b.y>=0&&b.y+b.height<=height+.5,JSON.stringify({width,height,b}));
  assert(g&&g.x>=0&&g.y>=0&&g.x+g.width<=width+.5&&g.y+g.height<=height+.5);
  assert(l&&screen&&l.height-screen.height<=12,'one physical 2:1 screen with no emulator filler');
  if(width>height)assert(Math.abs((l.x+l.width/2)-(g.x+g.width/2))<=1,'centered landscape LCD');
  for(const m of [1,2,4,8,16,32]){
    const rect=await page.locator('[data-water-button="'+m+'"]').boundingBox();
    assert(rect&&rect.width>=44&&rect.height>=44&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+.5&&rect.y+rect.height<=height+.5);
  }
  const {instance:{exports:c}}=await WebAssembly.instantiate(bytes,{}),r=c.waternet_read;
  c.waternet_reset(31);
  const synced=async()=>{
    assert.deepEqual(await ui.evaluate(el=>[
      +el.dataset.waterlinePhase,+el.dataset.waterlineStage,+el.dataset.waterlineX,+el.dataset.waterlineY,
      +el.dataset.waterlineMoves,+el.dataset.waterlineConnected,+el.dataset.waterlineUnlocked,
    ]),[r(0),r(3),r(4),r(5),r(6),r(7),r(8)]);
  };
  const move=async key=>{
    if(touch)await page.locator('[data-water-button="'+key+'"]').tap();
    else await page.keyboard.press(keys[key]);
    c.waternet_tick(key);c.waternet_tick(0);
    await synced();
  };
  for(const phase of [1,2,3,4]){await move(16);assert.equal(r(0),phase);}
  assert.equal(r(6),0);assert(r(7)<49);
  await take('rotate-original');
  if(!touch){
    await page.keyboard.down('z');assert.equal(+await ui.getAttribute('data-waterline-moves'),0);
    await page.keyboard.up('z');c.waternet_tick(16);c.waternet_tick(0);await synced();assert.equal(r(6),1);
  }else{
    await move(16);assert.equal(r(6),1);
  }
  const live=()=>canvas.evaluate(el=>Array.from(el.getContext('2d').getImageData(0,0,128,64).data));
  const before=await live();
  await move(32);assert.equal(r(0),5);
  await take('confirm-exit');
  await move(16);assert.equal(r(0),4);
  assert.deepEqual(await live(),before,'A resumes same cursor, moves, pipes and water');
  const color=page.locator('#palette-test');
  if(touch)await color.tap({force:true});else await color.click({force:true});
  const colored=await live();
  assert(colored.some((x,i)=>i%4===0&&x!==colored[i+1]),'live optional palette has colors');
  await synced();
  await take('rotate-pocket');
  if(touch)await color.tap({force:true});else await color.click({force:true});
  assert.deepEqual(await live(),before,'turning color off restores exact pixel values without resetting state');
  await ui.focus();
  if(full){
    for(let i=0;i<49&&r(0)===4;i++){
      if((r(32+i)&15)===boards[0][i])continue;
      while(r(4)!==i%7){const d=(i%7-r(4)+7)%7;await move(d<4?2:1);}
      while(r(5)!==Math.floor(i/7)){const d=(Math.floor(i/7)-r(5)+7)%7;await move(d<4?8:4);}
      while(r(0)===4&&(r(32+i)&15)!==boards[0][i])await move(16);
    }
    assert.deepEqual([r(0),r(7),r(9)],[6,49,1]);
    assert.equal(await page.evaluate(()=>localStorage.getItem('learning-rogue:pocket-waterline:rotate:v1')),'2');
    await take('finished');
    await move(16);assert.equal(r(3),2);assert.equal(r(6),0);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('[data-waterline-phase="0"][data-waterline-unlocked="2"]').waitFor();
    c.waternet_reset(31);c.waternet_restore(2);
    for(let i=0;i<3;i++)await move(16);
    await move(2);await move(16);assert.deepEqual([r(0),r(3),r(6)],[4,2,0]);
    await take('resume-level-2');
  }else{
    await move(32);await move(32);assert.equal(r(0),3);
    await move(16);assert.deepEqual([r(0),r(6),r(4),r(5)],[4,0,3,3]);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS Waterline actual native cabinet/input',JSON.stringify({width,height,touch,fullSolve:full}));
  await page.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
