import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {snowlineDriver,snowlineSave} from './fixtures/snowline-cart-rush-driver.mjs';
const out=process.env.SNOWLINE_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'snowline-repair-cart-browser-'));
const base='/math-rogue/',bundle=join(scratch,'workshop.mjs'),assets='public/arcade/snowline-repair-cart/',store=snowlineSave;
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {SnowlineRepairCart} from './src/mini-games/after-school-rush/pocket/snowline-repair-cart/SnowlineRepairCart';
 import {allSnowKana} from './src/mini-games/after-school-rush/pocket/snowline-repair-cart/cartVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 window.gameStats={defined:allSnowKana(),plays:0,results:[],scores:[]};
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,setPause]=useState(false);
 return <><div style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="japanese" onClick={()=>lang(language==='JAPANESE'?'HIRAGANA':'JAPANESE')}>JP</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="freeze" onClick={()=>setPause(!paused)}>FREEZE</button>
 </div><SnowlineRepairCart embedded={trial} paused={paused} palette={palette} languageMode={language}
 onPlayable={()=>window.gameStats.plays++} onTrialEnd={trial?won=>window.gameStats.results.push(won):undefined}
 onScore={n=>window.gameStats.scores.push(n)} /></>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'workshop.mjs',[bundle,'text/javascript']],[base+'workshop.css',[join(scratch,'workshop.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt','NOTICE.txt'].map(f=>[base+'arcade/snowline-repair-cart/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,type] of [[1280,800,false,'full'],[844,390,true,'full'],[390,844,true,'clear'],[568,320,true,'slip'],[320,568,true,'wrong'],[414,896,true,'time']]){
  const trial=type!=='full';
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});page.setDefaultTimeout(9500);
  const errors=[],seen=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>seen.push(r.url()));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const url=expectedOrigin+base+(trial?'?trial=1':'');
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const host=page.locator('.snowline-repair-cart'),lcd=host.locator('canvas');
  await host.waitFor();
  async function reach(fn,label,count=185){
   for(let i=0;i<count;i++){if(await fn())return;await page.clock.runFor(17);}
   throw Error('No '+label+' '+width+'×'+height+' '+await host.evaluate(e=>JSON.stringify({...e.dataset})));
  }
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  async function hold(mask){
   const bits=[1,2,4,8,16,32].filter(n=>mask&n);
   if(!touch){
    for(const n of bits)await page.keyboard.down(key[n]);
    return async()=>{for(const n of [...bits].reverse())await page.keyboard.up(key[n]);};
   }
   const points=[];
   for(const n of bits){
    const el=host.locator('[data-snow-control="'+n+'"]'),r=await el.boundingBox();
    assert(r&&r.width>=44&&r.height>=44,'finger-sized ' +n+' @'+width);
    assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}));
    points.push({x:r.x+r.width/2,y:r.y+r.height/2,id:n});
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  const d=snowlineDriver({host,hold,reach,advance:ms=>page.clock.runFor(ms)});
  const game=()=>page.evaluate(()=>window.gameStats);
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  const shot=async name=>{if(out)await page.screenshot({path:join(out,name+'-'+width+'x'+height+'.png')});};
  async function cap(kana,en,ja){
   const el=host.locator('figcaption');
   await reach(async()=>await el.innerText()===kana,'exact kana label');
   await page.locator('#locale').click();await reach(async()=>await el.innerText()===en,'exact English label');
   await page.locator('#locale').click();await reach(async()=>await el.innerText()===kana,'kana restored');
   await page.locator('#japanese').click();await reach(async()=>await el.innerText()===ja,'exact Japanese label');
   await page.locator('#japanese').click();await reach(async()=>await el.innerText()===kana,'kana restored twice');
  }
  async function start(level=1){
   await reach(()=>host.locator('[data-snow-control="16"]').isEnabled(),'strict fully loaded core',460);
   await d.want('scene','cover');await host.focus();await d.press(16);await d.want('scene','select');
   if(level>1){await d.press(2);await d.want('stage',level-1);}
   await d.press(16);await d.want('scene','yard');await d.want('phase',0);await d.want('level',level);
  }
  await reach(()=>host.locator('[data-snow-control="16"]').isEnabled(),'native core ready',460);
  await d.want('scene',trial?'yard':'cover');
  const box=await lcd.boundingBox();
  assert(box&&Math.abs(box.width/box.height-2)<.02,'true 128:64 canvas');
  if(width>height)assert(Math.abs(box.x+box.width/2-width/2)<2.25,'centered landscape');
  assert.deepEqual(await host.locator('[data-snow-control="16"],[data-snow-control="32"]').allTextContents(),['A','B']);
  assert(await page.evaluate(()=>window.gameStats.defined),'every actual Japanese bitmap label exists');
  const pixel=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(8,7,20,16).data).join(','));
  const prior=await pixel();assert.equal(prior.split(',').at(-1),'255');
  if(!trial){
   await shot('snow-title');
   await page.locator('#palette').click();await page.clock.runFor(34);assert.notEqual(await pixel(),prior);
   await page.locator('#palette').click();await page.clock.runFor(34);assert.equal(await pixel(),prior);
   for(const file of ['COPYING.txt','SOURCE.txt','BUILD.txt','NOTICE.txt'])assert.equal(await host.locator('footer a[href$="'+file+'"]').count(),1);
   await start();await d.want('limit',0);await d.want('goal',3);
  }else{
   await d.want('phase',0);await d.want('trial',1);await d.want('limit',780);await d.want('goal',2);
   await host.focus();
  }
  assert.equal(await save(),null);
  const wantedClock=()=>reach(async()=>await d.attr('phase')==='3','actual unchanged short deadline',1800);
  if(type==='slip'){
   await d.warmAndSlip();await d.want('repairs',0);await d.want('protected',1);assert(await d.n('tick')<780);
   assert.equal((await game()).plays,0);assert.deepEqual((await game()).results,[false]);
   await cap('こおりで すべって、てぶくろが なくなった。','No mittens left after slipping.','氷ですべって、手袋がなくなりました。');
   await shot('snow-real-frost-loss');
  }else if(type==='wrong'){
   await d.collect('r',1);await d.open('G');const yard=await d.n('yard'),tick=await d.n('tick');
   assert.equal((await game()).plays,0);
   await d.refuse(1);await d.want('refused',1);await d.want('yard',yard);assert(await d.n('tick')>tick);
   assert.equal((await game()).plays,0);await shot('snow-wrong-component');
   await wantedClock();await d.want('yard',yard);await d.want('tick',780);await d.want('repairs',0);
   assert.deepEqual((await game()).results,[false]);
   await cap('じかんぎれ。','Time is up.','時間切れです。');
  }else{
   const map=await d.tileString();
   await d.collect('g',0);assert.equal((await game()).plays,0);
   await d.open('G');await d.refuse(1);await d.want('repairs',0);assert.equal((await game()).plays,0);
   await d.press(32);await d.want('bench',0);
   await shot('snow-yard-before-repair');
   await d.fix('G',0);await d.want('repairs',1);assert.equal((await game()).plays,1);
   await d.collect('r',1);
   if(type==='time'){
    await d.open('R');const yard=await d.n('yard');
    await shot('snow-part-in-bench');
    await wantedClock();await d.want('yard',yard);await d.want('tick',780);await d.want('repairs',1);
    assert.deepEqual((await game()).results,[false]);
    await cap('じかんぎれ。','Time is up.','時間切れです。');await shot('snow-qualified-time');
   }else{
    await d.fix('R',1);
    if(!trial){await d.collect('f',2);await d.fix('F',2);}
    await d.want('phase',1);await d.want('repairs',trial?2:3);
    assert((await d.n('score'))>0);assert.equal((await game()).plays,1);
    const best=await d.n('score');assert.deepEqual((await game()).scores,[best]);
    if(trial){
     assert.deepEqual((await game()).results,[true]);
     await cap('こうぼうを 2かしょ なおしたよ！','Both workshops restored!','工房を2か所直しました！');
     await shot('snow-trial-clear');
    }else{
     await cap('しゅうり できた。Aで つぎへ、Bで えらぶ。','Restored! A continues, B chooses.','修理できました。Aで次へ、Bで選び直す。');
     assert.deepEqual(await save(),{best,unlocked:2});await shot('snow-full-clear');
     await page.reload({waitUntil:'domcontentloaded'});await start(2);
     assert.notEqual(await d.tileString(),map);assert.deepEqual(await save(),{best,unlocked:2});await shot('snow-reopened-second-district');
    }
   }
  }
  if(trial)assert.equal(await save(),null,'trial has no access to the independent full save');
  assert.deepEqual(errors,[]);
  assert(seen.some(x=>x.endsWith(base+'arcade/snowline-repair-cart/core.wasm'))&&seen.every(u=>u.startsWith(expectedOrigin+'/')));
  await cdp?.detach();await page.close();
  console.log('PASS Snowline Repair Cart',width,height,touch?'true CDP touch':'true keyboard',type);
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
