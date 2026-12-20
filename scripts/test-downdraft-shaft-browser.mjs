import {shaftTrial} from './fixtures/downdraft-shaft-inputs.mjs';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const path='arcade/downdraft-shaft/', root='/math-rogue/';
const names=['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'];
const base=process.env.POCKET_DOWN_WASM;
const blobs=Object.fromEntries(await Promise.all(names.map(async f=>[f,await readFile(f==='core.wasm'&&base?base:'public/'+path+f)])));
const proof=process.env.DOWN_PROOF;
if(proof)await mkdir(proof,{recursive:true});
const component=JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/downdraft-shaft/DownDraftShaft.tsx'));
const visual=JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/downdraft-shaft/downVisual.ts'));
const code=[
'import React from "react"; import {createRoot} from "react-dom/client";',
'import {DownDraftShaft} from '+component+';',
'import {downKanaComplete} from '+visual+';',
'if(!downKanaComplete()) throw Error("Missing a DownDraft LCD glyph");',
'const p=new URLSearchParams(location.search),trial=p.has("trial"),host=p.has("host");window.proof={ready:0,verdict:[],score:[],heard:0,back:0};',
'const audio=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.heard++;return audio.apply(this,a);};',
'function Entry(){const [lang,setLang]=React.useState(p.has("en")?"ENGLISH":"HIRAGANA"),[tint,setTint]=React.useState("original"),[pause,setPause]=React.useState(false);return <>',
'<div className="fixture"><button id="language" onClick={()=>setLang(v=>v==="HIRAGANA"?"ENGLISH":"HIRAGANA")}>Lang</button><button id="tint" onClick={()=>setTint(v=>v==="original"?"pocket":"original")}>Color</button><button id="pause" onClick={()=>setPause(v=>!v)}>Pause</button></div>',
'<DownDraftShaft languageMode={lang} palette={tint} paused={pause} embedded={trial} hostOwnsDeadline={host} getSfxLevel={()=>p.has("mute")?0:.2} onPlayable={()=>window.proof.ready++} onTrialEnd={trial?v=>window.proof.verdict.push(v):undefined} onScore={x=>window.proof.score.push(x)} onBack={()=>window.proof.back++}/></>}',
'createRoot(document.getElementById("root")).render(<Entry/>);'
].join('\n');
const files=await build({stdin:{contents:code,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/down-fixture',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
const js=files.outputFiles.find(f=>f.path.endsWith('.js')).contents,css=files.outputFiles.find(f=>f.path.endsWith('.css')).contents;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname;
 for(const n of names)if(p===root+path+n){res.setHeader('content-type',n.endsWith('.wasm')?'application/wasm':'text/plain');return res.end(blobs[n]);}
 if(p===root+'app.js'){res.setHeader('content-type','application/javascript');return res.end(js);}
 if(p===root+'app.css'){res.setHeader('content-type','text/css');return res.end(css);}
 if(p!==root){res.writeHead(404);return res.end();}
 res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#192134;font-family:sans-serif}.fixture{position:absolute;top:1px;left:1px;opacity:.03;z-index:9}</style><link rel="stylesheet" href="'+root+'app.css"><div id="root"></div><script defer src="'+root+'app.js"></script></html>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const address='http://127.0.0.1:'+server.address().port+root, save='learning-rogue:downdraft-shaft:v1';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
try{
 for(const [w,h,mode,touch] of [[1280,800,'cover',false],[390,844,'touch',true],[568,320,'landscape',true],[320,568,'idle',true],[844,390,'keyboard',false],[768,420,'access',false]]){
  const trial=mode!=='cover'&&mode!=='access';
  const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:mode==='access'?'reduce':'no-preference'});
  if(mode==='access')await ctx.addInitScript(k=>localStorage.setItem(k,JSON.stringify({pace:1,progress:4})),save);
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
  await page.clock.install({time:new Date('2026-12-18T11:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-18T11:00:01Z'));
  const board=page.locator('.downdraft-shaft'),canvas=board.locator('canvas');
  const get=async n=>Number(await board.getAttribute('data-down-'+n));
  const pulse=async(ms=20)=>page.clock.runFor(ms);
  const eq=async(n,v)=>{for(let j=0;j<120;j++){if(await get(n)===v)return;await pulse();}assert.equal(await get(n),v,n);};
  const ctrl=bit=>page.locator('[data-down-control="'+bit+'"]');
  const req=page.waitForResponse(q=>q.url().endsWith(path+'core.wasm')&&q.ok());
  await page.goto(address+(trial?'?trial=1':'?local=1')+((mode==='idle'||mode==='access')?'&mute=1':''));
  await req.catch(e=>{throw Error('Cabinet core did not boot: '+(errors.join('; ')||e.message));});
  for(let i=0;i<22&&await board.getAttribute('data-down-phase')===null;i++){await pulse(16);await new Promise(r=>setTimeout(r,0));}
  assert.ok(await board.getAttribute('data-down-phase')!==null,'first cabinet draw');
  const lcd=await canvas.boundingBox(),caseB=await board.locator('.arduboy-case-well').boundingBox();
  assert.ok(lcd&&caseB);assert.ok(Math.abs(lcd.width/lcd.height-2)<.02);
  const frame=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,w:innerWidth}));
  assert.ok(frame.scroll<=frame.w,'Horizontal overflow');
  for(const bit of [1,2,4,8,16,32]){const c=await ctrl(bit).boundingBox();assert.ok(c&&c.width>=43.8&&c.height>=43.8,bit+' not 44 px');}
  if(h<460)assert.ok(Math.abs(lcd.x+lcd.width/2-(caseB.x+caseB.width/2))<16,'LCD not centered');
  const proofState=async(s)=>{if(proof)await page.screenshot({path:join(proof,mode+'-'+w+'x'+h+'-'+s+'.png'),timeout:5000});};
  const pixels=()=>canvas.evaluate(node=>node.toDataURL());
  const press=async bit=>{await page.keyboard.press(keys[bit]);};
  const enter=async(n)=>{await board.focus();await press(16);await eq('phase',1);assert.equal(await get('stage'),n);};
  const hold=async(bit,origin='key')=>{
   if(origin==='touch'){
    const c=await ctrl(bit).boundingBox();const session=await ctx.newCDPSession(page);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:c.x+c.width/2,y:c.y+c.height/2,id:1}]});
    return async()=>{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();};
   }
   await page.keyboard.down(keys[bit]);return async()=>page.keyboard.up(keys[bit]);
  };
  const verdict=()=>page.evaluate(()=>window.proof);
  if(mode==='cover'){
   const jp=await pixels();await proofState('cover');
   await page.locator('#language').click({force:true});await pulse(32);assert.notEqual(await pixels(),jp);assert.equal(await board.getAttribute('lang'),'en');
   await page.locator('#language').click({force:true});await pulse(32);assert.equal(await pixels(),jp);
   for(const f of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
    const target=await board.locator('a[href$="'+f+'"]').getAttribute('href');
    assert.equal(await (await page.request.get(target)).text(),blobs[f].toString());
   }
   await enter(0);
   const x=await get('x');const release=await hold(2);await pulse(220);await release();
   assert.ok(await get('x')>x+12,'actual held horizontal motion');
   const e=await get('energy');await press(16);await pulse(20);assert.ok(await get('velocity')<0);assert.ok(await get('energy')<e-0.8);
   await proofState('hop');
   assert.ok((await verdict()).heard>0);
  }else if(mode==='touch'||mode==='landscape'){
   assert.equal(await get('phase'),1);
   const start=await get('depth');
   await page.locator('#pause').click({force:true});await pulse(450);
   assert.ok(await get('depth')-start<1,'timer pause');
   await page.locator('#pause').click({force:true});await pulse(20);
   const x=await get('x'),t=await hold(2,'touch');
   await pulse(390);await t();
   assert.ok(await get('x')>x+20,'actual touchscreen steering');
   const e=await get('energy'),b=await hold(32,'touch');await pulse(100);
   assert.equal(await get('dive'),1);assert.ok(await get('energy')<e-0.8);
   await proofState('plunge');await b();await pulse(34);
   assert.equal(await get('dive'),0);
   const before=await pixels();await page.locator('#tint').click({force:true});await pulse(32);assert.notEqual(await pixels(),before);
  }else if(mode==='idle'){
   await pulse(15000);assert.ok([3,4].includes(await get('phase')));
   assert.equal(await get('qualified'),0);assert.equal((await verdict()).ready,0);
   assert.deepEqual((await verdict()).verdict,[false]);assert.equal((await verdict()).heard,0);
  }else if(mode==='access'){
   assert.equal(await get('pace'),1);assert.equal(await get('progress'),4);
   const select=board.getByRole('combobox');await select.focus();await page.keyboard.press('ArrowUp');await pulse(20);
   assert.equal(await get('pace'),0);assert.equal(await get('phase'),0);
   const a=ctrl(16);await a.focus();await page.keyboard.press('Enter');await eq('phase',1);
   assert.equal(await get('stage'),0);assert.equal((await verdict()).heard,0);
   await proofState('quiet');
  }else{
   // The virtual browser clock is pinned. Select through the real D-pad/A/B keyboard handlers.
   // The first animation frame drew a live cabinet at elapsed=0.
   assert.equal(await get('elapsed'),0);
   let last=0;
   for(const bit of shaftTrial){
    for(const v of [1,2,16,32])if((last&v)&&!(bit&v))await page.keyboard.up(keys[v]);
    for(const v of [1,2,16,32])if((bit&v)&&!(last&v))await page.keyboard.down(keys[v]);
    last=bit;await pulse(100);
    if(await get('phase')!==1)break;
   }
   await pulse(34);
   assert.equal(await get('phase'),2,'clear through real browser controls');
   assert.ok(await get('breaks')>=2);
   assert.equal((await verdict()).ready,1);assert.deepEqual((await verdict()).verdict,[true]);
   assert.ok((await verdict()).score[0]>500);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),save),null,'short trial cannot alter full records');
   await proofState('clear');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS DownDraft cabinet',mode,w,h);
  await ctx.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
