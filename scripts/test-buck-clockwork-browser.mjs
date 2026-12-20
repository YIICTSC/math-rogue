import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const path='arcade/buck-clockwork/', root='/math-rogue/';
const names=['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'];
const base=process.env.POCKET_BUCK_WASM;
const blobs=Object.fromEntries(await Promise.all(names.map(async f=>[f,await readFile(f==='core.wasm'&&base?base:'public/'+path+f)])));
const proof=process.env.BUCK_PROOF;
if(proof)await mkdir(proof,{recursive:true});
const component=JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/buck-clockwork/BuckClockwork.tsx'));
const visual=JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/buck-clockwork/buckVisual.ts'));
const code=[
'import React from "react"; import {createRoot} from "react-dom/client";',
'import {BuckClockwork} from '+component+';',
'import {buckKanaComplete} from '+visual+';',
'if(!buckKanaComplete()) throw Error("Missing a Clockwork LCD glyph");',
'const p=new URLSearchParams(location.search),trial=p.has("trial"),host=p.has("host");window.proof={ready:0,verdict:[],score:[],heard:0,back:0};',
'const audio=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.heard++;return audio.apply(this,a);};',
'function Entry(){const [lang,setLang]=React.useState(p.has("en")?"ENGLISH":"HIRAGANA"),[tint,setTint]=React.useState("original"),[pause,setPause]=React.useState(false);return <>',
'<div className="fixture"><button id="language" onClick={()=>setLang(v=>v==="HIRAGANA"?"ENGLISH":"HIRAGANA")}>Lang</button><button id="tint" onClick={()=>setTint(v=>v==="original"?"pocket":"original")}>Color</button><button id="pause" onClick={()=>setPause(v=>!v)}>Pause</button></div>',
'<BuckClockwork languageMode={lang} palette={tint} paused={pause} embedded={trial} hostOwnsDeadline={host} getSfxLevel={()=>p.has("mute")?0:.2} onPlayable={()=>window.proof.ready++} onTrialEnd={trial?v=>window.proof.verdict.push(v):undefined} onScore={x=>window.proof.score.push(x)} onBack={()=>window.proof.back++}/></>}',
'createRoot(document.getElementById("root")).render(<Entry/>);'
].join('\n');
const files=await build({stdin:{contents:code,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',outdir:'/tmp/buck-fixture',write:false,logLevel:'silent',define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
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
const address='http://127.0.0.1:'+server.address().port+root, save='learning-rogue:buck-clockwork:v1';
const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const expected=['','ひだり','みぎ','','うえ','','','','した'];
try{
 for(const [width,height,mode,touch] of [[1280,800,'campaign',false],[390,844,'win',true],[568,320,'win',true],[320,568,'idle',true],[844,390,'wrong-host',true],[768,420,'accessible',false],[844,390,'slow-host',true]]){
  const trial=mode!=='campaign'&&mode!=='accessible',hold=mode==='wrong-host'||mode==='slow-host';
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:mode==='accessible'?'reduce':'no-preference'});
  if(mode==='slow-host')await ctx.addInitScript(k=>localStorage.setItem(k,JSON.stringify({rate:2,progress:5})),save);
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
  await page.clock.install({time:new Date('2026-12-18T11:00:00Z')});
  const get=async n=>Number(await page.locator('.buck-clockwork').getAttribute('data-buck-'+n));
  const pulse=async(ms=20)=>page.clock.runFor(ms);
  const eq=async(n,v)=>{for(let j=0;j<100;j++){if(await get(n)===v)return;await pulse();}assert.equal(await get(n),v,n);};
  const ctrl=bit=>page.locator('[data-buck-control="'+bit+'"]');
  const go=async()=>{const server=page.waitForResponse(r=>r.url().endsWith(path+'core.wasm')&&r.ok());
   await page.goto(address+(trial?'?trial=1':'?local=1')+(hold?'&host=1':'')+(mode==='idle'?'&mute=1':''));
   await server;
  };
  await go();
  await page.locator('[data-buck-phase]').waitFor();
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+28));
  const unit=page.locator('.buck-clockwork'),board=unit.locator('canvas'),out=board.locator('..');
  const lcd=await board.boundingBox(),caseB=await unit.locator('.arduboy-case-well').boundingBox();
  assert.ok(lcd&&caseB);assert.ok(Math.abs(lcd.width/lcd.height-2)<.02);
  const nearest=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,w:innerWidth}));
  assert.ok(nearest.scroll<=nearest.w);
  for(const bit of [1,2,4,8,16,32]){const c=await ctrl(bit).boundingBox();assert.ok(c&&c.width>=43.8&&c.height>=43.8,bit+' not 44 px');}
  if(height<460){assert.ok(Math.abs(lcd.x+lcd.width/2-(caseB.x+caseB.width/2))<16,'LCD horizontally centered');}
  const evidence=async state=>{if(proof)await page.screenshot({path:join(proof,mode+'-'+width+'x'+height+'-'+state+'.png')});};
  const tap=async bit=>{
   if(touch){const b=await ctrl(bit).boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);}
   else await page.keyboard.press(key[bit]);
   await pulse(20);
  };
  const prompt=async()=>{
   for(let i=0;i<110;i++){let v=await get('prompt');if([1,2,4,8,16,32].includes(v))return v;await pulse(16);}
   throw Error('No real on-screen signal; phase '+await get('phase')+' elapsed '+await get('elapsed')+'; errors: '+errors.join('; '));
  };
  const pixels=()=>board.evaluate(node=>node.toDataURL());
  const caption=unit.getByRole('status');
  if(mode==='campaign'){
   await eq('phase',0);const initial=await pixels();
   await evidence('cover');
   await page.locator('#language').click({force:true});await pulse(40);
   assert.notEqual(await pixels(),initial);assert.equal(await unit.getAttribute('lang'),'en');
   await page.locator('#language').click({force:true});await pulse(40);
   assert.equal(await pixels(),initial);
   await unit.focus();await tap(16);let sig=await prompt();
   assert.equal(await get('window'),1300);
   assert.ok((await caption.innerText()).includes(expected[sig]??(sig===16?'A':'B')));
   const image=await pixels();
   await page.locator('#tint').click({force:true});await pulse(32);assert.notEqual(await pixels(),image);
   await evidence('first-signal');
   await unit.focus();await tap(sig===1?2:1);await eq('strikes',1);
   for(let i=0;i<8;i++){sig=await prompt();await tap(sig);}
   await eq('hits',8);await eq('strikes',0);
   for(let i=0;i<2;i++){sig=await prompt();await tap(sig);}
   await eq('phase',3);await eq('progress',1);await evidence('clear');
   const record=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);
   assert.equal(record.progress,1);assert.ok(record.best[0]>0);
   for(const name of names.filter(x=>x.endsWith('.txt'))){
    let link=unit.locator('a[href$="'+name+'"]');assert.equal(await link.count(),1);
    let r=await page.request.get(await link.getAttribute('href'));assert.ok(r.ok());assert.deepEqual(await r.body(),blobs[name]);
   }
   const fetchAgain=page.waitForResponse(r=>r.url().endsWith(path+'core.wasm')&&r.ok());
   await page.reload();await fetchAgain;await pulse(90);await eq('phase',0);await eq('stage',1);
   await tap(16);await prompt();await eq('goal',12);assert.ok(await out.getAttribute('class'));
  }else if(mode==='accessible'){
   await eq('phase',0);const select=unit.getByRole('combobox',{name:'おす じかん'});
   await select.selectOption('2');await pulse(25);await eq('rate',2);
   // Focus-clearing must not make the test-only focus the owner of keyboard input.
   await unit.focus();await tap(16);let sig=await prompt();
   assert.equal(await get('window'),3050);
   const button=ctrl(sig);await button.focus();
   await page.keyboard.press('Enter');await pulse(40);await eq('hits',1);
   sig=await prompt();assert.ok((await caption.textContent()).includes('あいず'));
   assert.ok((await ctrl(sig).getAttribute('aria-label')).length>0);
   await evidence('reduced-motion');
   const d=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);assert.equal(d.rate,2);
  }else if(mode==='win'){
   for(let i=0;i<8;i++){
    const sig=await prompt();
    if(!i){assert.equal(await get('window'),1300);await evidence('prompt');}
    await tap(sig);
   }
   await eq('phase',3);await eq('hits',8);await evidence('result');
   const p=await page.evaluate(()=>window.proof);assert.equal(p.ready,1);assert.deepEqual(p.verdict,[true]);assert.ok(p.heard>0);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),save),null);
  }else if(mode==='idle'){
   await prompt();await pulse(7200);await eq('phase',4);await eq('hits',0);await eq('qualified',0);
   const p=await page.evaluate(()=>window.proof);assert.equal(p.ready,0);assert.deepEqual(p.verdict,[false]);assert.equal(p.heard,0);
   await evidence('idle-loss');
  }else if(mode==='slow-host'){
   let seen=await prompt();await eq('window',3050);
   for(let i=0;i<7;i++){
    seen=await prompt();
    const now=await get('age'),win=await get('window');
    await pulse(win-now-80);await tap(seen);
   }
   for(let i=0;i<60&&await get('phase')!==5;i++)await pulse(200);
   await eq('phase',5);await eq('hits',7);await eq('qualified',1);
   const p=await page.evaluate(()=>window.proof);assert.equal(p.ready,1);assert.deepEqual(p.verdict,[]);
   const record=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);assert.deepEqual(record,{rate:2,progress:5});
   await evidence('host-time');
  }else{
   const first=await prompt();
   await page.locator('#pause').click({force:true});await pulse(80);
   const before=await get('elapsed');await pulse(1700);assert.equal(await get('elapsed'),before);
   await page.locator('#pause').click({force:true});await pulse(50);
   assert.equal(await prompt(),first);
   for(let i=0;i<3;i++){const sig=await prompt();await tap(sig===1?2:1);}
   await eq('phase',4);await eq('strikes',3);
   const p=await page.evaluate(()=>window.proof);assert.equal(p.ready,1);assert.deepEqual(p.verdict,[false]);
   await evidence('wrong-loss');
  }
  assert.deepEqual(errors,[]);
  await ctx.close();console.log('PASS Buck Off real cabinet',mode,width,height);
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
