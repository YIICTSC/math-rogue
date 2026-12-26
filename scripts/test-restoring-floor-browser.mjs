import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {floorDriver} from './fixtures/restoring-floor-driver.mjs';
import {FloorReference,planFloor,drive,push,W} from './fixtures/restoring-floor-reference.mjs';

const tmp=await mkdtemp(join(tmpdir(),'floor-browser-')),proof=process.env.FLOOR_PROOF??'floor-browser-proof',engine=process.env.FLOOR_ENGINE??'chromium';
await mkdir(proof,{recursive:true});
const src=[
 "import React,{useState,useLayoutEffect,useRef} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {RestoringFloorCourier} from './src/mini-games/after-school-rush/pocket/restoring-floor-courier/RestoringFloorCourier';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),variant=Number(q.get('variant')??0),untimed=q.has('untimed'),host=q.has('host');",
 "window.floorProof={found:0,ends:[],scores:[],audio:0};const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.floorProof.audio++;return original.apply(this,a)};",
 "function App(){const [lang,L]=useState(0),[pal,P]=useState(false),[pause,S]=useState(false),[cut,C]=useState(false),b=useRef(null);",
 "useLayoutEffect(()=>b.current?.focus(),[]);",
 "return <><div className='qa-tools'><button id='lang' onClick={()=>L((lang+1)%3)}>LANG</button><button id='ink' onClick={()=>P(!pal)}>INK</button><button id='pause' onClick={()=>S(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button ref={b} id='back' data-asr-library-back>Back</button>}<RestoringFloorCourier embedded={short} paused={pause} hostOwnsDeadline={host} hostTimedOut={cut} untimedTrial={untimed} trialVariant={variant} palette={pal?'pocket':'original'} languageMode={['JAPANESE','ENGLISH','HIRAGANA'][lang]} onPlayable={()=>window.floorProof.found++} onTrialEnd={short?(x)=>window.floorProof.ends.push(x):undefined} onScore={n=>window.floorProof.scores.push(n)} /></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:join(tmp,'runner.mjs'),platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify('/math-rogue/')},logLevel:'warning'});
const sub='/math-rogue/',folder='public/arcade/restoring-floor-courier/';
const files=new Map([[sub+'runner.mjs',[join(tmp,'runner.mjs'),'text/javascript']],[sub+'runner.css',[join(tmp,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/restoring-floor-courier/'+n,[(n==='core.wasm'&&process.env.FLOOR_TEMP_WASM)||folder+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#17212b;color:#e7eee8}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script></html>')}
 const entry=files.get(url.pathname);if(!entry){res.statusCode=404;return res.end('missing')}
 try{res.setHeader('Content-Type',entry[1]);res.end(await readFile(entry[0]))}catch{res.statusCode=404;res.end('missing')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const saveKey='learning-rogue:restoring-floor-courier:v1';
try{
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function pageFor(w,h,flags=''){
  const touch=w<1000,context=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,locale:'ja-JP'});
  const page=await context.newPage(),errs=[];page.on('pageerror',e=>errs.push(e.message));
  const when=new Date('2026-12-25T00:00:00Z');
  await page.clock.install({time:when});await page.clock.pauseAt(new Date(when.getTime()+1000));await page.goto(base+flags);
  const root=page.locator('.restoring-floor-courier');
  for(let i=0;i<100&&!await root.getAttribute('data-floor-scene');i++)await page.clock.runFor(16);
  assert(await root.getAttribute('data-floor-scene'),'native scene is mounted');
  await page.evaluate(()=>document.fonts.ready.then(()=>true));if(flags.includes('short'))await root.focus();
  const driver=floorDriver(page,root,{touch});
  return {context,page,root,d:driver,errs,w,h,touch};
 }
 async function layout(t){
  const {root,w,h}=t,lcd=root.locator('canvas'),r=await lcd.boundingBox();
  assert(r&&Math.abs(r.width/r.height-2)<.02&&r.width>=64&&r.x>=-1&&r.y>=-1&&r.x+r.width<=w+1&&r.y+r.height<=h+1,'2:1 real LCD visible '+JSON.stringify(r));
  const fits=await root.locator('figcaption').evaluate(el=>el.scrollHeight<=el.clientHeight+1);assert(fits,'lower guide fits the fixed height');
  const buttons=await root.locator('[data-floor-control]').evaluateAll(bs=>bs.map(b=>{const a=b.getBoundingClientRect();return {bit:b.dataset.floorControl,x:a.x,y:a.y,w:a.width,h:a.height}}));
  assert(buttons.some(b=>b.bit==='16')&&buttons.some(b=>b.bit==='32'));
  for(const b of buttons.filter(x=>x.bit!=='64'))assert(b.w>=44&&b.h>=44&&b.x>=-1&&b.y>=-1&&b.x+b.w<=w+1&&b.y+b.h<=h+1,'real visible minimum target '+JSON.stringify(b));
 }
 async function findings(t,found,ends){assert.deepEqual(await t.page.evaluate(()=>({found:window.floorProof.found,ends:window.floorProof.ends,audio:window.floorProof.audio})),{found,ends,audio:0});assert.deepEqual(t.errs,[])}
 async function close(t){await t.context.close()}
 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 for(let i=0;i<sizes.length;i++){
  const [w,h]=sizes[i],t=await pageFor(w,h,'?short&host&variant='+i);await layout(t);
  // Actual quiet idle and ordinary host boundary. Never qualify just for loading.
  await t.d.frame(4);await findings(t,0,[]);
  await t.page.locator('#lang').click();await t.page.clock.runFor(16);assert.equal(await t.d.attr('language'),'en');await layout(t);
  await t.page.locator('#lang').click();await t.page.clock.runFor(16);assert.equal(await t.d.attr('language'),'kana');await layout(t);
  await t.page.locator('#lang').click();await t.page.locator('#ink').click();await t.page.clock.runFor(16);assert.equal(await t.d.attr('language'),'ja');assert.equal(await t.d.attr('palette'),'pocket');
  await t.root.focus();await t.d.win(0,i,true);await findings(t,1,[true]);
  await t.page.screenshot({path:join(proof,'clear-'+w+'x'+h+'.png')});await close(t);
  console.log('PASS true native floor win, 3 locales, color, common layout '+w+'x'+h);
 }
 // All eight short variants, collision and closing-floor losses in real cabinets.
 for(let v=0;v<8;v++){
  if(v>=5){const t=await pageFor(844,390,'?short&host&variant='+v);await t.d.win(0,v,true);await findings(t,1,[true]);await close(t);}
  const t=await pageFor(844,390,'?short&host&variant='+v);await t.d.loss(0,v,true);await findings(t,1,[false]);await close(t);
 }
 // Actual two independent holes and a single conserved cargo marker physically dropped.
 const picture=await pageFor(390,844,'?short&host');
 await picture.page.locator('#ink').click();await picture.page.clock.runFor(16);await picture.root.focus();
 const elapsedPicture=await picture.d.val('age'),witness=drive(new FloorReference(1,0,0),[[0,elapsedPicture]]),prefix=[];
 function act(mask,n=1){for(let i=0;i<n;i++){witness.tick(mask);push(prefix,mask);}}
 act(16);act(0,4);act(32);while(!witness.released&&!witness.phase&&witness.age<elapsedPicture+120)act(0);
 assert.equal(witness.released,1);assert.equal(witness.botfall,1);assert.equal(witness.markers[2][2],0);assert.equal(witness.markers[2][1],3);assert.equal(witness.holes.filter(Boolean).length,2);
 await picture.d.play(prefix);
 for(const k of ['digs','released','botfall','collected','carry','x','y','bx','by'])assert.equal(await picture.d.val(k),witness[k]);
 assert.equal(await picture.d.attr('grid'),witness.grid.join(''));assert.equal(await picture.d.attr('holes'),witness.holes.join(','));
 assert.equal(await picture.d.attr('markers'),witness.markers.map(x=>x.join(',')).join(';'));
 console.log('THUMB_WITNESS '+JSON.stringify({elapsed:elapsedPicture,age:witness.age,released:witness.released,botfall:witness.botfall,cargo:witness.markers[2],holes:witness.holes.filter(Boolean),commands:prefix}));
 const png=await picture.root.locator('canvas').screenshot({scale:'css'});
 // CSS screenshot varies by device. Use the live 128×64 canvas PNG at native pixels.
 const raw=Buffer.from(await picture.root.locator('canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64');
 const md=await sharp(raw).metadata();assert.equal(md.width,128);assert.equal(md.height,64);
 const out=await sharp(raw).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
 const a=await sharp(raw).ensureAlpha().raw().toBuffer(),b=await sharp(out).ensureAlpha().raw().toBuffer();
 for(let y=0;y<128;y++)for(let x=0;x<256;x++)for(let q=0;q<4;q++)assert.equal(b[(y*256+x)*4+q],a[(Math.floor(y/2)*128+Math.floor(x/2))*4+q]);
 await writeFile(join(proof,'yard--pocket-restoring-floor-courier.webp'),out);
 await writeFile(join(proof,'floor-lcd.png'),raw);await writeFile(join(proof,'floor-css.png'),png);
 await picture.page.screenshot({path:join(proof,'floor-release-390x844.png')});
 await picture.page.locator('#cut').click();await picture.page.clock.runFor(100);assert.equal(await picture.d.val('phase'),3);await findings(picture,1,[]);await close(picture);
 // Intrinsic closure-trap loss on both mirrored A/B boards; host cutoff before qualification.
 for(const v of [0,1]){
  const t=await pageFor(844,390,'?short&host&variant='+v);await t.d.loss(0,v,true,{trap:true});await findings(t,1,[false]);await close(t);
 }
 const invalid=await pageFor(1280,800,'?short&host');await invalid.d.action(4);assert.equal(await invalid.d.val('y'),2);assert.equal(await invalid.d.val('moves'),0);await findings(invalid,0,[]);
 await invalid.d.play([[16,1],[0,1],[16,1],[0,1],[32,1]]);
 assert.equal(await invalid.d.val('digs'),2);assert.equal(await invalid.d.val('invalid'),1);assert.equal(await invalid.d.val('released'),0);
 const left=3*W+Number(await invalid.d.val('trapx')),right=3*W+Number(await invalid.d.val('dropx'));
 const initialH=(await invalid.d.attr('holes')).split(',').map(Number);assert(initialH[left]<initialH[right]&&initialH[left]>0);
 await invalid.d.frame(initialH[left]);assert.equal(await invalid.d.val('restored'),1);const after=(await invalid.d.attr('holes')).split(',').map(Number);assert.equal(after[left],0);assert(after[right]>0);
 await invalid.d.frame(after[right]);assert.equal(await invalid.d.val('restored'),2);assert.equal(await invalid.d.val('released'),1);assert.equal(await invalid.d.val('collected'),0);
 await invalid.d.frame(100);assert.equal(await invalid.d.val('released'),1);await findings(invalid,1,[]);await close(invalid);
 const early=await pageFor(1280,800,'?short&host');await early.page.locator('#cut').click();await early.page.clock.runFor(100);assert.equal(await early.d.val('phase'),3);await findings(early,0,[]);await close(early);
 const long=await pageFor(390,844,'?short&host&untimed');await long.page.locator('#cut').click();await long.page.clock.runFor(16);assert.equal(await long.d.val('cut'),0);await long.root.focus();await long.d.win(0,0,true,{late:2600});assert((await long.d.val('age'))>2700);assert.equal(await long.d.val('left'),-1);await findings(long,1,[true]);await close(long);
 // All items themselves do not win before walking to the actual exit.
 const all=await pageFor(1280,800,'?short&host'),elapsedAll=await all.d.val('age'),allPlan=planFloor(1,0,0,{late:elapsedAll,stopAfterAll:true}),allCommands=allPlan.commands.map(x=>[...x]);
 if(elapsedAll){allCommands[0][1]-=elapsedAll;if(!allCommands[0][1])allCommands.shift();}
 await all.d.play(allCommands);assert.equal(await all.d.val('collected'),await all.d.val('goal'));assert.equal(await all.d.val('carry'),1);assert.equal(await all.d.val('phase'),0);await findings(all,1,[]);await close(all);
 const own=await pageFor(1280,800,'?short');await own.d.frame(1200);assert.equal(await own.d.val('phase'),2);assert.equal(await own.d.val('reason'),4);await findings(own,0,[false]);await close(own);
 const hold=await pageFor(1280,800,'?short&host');await hold.d.press(32);await hold.d.frame(120);assert.equal(await hold.d.val('digs'),1);await hold.d.release();
 const age=await hold.d.val('age');await hold.page.locator('#pause').click();await hold.page.clock.runFor(1000);assert.equal(await hold.d.val('age'),age);await hold.page.locator('#pause').click();await hold.page.clock.runFor(50);assert((await hold.d.val('age'))>age);await close(hold);
 // Full list/return focus and real saved active draft. Complete all 8 courses.
 const full=await pageFor(1280,800,'');assert.equal(await full.page.evaluate(()=>document.activeElement.id),'back','loaded cabinet preserves owner back focus');await full.root.focus();await full.d.start();await layout(full);
 // Save with an actual open floor and moving cargo bot, before release.
 const initialAge=await full.d.val('age'),first=planFloor(0,0,0,{late:initialAge}),steps=first.commands.map(x=>[...x]);
 if(initialAge){steps[0][1]-=initialAge;if(!steps[0][1])steps.shift();}
 const index=steps.findIndex(([m])=>m===32);assert(index>=0);await full.d.play(steps.slice(0,index+1));await full.d.frame(10);assert.equal(await full.d.val('digs'),1);assert.equal(await full.d.val('released'),0);
 const before={age:await full.d.val('age'),bx:await full.d.val('bx'),holes:await full.d.attr('holes'),markers:await full.d.attr('markers')};
 await full.d.action(64);assert.equal(await full.d.val('pause'),1);await full.d.action(32);await full.d.waitScene('levels');
 const saved=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert(saved.draft&&saved.draft.stage===0&&saved.scores.every(n=>n===0));
 await full.page.reload();for(let i=0;i<80&&await full.d.attr('scene')!=='title';i++)await full.page.clock.runFor(16);
 await full.root.focus();await full.d.start();assert.equal(await full.d.val('digs'),1);assert((await full.d.val('age'))>=before.age);
 const restored=drive(new FloorReference(0,0,0),saved.draft.commands);
 assert.equal(restored.holes.join(','),before.holes);assert.equal(restored.markers.map(x=>x.join(',')).join(';'),before.markers);
 const extra=await full.d.val('age')-restored.age;assert(extra>=0&&extra<20);drive(restored,[[0,extra]]);
 assert.equal(await full.d.attr('holes'),restored.holes.join(','));assert.equal(await full.d.attr('markers'),restored.markers.map(x=>x.join(',')).join(';'));
 // Resume by playing the tail of the same exact actual route.
 let skip=restored.age;const remaining=[];for(const [mask,n] of first.commands){const used=Math.min(skip,n);skip-=used;if(n>used)remaining.push([mask,n-used]);}
 assert.equal(skip,0);await full.d.play(remaining);assert.equal(await full.d.val('phase'),1);assert.equal(await full.d.val('collected'),first.collected);assert.equal(await full.d.val('released'),1);
 const reopened=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(reopened.open,2);assert(reopened.scores[0]>0);assert.equal(reopened.draft,null);
 // Continue the resumed campaign through the remaining seven depots.
 for(let s=1;s<8;s++){
  await full.d.action(16);
  for(let k=0;k<30&&(await full.d.val('selected'))!==s;k++)await full.page.clock.runFor(16);
  assert.equal(await full.d.val('selected'),s);
  assert.equal(await full.d.val('phase'),0);
  await full.d.win(s,s,false);
  const r=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(r.open,Math.min(8,s+2));assert(r.scores[s]>0);assert.equal(r.draft,null);
 }
 await full.d.action(16);await full.d.waitScene('complete');await full.page.screenshot({path:join(proof,'all-eight-1280x800.png')});
 assert.equal(await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)).scores.filter(Boolean).length,saveKey),8);
 await full.page.reload();for(let i=0;i<80&&await full.d.attr('scene')!=='title';i++)await full.page.clock.runFor(16);
 assert.equal(await full.d.val('open'),8);assert.equal(await full.d.val('resume'),-1);assert((await full.d.val('best'))>0);assert.deepEqual(full.errs,[]);await close(full);
 console.log('PASS real healthy full save draft, 8 courses, true robot collision/closure loss, time cutoff, Jikkuri survival, nearest 2x authentic LCD and silence');
}finally{await browser?.close();server.close();await rm(tmp,{recursive:true,force:true});}
