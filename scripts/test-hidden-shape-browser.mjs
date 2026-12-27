import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {shapeDriver,shapeSave} from './fixtures/hidden-shape-driver.mjs';
import {begin,act,state,plan,query,move,L,R,U,D,A,B} from './fixtures/hidden-shape-reference.mjs';
const proof=process.env.SHAPE_PROOF,engine=process.env.SHAPE_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'shape-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/hidden-shape-match/';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {HiddenShapeMatch} from './src/mini-games/after-school-rush/pocket/hidden-shape-match/HiddenShapeMatch';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.shapeProof={found:0,ends:[],scores:[],audio:0};",
 "const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.shapeProof.audio++;return old.apply(this,a);};",
 "if(window.AudioContext){const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.shapeProof.audio++;return osc.apply(this,a);};}",
 "function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState('pocket'),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type='button' id='ink' onClick={()=>I(ink==='pocket'?'original':ink==='original'?'mono':'pocket')}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<HiddenShapeMatch embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={!q.has('native-clock')} untimedTrial={q.has('untimed')} trialVariant={Number(q.get('seed')??0)} getSfxLevel={()=>1}",
 "onPlayable={()=>window.shapeProof.found++} onTrialEnd={short?n=>window.shapeProof.ends.push(n):undefined} onScore={n=>window.shapeProof.scores.push(n)}/></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/hidden-shape-match/'+n,[(n.endsWith('wasm')&&process.env.SHAPE_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+server.address().port+sub;
 async function harness(w,h,flags='',touch=w<=930){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('actual UI error:',e.message);});
  const now=new Date('2026-12-26T00:00:00Z');await page.clock.install({time:now});// Pause the blank page far enough ahead to tolerate concurrent CI load; the
  // game mounts afterward, so its actual elapsed time is unchanged.
  await page.clock.pauseAt(new Date(now.getTime()+30_000));await page.goto(url+flags);
  const root=page.locator('.hidden-shape-match'),lcd=root.locator('canvas');
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name,delta=24)=>{for(let i=0;i<170;i++){if(await f())return;assert.deepEqual(errors,[],'page error at '+name);await advance(delta);}throw Error(name+' missing');};
  await reach(()=>root.locator('[data-shape-control="16"]:enabled').count(),'core ready',30);await root.evaluate(e=>e.focus());
  const tapControl=touch?async k=>{const b=root.locator('[data-shape-control="'+k+'"]'),box=await b.boundingBox();assert.ok(box&&await b.isVisible()&&await b.isEnabled(),'visible enabled '+k);await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);}:undefined;
  const d=shapeDriver({host:root,advance,hold,reach,tapControl});
  return {page,root,lcd,d,advance,hold,reach,errors,w,h};
 }
 const callback=p=>p.evaluate(()=>window.shapeProof),raw=async lcd=>Buffer.from(await lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
 async function setButton(v,id){await v.page.locator('#'+id).evaluate(b=>b.click());await v.advance(25);}
 async function scene(v,s){await v.reach(async()=>await v.root.getAttribute('data-shape-scene')===s,'scene '+s);}
 async function geometry(v,menu=false){
  const g=await v.lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06,'2:1 LCD '+v.w);
  assert.equal(await v.lcd.getAttribute('width'),'128');assert.equal(await v.lcd.getAttribute('height'),'64');
  assert.ok(g.x>=-1&&g.y>=-1&&g.x+g.width<=v.w+1&&g.y+g.height<=v.h+1,'LCD visible '+v.w);
  for(const k of [1,2,4,8,16,32,...menu?[64]:[]]){
   const b=await v.root.locator('[data-shape-control="'+k+'"]').boundingBox();
   assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+v.w+' '+k);
   assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=v.w+1&&b.y+b.height<=v.h+1,'in viewport '+v.w+' '+k+' '+JSON.stringify(b));
  }
 }
 async function assertWin(v,s){
  assert.equal(s.phase,1);assert.equal(s.mine,s.count);assert.ok(s.theirs<s.count);
  assert.deepEqual(await callback(v.page),{found:1,ends:[true],scores:[s.score],audio:0});assert.equal(await v.page.evaluate(k=>localStorage.getItem(k),shapeSave),null);assert.deepEqual(v.errors,[]);
 }
 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 for(const [w,h] of sizes){
  const v=await harness(w,h);await scene(v,'title');await geometry(v);
  const kana=await raw(v.lcd);await setButton(v,'lang');const en=await raw(v.lcd);await setButton(v,'lang');const ja=await raw(v.lcd);
  assert.notDeepEqual(kana,en);assert.notDeepEqual(en,ja);assert.notDeepEqual(kana,ja);
  await v.d.press(B);await scene(v,'info');
  // The full localized guide may wrap on the smallest portrait cabinet.
  // The actual text's glyph bounds must stay inside its caption and viewport.
  for(let language=0;language<3;language++){
   await geometry(v);
   const bounds=await v.root.locator('figcaption').evaluate(e=>{
    const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);const t=range.getBoundingClientRect();
    const cabinet=e.closest('figure').querySelector('.arduboy-case-well').getBoundingClientRect();
    return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,textTop:t.top,textBottom:t.bottom,textLeft:t.left,textRight:t.right,cabinetBottom:cabinet.bottom};
   });
   assert.ok(bounds.textTop>=bounds.top-1&&bounds.textBottom<=bounds.bottom+1&&bounds.textLeft>=bounds.left-1&&bounds.textRight<=bounds.right+1&&bounds.top>=bounds.cabinetBottom-1&&bounds.top>=-1&&bounds.bottom<=h+1,'localized guide fits actual cabinet/viewport '+JSON.stringify({w,h,language,bounds}));
   await setButton(v,'lang');
  }
  await v.d.press(A);await scene(v,'levels');await v.d.press(A);await scene(v,'field');await geometry(v,true);
  const s=begin(0,false,0);await v.d.apply(s,[R,R,R,R,A]);assert.equal(await v.d.n('placed'),0);assert.equal(await v.d.n('event'),1);
  await v.d.apply(s,[B,A]);assert.equal(await v.d.n('placed'),1);assert.deepEqual((await v.d.read()).own.flatMap((v,j)=>v?[j]:[]),[4,9]);
  await v.d.apply(s,[A]);assert.equal(await v.d.n('event'),1);
  await setButton(v,'ink');await setButton(v,'ink');await setButton(v,'lang');
  assert.deepEqual(v.errors,[]);assert.equal((await callback(v.page)).audio,0);await v.page.close();
  console.log('full cabinet real controls and language',w,h);
 }
 for(let seed=0;seed<8;seed++){
  const [w,h]=sizes[seed%5],v=await harness(w,h,'?short&seed='+seed+(seed===2?'&untimed':''));
  const {d,page,lcd,advance}=v,s=begin(0,true,seed),p=plan(0,true,seed);await geometry(v);await advance(1000);
  assert.equal((await callback(page)).found,0);assert.deepEqual((await d.read()).rows,[0,0,0,0,0]);
  await d.apply(s,p.moves.slice(0,p.setup));assert.equal((await callback(page)).found,0);
  const attrs=await v.root.evaluate(e=>e.getAttributeNames());
  assert.ok(!attrs.some(k=>/rivalboard|cpuseed|private|hiddenboard/.test(k)));
  // Query a legitimately chosen public clue cell; no full shape appears from
  // a partial component. Rechecking preserves both authors' turn counts.
  const start=p.moves.findIndex((k,i)=>i>=p.setup&&k===A)+1;
  await d.apply(s,p.moves.slice(p.setup,start));assert.equal((await callback(page)).found,1);assert.equal(await d.n('mine'),0);
  await d.apply(s,[A]);assert.equal(await d.n('turn'),1);assert.equal(await d.n('cpuTurns'),1);assert.equal(await d.n('event'),3);
  if(seed===2){
   const before=await d.read();await advance(62000);assert.ok(await d.n('age')>=620);await setButton(v,'cut');assert.equal(await d.n('cut'),0);await d.exact(s);assert.equal(await d.n('turn'),before.turn);
  }
  if(seed===0){
   // Actual canonical seed0 witness after four real user/CPU checks, one
   // entire confirmed strip, one still unlabeled occupied cell.
   await d.apply(s,p.moves.slice(start,31));const wit=await d.read();
   assert.equal(wit.turn,4);assert.equal(wit.mine,1);assert.equal(wit.theirs,1);assert.equal(wit.view.filter(v=>v===2).length,1);assert.equal(wit.view.filter(v=>v>=3).length,3);assert.equal(wit.phase,0);
   const png=await raw(lcd),{data:pixels,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height,info.channels],[128,64,4]);
   const doubled=Buffer.alloc(256*128*4);for(let y=0;y<64;y++)for(let x=0;x<128;x++)for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)pixels.copy(doubled,((y*2+dy)*256+x*2+dx)*4,(y*128+x)*4,(y*128+x)*4+4);
   const webp=await sharp(doubled,{raw:{width:256,height:128,channels:4}}).webp({lossless:true}).toBuffer(),roundtrip=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.deepEqual([roundtrip.info.width,roundtrip.info.height,roundtrip.info.channels],[256,128,4]);assert.deepEqual(roundtrip.data,doubled);
   if(proof){await writeFile(join(proof,'lab--pocket-hidden-shape-match.webp'),webp);await writeFile(join(proof,'shape-lcd-'+engine+'.png'),png);await writeFile(join(proof,'witness-'+engine+'.json'),JSON.stringify({...wit,lang:2,palette:'pocket',commands:p.moves.slice(0,31)},null,2));await page.screenshot({path:join(proof,'shape-real-'+engine+'.png')});}
   await setButton(v,'lang');const e=await raw(lcd);await setButton(v,'lang');const j=await raw(lcd);assert.notDeepEqual(png,e);assert.notDeepEqual(e,j);assert.notDeepEqual(png,j);
   await setButton(v,'ink');await setButton(v,'ink');assert.notDeepEqual(j,await raw(lcd));
   await assertWin(v,await d.apply(s,p.moves.slice(31)));
  }else await assertWin(v,await d.apply(s,p.moves.slice(start)));
  await page.close();console.log('short true win with public clues',seed,p.result.turn);
 }
 for(const reason of [1,2]){
  const v=await harness(390,844,'?short&seed=0&untimed'),s=begin(0,true,0),p=plan(0,true,0,2,reason);
  await v.d.apply(s,p.moves);assert.equal(await v.d.n('phase'),2);assert.equal(await v.d.n('reason'),reason);assert.deepEqual(await callback(v.page),{found:1,ends:[false],scores:[],audio:0});
  if(reason===1)assert.equal(await v.d.n('theirs'),2);else{assert.equal(await v.d.n('turn'),8);assert.ok(await v.d.n('theirs')<2);}
  await v.page.close();
 }
 {
  const v=await harness(568,320,'?short&native-clock');await v.advance(56000);assert.equal(await v.d.n('phase'),2);assert.equal(await v.d.n('reason'),3);assert.deepEqual(await callback(v.page),{found:0,ends:[false],scores:[],audio:0});await v.page.close();
 }
 {
  const v=await harness(390,844,'?short');await v.d.press(B);assert.equal((await callback(v.page)).found,0);await setButton(v,'pause');const before=await v.d.read();await v.advance(5000);assert.equal(await v.d.n('age'),before.age);assert.equal(await v.d.n('rot'),before.rot);await setButton(v,'pause');await setButton(v,'cut');assert.equal(await v.d.n('phase'),3);assert.equal(await v.d.n('cut'),1);assert.deepEqual(await callback(v.page),{found:0,ends:[],scores:[],audio:0});await v.page.close();
 }
 // Full normal entrance, every course, two active save/reloads: one actual
 // partial setup, and one genuine query/CPU observation with private replay.
 {
  const v=await harness(1280,800),{page,d}=v;await d.press(A);await scene(v,'levels');await d.press(A);await scene(v,'field');
  const reopen=async()=>{await page.reload();await v.reach(()=>v.root.locator('[data-shape-control="16"]:enabled').count(),'reloaded');await v.root.evaluate(e=>e.focus());await scene(v,'title');assert.equal(await d.n('resumable'),1);await d.press(A);await scene(v,'field');};
  for(let stage=0;stage<8;stage++){
   const s=begin(stage,false,0),p=plan(stage,false,0);await d.exact(s);
   if(stage===0){
    const place=p.moves.indexOf(A)+1;await d.apply(s,p.moves.slice(0,place));assert.equal(await d.n('placed'),1);const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),shapeSave);assert.equal(save.active.entries.length,1);assert.equal(save.active.stage,0);
    await reopen();await d.exact(s,{transient:true});await d.apply(s,p.moves.slice(place,p.setup));
    const first=p.moves.findIndex((k,i)=>i>=p.setup&&k===A)+1;await d.apply(s,p.moves.slice(p.setup,first));assert.equal(await d.n('turn'),1);assert.equal(await d.n('cpuTurns'),1);
    const active=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),shapeSave);assert.equal(active.active.entries.length,3);assert.ok(!Object.keys(active.active).some(k=>/board|secret/i.test(k)));
    await reopen();await d.exact(s,{transient:true});await d.apply(s,p.moves.slice(first));
   }else await d.apply(s,p.moves);
   assert.equal(await d.n('phase'),1);assert.equal(await d.n('mine'),s.lens.length);const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),shapeSave);
   assert.equal(save.active,null);assert.equal(save.open,Math.min(8,stage+2));assert.equal(save.scores[stage],s.score);assert.equal(save.turns[stage],s.turn);
   await d.press(A);await scene(v,stage===7?'complete':'field');console.log('full true clear',stage,s.turn,s.score);
  }
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),shapeSave);assert.equal(saved.open,8);assert.equal(saved.active,null);assert.ok(saved.scores.every(x=>x>0));assert.deepEqual(v.errors,[]);
  assert.equal((await callback(page)).audio,0);await page.close();
 }
 // Corrupt active save is rejected without mutating valid past records.
 {
  const v=await harness(844,390);
  await v.page.evaluate(k=>localStorage.setItem(k,JSON.stringify({v:1,open:2,best:900,scores:[900,0,0,0,0,0,0,0],turns:[5,0,0,0,0,0,0,0],active:{stage:1,entries:[[29,0]],cur:0,rot:0}})),shapeSave);
  await v.page.reload();await v.reach(()=>v.root.locator('[data-shape-control="16"]:enabled').count(),'bad-save reload');assert.equal(await v.d.n('resumable'),0);assert.equal(await v.d.n('open'),2);assert.equal(await v.d.n('best'),900);await v.page.close();
 }
 console.log('real cabinet 5 sizes, 3 languages, 8 seeded short wins, two natural failures, hosted/standalone deadlines, all 8 full and active private replay; silent',engine);
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
