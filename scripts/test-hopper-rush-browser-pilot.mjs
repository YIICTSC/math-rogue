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
 import Rush from './src/mini-games/after-school-rush/AfterSchoolRush';
 createRoot(document.getElementById('root')).render(<Rush onBack={()=>{document.body.dataset.back='yes';}}/>);`,{flag:'wx'});
 wroteFixture=true;
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(output,'vite-cache'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'hopper-fixture',enforce:'pre',transform(code,id){
   if(!id.endsWith('/after-school-rush/AfterSchoolRush.tsx'))return;
   return code.replace("import { rushCategory } from './rushRotation';","import { rushCategory,rushSpecial } from './rushRotation';")
    .replace('  const game = active ?', `  (window as any).__seekSpire=()=>{ const boot=stageRef.current; if((boot.tag!=='ready'&&boot.tag!=='play')||boot.run.mode.kind!=='rush')throw Error('Start normal Mix Rush before seeking.'); const picks=[1,3,5] as const; const seed=Array.from({length:500},(_,i)=>Math.imul(i,2654435761)>>>0).find(x=>picks.some(slot=>rushSpecial(x,0,slot).key===SPIRE_KEY)); if(seed===undefined)throw Error('No real scheduled Hopper trial'); const t=performance.now();let session=start({kind:'rush'},t,seed);for(let round=1;round<8;round++){ if(session.tag!=='ready')throw Error('Expected a real ready round');if(session.round.entry.key===SPIRE_KEY){show(session);return;}session=step({...session,tag:'feedback',outcome:'clear',since:t-2000},t); }throw Error('Real scheduled Hopper trial was not reached'); };\n  const game = active ?`);
  },configureServer(server){server.middlewares.use('/hopper-pilot',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/hopper-pilot','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script></html>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/hopper-pilot';
 for (const [width,height] of [[844,390],[568,320],[390,844]]) {
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(12000);
 const card='[data-asr-library-entry="roof/hopper-spire-pilot"]';
 async function roof(){
  await p.getByRole('button',{name:'お題図鑑'}).tap();
  await p.getByRole('button',{name:/09/}).tap();
 }
 await p.goto(url);
 await roof();
 assert.equal(await p.locator(card).count(),0,'undiscovered Hopper has no identifiable card');
  assert(await p.locator('[data-asr-locked="true"]:disabled .asr-locked-thumb').count()>0);
 await p.getByRole('button',{name:/タイトルへ/}).tap();
 await p.getByRole('button',{name:/ミックスラッシュ/}).tap();
 await p.evaluate(()=>window.__seekSpire()); // Seek past earlier unrelated rounds only; external trial remains unmocked.
 await p.locator('[data-spire-phase="1"]').waitFor();
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('learning-rogue:hopper-spire:v1')||'null')?.encountered);
 const cabinet=p.locator('[data-spire-embedded] [data-pocket-native] .arduboy-console');await cabinet.waitFor();
 assert.equal(await cabinet.getByRole('button').count(),6);
 for(const b of await cabinet.getByRole('button').all()) assert(await b.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),width+'x'+height+' '+await b.getAttribute('aria-label'));
 const nativeBox=await cabinet.locator('canvas').boundingBox();
 if(width>height)assert(Math.abs(nativeBox.x+nativeBox.width/2-width/2)<=1);
 else assert((await cabinet.boundingBox()).width>=width-36);
 await p.getByRole('button',{name:'B 休止'}).tap();
 await p.getByRole('dialog',{name:'一時停止'}).waitFor();
 await p.locator('[data-spire-phase="4"]').waitFor();
 const image=()=>cabinet.locator('canvas').evaluate(c=>c.toDataURL());
 const still=await image();await p.waitForTimeout(180);assert.equal(await image(),still);
 await p.locator('[data-asr-resume]').tap();
 await p.locator('[data-spire-phase="1"]').waitFor();
 await p.screenshot({path:join(output,'spire-rush-'+width+'x'+height+'.png')});
 await p.reload();
 await roof();assert.equal(await p.locator(card).isDisabled(),false);
 await p.locator(card).tap();
 await p.locator('[data-spire-phase="1"]').waitFor();
 await p.getByRole('button',{name:'A 休止'}).tap();
 await p.locator('[data-spire-phase="4"]').waitFor();
 await p.getByRole('button',{name:'B 続ける'}).tap();
 await p.locator('[data-spire-phase="1"]').waitFor();
 await p.screenshot({path:join(output,'spire-encyclopedia-'+width+'x'+height+'.png')});
 await p.getByRole('button',{name:'戻る',exact:true}).tap();
 await p.locator(card).waitFor();
 assert.equal(await p.locator(card).isDisabled(),false);
 assert.deepEqual(errs,[]);
 await p.close();
 }
 console.log('PASS genuine Rush trial triggers persistent encyclopedia unlock, full same-core play and pause/resume, across reload.');
} finally{
 await browser?.close();await vite?.close();
 if(wroteFixture)await rm(fixture,{force:true});
 if(wroteCore)await rm(join(dir,'core.wasm'),{force:true});
}

