import assert from 'node:assert/strict';
import {writeFile,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT??'tmp/hopper-pilot-proof';

await mkdir(output,{recursive:true});
let wroteFixture=false,vite,browser;
const fixture='.hopper-pilot-proof-'+process.pid+'.tsx';
try {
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
    .replace('  const game = active ?', `  (window as any).__seekLicensed=(key:string)=>{ const boot=stageRef.current; if((boot.tag!=='ready'&&boot.tag!=='play')||boot.run.mode.kind!=='rush')throw Error('Start normal Mix Rush before seeking.'); const picks=[1,3,5] as const; const seed=Array.from({length:500},(_,i)=>Math.imul(i,2654435761)>>>0).find(x=>picks.some(slot=>rushSpecial(x,0,slot).key===key)); if(seed===undefined)throw Error('No real scheduled Pocket trial'); const t=performance.now();let session=start({kind:'rush'},t,seed);for(let round=1;round<8;round++){ if(session.tag!=='ready')throw Error('Expected a real ready round');if(session.round.entry.key===key){show(session);return;}session=step({...session,tag:'feedback',outcome:'clear',since:t-2000},t); }throw Error('Real scheduled Pocket trial was not reached'); };\n  const game = active ?`);
  },configureServer(server){server.middlewares.use('/hopper-pilot',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/hopper-pilot','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script></html>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/hopper-pilot';
 const save='learning-rogue:licensed-pocket-wave:v1';
 const modes=[
  {id:'lab/pocket-waterline', chapter:/06/, shell:'.waterline-pilot',type:'water'},
  {id:'yard/pocket-pawn-path',chapter:/04/, shell:'.pp-pilot',type:'pawn'},
 ];
 for(const [width,height,touch] of [[1280,800,false],[390,844,true],[568,320,true]])for(const mode of modes){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const act=async locator=>touch?locator.tap():locator.click();
  const card=p.locator('[data-asr-library-entry="'+mode.id+'"]');
  const library=async()=>{await act(p.getByRole('button',{name:'お題図鑑'}));await act(p.getByRole('button',{name:mode.chapter}));};
  const saved=()=>p.evaluate(([key,id])=>JSON.parse(localStorage.getItem(key)||'{}').entries?.[id]??null,[save,mode.id]);
  await p.goto(url);await library();assert.equal(await card.count(),0,'undiscovered title must remain anonymous');
  assert(await p.locator('[data-asr-locked="true"]:disabled .asr-locked-thumb').count()>0);
  await act(p.getByRole('button',{name:/タイトルへ/}));await act(p.getByRole('button',{name:/ミックスラッシュ/}));
  await p.evaluate(k=>window.__seekLicensed(k),mode.id);
  const host=p.locator(mode.shell);await host.waitFor();
  const lcd=host.locator('.arduboy-display');await lcd.waitFor();
  const panel=await lcd.boundingBox();assert(panel);
  if(width>height)assert(Math.abs(panel.x+panel.width/2-width/2)<=1.5);
  const pressed=async n=>{
   const selector=mode.type==='water'?'[data-water-button="'+n+'"]':'[data-pp-key="'+n+'"]';
   if(touch){
    const target=host.locator(selector);
    const hit=await target.evaluate(e=>{const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));});
    assert(hit,selector+' real touch center');await target.tap();
   }else{
    const map=mode.type==='water'?{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z'}:{1:'ArrowUp',2:'ArrowLeft',4:'ArrowDown',8:'ArrowRight',16:'z'};
    await p.keyboard.press(map[n]);
   }
   await p.waitForTimeout(mode.type==='water'?34:150);
  };
  if(mode.type==='water'){
   await p.locator('[data-waterline-trial="true"][data-waterline-phase="4"]').waitFor();
   assert.equal(await host.getAttribute('data-waterline-moves'),'0');
   const moveTo=async(attr,dest,neg,pos)=>{
    for(let i=0;i<6;i++){
     const at=Number(await host.getAttribute('data-waterline-'+attr));
     if(at===dest)return;
     await pressed(at<dest?pos:neg);
    }
    assert.fail('water cursor did not reach its source pipe');
   };
   for(const op of [594,545,578,548]){
    await moveTo('x',(op&15)-1,1,2);await moveTo('y',((op>>4)&15)-1,4,8);
    for(let i=0;i<(op>>8);i++)await pressed(16);
   }
   await p.locator('[data-waterline-trial="true"][data-waterline-phase="6"]').waitFor();
   assert.equal(await host.getAttribute('data-waterline-connected'),'25');
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:pocket-waterline:campaign:v2')),null);
  }else{
   await p.locator('[data-pp="title"]').waitFor();assert.equal(await saved(),null,'the Pawn title alone does not qualify');
   await pressed(16);await p.locator('[data-pp="active"]').waitFor();
   for(const n of [8,8,4,8,8,1])await pressed(n);
   await p.waitForFunction(()=>document.querySelector('[data-pp-score]')?.textContent==='15');assert.equal(await host.locator('[data-pp-score]').innerText(),'15');
  }
  await p.locator('.asr-verdict[data-outcome="clear"]').waitFor();
  assert.deepEqual(await saved(),{best:0});
  await lcd.screenshot({path:join(output,mode.type+'-rush-kana-'+width+'x'+height+'.png')});
  await p.reload();await library();assert.equal(await card.isDisabled(),false);await act(card);
  assert.equal(await p.locator('[data-licensed-embedded]').count(),0);
  if(mode.type==='water'){
   await p.locator('[data-waterline-phase="0"]').waitFor();
   for(let i=0;i<4;i++)await pressed(16);
   await p.locator('[data-waterline-phase="4"]').waitFor();
  }else{
   await p.locator('[data-pp="title"]').waitFor();await pressed(16);
   await p.locator('[data-pp="active"]').waitFor();
  }
  await lcd.screenshot({path:join(output,mode.type+'-full-kana-'+width+'x'+height+'.png')});
  await act(p.getByRole('button',{name:/^(戻る|もどる)$/}));
  await card.waitFor();assert.equal(await card.isDisabled(),false);
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS six actual Rush trials and full native encyclopedia playthrough starts, with no Waterline practice-save pollution.');
} finally {
 await browser?.close();await vite?.close();
 if(wroteFixture)await rm(fixture,{force:true});
}
