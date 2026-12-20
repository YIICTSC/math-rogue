import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const out=process.env.LETTERPRESS_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'letterpress-paths-browser-'));
const base='/math-rogue/',bundle=join(scratch,'workshop.mjs'),assets='public/arcade/letterpress-paths/',store='learning-rogue:letterpress-paths:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {LetterpressPaths} from './src/mini-games/after-school-rush/pocket/letterpress-paths/LetterpressPaths';
 import {allPressKana} from './src/mini-games/after-school-rush/pocket/letterpress-paths/pressVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 window.gameStats={defined:allPressKana(),plays:0,results:[],scores:[]};
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,setPause]=useState(false);
 return <><div style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="japanese" onClick={()=>lang(language==='JAPANESE'?'HIRAGANA':'JAPANESE')}>JP</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="freeze" onClick={()=>setPause(!paused)}>FREEZE</button>
 </div><LetterpressPaths embedded={trial} paused={paused} palette={palette} languageMode={language}
 onPlayable={()=>window.gameStats.plays++} onTrialEnd={trial?won=>window.gameStats.results.push(won):undefined}
 onScore={n=>window.gameStats.scores.push(n)} /></>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'workshop.mjs',[bundle,'text/javascript']],[base+'workshop.css',[join(scratch,'workshop.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/letterpress-paths/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===base){res.setHeader('content-type','text/html');res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#181824}</style><link rel="stylesheet" href="workshop.css"><div id="root"></div><script type="module" src="workshop.mjs"></script>');return;}
 const file=routes.get(url.pathname);
 try{if(!file)throw Error('missing');res.setHeader('Content-Type',file[1]);res.end(await readFile(file[0]));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(out)await mkdir(out,{recursive:true});
 const expectedOrigin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 for(const [width,height,touch,trial,loss] of [[1280,800,false,false,0],[390,844,true,true,0],[844,390,true,false,0],[568,320,true,true,1],[320,568,true,true,2],[414,896,true,true,3]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  p.setDefaultTimeout(9000);
  const errors=[],wasm=[];const requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{requests.push(r.url());if(r.url().endsWith('core.wasm'))wasm.push(new URL(r.url()).pathname);});
  const cdp=touch?await p.context().newCDPSession(p):null;
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const url=expectedOrigin+base+(trial?'?trial=1':'');
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const host=p.locator('.letterpress-paths'),lcd=host.locator('canvas'),shell=host.locator('.arduboy-console');
  await host.waitFor();
  const attr=n=>host.getAttribute('data-post-'+n),v=async n=>{const a=await attr(n);assert.notEqual(a,null,'required state field '+n);return Number(a);};
  async function until(fn,label,n=200){for(let i=0;i<n;i++){if(await fn())return;await p.clock.runFor(17);}throw Error('No '+label);}
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  async function captionLocales([kana,en,ja]){
   const caption=host.locator('figcaption');
   await until(async()=>await caption.innerText()===kana,'true terminal kana caption');
   await p.locator('#locale').click();await until(async()=>await caption.innerText()===en,'true terminal English caption');
   await p.locator('#locale').click();await until(async()=>await caption.innerText()===kana,'restore kana caption');
   await p.locator('#japanese').click();await until(async()=>await caption.innerText()===ja,'true terminal Japanese caption');
   await p.locator('#japanese').click();await until(async()=>await caption.innerText()===kana,'restore kana caption after Japanese');
  }
  const captions={
   trialClear:['かつじを 2つ すったよ！','Printed both deliveries!','活字を2つ印刷しました！'],
   trialSlip:['あしばで つまずいて、てぶくろが なくなった。','No work gloves left after slipping.','足場でつまずき、手袋がなくなりました。'],
   trialTime:['じかんぎれ。','Time is up.','時間切れです。'],
   fullClear:['いんさつ できた。Aで つぎへ、Bで えらぶ。','Prints complete. A continues; B chooses.','印刷できました。Aで次へ、Bで選び直す。'],
   fullLoss:['いんさつ できなかった。Aで えらぶ、Bで もういちど。','Could not finish printing. A selects, B retries.','印刷できませんでした。Aで選択、Bでもう一度。'],
  };
  const shot=async n=>{if(out)await p.screenshot({path:join(out,n+'-'+width+'x'+height+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function change(mask,previous=0){
   if(!cdp){for(const n of [1,2,4,8,16,32,64])if((n&mask)!==(n&previous)){await (mask&n?p.keyboard.down(keys[n]):p.keyboard.up(keys[n]));}return;}
   const points=[];
   for(const n of [1,2,4,8,16,32,64])if(n&mask){
    const control=host.locator('[data-post-control="'+n+'"]');
    const b=await control.boundingBox();assert(b&&b.width>=44&&b.height>=44,'Always reachable: '+n+' at '+width);
    assert(await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:n});
   }
   if(previous)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  }
  async function tap(mask){await change(mask);await p.clock.runFor(67);await change(0,mask);await p.clock.runFor(67);}




  const want=(k,v)=>until(async()=>await attr(k)===String(v),'native '+k+'='+v,1700);
  async function num(k){
   const s=await attr(k);assert(s!==null&&/^\d+$/.test(s),'real non-negative native '+k+': '+s);return Number(s);
  }
  const select=k=>host.locator('[data-post-control="'+k+'"]');
  const bars=async(l,c,kind='targets')=>{
   const ss=await attr(kind);assert(ss!==null&&/^[0-3]{8};[0-3]{8}$/.test(ss),'both actual deck rows are visible');
   return Number(ss.split(';')[l][c]);
  };
  async function realStep(l,col,move,{unsafe=false,record=false}={}){
   const prev=await num('steps'),falls=await num('falls'),gloves=await num('gloves');
   if(unsafe)await until(async()=>await bars(l,col,'walks')===0&&await bars(l,col)===0,'genuinely retracting tray');
   else await until(async()=>await bars(l,col)>=2,'physical safe tray countdown');
   await tap(move);if(record){assert(await num('flight')>0,'vault visibly in flight');await shot('post-vault');}
   await want('flight',0);
   if(unsafe){await want('falls',falls+1);await want('gloves',gloves-1);await want('steps',prev);}
   else {await want('falls',falls);await want('steps',prev+1);await want('lane',l);await want('col',col);}
  }
  async function start(level=1){
   await want('scene','cover');await host.focus();await tap(16);await want('scene','select');
   if(level===2){await tap(2);await want('stage',1);}
   await tap(16);await want('scene','gallery');await want('phase',0);await want('level',level);
  }
  async function ladder(){
   const m=await num('cross');const p=[2,3,4,5,6].find(x=>!!(m&(1<<x)));
   assert(p!==undefined,'workshop ladder exists');return p;
  }
  async function go(){
   const i=await ladder();
   for(let n=1;n<=i;n++)await realStep(0,n,2);
   await realStep(1,i,8);
   for(let n=i+1;n<=7;n++)await realStep(1,n,2);
  }
  async function print(){
   const old=await num('letters');
   await until(async()=>await num('press-age')<43,'true open printing window');
   await tap(16);await want('letters',old+1);await want('loaded',0);
  }
  async function goBack(){
   const i=await ladder();
   for(let n=7;n>i;){const d=n-i>=2?2:1;n-=d;await realStep(1,n,d===2?33:1,{record:n===5});}
   await realStep(0,i,4);
   for(let n=i;n>0;){const d=n>=2?2:1;n-=d;await realStep(0,n,d===2?33:1);}
  }
  const at=target=>until(async()=>{const s=await attr('tick');return s!==null&&/^\d+$/.test(s)&&Number(s)>=target;},'native tick '+target,1800);
  await until(()=>select(16).isEnabled(),'actual exact kernel ready',550);
  await want('scene',trial?'gallery':'cover');
  assert(await p.evaluate(()=>window.gameStats.defined),'every in-game kana glyph exists');
  const shape=await lcd.boundingBox();assert(shape&&Math.abs(shape.width/shape.height-2)<.02);
  if(width>height)assert(Math.abs(shape.x+shape.width/2-width/2)<2.25,'LCD horizontally centered');
  assert.deepEqual(await host.locator('[data-post-control="16"],[data-post-control="32"]').allTextContents(),['A','B']);
  const lcdPixel=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(1,0,1,1).data).join(','));
  assert.equal((await lcdPixel()).split(',').at(-1),'255','first real LCD frame is drawn');
  await shot('post-title');
  if(!trial){
   const title=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(14,20,54,5).data).join(','));
   const kana=await title();
   await p.locator('#locale').click();await p.clock.runFor(42);assert.equal(await host.getAttribute('lang'),'en');assert.notEqual(await title(),kana);
   await p.locator('#locale').click();await p.clock.runFor(42);assert.equal(await title(),kana);
   const ink=await lcdPixel();await p.locator('#palette').click();await p.clock.runFor(42);assert.notEqual(await lcdPixel(),ink);
   await p.locator('#palette').click();await p.clock.runFor(42);
   for(const p of ['COPYING.txt','SOURCE.txt','BUILD.txt'])assert.equal(await host.locator('footer a[href$="'+p+'"]').count(),1);
   await start();
   await want('limit',0);await want('trial',0);
  }else{await want('phase',0);await want('trial',1);await want('limit',840);}
  assert.equal(await persist(),null);
  await host.focus();await tap(16);await want('loaded',1);await want('collects',1);
  const old=await num('col');await tap(34);await want('avoid',1);await want('col',old);await want('vaults',0);
  assert.equal(await p.evaluate(()=>window.gameStats.plays),0,'pickup and heavy vault refusal grant no discovery');
  if(loss===1){
   for(let i=0;i<3;i++){
    await realStep(0,1,2,{unsafe:true});await want('col',0);await want('loaded',1);
    if(i<2)await want('recover',0);
   }
   await want('phase',2);await want('letters',0);assert((await num('tick'))<840);
   assert.deepEqual(await p.evaluate(()=>window.gameStats),{defined:true,plays:0,results:[false],scores:[]});
   await captionLocales(captions.trialSlip);
   await shot('post-unsafe-path');
  }else{
   await go();await want('col',7);await want('lane',1);
   assert.equal(await p.evaluate(()=>window.gameStats.plays),0);
   await shot('post-cargo-waiting-print');
   if(loss===2){
    await at(840);await want('phase',3);await want('letters',0);
    assert.deepEqual(await p.evaluate(()=>window.gameStats),{defined:true,plays:0,results:[false],scores:[]});
    await captionLocales(captions.trialTime);
    await shot('post-arrival-not-delivery');
   }else{
    await print();assert.equal(await p.evaluate(()=>window.gameStats.plays),1);await shot('post-first-print');
    if(loss===3){
     await at(840);await want('phase',3);await want('letters',1);assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[false]);
     await captionLocales(captions.trialTime);
     await shot('post-qualified-timeout');
    }else{
     await goBack();await want('lane',0);await want('col',0);assert((await num('vaults'))>0);
     await tap(16);await want('loaded',1);await want('collects',2);await go();await print();await want('phase',1);
     await want('letters',2);await want('falls',0);const best=await num('score');assert(best>0);
     assert.deepEqual(await p.evaluate(()=>window.gameStats.scores),[best]);
     if(trial){assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[true]);await captionLocales(captions.trialClear);}
     else{
      await captionLocales(captions.fullClear);
      assert.deepEqual(await persist(),{best,unlocked:2});
      await p.reload({waitUntil:'domcontentloaded'});await until(()=>select(16).isEnabled(),'actual reloaded core',550);
      await start(2);assert.deepEqual(await persist(),{best,unlocked:2});await shot('post-next-after-reload');
      if(!touch){
       await tap(16);await want('loaded',1);await want('gloves',4);
       for(let cut=0;cut<4;cut++){
        await realStep(0,1,2,{unsafe:true});await want('col',0);
        if(cut<3)await want('recover',0);
       }
       await want('phase',2);await captionLocales(captions.fullLoss);
       await host.focus();await tap(32);await want('phase',0);await want('gloves',4);await want('level',2);
       assert.deepEqual(await persist(),{best,unlocked:2},'a shown full retry preserves the finished course record');
      }
     }
    }
   }
  }
  if(trial)assert.equal(await persist(),null,'trial does not touch the full run save');
  assert.deepEqual(errors,[]);assert(wasm.length>0&&wasm.every(path=>path===base+'arcade/letterpress-paths/core.wasm'));
  assert(requests.every(u=>u.startsWith(expectedOrigin+'/')),'fictional atlas requires no external service');
  await cdp?.detach();await p.close();
  console.log('PASS Letterpress Paths',width,height,touch?'physical touchscreen':'physical keyboard',
   loss===1?'unsafe footing exhausts real boots':loss===2?'arrived with cargo but did not commit, no discovery':loss===3?'good delivery qualifies before native timeout':trial?'two trial prints with real empty vault between':'full two prints and second stage saved/reopened');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
