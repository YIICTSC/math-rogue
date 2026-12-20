import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const route='/math-rogue/',slug='farkle-classroom-dice',files='public/arcade/'+slug+'/';
const out=process.env.FARKLE_SCREEN,tmp=await mkdtemp(join(tmpdir(),'farkle-play-'));
if(out)await mkdir(out,{recursive:true});
await build({
 stdin:{contents:[
  "import React,{useState} from 'react'; import {createRoot} from 'react-dom/client';",
  "import {FarkleClassroomDice,DICE_SAVE} from './src/mini-games/after-school-rush/pocket/farkle-classroom-dice/FarkleClassroomDice';",
  "import {hasDiceKana} from './src/mini-games/after-school-rush/pocket/farkle-classroom-dice/diceVisual';",
  "const short=new URLSearchParams(location.search).has('trial');",
  "window.diceProof={kana:hasDiceKana(),save:DICE_SAVE,shots:0,marks:0,scores:[],results:[]};",
  "const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.diceProof.shots++;return start.apply(this,a);};",
  "function Game(){const [en,setEn]=useState(false),[mono,setMono]=useState(false),[pause,setPause]=useState(false);",
  "return <><main><FarkleClassroomDice languageMode={en?'ENGLISH':'HIRAGANA'} palette={mono?'original':'pocket'} embedded={short} paused={pause}",
  "getSfxLevel={()=>.65} onScore={n=>window.diceProof.scores.push(n)} onPlayable={()=>window.diceProof.marks++} onTrialEnd={short?ok=>window.diceProof.results.push(ok):undefined}/></main>",
  "<aside>{!short&&<><button data-language onClick={()=>setEn(!en)}>EN</button><button data-mono onClick={()=>setMono(!mono)}>MONO</button></>}",
  "<button data-host-pause onClick={()=>setPause(!pause)}>HOST</button></aside></>;}",
  "createRoot(document.getElementById('root')).render(<Game/>);"
 ].join('\n'),loader:'tsx',resolveDir:process.cwd()},outfile:join(tmp,'dice.mjs'),bundle:true,format:'esm',platform:'browser',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(route)},logLevel:'warning'});
const served=new Map([['dice.mjs',[join(tmp,'dice.mjs'),'text/javascript']],['dice.css',[join(tmp,'dice.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>['arcade/'+slug+'/'+n,[files+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://x').pathname;
 if(u===route){
  res.setHeader('content-type','text/html');
  res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{width:100%;height:100%;margin:0;background:#192b38;overflow:hidden}main{height:100%;display:grid;align-items:center}.arduboy-device{max-height:100%}aside{position:fixed;right:0;bottom:0;z-index:2}</style><link rel="stylesheet" href="dice.css"><div id="root"></div><script type="module" src="dice.mjs"></script></html>');return;
 }
 try{const r=served.get(u.slice(route.length));assert(r);res.setHeader('content-type',r[1]);res.end(await readFile(r[0]));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const cases=[[1280,800,false,'full-win'],[390,844,true,'full-touch'],[568,320,true,'short-win'],[320,568,true,'short-idle'],[844,390,false,'short-preview-only'],
 [414,896,true,'short-reroll'],[390,844,true,'short-help-pause']];
const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const oldNow=()=>new Promise(r=>setTimeout(r,0));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 for(const [w,h,touch,mode] of cases){
  const short=mode.startsWith('short'),ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  try{
   const p=await ctx.newPage(),errs=[],loads=[];
   p.on('pageerror',e=>errs.push(e.message));
   p.on('response',r=>{if(r.url().endsWith('core.wasm'))loads.push([new URL(r.url()).pathname,r.status()]);});
   await p.clock.install({time:new Date('2026-12-20T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-20T00:00:04Z'));
   const url=origin+route+(short?'?trial=1':'');await p.goto(url,{waitUntil:'domcontentloaded'});
   const game=p.locator('.farkle-classroom-dice'),lcd=game.locator('canvas'),attr=n=>game.getAttribute('data-dice-'+n),num=async n=>Number(await attr(n));
   const stat=()=>p.evaluate(()=>window.diceProof),cdp=touch?await ctx.newCDPSession(p):null;
   async function until(check,msg,cap=200){for(let i=0;i<cap;i++){if(await check())return;await p.clock.runFor(26);if(i%20===0)await oldNow();}throw Error('Never '+msg+' / '+mode);}
   async function press(bit){
    if(cdp){
     const bt=game.locator('[data-dice-control="'+bit+'"]'),box=await bt.boundingBox();
     assert(box&&box.width>=43.5&&box.height>=43.5,'44px minimum');
     assert(await bt.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'reachable touch bit '+bit+' / '+mode);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:bit,x:box.x+box.width/2,y:box.y+box.height/2}]});
     await p.clock.runFor(55);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
     await p.keyboard.down(key[bit]);await p.clock.runFor(55);await p.keyboard.up(key[bit]);
    }
    await p.clock.runFor(48);
   }
   const image=()=>lcd.evaluate(c=>c.toDataURL());
   const shot=async name=>{if(out)await p.screenshot({path:join(out,name+'-'+w+'x'+h+'.png')});};
   async function pick(){await until(async()=>await attr('scene')==='board'&&await num('phase')===1,'reach notebook board');}
   async function select(pos){
    for(let i=0;i<14;i++){
     const cur=await num('cursor');if(cur===pos)return;
     const b=pos===7?(cur===6?2:cur===5||cur<3?8:2):pos===6?(cur===5||cur===7?1:8):cur>pos?(cur>=6?4:1):2;
     await press(b);
    }
    throw Error('Unreachable dice cursor '+pos);
   }
   async function marked(indices,expect){
    await pick();
    for(const i of indices){await select(i);await press(16);}
    assert.equal(await num('preview'),expect);assert.equal(await num('qualified'),0===await num('score')?0:1,'mark-only stays unqualified until prior real bank');
   }
   async function bank(){
    const old=await num('score'),amount=await num('preview');
    await select(7);await press(16);assert.equal(await num('phase'),2);
    assert.equal(await num('score'),old+amount);
   }
   await until(async()=>await attr('ready')==='true'&&!!(await attr('scene')),'load author-adapted WASM');
   assert.deepEqual(loads,[[route+'arcade/'+slug+'/core.wasm',200]]);
   assert((await stat()).kana,'all actual internal kana glyphs must exist');
   const screen=await lcd.boundingBox();
   assert(screen&&screen.width>120&&screen.height>60&&Math.abs(screen.width/screen.height-2)<.025,'true 2:1 screen');
   assert(screen.x>=-1&&screen.y>=-1&&screen.x+screen.width<=w+1&&screen.y+screen.height<=h+1,'canvas never clips');
   if(mode==='full-win'||mode==='full-touch'){
    assert.equal(await attr('scene'),'cover');await shot('pocket-title');
    const notices=await game.locator('footer a').evaluateAll(links=>links.map(l=>l.href));
    for(const uri of notices.filter(u=>u.startsWith(origin))){const r=await p.request.get(uri);assert(r.ok());assert((await r.body()).length>200);}
    assert(notices.some(u=>u.includes('ac18d138f76db7f2228b54ada6ed9bf1139991a4')));
    await press(16);assert.equal(await attr('scene'),'select');await press(16);await pick();
    assert.equal(await attr('faces'),'1,4,5,2,5,6');await shot('first-math-round');
    const jp=await image();await p.locator('[data-language]').click();await p.clock.runFor(60);const en=await image();assert.notEqual(jp,en);
    await p.locator('[data-mono]').click();await p.clock.runFor(63);assert.notEqual(await image(),en);
    await p.locator('[data-language]').click();await p.locator('[data-mono]').click();await p.clock.runFor(70);
    await p.locator('[data-dice-mute]').click();const muted=(await stat()).shots;
    await game.focus();await marked([0,2,4],200);assert.equal((await stat()).shots,muted);
    await p.locator('[data-dice-mute]').click();await new Promise(r=>setTimeout(r,100));await game.focus();
    await bank();await pick();await marked([1,2,3,5],400);await bank();await pick();await marked([0,1],150);await bank();
    await until(async()=>await num('phase')===4,'complete the first whole notebook');assert.equal(await num('score'),750);
    await new Promise(r=>setTimeout(r,100));assert((await stat()).shots>muted,'real native sound from scoring after unmute');
    await shot('completed-course');
    const clear=await stat();assert.deepEqual(clear.scores,[750]);
    const save=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),clear.save);assert.deepEqual(save,{unlocked:2,best:750});
    if(mode==='full-win'){
     await p.reload({waitUntil:'domcontentloaded'});await until(async()=>await attr('ready')==='true'&&await attr('scene')==='cover','restore full cover');
     assert.equal(await num('unlocked'),2);await press(16);await press(2);assert.equal(await num('level'),1);await press(16);await pick();
     assert.equal(await attr('faces'),'2,4,2,6,2,6','next full course has its own authored dice');
    }
   }else{
    await pick();assert.equal(await num('limit'),1080);assert.equal(await attr('faces'),'1,4,5,2,5,6');
    if(mode==='short-win'){
     await marked([0,2,4],200);assert.equal((await stat()).marks,0);await shot('kept-valid-dice');
     await bank();assert.equal((await stat()).marks,1);
     await marked([1,2,3,5],400);await bank();await until(async()=>await num('phase')===4,'win in actual trial');
     assert.equal(await num('score'),600);assert.deepEqual((await stat()).results,[true]);
    }else if(mode==='short-preview-only'){
     await select(1);await press(16);assert.equal(await num('preview'),0);assert.equal(await num('held'),2);
     await press(16);await select(0);await press(16);assert.equal(await num('preview'),100);assert.equal(await num('qualified'),0);
    }else if(mode==='short-reroll'){
     await press(16);await select(6);await press(16);assert.equal(await num('carry'),100);assert.equal(await num('used'),1);await pick();
     assert.equal((await attr('faces')).split(',')[0],'0');assert.equal((await stat()).marks,1);await shot('reroll-remaining');
    }else if(mode==='short-help-pause'){
     await press(32);assert.equal(await num('help'),1);await shot('internal-score-guide');
     const opened=await num('age');await p.clock.runFor(700);assert(await num('age')>opened+22,'native help must not stop trial clock');
     await p.locator('[data-host-pause]').click();await p.clock.runFor(48);
     const stopped=await num('age');await p.clock.runFor(580);assert.equal(await num('age'),stopped,'host pause must stop native clock');
     await p.locator('[data-host-pause]').click();await p.clock.runFor(575);assert(await num('age')>stopped+20);
     assert.equal((await stat()).marks,0);
    }
    if(mode!=='short-win'){
     await p.clock.runFor(18700);assert.equal(await num('phase'),5);assert.deepEqual((await stat()).results,[false]);
     assert.equal((await stat()).marks,mode==='short-reroll'?1:0);assert.equal(await num('age'),1080);
    }
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),(await stat()).save),null,'short never writes full notebook progress');
   }
   assert.deepEqual(errs,[]);
   console.log('PASS real Farkle classroom input '+mode+' '+w+'x'+h);
  }finally{await ctx.close();}
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true});}
