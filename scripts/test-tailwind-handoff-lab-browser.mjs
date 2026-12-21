import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {courses} from './fixtures/tailwind-handoff-lab-courses.mjs';
const root='/math-rogue/',folder='public/arcade/tailwind-handoff-lab/',save='learning-rogue:tailwind-handoff-lab:v1';
const scratch=await mkdtemp(join(tmpdir(),'tailwind-browser-')),bundle=join(scratch,'fixture.mjs'),out=process.env.TAILWIND_PROOF;
const fixture=[
 "import React,{useLayoutEffect,useState} from 'react';", "import {createRoot} from 'react-dom/client';",
 "import {TailwindHandoffLab} from './src/mini-games/after-school-rush/pocket/tailwind-handoff-lab/TailwindHandoffLab';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), trial=q.has('trial');",
 "window.proof={found:0,outcomes:[],scores:[],sfx:[],master:.42};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.proof.master}));",
 "const buses=[],conn=AudioNode.prototype.connect,orig=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(target,...rest){ if(target instanceof AudioDestinationNode&&this instanceof GainNode)buses.push(this);return conn.call(this,target,...rest);};",
 "OscillatorNode.prototype.start=function(...args){window.proof.sfx.push(buses.filter(x=>x.context===this.context).map(x=>x.gain.value));return orig.apply(this,args);};",
 "function Fixture(){const [locale,loc]=useState('HIRAGANA'),[theme,ink]=useState('pocket'),[ended,finish]=useState(false);",
 "useLayoutEffect(()=>{document.getElementById('back')?.focus();scope.setAudible(true);},[]);",
 "return <><nav><button id='lang' onClick={()=>loc(locale==='ENGLISH'?'HIRAGANA':'ENGLISH')}>LANG</button><button id='ink' onClick={()=>ink(theme==='pocket'?'original':'pocket')}>INK</button><button id='mute' onClick={()=>{window.proof.master=window.proof.master?0:.42;scope.refresh();}}>MUTE</button><button id='host' onClick={()=>finish(true)}>TIME</button></nav>",
 "<main data-asr-full-player>{!trial&&<button data-asr-library-back id='back' onClick={()=>{document.body.dataset.back='yes';}}>Library</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><TailwindHandoffLab embedded={trial} languageMode={locale} palette={theme} hostTimedOut={ended} hostOwnsDeadline={q.has('host')} getSfxLevel={()=>window.proof.master} onScore={v=>window.proof.scores.push(v)} onPlayable={()=>window.proof.found++} onTrialEnd={trial?win=>window.proof.outcomes.push(win):undefined}/></PocketNativeAudioContext.Provider></main></>;}",
 "createRoot(document.getElementById('root')).render(<Fixture/>);",
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,bundle:true,format:'esm',platform:'browser',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const paths=new Map([[root+'fixture.mjs',[bundle,'text/javascript']],[root+'fixture.css',[join(scratch,'fixture.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/tailwind-handoff-lab/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(path===root){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#1d2b35}main{min-height:100dvh;display:grid;align-content:center}nav{position:absolute;top:0;left:0;z-index:2}#back{position:absolute;top:0;right:0;z-index:2}</style><link rel="stylesheet" href="fixture.css"><div id="root"></div><script type="module" src="fixture.mjs"></script>');}
 try{const [name,mime]=paths.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(name));}
 catch{res.statusCode=404;res.end('missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 if(out)await mkdir(out,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+root;
 for(const [width,height,touch,kind] of [[1280,800,false,'full'],[844,390,true,'full-mute'],[390,844,true,'short-win'],[568,320,true,'short-earned'],[320,568,true,'short-wrong'],[414,896,true,'short-host'],[360,740,true,'short-preview']]){
  const trial=kind.startsWith('short'),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
  await page.goto(base+(trial?'?trial=1':'')+(kind==='short-host'?'&host=1':''),{waitUntil:'domcontentloaded'});
  const host=page.locator('.tailwind-handoff-lab'),canvas=host.locator('canvas'),caption=host.locator('figcaption');
  const attr=n=>host.getAttribute('data-tailwind-'+n);const val=async n=>{const x=await attr(n);assert.match(x??'',/^-?\d+$/,kind+' missing '+n);return +x;};
  const control=n=>host.locator('[data-tailwind-control="'+n+'"]');const state=()=>page.evaluate(()=>window.proof);
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),save);
  const shot=async n=>{if(out)await host.screenshot({path:join(out,kind+'-'+width+'x'+height+'-'+n+'.png')});};
  async function wait(k,v){for(let i=0;i<120;i++){if(await attr(k)===String(v))return;await page.clock.runFor(30);}throw Error(kind+' expected '+k+' '+v+' got '+await attr(k));}
  const kb={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  async function box(n){
   const a=control(n),b=await a.boundingBox();assert.ok(b&&b.width>=44&&b.height>=44,kind+' control '+n+' '+JSON.stringify(b));
   assert.ok(await a.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
   return b;
  }
  async function tap(n,hold=57){
   if(touch){const b=await box(n);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:n}]});
    await page.clock.runFor(hold);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await page.keyboard.down(kb[n]);await page.clock.runFor(hold);await page.keyboard.up(kb[n]);}
   await page.clock.runFor(46);
  }
  async function select(n){
   for(let i=0;i<3&&await val('choice')!==n;i++)await tap(2);
   assert.equal(await val('choice'),n);
  }
  async function send(n){await select(n);await tap(16);}
  async function steps(sequence){for(const c of sequence)if(c==='B')await tap(32);else await send(Number(c));}
  async function holdAcrossSelector(){
   await select(1);
   if(touch){
    const a=await box(16),r=await box(2);
    const A={x:a.x+a.width/2,y:a.y+a.height/2,id:16},R={x:r.x+r.width/2,y:r.y+r.height/2,id:2};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[A]});
    await page.clock.runFor(400);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[A,R]});
    await page.clock.runFor(555);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await page.keyboard.down('z');await page.clock.runFor(435);
    await page.keyboard.down('ArrowRight');await page.clock.runFor(90);await page.keyboard.up('ArrowRight');
    for(let i=0;i<5;i++){await page.keyboard.down('z');await page.clock.runFor(82);}
    await page.keyboard.up('z');
   }
   await page.clock.runFor(75);
   assert.equal(await val('choice'),2);
   assert.equal(await val('station'),1,'held A commits exactly one handoff even after the pace selector changes');
   assert.equal(await val('pass'),1);assert.equal(await val('charge'),4);
  }
  await wait('scene',trial?'board':'title');
  if(!trial)assert.ok(await page.locator('#back').evaluate(e=>e===document.activeElement),'asynchronous boot did not steal Back');
  assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[128,64]);
  const b=await canvas.boundingBox();assert.ok(b&&Math.abs(b.width/b.height-2)<.04&&Math.abs(b.x+b.width/2-width/2)<3,kind+' centered LCD '+JSON.stringify(b));
  for(const n of [1,2,4,8,16,32])await box(n);
  if(!trial){
   const pic=()=>canvas.evaluate(c=>c.toDataURL()),kana=await pic();
   await page.locator('#lang').click({force:true});await page.clock.runFor(80);assert.match(await caption.textContent(),/choose a relay/);
   assert.notEqual(await pic(),kana,'kana and English produce different LCD pixels');
   await page.locator('#lang').click({force:true});await page.clock.runFor(80);
   await page.locator('#ink').click({force:true});await page.clock.runFor(80);assert.notEqual(await pic(),kana);
   await host.focus();await shot('title');await tap(16,435);await wait('scene','choose');await tap(16,435);await wait('scene','board');
   assert.equal(await val('station'),0);assert.equal(await val('charge'),courses[0].charge);
   if(kind==='full-mute')await page.locator('#mute').click({force:true});
   await host.focus();await holdAcrossSelector();
   if(kind==='full-mute'){assert.deepEqual((await state()).sfx,[]);await page.locator('#mute').click({force:true});await host.focus();}
   await shot('course');await steps(courses[0].input.slice(1));
   await wait('phase',1);assert.match(await caption.textContent(),/Aで つぎ/);
   assert.deepEqual(await saved(),{unlocked:2,best:512});
   const notes=(await state()).sfx;assert.ok(notes.length>0);
   assert.ok(notes.some(n=>n.length===1&&Math.abs(n[0]-.42)<.000001));
   assert.ok(notes.every(n=>n.every(g=>g===0||Math.abs(g-.42)<.000001)),'no BGM gain on native sounds');
   const copy=await page.request.get(base+'arcade/tailwind-handoff-lab/COPYING.txt');
   assert.ok(copy.ok());assert.equal(await copy.text(),await readFile(folder+'COPYING.txt','utf8'));
   await shot('full-clear');await page.reload({waitUntil:'domcontentloaded'});await wait('open',2);
   assert.ok(await page.locator('#back').evaluate(e=>e===document.activeElement));
   await page.locator('#back').click({force:true});assert.equal(await page.locator('body').getAttribute('data-back'),'yes');
   await host.focus();await tap(16);await wait('scene','choose');await tap(2);await wait('stage',1);await tap(16);await wait('scene','board');
   assert.equal(await val('partner'),courses[1].gates[0][0]);
   await host.getByRole('button',{name:'ゲームのおと'}).click({force:true});await host.focus();const count=(await state()).sfx.length;
   await send(1);assert.equal((await state()).sfx.length,count);
  }else if(kind==='short-win'||kind==='short-earned'){
   assert.equal((await state()).found,0);await select(1);
   assert.equal(await val('gap'),1);assert.equal(await val('wind'),2);assert.equal((await state()).found,0,'a revealed correct preview does not discover anything');
   await tap(16);await wait('pass',1);assert.equal(await val('last-gap'),1);
   assert.equal((await state()).found,1);await shot('trial-course');
   if(kind==='short-win'){
    await steps(courses[8].input.slice(1));await wait('phase',1);await wait('pass',3);assert.deepEqual((await state()).outcomes,[true]);
    assert.equal(await caption.textContent(),'リレー せいこう！');
   }else{
    await page.clock.runFor(21000);await wait('phase',2);assert.deepEqual((await state()).outcomes,[false]);assert.equal(await caption.textContent(),'じかんぎれ。');
   }
   assert.equal((await state()).found,1);assert.equal(await saved(),null);assert.doesNotMatch(await caption.textContent(),/Aで|Bで/);await shot('trial-result');
  }else{
   if(kind==='short-wrong'){
    await tap(32);assert.equal(await val('refill'),0);await select(2);assert.equal(await val('gap'),5);await tap(16);
    await wait('phase',3);assert.equal(await val('last'),2);assert.equal(await val('pass'),0);assert.deepEqual((await state()).outcomes,[false]);
   }else if(kind==='short-preview'){
    await select(1);assert.equal(await val('gap'),1);assert.equal(await val('station'),0);
    await page.clock.runFor(21000);await wait('phase',2);assert.deepEqual((await state()).outcomes,[false]);
   }else{
    assert.equal(await val('station'),0);await page.locator('#host').click({force:true});await page.clock.runFor(85);
    await wait('phase',2);assert.deepEqual((await state()).outcomes,[]);
   }
   assert.equal((await state()).found,0);assert.equal(await saved(),null);
   assert.equal(await caption.textContent(),kind==='short-wrong'?'バトンが とどかなかった。':'じかんぎれ。');
   assert.doesNotMatch(await caption.textContent(),/Aで|Bで/);await shot('no-discovery');
  }
  assert.deepEqual(errors,[]);console.log('PASS real',kind,width,height);await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
