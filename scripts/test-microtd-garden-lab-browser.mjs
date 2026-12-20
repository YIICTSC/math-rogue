import {microOpen,microRelease,microPrepareSecond} from './fixtures/microtd-garden-trial.mjs';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const path='arcade/microtd-garden-lab/', root='/math-rogue/';
const names=['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'];
const base=process.env.POCKET_MICROT_WASM;
const blobs=Object.fromEntries(await Promise.all(names.map(async f=>[f,await readFile(f==='core.wasm'&&base?base:'public/'+path+f)])));
const proof=process.env.MICROT_PROOF;
if(proof)await mkdir(proof,{recursive:true});
const component=JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/microtd-garden-lab/MicroTdGardenLab.tsx'));
const visual=JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/microtd-garden-lab/microVisual.ts'));
const code=[
'import React from "react"; import {createRoot} from "react-dom/client";',
'import {MicroTdGardenLab} from '+component+';',
'import {microKanaComplete} from '+visual+';',
'if(!microKanaComplete()) throw Error("Missing a MicroTD LCD glyph");',
'const p=new URLSearchParams(location.search),trial=p.has("trial"),host=p.has("host");window.proof={ready:0,verdict:[],score:[],heard:0,back:0};',
'const audio=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.heard++;return audio.apply(this,a);};',
'function Entry(){const [lang,setLang]=React.useState(p.has("en")?"ENGLISH":"HIRAGANA"),[tint,setTint]=React.useState("original"),[pause,setPause]=React.useState(false);return <>',
'<div className="fixture"><button id="language" onClick={()=>setLang(v=>v==="HIRAGANA"?"ENGLISH":"HIRAGANA")}>Lang</button><button id="tint" onClick={()=>setTint(v=>v==="original"?"pocket":"original")}>Color</button><button id="pause" onClick={()=>setPause(v=>!v)}>Pause</button></div>',
'<MicroTdGardenLab languageMode={lang} palette={tint} paused={pause} embedded={trial} hostOwnsDeadline={host} getSfxLevel={()=>p.has("mute")?0:.2} onPlayable={()=>window.proof.ready++} onTrialEnd={trial?v=>window.proof.verdict.push(v):undefined} onScore={x=>window.proof.score.push(x)} onBack={()=>window.proof.back++}/></>}',
'createRoot(document.getElementById("root")).render(<Entry/>);'
].join('\n');
const files=await build({stdin:{contents:code,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/garden-fixture',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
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
const address='http://127.0.0.1:'+server.address().port+root, save='learning-rogue:microtd-garden-lab:v1';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
try{
 let completed=0;
 for(const [w,h,mode,touch] of [[1280,800,'full',false],[390,844,'win',true],[568,320,'menu',true],[320,568,'idle',true],[844,390,'plant',false],[768,420,'access',false],[844,390,'host',false]]){
  const trial=!['full','access'].includes(mode);
  const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:mode==='access'?'reduce':'no-preference'});
  if(mode==='access')await ctx.addInitScript(k=>localStorage.setItem(k,JSON.stringify({pace:1,progress:4})),save);
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
  await page.clock.install({time:new Date('2026-12-18T11:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-18T11:00:01Z'));
  const board=page.locator('.microtd-garden-lab'),canvas=board.locator('canvas');
  const get=async n=>Number(await board.getAttribute('data-micro-'+n));
  const pulse=async(ms=20)=>page.clock.runFor(ms);
  const eq=async(n,v)=>{for(let j=0;j<120;j++){if(await get(n)===v)return;await pulse();}assert.equal(await get(n),v,n+' '+errors.join('; '));};
  const ctrl=bit=>page.locator('[data-micro-control="'+bit+'"]');
  const req=page.waitForResponse(q=>q.url().endsWith(path+'core.wasm')&&q.ok());
  await page.goto(address+(trial?'?trial=1':'?local=1')+(['idle','plant','access','host'].includes(mode)?'&mute=1':'')+(mode==='host'?'&host=1':''));
  await req.catch(e=>{throw Error('Cabinet core did not boot: '+(errors.join('; ')||e.message));});
  for(let i=0;i<26&&await board.getAttribute('data-micro-phase')===null;i++){await pulse(16);await new Promise(r=>setTimeout(r,0));}
  assert.ok(await board.getAttribute('data-micro-phase')!==null,'first cabinet draw '+errors.join('; '));
  const lcd=await canvas.boundingBox(),caseB=await board.locator('.arduboy-case-well').boundingBox();
  assert.ok(lcd&&caseB);assert.ok(Math.abs(lcd.width/lcd.height-2)<.02);
  const frame=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,w:innerWidth}));
  assert.ok(frame.scroll<=frame.w,'Horizontal overflow');
  for(const bit of [1,2,4,8,16,32]){const c=await ctrl(bit).boundingBox();assert.ok(c&&c.width>=43.8&&c.height>=43.8,bit+' not 44 px');}
  if(h<460)assert.ok(Math.abs(lcd.x+lcd.width/2-(caseB.x+caseB.width/2))<16,'LCD not centered');
  const shot=async(s)=>{if(proof)await page.screenshot({path:join(proof,mode+'-'+w+'x'+h+'-'+s+'.png'),timeout:5000});};
  const image=()=>canvas.evaluate(node=>node.toDataURL());
  const verdict=()=>page.evaluate(()=>window.proof);
  const tx=touch?await ctx.newCDPSession(page):null;
  const press=async bit=>{
   if(tx){
    const pos=await ctrl(bit).boundingBox();
    await tx.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pos.x+pos.width/2,y:pos.y+pos.height/2,id:1}]});
    await pulse(32);
    await tx.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else await page.keyboard.press(keys[bit]);
   await pulse(32);
  };
  const play=async sequence=>{for(const bit of sequence)await press(bit);};
  async function clearSecond(){
   for(let i=0;i<20&&await get('phase')===3;i++)await pulse(450);
   assert.equal(await get('phase'),4);assert.equal(await get('qualified'),1);
   assert.ok(await get('tagged')>=10);
  }
  if(mode==='full'){
   const jp=await image();await shot('cover');
   await page.locator('#language').click({force:true});await pulse(32);assert.notEqual(await image(),jp);assert.equal(await board.getAttribute('lang'),'en');
   await page.locator('#language').click({force:true});await pulse(32);assert.equal(await image(),jp);
   for(const f of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
    const target=await board.locator('a[href$="'+f+'"]').getAttribute('href');
    assert.deepEqual(await (await page.request.get(target)).body(),blobs[f]);
   }
   await board.focus();await press(16);await eq('phase',1);
   assert.equal(await get('stage'),0);assert.equal(await get('funds'),12);
   await play([16,16,2,2,2,2,8,8,16,16,2,2,2,2,16,16]);assert.equal(await get('plants'),3);assert.equal(await get('funds'),0);
   await play(microRelease);await eq('phase',3);
   for(let wave=1;wave<=3;wave++){
    for(let i=0;i<24&&await get('phase')===3;i++)await pulse(500);
    assert.equal(await get('phase'),wave===3?4:1);
    if(wave<3){
     // Put another affordable Sun beside the late turn, then deliberately release.
     if(wave===1)await play([8,16,2,2,16]);
     if(wave===2)await play([4,4,4,1,16,16]);
     await play(microRelease);
    }
   }
   assert.ok((await verdict()).heard>0);await shot('full-clear');
   const data=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);
   assert.equal(data.progress,1);assert.ok(data.best[0]>0);
   await page.reload();
   for(let i=0;i<40&&await board.getAttribute('data-micro-phase')===null;i++){await pulse(25);await new Promise(r=>setTimeout(r,0));}
   assert.equal(await get('progress'),1);
   await board.focus();await press(2);await press(16);assert.equal(await get('stage'),1);assert.equal(await get('phase'),1);
  }else if(mode==='win'){
   await play(microOpen);assert.equal(await get('plants'),2);assert.equal(await get('qualified'),0);
   await play(microRelease);assert.equal(await get('phase'),3);
   await pulse(900);await shot('two-sigils');
   const before=await get('elapsed');await page.locator('#pause').click({force:true});await pulse(700);
   assert.ok(await get('elapsed')-before<75,'pause stops wave clock');
   await page.locator('#pause').click({force:true});await pulse(32);
   for(let i=0;i<20&&await get('phase')===3;i++)await pulse(450);
   assert.equal(await get('phase'),1);
   await play(microPrepareSecond);await play(microRelease);await clearSecond();await shot('trial-clear');
   const v=await verdict();assert.equal(v.ready,1);assert.deepEqual(v.verdict,[true]);assert.equal(v.score.length,1);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),save),null);
  }else if(mode==='menu'){
   await play([8,16]);await eq('phase',2);
   assert.equal(await get('available'),0);
   await press(16);assert.equal(await get('plants'),0);assert.equal(await get('funds'),10);
   await press(32);await eq('phase',1);await press(4);
   await play([16,2,16]);assert.equal(await get('funds'),7);assert.equal(await get('plants'),1);
   await play([2,2,16,2,2,16]);assert.equal(await get('funds'),1);assert.equal(await get('plants'),2);
   await press(16);await shot('kana-menu');const a=await image();
   await page.locator('#tint').click({force:true});await pulse(32);assert.notEqual(await image(),a);await shot('color-menu');
   await press(32);await play(microRelease);await pulse(1400);assert.ok(await get('tagged')>0);
  }else if(mode==='access'){
   assert.equal(await get('pace'),1);assert.equal(await get('progress'),4);
   await board.getByRole('combobox').focus();await page.keyboard.press('ArrowUp');await pulse(32);
   assert.equal(await get('pace'),0);assert.equal(await get('phase'),0);
   await ctrl(16).focus();await page.keyboard.press('Enter');await eq('phase',1);
   assert.equal(await get('stage'),0);assert.equal((await verdict()).heard,0);
   await shot('quiet');
  }else{
   await board.focus();
   if(mode==='plant')await play([16,16]);
   if(mode==='host')await play(microOpen);
   await pulse(26400);assert.equal(await get('phase'),6);assert.equal(await get('qualified'),0);
   const v=await verdict();assert.equal(v.ready,0);assert.deepEqual(v.verdict,mode==='host'?[]:[false]);assert.equal(v.heard,0);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),save),null);
  }
  assert.deepEqual(errors,[]);
  if(tx)await tx.detach();await ctx.close();
  ++completed;console.log('PASS '+mode+' '+w+'x'+h+' native cabinet, real controls and 2:1 LCD');
 }
 assert.equal(completed,7);
}finally{await browser.close();server.close();}
