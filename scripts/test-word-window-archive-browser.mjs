import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {wordRiddles as riddles} from './fixtures/word-window-riddles.mjs';
const proof=process.env.WORD_PROOF,scratch=await mkdtemp(join(tmpdir(),'word-window-browser-'));
const root='/math-rogue/',folder='public/arcade/word-window-archive/',bundle=join(scratch,'word-window.mjs');
const save='learning-rogue:word-window-archive:v1';
const fixture=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {WordWindowArchive} from './src/mini-games/after-school-rush/pocket/word-window-archive/WordWindowArchive';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), trial=q.has('trial');",
 "window.wordWindow={found:0,outcomes:[],scores:[],notes:[],audible:true};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.wordWindow.audible ? .43 : 0})), branches=[];",
 "const connect=AudioNode.prototype.connect, start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(target,...args){if(target instanceof AudioDestinationNode&&this instanceof GainNode)branches.push(this);return connect.call(this,target,...args);};",
 "OscillatorNode.prototype.start=function(...args){window.wordWindow.notes.push({p:this.frequency.value,gains:branches.filter(b=>b.context===this.context).map(b=>b.gain.value)});return start.apply(this,args);};",
 "function Fixture(){",
 "const [locale,L]=useState('HIRAGANA'),[palette,I]=useState('pocket'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "const b=useRef(null);",
 "useLayoutEffect(()=>{if(b.current)b.current.focus();},[]);",
 "useLayoutEffect(()=>scope.setAudible(!pause),[pause]);",
 "return <><nav className='fixture-tools'><button id='lang' onClick={()=>L(locale==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>LANG</button><button id='ink' onClick={()=>I(palette==='pocket'?'original':'pocket')}>INK</button><button id='freeze' onClick={()=>P(!pause)}>FREEZE</button><button id='cut' onClick={()=>{C(true);P(true);}}>HOST CUT</button><button id='se' onClick={()=>{window.wordWindow.audible=!window.wordWindow.audible;scope.refresh();}}>SE</button></nav>",
 "<div data-asr-full-player>{!trial&&<button id='return' data-asr-library-back ref={b}>Library</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><WordWindowArchive embedded={trial} paused={pause} languageMode={locale} palette={palette}",
 "hostOwnsDeadline={q.has('host')} hostTimedOut={cut} getSfxLevel={()=>window.wordWindow.audible ? .43 : 0} onPlayable={()=>window.wordWindow.found++}",
 "onTrialEnd={trial?win=>window.wordWindow.outcomes.push(win):undefined} onScore={points=>window.wordWindow.scores.push(points)}/></PocketNativeAudioContext.Provider></div></>;",
 "}",
 "createRoot(document.getElementById('root')).render(<Fixture/>);"
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const paths=new Map([[root+'word-window.mjs',[bundle,'text/javascript']],[root+'word-window.css',[join(scratch,'word-window.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/word-window-archive/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const http=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===root){res.setHeader('Content-Type','text/html');return res.end(
  '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b262e}#root{min-height:100dvh;display:grid;align-content:center}#return{position:absolute;top:0;left:0;z-index:2}.fixture-tools{position:absolute;top:0;right:0;z-index:2}</style><link rel="stylesheet" href="word-window.css"><div id="root"></div><script type="module" src="word-window.mjs"></script>');}
 try{const [name,mime]=paths.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(name));}catch{res.statusCode=404;res.end('Missing');}
});await new Promise(r=>http.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox']});
 const origin='http://127.0.0.1:'+http.address().port,url=origin+root;
 for(const [width,height,touch,kind] of [[1280,800,false,'full'],[844,390,true,'full-mute'],[390,844,true,'clear'],
  [568,320,true,'near-timeout'],[320,568,true,'near-and-wrong'],[414,896,true,'host-idle']]){
  const trial=!kind.startsWith('full'),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-03T00:00:04Z'));
  const link=url+(trial?'?trial=1':'')+(kind==='host-idle'?'&host=1':'');
  await page.goto(link,{waitUntil:'domcontentloaded'});
  const host=page.locator('.word-window-archive'),screen=host.locator('canvas'),caption=host.locator('figcaption');
  const data=()=>page.evaluate(()=>window.wordWindow),read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),save);
  const att=k=>host.getAttribute('data-word-'+k);
  const N=async k=>{const v=await att(k);assert.notEqual(v,null,kind+' actual attribute '+k);return +v;};
  const tick=ms=>page.clock.runFor(ms);
  const shot=async n=>{if(proof)await host.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+n+'.png')});};
  async function want(k,expected){
   for(let n=0;n<180;n++){if(await att(k)===String(expected))return;await tick(31);}
   assert.equal(await att(k),String(expected),kind+' actual '+k);
  }
  async function hit(k){
   const target=host.locator('[data-word-control="'+k+'"]');const b=await target.boundingBox();
   assert(b&&b.width>=44&&b.height>=44,kind+' target ≥44px '+k);
   assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),kind+' target hit '+k);
   return b;
  }
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  async function hold(k){
   await host.focus();
   if(touch){const b=await hit(k);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   await page.keyboard.down(keys[k]);return ()=>page.keyboard.up(keys[k]);
  }
  async function tap(k){const lift=await hold(k);try{await tick(68);}finally{await lift();}await tick(72);}


 async function aim(index){
   const x=index%4,y=index/4|0;
   for(let i=0;i<4;i++){
    const at=await N('x');if(at===x)break;
    await tap(at<x?2:1);await want('x',at+(at<x?1:-1));
   }
   for(let i=0;i<3;i++){
    const at=await N('y');if(at===y)break;
    await tap(at<y?8:4);await want('y',at+(at<y?1:-1));
   }
   await want('focus',index);
  }
  async function guess(index,before){
   const open=await N('revealed');await aim(index);assert.equal(await N('revealed'),open,'cursor does not reveal a word');
   await before?.();await tap(16);
  }
  await want('scene',trial?'field':'title');
  const l=await screen.boundingBox();assert(l&&l.width>=100&&Math.abs(l.width/(2*l.height)-1)<.025,'native 2:1 LCD');
  assert(l.x>=-1&&l.x+l.width<=width+1);if(width>height)assert(Math.abs(l.x+l.width/2-width/2)<1.5,'landscape centered');
  for(const k of [1,2,4,8,16,32])await hit(k);
  if(!trial){
   assert(await page.locator('#return').evaluate(e=>e===document.activeElement),'shared Back remains focused');
   const actual=await screen.evaluate(e=>e.toDataURL());await page.locator('#lang').click();await tick(110);
   assert.notEqual(await screen.evaluate(e=>e.toDataURL()),actual,'real kana/English LCD');
   const en=await screen.evaluate(e=>e.toDataURL());await page.locator('#ink').click();await tick(110);
   assert.notEqual(await screen.evaluate(e=>e.toDataURL()),en,'same controls with changed palette');
   await page.locator('#lang').click();await tick(110);await shot('kana-title');
   for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const a=host.locator('a[href$="'+n+'"]');assert.equal(await a.count(),1);
    const r=await page.request.get(new URL(await a.getAttribute('href'),page.url()).href);assert.equal(r.status(),200);
    assert.deepEqual(await r.body(),await readFile(folder+n));
   }
   await tap(16);await want('scene','select');const lift=await hold(16);
   try{await tick(420);await want('scene','field');await want('chosen',0);await want('tickets',riddles[0].cap);}
   finally{await lift();}
   await tick(110);await want('chosen',0);await want('tickets',riddles[0].cap);
  }
  await shot('riddle-and-kana-tray');
  if(kind==='full'){
   await page.keyboard.press('Escape');await want('pause',1);
   await tick(700);await want('chosen',0);await page.keyboard.press('x');await want('pause',0);await want('hint',0);
   const [first,repeat,next]=riddles[0].answer;
   await guess(repeat);await want('revealed',10);await guess(repeat);await want('correct',1);await want('tickets',5);
   await guess(first);await want('revealed',11);await guess(next);await want('phase',1);await want('revealed',15);
   const current=await read();assert(current.best>300);assert.equal(current.unlocked,2);assert.deepEqual((await data()).scores,[current.best]);
   await shot('full-riddle-complete');await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');await want('unlocked',2);
   await tap(16);await want('scene','select');await tap(2);await want('selection',1);
   await host.locator('[data-word-control="16"]').focus();await page.keyboard.press('Enter');await want('stage',1);await want('length',riddles[1].word.length);await want('revealed',0);await want('chosen',0);
   assert.deepEqual(await read(),current);await shot('actual-saved-second-page');
  }else if(kind==='full-mute'){
   await guess(riddles[0].answer[1]);await want('revealed',10);
   assert((await data()).notes.some(x=>x.gains.some(g=>Math.abs(g-.43)<.01)),'actual repeated-window sound belongs to the native game');
   await page.locator('#se').click();const old=(await data()).notes.length;await guess(riddles[0].answer[0]);await want('revealed',11);
   assert.equal((await data()).notes.length,old,'global mute silences the actual next letter');
   await page.locator('#se').click();const audio=host.getByRole('button',{name:'ゲームのおと',exact:true});await audio.click();
   assert.equal(await audio.getAttribute('aria-pressed'),'false');await guess(riddles[0].answer[2]);await want('phase',1);
   assert.equal((await data()).notes.length,old,'local mute silences real completion');await shot('local-and-master-mute');
  }else if(kind==='clear'){
   const [a,b,c]=riddles[8].answer;await guess(a,async()=>{assert.equal((await data()).found,0);await shot('kana-preview-is-not-an-answer');});
   await want('revealed',9);await want('tickets',4);await guess(a);await want('correct',1);await want('tickets',4);
   await tap(32);await want('tickets',3);await want('hint',1);await want('revealed',9);
   await guess(b);await want('revealed',11);assert.equal((await data()).found,0);await shot('three-letters-still-locked');
   await guess(c);await want('phase',1);await want('revealed',15);assert.deepEqual((await data()).outcomes,[true]);assert.equal((await data()).found,1);
   assert.equal((await caption.innerText()).trim(),'ことばが そろった！');await shot('real-completed-word');
  }else if(kind==='near-timeout'){
   for(const a of riddles[8].answer.slice(0,2))await guess(a);
   await want('revealed',11);assert.equal((await data()).found,0);await tick(25000);await want('phase',3);
   assert.deepEqual((await data()).outcomes,[false]);assert.equal((await data()).found,0);await shot('three-cells-timeout');
  }else if(kind==='near-and-wrong'){
   const lift=await hold(16);try{await tick(650);await want('wrong',1);await want('tickets',3);}finally{await lift();}
   await tick(130);await guess(0);await want('wrong',1);await want('tickets',3);await shot('duplicate-and-hold-do-not-spend');
   await tap(32);await want('hint',1);await want('tickets',2);await guess(2);await want('tickets',1);await tap(32);await want('tickets',1);
   await guess(3);await want('phase',2);await want('revealed',0);assert.equal((await data()).found,0);
   assert.deepEqual((await data()).outcomes,[false]);assert.equal((await caption.innerText()).trim(),'インクを つかいきった');
   await shot('new-misses-use-ink-no-discovery');
  }else{
   await aim(riddles[8].answer[0]);await tap(32);await want('chosen',0);await want('revealed',0);
   await tick(25000);await want('phase',3);assert.deepEqual((await data()).outcomes,[]);assert.equal((await data()).found,0);
   await page.locator('#cut').click();await want('host-cut',1);assert.equal((await caption.innerText()).trim(),'じかんぎれ');await shot('hint-preview-and-host-deadline');
  }
  if(trial)assert.equal(await read(),null);
  assert(requests.some(u=>u.endsWith('/arcade/word-window-archive/core.wasm'))&&requests.every(u=>u.startsWith(origin+'/')));
  assert.deepEqual(errors,[]);await cdp?.detach();await page.close();
  console.log('PASS Word Window Archive',width,height,touch?'real CDP touch':'actual keyboard',kind);
 }
}finally{
 await browser?.close();await new Promise(resolve=>http.close(resolve));await rm(scratch,{recursive:true,force:true});
}
