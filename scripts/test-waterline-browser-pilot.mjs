import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const bytes=await readFile(process.argv[2]??'public/arcade/waterline-pilot/core.wasm');
const cabinet=resolve('src/mini-games/arduboy/PocketDeviceFrame.tsx');
const kana=resolve('src/mini-games/after-school-rush/pocket/waterline/waterlineKana.ts');
const dock=resolve('src/mini-games/after-school-rush/pocket/waterline/WaterlinePilot.tsx');
const root='/math-rogue/', out=process.env.WATERLINE_PROOF;
if(out)await mkdir(out,{recursive:true});
const source=[
  "import React from 'react';",
  "import {createRoot} from 'react-dom/client';",
  "import {PocketDeviceFrame} from "+JSON.stringify(cabinet)+";",
  "import {WaterlinePilot} from "+JSON.stringify(dock)+";",
  "import {waterLCD,hasWaterKana} from "+JSON.stringify(kana)+";",
  "if(Object.values(waterLCD).flat().some(s=>!hasWaterKana(s)))throw new Error('Incomplete Waterline LCD glyphs');",
  "const opts=new URLSearchParams(location.search),trial=opts.has('trial'), languageMode=opts.has('en')?'ENGLISH':opts.has('hira')?'HIRAGANA':'JAPANESE';",
  "window.waterTrial={ready:0,score:[],result:[]};",
  "function Pilot(){const [value,set]=React.useState('original'),[paused,setPause]=React.useState(false),[locale,setLocale]=React.useState(languageMode);return <>",
  " <button id='palette-test' onClick={()=>set(v=>v==='original'?'pocket':'original')}>Switch color</button>",
  " <button id='locale-test' onClick={()=>setLocale(v=>v==='ENGLISH'?'HIRAGANA':'ENGLISH')}>Switch locale</button>",
  " {trial&&<button id='pause-trial' onClick={()=>setPause(v=>!v)}>{paused?'Resume test':'Pause test'}</button>}",
  " <WaterlinePilot seed={31} palette={value} languageMode={locale} embedded={trial} paused={paused} onPlayable={()=>window.waterTrial.ready++} onScore={n=>window.waterTrial.score.push(n)} onTrialEnd={trial?(won=>window.waterTrial.result.push(won)):undefined} renderDevice={slots=><PocketDeviceFrame {...slots}/>}/>",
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
  res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>#pause-trial{position:absolute;bottom:0;left:0;z-index:99}body{margin:0;background:#111;font-family:sans-serif}#palette-test,#locale-test{position:absolute;top:0;left:0;z-index:99;opacity:0.01;font-size:1px;width:12px;height:12px}#locale-test{left:20px}</style><link rel="stylesheet" href="'+root+'pilot.css"><div id="root"></div><script defer src="'+root+'pilot.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const executablePath=process.env.CHROMIUM_PATH||undefined;
const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
// Input sequences from independently compiled native smoke fixture (seed 31).
// Browser uses the exact production WASM, which contains no solving exports.
const solutions={
 '0/2':[821,614,852,563,851,599,327,566],
 '1/0':[323,308],
 '2/0':[801,322,787,292],
 '2/5':[818,341,789,320,529,257,561,326],
};
const campaignKey='learning-rogue:pocket-waterline:campaign:v2';
try{
 const url='http://127.0.0.1:'+server.address().port+root;
 for(const [width,height,touch,mode,diff] of [[1280,800,false,0,2],[390,844,true,1,0],[568,320,true,2,0],[320,568,true,2,5]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const ui=page.locator('.waterline-pilot'),canvas=page.locator('canvas'),housing=page.locator('.arduboy-console'),lcd=page.locator('.arduboy-display');
  await page.locator('[data-waterline-phase="0"]').waitFor();
  await page.waitForFunction(()=>document.querySelector('.waterline-pilot')?.contains(document.activeElement));
  const take=async name=>{if(out)await ui.screenshot({path:join(out,name+'-'+width+'x'+height+'.png')});};
  const bounds=async()=>{
   const b=await ui.boundingBox(),g=await housing.boundingBox(),l=await lcd.boundingBox(),screen=await canvas.boundingBox();
   assert(b&&b.y>=0&&b.y+b.height<=height+.5,JSON.stringify({width,height,b}));
   assert(g&&g.x>=0&&g.y>=0&&g.x+g.width<=width+.5&&g.y+g.height<=height+.5);
   assert(l&&screen&&l.height-screen.height<=12,'one physical 2:1 screen with no emulator filler');
   if(width>height)assert(Math.abs((l.x+l.width/2)-(g.x+g.width/2))<=1,'centered landscape LCD');
   for(const m of [1,2,4,8,16,32]){
    const rect=await page.locator('[data-water-button="'+m+'"]').boundingBox();
    assert(rect&&rect.width>=44&&rect.height>=44&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+.5&&rect.y+rect.height<=height+.5);
   }
  };
  await bounds();
  const {instance:{exports:c}}=await WebAssembly.instantiate(bytes,{}),r=c.waternet_read;
  c.waternet_reset(31);
  const synced=async()=>{
    const expected=[r(0),r(3),r(4),r(5),r(6),r(7),r(8),r(12),r(13),r(14)];
    await page.waitForFunction(expect=>{
      const d=document.querySelector('.waterline-pilot')?.dataset;
      return !!d&&[d.waterlinePhase,d.waterlineStage,d.waterlineX,d.waterlineY,d.waterlineMoves,d.waterlineConnected,d.waterlineUnlocked,
        d.waterlineMode,d.waterlineDifficulty,d.waterlineRandomIndex].every((v,i)=>Number(v)===expect[i]);
    },expected,{timeout:2400});
    // Catch delayed platform-synthesized clicks as well as synchronous ones.
    await page.evaluate(()=>new Promise(requestAnimationFrame));
    assert.deepEqual(await ui.evaluate(el=>{const d=el.dataset;return [
      +d.waterlinePhase,+d.waterlineStage,+d.waterlineX,+d.waterlineY,+d.waterlineMoves,+d.waterlineConnected,+d.waterlineUnlocked,
      +d.waterlineMode,+d.waterlineDifficulty,+d.waterlineRandomIndex];}),expected);
  };
  const move=async key=>{
    if(touch)await page.locator('[data-water-button="'+key+'"]').tap();
    else await page.keyboard.press(keys[key]);
    c.waternet_tick(key);c.waternet_tick(0);await synced();
  };
  const gotoMode=async()=>{
    await move(16);
    for(let j=0;j<mode;j++)await move(2);
    await move(16);
    for(let j=0;j<Math.abs(diff-2);j++)await move(diff<2?1:2);
    await move(16);assert.equal(r(0),3);
  };
  const cursor=async(x,y)=>{
   while(r(4)!==x)await move(r(4)<x?2:1);
   while(r(5)!==y)await move(r(5)<y?8:4);
  };
  await gotoMode();await move(16);assert.equal(r(0),4);
  assert.equal(r(6),0);assert(r(7)<r(1)*r(2));await bounds();
  const live=()=>canvas.evaluate(el=>Array.from(el.getContext('2d').getImageData(0,0,128,64).data));
  const pristine=await live();
  if(mode)await cursor(-1,0);
  if(!touch){
    await page.keyboard.down('z');assert.equal(+await ui.getAttribute('data-waterline-moves'),0);
    await page.keyboard.up('z');c.waternet_tick(16);c.waternet_tick(0);await synced();
  }else await move(16);
  assert.equal(r(6),1);
  const before=await live();
  await move(32);assert.equal(r(0),5);await take('confirm-exit');
  await move(16);assert.equal(r(0),4);
  assert.deepEqual(await live(),before,'A resumes same cursor, moves, pipes and water');
  const color=page.locator('#palette-test');
  if(touch)await color.tap({force:true});else await color.click({force:true});
  const colored=await live();
  assert(colored.some((x,i)=>i%4===0&&x!==colored[i+1]),'live optional palette has colors');
  await synced();await take('mode-pocket');
  if(touch)await color.tap({force:true});else await color.click({force:true});
  assert.deepEqual(await live(),before,'turning color off restores exact pixel values without resetting state');
  await ui.focus();
  await move(32);await move(32);assert.equal(r(0),3);
  await move(16);assert.equal(r(0),4);assert.equal(r(6),0);
  assert.deepEqual(await live(),pristine,'B to board selection then A restarts this deterministic board');
  for(const op of solutions[mode+'/'+diff]){
   if(r(0)!==4)break;
   await cursor((op&15)-1,((op>>4)&15)-1);
   for(let j=0;j<(op>>8)&&r(0)===4;j++)await move(16);
  }
  assert.deepEqual([r(0),r(7),r(9)],[6,r(1)*r(2),1]);await take('finished');
  if(diff!==5){
   const progress=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),campaignKey), index=mode*5+diff;
   assert.equal(progress[index],2);assert(progress.every((x,i)=>x===(i===index?2:1)));
   await move(16);assert.equal(r(3),2);assert.equal(r(6),0);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('[data-waterline-phase="0"]').waitFor();
   c.waternet_reset(31);c.waternet_restore_track(index,2);
   await gotoMode();await move(2);await move(16);assert.deepEqual([r(0),r(3),r(6)],[4,2,0]);
   await take('resume-level-2');
  }else{
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),campaignKey),null);
   const finishedWidth=r(1),finishedCells=Array.from({length:r(1)*r(2)},(_,i)=>r(i+32)&15);
   await move(16);assert(r(0)===4&&r(14)===2);
   assert(finishedWidth!==r(1)||finishedCells.some((x,i)=>(r(i+32)&15)!==x));
   await take('second-random');
  }
  await bounds();assert.deepEqual(errors,[]);
  console.log('PASS Waterline edition native cabinet/input',JSON.stringify({width,height,touch,mode,diff,solved:true}));
  await page.close();
 }
 // Verify the existing ROTATE prototype integer is migrated but stays
 // scoped to Normal, before any other campaign progress can be written.
 const migration=await browser.newPage();
 await migration.addInitScript(()=>localStorage.setItem('learning-rogue:pocket-waterline:rotate:v1','3'));
 await migration.goto(url,{waitUntil:'domcontentloaded'});
 await migration.locator('[data-waterline-phase="0"][data-waterline-unlocked="3"]').waitFor();
 await migration.keyboard.press('z');
 await migration.keyboard.press('ArrowRight');
 await migration.locator('[data-waterline-mode="1"][data-waterline-unlocked="1"]').waitFor();
 await migration.close();console.log('PASS Waterline legacy Normal unlock migration; no cross-track grants');

 for(const touch of [false,true]){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch,isMobile:touch});
  await page.goto(url+'?trial=1&en=1',{waitUntil:'domcontentloaded'});
  const ui=page.locator('.waterline-pilot');
  await page.locator('[data-waterline-trial="true"][data-waterline-phase="4"]').waitFor();
  const attrs=async()=>ui.evaluate(el=>[el.lang,...['Mode','Difficulty','Moves','Stage','Phase','Connected','X','Y'].map(k=>+el.dataset['waterline'+k])]);
  assert.deepEqual((await attrs()).slice(0,6),['en',0,0,0,1,4]);
  assert.equal(await page.getByRole('button',{name:'Left',exact:true}).count(),1);
  assert.equal(await page.getByText('Release A to turn pipes and connect the entire board.').count(),1);
  assert.equal(await ui.locator('.arduboy-case-reset').count(),0);
  assert.equal(await ui.locator('[data-water-button="32"]').getAttribute('aria-disabled'),'true');
  const move=async k=>{
    if(touch)await ui.locator('[data-water-button="'+k+'"]').tap({force:true});
    else await page.keyboard.press(keys[k]);
    await page.evaluate(()=>new Promise(requestAnimationFrame));
  };
  await ui.focus();await move(32);assert.equal((await attrs())[5],4);assert.equal((await attrs())[3],0);
  await page.locator('#pause-trial').click();await ui.focus();await move(16);
  assert.equal((await attrs())[3],0,'input while paused cannot move');
  await page.locator('#pause-trial').click();await ui.focus();
  const moveTo=async (attr,q,backward,forward)=>{
    for(let n=0;n<6;n++){
      const at=Number(await ui.getAttribute('data-waterline-'+attr));
      if(at===q)return;
      await move(at<q?forward:backward);
    }
    assert.fail('movement did not reach selected pipe');
  };
  for(const op of [594,545,578,548]){
   await moveTo('x',(op&15)-1,1,2);await moveTo('y',((op>>4)&15)-1,4,8);
   for(let j=0;j<(op>>8);j++)await move(16);
  }
  await page.locator('[data-waterline-trial="true"][data-waterline-phase="6"]').waitFor();
  const proof=await page.evaluate(k=>({events:window.waterTrial,saved:localStorage.getItem(k)}),campaignKey);
  assert.equal(proof.events.ready,1);assert.equal(proof.events.score.at(-1),25);
  assert.deepEqual(proof.events.result,[true]);assert.equal(proof.saved,null);
  await move(16);await move(32);
  assert.equal((await attrs())[5],6);
  assert.deepEqual(await page.evaluate(()=>window.waterTrial.result),[true]);
  if(out)await ui.screenshot({path:join(out,'rush-trial-finished-'+(touch?'touch':'keyboard')+'.png')});
  await page.close();
 }
 const hira=await browser.newPage();
 await hira.goto(url+'?hira=1',{waitUntil:'domcontentloaded'});
 await hira.getByRole('heading',{name:'がくロ すいろ'}).waitFor();
 await hira.getByRole('button',{name:'ひだり',exact:true}).waitFor();
 await hira.close();
 console.log('PASS source-based Rush trial: keyboard + touch, pause isolation, one win, no campaign save, localized accessible labels');

 const switching=await browser.newPage({viewport:{width:568,height:320},isMobile:true,hasTouch:true});
 await switching.goto(url+'?en=1');
 const panel=switching.locator('.waterline-pilot'), lcd=switching.locator('canvas');
 await switching.locator('[data-waterline-phase="0"]').waitFor();
 for(let i=0;i<4;i++)await panel.locator('[data-water-button="16"]').tap();
 await switching.locator('[data-waterline-phase="4"]').waitFor();
 await panel.locator('[data-water-button="16"]').tap();
 const live=async(w)=>lcd.evaluate((el,width)=>Array.from(el.getContext('2d').getImageData(0,0,width,64).data),w);
 const en=await live(128),boardEn=await live(80);
 await switching.locator('#locale-test').tap({force:true});
 await switching.locator('[data-waterline-phase="4"][data-waterline-stage="1"][data-waterline-moves="1"][lang="ja"]').waitFor();
 assert.notDeepEqual(await live(128),en,'in-game LCD glyphs, not just DOM, use kana');
 assert.deepEqual(await live(80),boardEn,'unchanged exact puzzle and cursor while switching internal LCD language');
 if(out)await panel.screenshot({path:join(out,'waterline-live-kana-landscape.png')});
 await switching.locator('#locale-test').tap({force:true});
 await switching.locator('[data-waterline-phase="4"][data-waterline-stage="1"][data-waterline-moves="1"][lang="en"]').waitFor();
 assert.deepEqual(await live(128),en,'returning to English restores exact LCD pixels');
 await switching.close();console.log('PASS Waterline live physical LCD kana switch without changes to existing game state');
}finally{await browser.close();await new Promise(r=>server.close(r));}
