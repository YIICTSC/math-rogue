import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {courts} from './fixtures/ribbon-duet-courts.mjs';
const root='/math-rogue/',folder='public/arcade/ribbon-duet/',save='learning-rogue:ribbon-duet:v1';
const scratch=await mkdtemp(join(tmpdir(),'duet-browser-')),bundle=join(scratch,'fixture.mjs'),out=process.env.DUET_PROOF;
const fixture=[
 "import React,{useLayoutEffect,useState} from 'react';", "import {createRoot} from 'react-dom/client';",
 "import {RibbonDuet} from './src/mini-games/after-school-rush/pocket/ribbon-duet/RibbonDuet';",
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
 "<PocketNativeAudioContext.Provider value={scope}><RibbonDuet embedded={trial} languageMode={locale} palette={theme} hostTimedOut={ended} hostOwnsDeadline={q.has('host')} getSfxLevel={()=>window.proof.master} onScore={v=>window.proof.scores.push(v)} onPlayable={()=>window.proof.found++} onTrialEnd={trial?win=>window.proof.outcomes.push(win):undefined}/></PocketNativeAudioContext.Provider></main></>;}",
 "createRoot(document.getElementById('root')).render(<Fixture/>);",
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,bundle:true,format:'esm',platform:'browser',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const paths=new Map([[root+'fixture.mjs',[bundle,'text/javascript']],[root+'fixture.css',[join(scratch,'fixture.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/ribbon-duet/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
  const host=page.locator('.ribbon-duet'),canvas=host.locator('canvas'),caption=host.locator('figcaption');
  const attr=n=>host.getAttribute('data-duet-'+n);const val=async n=>{const x=await attr(n);assert.match(x??'',/^-?\d+$/,kind+' missing '+n);return +x;};
  const control=n=>host.locator('[data-duet-control="'+n+'"]');const state=()=>page.evaluate(()=>window.proof);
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
  const assertInto=async(expected,wanted)=>{
   await wait('cue',expected); assert.equal(await val('form'),wanted);
   await wait('window',1);
   await tap(wanted,28);
  };
  const cycle=async(wanted)=>{
   for(let i=0;i<100;i++){if(await val('at')>=wanted)return;await page.clock.runFor(30);}throw Error('could not reach beat '+wanted);
  };
  async function acrossChoose(){
   if(touch){
    const b=await box(16);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:16}]});
    await page.clock.runFor(575);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await page.keyboard.down('z');await page.clock.runFor(250);await page.keyboard.down('z');await page.clock.runFor(350);await page.keyboard.up('z');
   }
   await page.clock.runFor(90);
   await wait('scene','choose');
  }
  await wait('scene',trial?'board':'title');
  if(!trial)assert.ok(await page.locator('#back').evaluate(e=>e===document.activeElement),'asynchronous boot did not steal Back');
  assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[128,64]);
  const b=await canvas.boundingBox();assert.ok(b&&Math.abs(b.width/b.height-2)<.04&&Math.abs(b.x+b.width/2-width/2)<3,kind+' centered LCD '+JSON.stringify(b));
  for(const n of [1,2,4,8,16,32])await box(n);
  if(!trial){
   const pic=()=>canvas.evaluate(c=>c.toDataURL()),kana=await pic();
   await page.locator('#lang').click({force:true});await page.clock.runFor(80);assert.match(await caption.textContent(),/choose a court/);
   assert.notEqual(await pic(),kana,'kana and English change LCD pixels');
   await page.locator('#lang').click({force:true});await page.clock.runFor(80);
   await page.locator('#ink').click({force:true});await page.clock.runFor(80);assert.notEqual(await pic(),kana);
   await host.focus();await shot('title');await acrossChoose();await tap(16);await wait('scene','board');
   assert.equal(await val('stamps'),0);assert.equal(await val('event'),0,'A expanding the selector must not play the first cue');
   if(kind==='full-mute'){await page.locator('#mute').click({force:true});await host.focus();}
   for(const [idx,cue] of courts[1].entries()){
    await assertInto(idx,cue[0]);await wait('stamps',idx+1);
    if(kind==='full-mute'&&idx===0){assert.deepEqual((await state()).sfx,[]);await page.locator('#mute').click({force:true});await host.focus();}
    if(idx===1)await shot('court');
   }
   await wait('phase',1);assert.match(await caption.textContent(),/Aで つぎ/);assert.deepEqual(await saved(),{unlocked:2,best:650});
   const notes=(await state()).sfx;assert.ok(notes.length>0);
   assert.ok(notes.some(n=>n.length===1&&Math.abs(n[0]-.42)<.000001));
   assert.ok(notes.every(n=>n.every(g=>g===0||Math.abs(g-.42)<.000001)),'only native game SFX use the destination');
   const copy=await page.request.get(base+'arcade/ribbon-duet/COPYING.txt');
   assert.ok(copy.ok());assert.equal(await copy.text(),await readFile(folder+'COPYING.txt','utf8'));
   await shot('full-clear');await page.reload({waitUntil:'domcontentloaded'});await wait('open',2);
   assert.ok(await page.locator('#back').evaluate(e=>e===document.activeElement));
   await page.locator('#back').click({force:true});assert.equal(await page.locator('body').getAttribute('data-back'),'yes');
   await host.focus();await tap(16);await wait('scene','choose');await tap(2);await wait('stage',1);await tap(16);await wait('scene','board');
   assert.equal(await val('form'),courts[2][0][0]);
   await host.getByRole('button',{name:'ゲームのおと'}).click({force:true});await host.focus();const count=(await state()).sfx.length;
   await assertInto(0,courts[2][0][0]);await wait('stamps',1);assert.equal((await state()).sfx.length,count);
  }else if(kind==='short-win'||kind==='short-earned'){
   assert.equal((await state()).found,0);
   await assertInto(0,courts[0][0][0]);
   assert.equal(await val('pending'),16);
   assert.equal((await state()).found,0,'a visually timed input is not earned until actually synced');
   await wait('stamps',1);assert.equal((await state()).found,1);await shot('trial-court');
   if(kind==='short-win'){
    await assertInto(1,courts[0][1][0]);await wait('stamps',2);
    await assertInto(2,courts[0][2][0]);await wait('stamps',3);
    await wait('phase',1);assert.deepEqual((await state()).outcomes,[true]);assert.equal(await caption.textContent(),'デュエット せいこう！');
   }else{
    await page.clock.runFor(9000);await wait('phase',3);assert.deepEqual((await state()).outcomes,[false]);assert.equal(await caption.textContent(),'もうすこしで せいこう！');
   }
   assert.equal((await state()).found,1);assert.equal(await saved(),null);assert.doesNotMatch(await caption.textContent(),/Aで|Bで/);
   assert.ok((await state()).sfx.length>0);
   await shot('trial-result');
  }else{
   if(kind==='short-wrong'){
    await wait('window',1);await tap(32);await wait('event',3);
    await page.clock.runFor(9000);await wait('phase',3);assert.deepEqual((await state()).outcomes,[false]);
   }else if(kind==='short-preview'){
    await cycle(9);await tap(16,1700);assert.equal(await val('event'),3);
    await page.clock.runFor(9000);await wait('phase',3);assert.deepEqual((await state()).outcomes,[false]);
   }else{
    assert.equal(await val('stamps'),0);await page.locator('#host').click({force:true});await page.clock.runFor(85);
    await wait('phase',2);assert.deepEqual((await state()).outcomes,[]);
    assert.deepEqual((await state()).sfx,[]);
   }
   assert.equal((await state()).found,0);assert.equal(await saved(),null);
   assert.equal(await caption.textContent(),kind==='short-host'?'じかんぎれ。':'もうすこしで せいこう！');
   assert.doesNotMatch(await caption.textContent(),/Aで|Bで/);await shot('no-discovery');
  }
  assert.deepEqual(errors,[]);console.log('PASS real',kind,width,height);await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
