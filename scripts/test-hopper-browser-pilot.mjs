import assert from 'node:assert/strict';
import {writeFile,rm,mkdir,copyFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT??'tmp/hopper-pilot-proof';
const wasm=process.argv[2];
if(!wasm)throw Error('pass the locally built WASM path');
await mkdir(output,{recursive:true});
const dir='public/arcade/hopper-pilot';
await mkdir(dir,{recursive:true});
let wroteCore=false,wroteFixture=false,vite,browser;
const fixture='.hopper-pilot-proof-'+process.pid+'.tsx';
try {
 try {await copyFile(wasm,join(dir,'core.wasm'),1);wroteCore=true;}
 catch(err){if(err?.code!=='EEXIST')throw err;assert.deepEqual(await readFile(wasm),await readFile(join(dir,'core.wasm')),'Checked-in WASM must equal the rebuilt core');}
 await writeFile(fixture,`import React from 'react';
 import {createRoot} from 'react-dom/client';
 import {SpirePilot} from './src/mini-games/after-school-rush/pocket/spire/SpirePilot';
 createRoot(document.getElementById('root')).render(<SpirePilot onBack={()=>{document.body.dataset.back='yes';}}/>);`,{flag:'wx'});
 wroteFixture=true;
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(output,'vite-cache'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'hopper-fixture',configureServer(server){server.middlewares.use('/hopper-pilot',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/hopper-pilot','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script></html>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/hopper-pilot';
 for(const [width,height] of [[1280,800],[390,844],[568,320],[844,390]]){
  const touch=width<1000,p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:{width,height}});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(12000);
  const report=await p.goto(url);assert(report?.ok());
  const spire=p.locator('[data-spire-ready=true]');await spire.waitFor();
  await p.locator('[data-spire-phase="1"]').waitFor();
  const glass=spire.locator('[data-pocket-native] .arduboy-console');await glass.waitFor();
  const panel=await glass.locator('canvas').boundingBox();assert(panel&&Math.abs(panel.width/panel.height-2)<.015,JSON.stringify(panel));
  assert(await glass.evaluate(e=>getComputedStyle(e,'::after').content.includes('GAKURO POCKET')));
  assert.equal(await glass.getByRole('button').count(),7);
  for(const b of await glass.getByRole("button").all()) assert(await b.evaluate(e=>{const r=e.getBoundingClientRect(); return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),width+"x"+height+" "+await b.getAttribute("aria-label"));
  if(width>height){const left=await glass.getByRole('button',{name:'左',exact:true}).boundingBox();const right=await glass.getByRole('button',{name:'B 休止'}).boundingBox();assert(left.x+left.width<=panel.x&&panel.x+panel.width<=right.x);assert(Math.abs(panel.x+panel.width/2-width/2)<=1,'LCD is physically centered in landscape');}else{const housing=await glass.boundingBox();assert(housing.width>=width-22,'portrait housing fills the safe viewport width');}
  const probe=()=>p.locator('canvas').evaluate(c=>c.toDataURL());
  const start=await probe();assert(start.length>410);
  const a=p.getByRole('button',{name:'A 休止'});await (touch?a.tap():a.click());
  await p.locator('[data-spire-phase="4"]').waitFor();const frozen=await probe();
  await p.waitForTimeout(120);assert.equal(await probe(),frozen);
  const resume=p.getByRole('button',{name:'B 続ける'});await (touch?resume.tap():resume.click());
  await p.locator('[data-spire-phase="1"]').waitFor();
  if(touch){
   const r=p.getByRole('button',{name:'右',exact:true});const b=await r.boundingBox();
   assert(b&&b.width>=44&&b.height>=44);
   const cdp=await p.context().newCDPSession(p);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});await p.waitForTimeout(150);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await p.keyboard.down('ArrowRight');await p.waitForTimeout(150);await p.keyboard.up('ArrowRight');
  }
  assert.notEqual(await probe(),frozen);
  for(const b of await spire.getByRole('button').all()){const r=await b.boundingBox();assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=width+.5&&r.y+r.height<=height+.5,JSON.stringify(r));}
  await p.screenshot({path:join(output,'spire-'+width+'x'+height+'.png')});
  if(width===390){
   await p.setViewportSize({width:844,height:390});
   const flipped=await glass.locator('canvas').boundingBox();assert(Math.abs(flipped.x+flipped.width/2-422)<=1);
   await p.waitForTimeout(550);
   await p.getByRole('button',{name:'B 休止'}).tap();
   await p.locator('[data-spire-phase="4"]').waitFor();
   await p.getByRole('button',{name:'A 続ける'}).tap();
   await p.locator('[data-spire-phase="1"]').waitFor();
  }
  assert.deepEqual(errs,[]);
  await p.close();
 }
 console.log('PASS WASM + real browser canvas four viewports: Ready, native sustained keyboard/touch, pause/frozen frame/resume, all controls in viewport.');
} finally{
 await browser?.close();await vite?.close();
 if(wroteFixture)await rm(fixture,{force:true});
 if(wroteCore)await rm(join(dir,'core.wasm'),{force:true});
}

