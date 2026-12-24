import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {curlyDriver,curlyKeys,curlySave,winningCells} from './fixtures/tictaccurly-star-lines-driver.mjs';
const sub='/math-rogue/',asset='arcade/tictaccurly-star-lines/',thumb='lab--pocket-tictaccurly-star-lines.webp',proof=process.env.CURLY_PROOF,engine=process.env.CURLY_ENGINE||'chromium';
const source=[
 "import React,{useState,useRef,useLayoutEffect} from 'react';import {createRoot} from 'react-dom/client';",
 "import {TicTacCurlyStarLines} from './src/mini-games/after-school-rush/pocket/tictaccurly-star-lines/TicTacCurlyStarLines';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),slow=q.has('jikkuri');window.proof={unlock:0,scores:[],ends:[],audio:0};",
 "if(typeof OscillatorNode!=='undefined'){const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.proof.audio++;return start.apply(this,a)}}",
 "const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.proof.audio++;return play.apply(this,a)};",
 "function App(){const [lang,setLang]=useState('HIRAGANA'),[color,setColor]=useState(true),[cut,stop]=useState(false),[paused,pause]=useState(false),[inside,show]=useState(true),back=useRef(null);",
 "useLayoutEffect(()=>{back.current?.focus()},[]);useLayoutEffect(()=>{if(short&&!slow){const t=setTimeout(()=>stop(true),18000);return()=>clearTimeout(t)}},[]);",
 "return <><aside><button id='lang' onClick={()=>setLang(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id='color' onClick={()=>setColor(!color)}>INK</button><button id='pause' onClick={()=>pause(!paused)}>PAUSE</button><button id='cut' onClick={()=>stop(true)}>CUT</button></aside>",
 "<main data-asr-full-player>{!short&&<button id='back' ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}",
 "{inside&&<TicTacCurlyStarLines embedded={short} trialVariant={Number(q.get('variant')||0)} palette={color?'pocket':'original'} languageMode={lang} paused={paused} hostOwnsDeadline={short&&!slow} hostTimedOut={cut} untimedTrial={short&&slow} onPlayable={()=>window.proof.unlock++} onTrialEnd={short?v=>window.proof.ends.push(v):undefined} onScore={n=>window.proof.scores.push(n)}/>}</main></>}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const out=await build({stdin:{contents:source,loader:'tsx',sourcefile:'curly-proof.tsx',resolveDir:process.cwd()},write:false,outfile:'proof.js',bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)}});
const files=new Map(out.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])files.set(sub+asset+n,[await readFile(n==='core.wasm'&&process.env.CURLY_TEMP_WASM?process.env.CURLY_TEMP_WASM:'public/'+asset+n),n.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=stylesheet href=proof.css><style>body{margin:0;background:#1b2436;color:white}#root{min-height:100dvh;display:grid;align-content:center;box-sizing:border-box;padding-inline:max(8px,env(safe-area-inset-left)) max(8px,env(safe-area-inset-right))}aside{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=proof.js></script>';
const server=createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html)}const x=files.get(p);if(!x){res.statusCode=404;return res.end()}res.setHeader('Content-Type',x[1]);res.end(x[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+sub;
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await(engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--no-sandbox']}:{});
 async function open(w,h,query='',pointer=false){
  const mobile=w<930,page=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:start});await page.clock.pauseAt(new Date(+start+1000));await page.goto(base+query);
  const host=page.locator('.tictaccurly-star-lines'),lcd=host.locator('canvas'),advance=n=>page.clock.runFor(n);
  const reach=async(pred,label)=>{for(let i=0;i<260;i++){if(await pred())return;await advance(17)}assert.fail(label)};
  await reach(async()=>!!await host.getAttribute('data-curly-scene'),'actual active core cabinet');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  async function layout(){
   const b=await lcd.boundingBox();assert(b&&Math.abs(b.width/b.height-2)<.025,'LCD 2:1');assert(b.x>=0&&b.y>=0&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'LCD fully visible');
   for(const bit of [1,2,4,8,16,32]){const target=host.locator('[data-curly-control="'+bit+'"]'),box=await target.boundingBox();assert(box&&box.width>=43.9&&box.height>=43.9,'44px button '+bit);assert(box.x>=0&&box.y>=0&&box.x+box.width<=w+.5&&box.y+box.height<=h+.5,'visible control '+bit);assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-curly-control]')?.getAttribute('data-curly-control'),{x:box.x+box.width/2,y:box.y+box.height/2}),String(bit));}
   return b;
  }
  await layout();const point=async bit=>{const b=await host.locator('[data-curly-control="'+bit+'"]').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
  const focus=()=>host.evaluate(el=>el.focus()),receipt=()=>page.evaluate(()=>[window.proof.unlock,window.proof.scores,window.proof.ends,window.proof.audio]);
  const cdp=pointer&&mobile&&engine==='chromium'?await page.context().newCDPSession(page):null;
  const hold=async bit=>{if(cdp){const p=await point(bit);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});return()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   if(pointer){const p=await point(bit);await page.mouse.move(p.x,p.y);await page.mouse.down();return()=>page.mouse.up()}
   await page.keyboard.down(curlyKeys[bit]);return()=>page.keyboard.up(curlyKeys[bit]);};
  return {page,host,lcd,advance,reach,focus,receipt,errors,layout,point,d:curlyDriver({host,hold,advance,reach})};
 }
 // A real short game defense followed by the AI's actual reply; canonical image and witness.
 {
  const x=await open(844,390,'?short&jikkuri&variant=0',true);await x.focus();await x.d.defend();await x.d.wait('moves',6);await x.d.wait('turn',1);
  const board=await x.d.board(),target=winningCells(board,1)[0];assert.equal(target,5);await x.d.moveTo(target);
  assert.equal(await x.d.value('board'),'121020201'); // independently verified expected position below
  assert.equal(await x.d.n('cursor'),5);assert.equal(await x.d.n('status'),0);
  const shot=await sharp(Buffer.from(await x.lcd.evaluate(el=>el.toDataURL().split(',')[1]),'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,thumb),shot);await x.page.screenshot({path:join(proof,'real-star-line-fork.png')});}
  if(engine==='chromium'){const old=await readFile('public/sprites/after-school-rush/gameplay-thumbs/'+thumb).catch(e=>{if(e.code!=='ENOENT')throw e});if(old)assert.deepEqual(shot,old,'genuine canonical fork LCD');else console.log('CURLY_WEBP_BASE64='+shot.toString('base64'));}
  for(const lang of ['en','ja','kana']){await x.page.locator('#lang').evaluate(b=>b.click());await x.d.wait('language',lang);assert.deepEqual(await x.d.board(),board);assert.equal(await x.d.n('cursor'),5);}
  await x.page.locator('#color').evaluate(b=>b.click());await x.d.wait('palette','original');assert.match(await x.host.locator('figcaption').textContent(),/ほしを おく/);
  await x.page.close();console.log('PASS real in-progress defensive fork LCD with board state, three languages and monochrome unchanged');
 }
 let variant=0;
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const x=await open(w,h,'?short&jikkuri&variant='+variant++,w<930);await x.focus();const before=await x.layout();
  await x.d.press(16);await x.d.wait('moves',4);assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.d.press(1);assert.deepEqual(await x.receipt(),[0,[],[],0]);
  if(w===390){await x.advance(43500);await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(50);await x.d.wait('status',0);await x.d.wait('cut',0);}
  await x.d.wait('untimed',1);await x.d.wait('left',-1);await x.d.defend();await x.d.wait('moves',6);assert.deepEqual(await x.receipt(),[1,[],[],0]);const b=await x.layout();assert(Math.abs(b.y-before.y)<.5,'LCD steady after actual turn');
  await x.d.place(winningCells(await x.d.board(),1)[0]);await x.d.wait('status',1);assert.equal(await x.d.n('moves'),7);assert.equal(await x.d.n('nextstarter'),2);assert.deepEqual(await x.receipt(),[1,[150],[true],0]);assert.deepEqual(x.errors,[]);
  await x.page.close();console.log('PASS '+engine+' '+w+'x'+h+' actual '+(w<930?(engine==='chromium'?'touch':'pointer on touch viewport'):'keyboard')+' defensive win');
 }
 {
  const x=await open(844,390,'?short&jikkuri',true);await x.advance(43500);await x.d.lose();assert.equal(await x.d.n('moves'),6);assert.deepEqual(await x.receipt(),[1,[],[false],0]);await x.page.close();
  const y=await open(844,390,'?short&jikkuri',true);await y.d.place(2);await y.d.place(7);await y.d.place(3);await y.d.wait('status',3);assert.equal(await y.d.n('moves'),9);assert.deepEqual(await y.receipt(),[1,[],[false],0]);await y.page.close();
  const z=await open(390,844,'?short&jikkuri',true);await z.d.moveTo(2);const a=await z.point(16);await z.page.touchscreen.tap(a.x,a.y);await z.d.wait('moves',6);assert.equal((await z.receipt())[0],1);await z.page.close();
  console.log('PASS natural loss and full-board draw, real tap, late untimed play');
 }
 {
  const x=await open(320,568,'?short',true);await x.advance(18400);await x.d.wait('status',4);await x.d.wait('untimed',0);await x.d.wait('cut',1);assert.deepEqual(await x.receipt(),[0,[],[],0]);await x.page.close();
  const y=await open(844,390,'?short',true);await y.d.win();assert.deepEqual(await y.receipt(),[1,[150],[true],0]);await y.page.close();console.log('PASS ordinary host timeout and timely real win');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const x=await open(w,h,'',w<930);await x.focus();await x.d.press(16);await x.d.wait('scene','setup');await x.layout();await x.d.press(16);await x.d.wait('scene','field');await x.d.wait('moves',0);await x.layout();await x.d.place(4);assert.equal(await x.d.n('moves'),2);assert.deepEqual(x.errors,[]);await x.page.close();
 }
 {
  const x=await open(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');await x.focus();await x.d.press(16);await x.d.wait('scene','setup');await x.d.press(8);await x.d.press(8);await x.d.wait('mode',3);await x.d.press(16);await x.d.wait('scene','field');await x.d.wait('moves',0);await x.d.wait('starter',1);
  await x.d.press(32);await x.d.wait('pause',1);const age=await x.d.n('age');await x.advance(1200);assert.equal(await x.d.n('age'),age);await x.d.press(16);await x.d.wait('pause',0);assert.equal(await x.d.n('moves'),0);
  for(const cell of [0,3,1,4,2])await x.d.place(cell);await x.d.wait('status',1);await x.d.wait('nextstarter',2);await x.d.press(16);await x.d.wait('status',0);await x.d.wait('starter',2);
  for(const cell of [0,3,1,4,2])await x.d.place(cell);await x.d.wait('status',2);await x.d.wait('nextstarter',1);await x.d.press(16);await x.d.wait('starter',1);await x.d.wait('moves',0);
  for(const cell of [0,1,2,4,3,5,7,6,8])await x.d.place(cell);await x.d.wait('status',3);await x.d.wait('rounds',3);const read=()=>x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),curlySave);
  let save=await read();assert.deepEqual(save.records[3],[1,1,1,2]);assert.equal(save.rounds,3);assert.equal(save.mode,3);
  await x.d.press(32);await x.d.wait('scene','setup');await x.d.press(4);await x.d.wait('mode',2);await x.d.press(16);await x.d.wait('scene','field');
  for(let i=0;i<5&&await x.d.n('status')===0;i++){const b=await x.d.board();await x.d.place(b.findIndex(z=>!z));}
  assert([2,3].includes(await x.d.n('status')));await x.d.wait('rounds',4);save=await read();assert.equal(save.mode,2);assert.equal(save.records[3][0],1);assert.equal(save.rounds,4);assert.equal((await x.receipt())[3],0);
  await x.page.reload();await x.d.wait('scene','title');assert.equal(await x.d.n('rounds'),4);assert.deepEqual(await read(),save);await x.focus();await x.d.press(16);await x.d.wait('mode',2);await x.d.press(16);await x.d.wait('scene','field');await x.d.wait('starter',save.records[2][3]);await x.reach(async()=>await x.d.n('moves')===(save.records[2][3]===2?1:0),'persisted next starter enters legitimate opening');
  if(proof)await x.page.screenshot({path:join(proof,'full-match-record-restored.png')});await x.page.locator('#back').click();await x.advance(50);assert.equal(await x.host.count(),0);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);
  await x.page.close();console.log('PASS full local matches X/O/draw, first-side handoff, hard difficulty, pause, persisted match records and Back; no generated audio');
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
