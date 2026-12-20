import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const proof=process.env.SUN_PROOF,scratch=await mkdtemp(join(tmpdir(),'sunbeam-browser-'));
const root='/math-rogue/',folder='public/arcade/sunbeam-sums/',bundle=join(scratch,'sun.mjs');
const save='learning-rogue:sunbeam-sums:v1';
const fixture=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {SunbeamSums} from './src/mini-games/after-school-rush/pocket/sunbeam-sums/SunbeamSums';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), trial=q.has('trial');",
 "window.sun={found:0,outcomes:[],scores:[],notes:[],audible:true};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.sun.audible ? .43 : 0})), branches=[];",
 "const connect=AudioNode.prototype.connect, start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(target,...args){if(target instanceof AudioDestinationNode&&this instanceof GainNode)branches.push(this);return connect.call(this,target,...args);};",
 "OscillatorNode.prototype.start=function(...args){window.sun.notes.push({p:this.frequency.value,gains:branches.filter(b=>b.context===this.context).map(b=>b.gain.value)});return start.apply(this,args);};",
 "function Fixture(){",
 "const [locale,L]=useState('HIRAGANA'),[palette,I]=useState('pocket'),[pause,P]=useState(false);",
 "const b=useRef(null);",
 "useLayoutEffect(()=>{if(b.current)b.current.focus();},[]);",
 "useLayoutEffect(()=>scope.setAudible(!pause),[pause]);",
 "return <><nav className='fixture-tools'><button id='lang' onClick={()=>L(locale==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>LANG</button><button id='ink' onClick={()=>I(palette==='pocket'?'original':'pocket')}>INK</button><button id='freeze' onClick={()=>P(!pause)}>FREEZE</button><button id='se' onClick={()=>{window.sun.audible=!window.sun.audible;scope.refresh();}}>SE</button></nav>",
 "<div data-asr-full-player>{!trial&&<button id='return' data-asr-library-back ref={b}>Library</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><SunbeamSums embedded={trial} paused={pause} languageMode={locale} palette={palette}",
 "hostOwnsDeadline={q.has('host')} getSfxLevel={()=>window.sun.audible ? .43 : 0} onPlayable={()=>window.sun.found++}",
 "onTrialEnd={trial?win=>window.sun.outcomes.push(win):undefined} onScore={points=>window.sun.scores.push(points)}/></PocketNativeAudioContext.Provider></div></>;",
 "}",
 "createRoot(document.getElementById('root')).render(<Fixture/>);"
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const paths=new Map([[root+'sun.mjs',[bundle,'text/javascript']],[root+'sun.css',[join(scratch,'sun.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/sunbeam-sums/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const http=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===root){res.setHeader('Content-Type','text/html');return res.end(
  '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b262e}#root{min-height:100dvh;display:grid;align-content:center}#return{position:absolute;top:0;right:0;z-index:2}.fixture-tools{position:absolute;top:0;left:0;z-index:2}</style><link rel="stylesheet" href="sun.css"><div id="root"></div><script type="module" src="sun.mjs"></script>');}
 try{const [name,mime]=paths.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(name));}catch{res.statusCode=404;res.end('Missing');}
});await new Promise(r=>http.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox']});
 const url='http://127.0.0.1:'+http.address().port+root;
 for(const [width,height,touch,kind] of [[1280,800,false,'full'],[844,390,true,'full-mute'],[390,844,true,'short-win'],
  [568,320,true,'earned-timeout'],[320,568,true,'false-timeout'],[414,896,true,'idle-host']]){
  const trial=!kind.startsWith('full');
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  page.setDefaultTimeout(12000);const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:04Z'));
  await page.goto(url+(trial?'?trial=1':'')+(kind==='idle-host'?'&host=1':''),{waitUntil:'domcontentloaded'});
  const host=page.locator('.sunbeam-sums'),canvas=host.locator('canvas'),caption=host.locator('figcaption');
  const attr=n=>host.getAttribute('data-sun-'+n),control=n=>host.locator('[data-sun-control="'+n+'"]');
  const val=async k=>{const raw=await attr(k);assert.ok(raw!==null&&/^-?\d+$/.test(raw),kind+' missing field '+k);return Number(raw);};
  const state=()=>page.evaluate(()=>window.sun);
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),save);
  const shot=async name=>{if(proof)await host.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+name+'.png')});};
  async function wait(k,v,frames=200){
   for(let i=0;i<frames;i++){if(await attr(k)===String(v))return;await page.clock.runFor(31);}
   throw Error(kind+' expected '+k+' '+v+' got '+await attr(k));
  }
  async function seeInput(n){
   const el=control(n),box=await el.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44,kind+' cabinet target '+n+' '+JSON.stringify(box));
   assert.ok(await el.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),kind+' hit target accessible');
   return box;
  }
  const kb={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  async function tap(n){
   if(touch){const b=await seeInput(n);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:n}]});
    await page.clock.runFor(55);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else {await page.keyboard.down(kb[n]);await page.clock.runFor(55);await page.keyboard.up(kb[n]);}
   await page.clock.runFor(45);
  }
  async function solve(correct){
   const op=await val('op'),a=await val('a'),b=await val('b'),answer=[a+b,a-b,a*b,a/b][op];
   const options=(await attr('options')).split(',').map(Number);
   assert.equal(options.length,5);assert.equal(new Set(options).size,5);assert.ok(options.includes(answer));
   const index=options.findIndex(v=>correct?v===answer:v!==answer);
   for(let i=0;i<6&&await val('choice')!==index;i++)await tap(2);
   assert.equal(await val('choice'),index);
   const before=await val('time'),wins=await val('correct'),wrong=await val('wrong'),q=await val('question');
   await tap(16);await wait(correct?'correct':'wrong',(correct?wins:wrong)+1);
   if(correct)assert.ok(await val('time')>=Math.min(before+135,await val('max'))-7,kind+' checks bounded real recovery');
   else {assert.ok(await val('time')<before);assert.equal(await val('gain'),0);}
   if(await val('phase')===0)await wait('question',q+1);return await val('phase');
  }
  await wait('scene',trial?'room':'title');
  if(!trial)assert.equal(await page.locator('#return').evaluate(e=>e===document.activeElement),true,'asynchronous boot leaves Back focused');
  if(!trial)await host.focus();
  assert.deepEqual(await canvas.evaluate(e=>[e.width,e.height]),[128,64]);
  const box=await canvas.boundingBox();assert.ok(box&&Math.abs(box.width/box.height-2)<.03&&Math.abs(box.x+box.width/2-width/2)<=2.5,kind+' centered 2:1 '+JSON.stringify(box));
  for(const n of [1,2,4,8,16,32])await seeInput(n);
  if(kind==='full'||kind==='full-mute'){
   const image=()=>canvas.evaluate(e=>e.toDataURL());
   const kana=await image();await page.locator('#lang').click({force:true});await page.clock.runFor(90);
   assert.match(await caption.textContent(),/choose a room/i);assert.notEqual(await image(),kana,'in-LCD locale changes display pixels');
   await page.locator('#lang').click({force:true});await page.clock.runFor(90);
   const palette=await image();await page.locator('#ink').click({force:true});await page.clock.runFor(90);assert.notEqual(await image(),palette);
   assert.match(await caption.textContent(),/へやを えらぶ/);
   await shot('title');await host.focus();await tap(16);await wait('scene','library');await tap(16);await wait('scene','room');
   if(kind==='full-mute'){await page.locator('#se').click({force:true});await host.focus();await solve(true);
    assert.equal((await state()).notes.length,0,'muted scope does not schedule audible sounds');
    await page.locator('#se').click({force:true});await host.focus();}
   else {await solve(false);assert.equal(await val('correct'),0);}
   const tick=await val('tick');await page.locator('#freeze').click({force:true});await page.clock.runFor(620);
   assert.ok((await val('tick'))<=tick+2,'external host pause stops time');
   await page.locator('#freeze').click({force:true});await host.focus();await shot('arithmetic');
   if(kind==='full'){
    await tap(32);await wait('cut',1);const t=await val('time');
    await page.clock.runFor(540);assert.equal(await val('time'),t);
    await tap(32);await wait('cut',0);
   }
   while(await val('phase')===0)await solve(true);
   assert.equal(await val('phase'),1);assert.match(await caption.textContent(),/Aで つぎ/);
   assert.deepEqual(await read(),{unlocked:2,best:400});
   assert.equal((await state()).scores.at(-1),400);
   const notes=(await state()).notes;assert.ok(notes.length>0);
   assert.ok(notes.every(n=>n.gains.length===1&&Math.abs(n.gains[0]-.43)<.000001),'only one scoped native effect bus');
   const copy=await page.request.get(url+'arcade/sunbeam-sums/COPYING.txt');
   assert.ok(copy.ok());assert.equal(await copy.text(),await readFile(folder+'COPYING.txt','utf8'));
   assert.ok(await host.getByRole('link',{name:'MIT'}).isVisible());
   await shot('clear');await tap(16);await wait('stage',1);assert.equal(await val('op'),1);
   await page.reload({waitUntil:'domcontentloaded'});await wait('open',2);assert.equal(await page.locator('#return').evaluate(e=>e===document.activeElement),true);
   await host.focus();await tap(16);await wait('scene','library');await tap(2);await wait('selection',1);await tap(16);
   await wait('stage',1);assert.equal(await val('op'),1);
   if(kind==='full-mute'){
    const s=await state();await host.getByRole('button',{name:'ゲームのおと'}).click({force:true});await host.focus();
    await solve(true);assert.equal((await state()).notes.length,s.notes.length,'cabinet mute leaves gameplay active');
   }
  }else if(kind==='short-win'){
   await page.clock.runFor(1400);assert.equal(await val('correct'),0);
   await solve(true);assert.equal((await state()).found,1);assert.ok(await val('gain')>=30);
   await shot('trial');await solve(false);assert.equal((await state()).found,1);
   await solve(true);await solve(true);await wait('phase',1);
   assert.deepEqual((await state()).outcomes,[true]);assert.deepEqual((await state()).scores,[300]);assert.equal((await state()).found,1);
   assert.equal(await caption.textContent(),'3もん せいかい！');assert.equal(await read(),null);
   assert.doesNotMatch(await caption.textContent(),/Aで|Bで/);await shot('short-clear');
  }else {
   if(kind==='earned-timeout'){await solve(true);assert.equal((await state()).found,1);}
   if(kind==='false-timeout'){await tap(2);assert.equal((await state()).found,0);await solve(false);assert.equal(await val('wrong'),1);}
   for(let i=0;i<20&&await val('phase')===0;i++)await page.clock.runFor(2000);
   await wait('phase',2);
   const s=await state();assert.equal(s.found,kind==='earned-timeout'?1:0);
   assert.deepEqual(s.outcomes,kind==='idle-host'?[]:[false]);assert.equal(await val('time'),0);
   assert.equal(await caption.textContent(),'じかんぎれ。');assert.equal(await read(),null);await shot('time-up');
  }
  assert.equal(requests.filter(u=>u.endsWith('core.wasm')).length,kind.startsWith('full')?2:1);
  assert.deepEqual(errors,[]);await page.close();
  console.log(kind,width,height,'PASS');
 }
}finally{await browser?.close();http.close();await rm(scratch,{recursive:true,force:true});}
