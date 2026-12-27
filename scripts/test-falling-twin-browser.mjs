import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {twinDriver} from './fixtures/falling-twin-driver.mjs';
import {beginTwin,stepTwin,vector,fields,components,legal} from './fixtures/falling-twin-reference.mjs';

const tmp=await mkdtemp(join(tmpdir(),'twin-browser-')),proof=process.env.TWIN_PROOF??'twin-browser-proof',engine=process.env.TWIN_ENGINE??'chromium';
await mkdir(proof,{recursive:true});
const src=[
 "import React,{useState,useLayoutEffect,useRef} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {FallingTwinClusterLab} from './src/mini-games/after-school-rush/pocket/falling-twin-cluster-lab/FallingTwinClusterLab';",
 "const q=new URLSearchParams(location.search),short=q.has('short'),variant=Number(q.get('variant')??0),untimed=q.has('untimed'),host=q.has('host');",
 "window.twinProof={found:0,ends:[],scores:[],audio:0};const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.twinProof.audio++;return original.apply(this,a)};for(const c of [window.OscillatorNode,window.AudioBufferSourceNode])if(c){const start=c.prototype.start;c.prototype.start=function(...a){window.twinProof.audio++;return start.apply(this,a)}};",
 "function App(){const [lang,L]=useState(0),[pal,P]=useState(false),[pause,S]=useState(false),[cut,C]=useState(false),b=useRef(null);",
 "useLayoutEffect(()=>b.current?.focus(),[]);",
 "return <><div className='qa-tools'><button id='lang' onClick={()=>L((lang+1)%3)}>LANG</button><button id='ink' onClick={()=>P(!pal)}>INK</button><button id='pause' onClick={()=>S(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button ref={b} id='back' data-asr-library-back>Back</button>}<FallingTwinClusterLab embedded={short} paused={pause} hostOwnsDeadline={host} hostTimedOut={cut} untimedTrial={untimed} trialVariant={variant} palette={pal?'pocket':'original'} languageMode={['JAPANESE','ENGLISH','HIRAGANA'][lang]} onPlayable={()=>window.twinProof.found++} onTrialEnd={short?(x)=>window.twinProof.ends.push(x):undefined} onScore={n=>window.twinProof.scores.push(n)} /></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:join(tmp,'runner.mjs'),platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify('/math-rogue/')},logLevel:'warning'});
const sub='/math-rogue/',folder='public/arcade/falling-twin-cluster-lab/';
const files=new Map([[sub+'runner.mjs',[join(tmp,'runner.mjs'),'text/javascript']],[sub+'runner.css',[join(tmp,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/falling-twin-cluster-lab/'+n,[(n==='core.wasm'&&process.env.TWIN_TEMP_WASM)||folder+n,n==='core.wasm'?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#17212b;color:#e7eee8}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script></html>')}
 const entry=files.get(url.pathname);if(!entry){res.statusCode=404;return res.end('missing')}
 try{res.setHeader('Content-Type',entry[1]);res.end(await readFile(entry[0]))}catch{res.statusCode=404;res.end('missing')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const saveKey='learning-rogue:falling-twin-cluster-lab:v1';
try{
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 async function pageFor(w,h,flags=''){
  const touch=w<1000,context=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,locale:'ja-JP'});
  const page=await context.newPage(),errs=[];page.on('pageerror',e=>errs.push(e.message));
  const when=new Date('2026-12-25T00:00:00Z');
  await page.clock.install({time:when});await page.clock.pauseAt(new Date(when.getTime()+1000));await page.goto(base+flags);
  const root=page.locator('.falling-twin-cluster-lab');
  for(let i=0;i<100&&!await root.getAttribute('data-twin-scene');i++)await page.clock.runFor(16);
  assert(await root.getAttribute('data-twin-scene'),'native scene is mounted');
  await page.evaluate(()=>document.fonts.ready.then(()=>true));if(flags.includes('short'))await root.focus();
  const driver=twinDriver(page,root,{touch});
  return {context,page,root,d:driver,errs,w,h,touch};
 }
 async function layout(t){
  const {root,w,h}=t,lcd=root.locator('canvas'),r=await lcd.boundingBox();
  assert(r&&Math.abs(r.width/r.height-2)<.02&&r.width>=64&&r.x>=-1&&r.y>=-1&&r.x+r.width<=w+1&&r.y+r.height<=h+1,'2:1 real LCD visible '+JSON.stringify(r));
  const fits=await root.locator('figcaption').evaluate(el=>el.scrollHeight<=el.clientHeight+1);assert(fits,'lower guide fits the fixed height');
  const buttons=await root.locator('[data-twin-control]').evaluateAll(bs=>bs.map(b=>{const a=b.getBoundingClientRect();return {bit:b.dataset.twinControl,x:a.x,y:a.y,w:a.width,h:a.height}}));
  assert(buttons.some(b=>b.bit==='16')&&buttons.some(b=>b.bit==='32'));
  for(const b of buttons.filter(x=>x.bit!=='64'))assert(b.w>=44&&b.h>=44&&b.x>=-1&&b.y>=-1&&b.x+b.w<=w+1&&b.y+b.h<=h+1,'real visible minimum target '+JSON.stringify(b));
 }
 async function findings(t,found,ends){assert.deepEqual(await t.page.evaluate(()=>({found:window.twinProof.found,ends:window.twinProof.ends,audio:window.twinProof.audio})),{found,ends,audio:0});assert.deepEqual(t.errs,[])}
 async function close(t){await t.context.close()}



 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 async function canvas(t){return t.root.locator('canvas').evaluate(c=>c.toDataURL('image/png'));}
 for(let i=0;i<sizes.length;i++){
  const [w,h]=sizes[i],t=await pageFor(w,h,'?short&host&variant='+i);await layout(t);await findings(t,0,[]);
  await t.d.press(4);assert.equal(await t.d.val('qual'),0);assert.equal(await t.d.val('mode'),0);await findings(t,0,[]);
  await t.page.locator('#pause').click();await t.page.clock.runFor(34);
  const age=await t.d.val('age'),ja=await canvas(t);
  await t.page.locator('#lang').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('language'),'en');const en=await canvas(t);assert.notEqual(ja,en);await layout(t);
  await t.page.locator('#lang').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('language'),'kana');const kana=await canvas(t);assert.notEqual(ja,kana);assert.notEqual(en,kana);await layout(t);assert.equal(await t.d.val('age'),age);
  await t.page.locator('#lang').click();await t.page.locator('#ink').click();await t.page.clock.runFor(34);assert.equal(await t.d.attr('palette'),'pocket');assert.notEqual(ja,await canvas(t));
  await t.page.locator('#pause').click();await t.page.clock.runFor(34);await t.root.focus();const win=await t.d.win();assert.equal(win.markcount,2);assert.equal(win.totalstages,4);assert(win.splitframes>=2&&win.cascades===2);await findings(t,1,[true]);
  await t.page.screenshot({path:join(proof,'clear-'+w+'x'+h+'.png')});await close(t);console.log('PASS genuine linked duo/independent settlement/two automatic cascades '+w+'x'+h+' JA/EN/kana/palette');
 }
 for(let v=0;v<8;v++){
  if(v>=5){const t=await pageFor(844,390,'?short&host&variant='+v);await t.d.win();await findings(t,1,[true]);await close(t);}
  const lost=await pageFor(v===3?844:1280,v===3?390:800,'?short&host&variant='+v);const end=await lost.d.lose('finite');
  assert.equal(end.pairsused,3);assert.equal(end.placements,3);assert.equal(end.clears,0);assert.equal(end.markcount,0);assert(components(end).every(g=>g.cells.length<4));if(v===3){assert(components(end).some(g=>g.cells.length===2));assert(components(end).some(g=>g.cells.length===3));}
  await findings(lost,1,[false]);await close(lost);
  const comparison=await pageFor(1280,800,'?short&host&variant='+v);const one=await comparison.d.run('contrast');
  assert.equal(one.lastchain,1);assert.equal(one.totalstages,1);assert.equal(one.markcount,0);assert.equal(one.cascades,0);assert.equal(one.score,10*one.clears);
  if(v===0){assert.equal(one.lastgroups,2);assert.equal(one.clears,8);assert.equal(one.score,80);}
  await findings(comparison,1,[]);await close(comparison);
 }
 const over=await pageFor(390,844,'?short&host');const o=await over.d.lose('overflow');assert.equal(o.reason,2);assert.equal(o.pairlive,0);assert(o.c38!==0||o.c44!==0);assert.equal(o.clears,0);await findings(over,1,[false]);await close(over);
 const left=await pageFor(390,844,'?short&host'),right=await pageFor(844,390,'?short&host');const old=await left.d.snap(),old2=await right.d.snap();assert.equal(old.id0,old2.id0);assert.equal(old.id1,old2.id1);
 const a0=await left.d.step(16),b0=await right.d.step(32);assert.equal(a0.orient,3);assert.equal(b0.orient,1);assert.equal(a0.id0,b0.id0);assert.equal(a0.id1,b0.id1);assert.equal(a0.px,b0.px);assert.equal(a0.py,b0.py);await findings(left,1,[]);await findings(right,1,[]);await close(left);await close(right);
 const blocked=await pageFor(390,844,'?short&host');await blocked.d.step(1);await blocked.d.step(0);await blocked.d.step(1);await blocked.d.step(0);const edge=await blocked.d.snap();assert.equal(edge.px,0);const bad=await blocked.d.step(16);assert.equal(bad.orient,edge.orient);assert.equal(bad.px,edge.px);assert.equal(bad.py,edge.py);assert.equal(bad.id0,edge.id0);assert.equal(bad.id1,edge.id1);assert.equal(bad.rejects,edge.rejects+1);await close(blocked);
 const collision=await pageFor(1280,800,'?short&host');await collision.d.step(8);await collision.d.step(8);await collision.d.step(8);await collision.d.step(0);await collision.d.step(32);await collision.d.step(0);const occ=await collision.d.snap();assert.equal(occ.py,5);assert.equal(occ.orient,1);assert(!legal(occ,occ.px,occ.py,2));const reject=await collision.d.step(32);assert.equal(reject.orient,1);assert.equal(reject.py,occ.py);assert.equal(reject.id0,occ.id0);assert.equal(reject.id1,occ.id1);assert.equal(reject.rejects,occ.rejects+1);await close(collision);
 const held=await pageFor(1280,800,'?short&host');await held.root.focus();await held.page.keyboard.down('z');await held.d.frame(8);assert.equal(await held.d.val('orient'),3);assert.equal(await held.d.val('rotations'),1);await held.page.keyboard.up('z');await findings(held,1,[]);await close(held);
 const idle=await pageFor(390,844,'?short&host');await idle.d.run('idle');await findings(idle,0,[]);assert.equal(await idle.d.val('phase'),0);await idle.page.locator('#cut').click();await idle.page.clock.runFor(100);assert.equal(await idle.d.val('phase'),3);assert.equal(await idle.d.val('reason'),3);await findings(idle,0,[]);await close(idle);
 const long=await pageFor(390,844,'?short&host&untimed');await long.page.locator('#cut').click();await long.page.clock.runFor(34);assert.equal(await long.d.val('cut'),0);await long.d.frame(2700);await findings(long,0,[]);await long.d.win();await findings(long,1,[true]);assert(await long.d.val('age')>2700);await close(long);
 const mid=await pageFor(844,390,'?short&host&untimed&variant=2');const stable=await mid.d.middle();await findings(mid,1,[]);assert.equal(stable.markcount,1);assert.equal(stable.phase,0);
 await mid.d.frame(2700);const waiting=await mid.d.snap();for(const k of fields.filter(k=>k!=='age'&&k!=='prev'))assert.equal(waiting[k],stable[k]);assert.equal(waiting.age,stable.age+2700);await findings(mid,1,[]);await mid.d.win();await findings(mid,1,[true]);await close(mid);
 const longLoss=await pageFor(1280,800,'?short&host&untimed&variant=5');await longLoss.d.frame(2700);await longLoss.d.lose('finite');await findings(longLoss,1,[false]);await close(longLoss);
 const own=await pageFor(390,844,'?short');await own.d.frame(1810);assert.equal(await own.d.val('phase'),3);assert.equal(await own.d.val('reason'),4);await findings(own,0,[]);await close(own);

 // True automatic second-stage group after first physical removal + independent settlement.
 const chainPicture=await pageFor(390,844,'?short&host');await chainPicture.page.locator('#ink').click();await chainPicture.page.clock.runFor(34);await chainPicture.root.focus();const chain=await chainPicture.d.cascade();
 assert.equal(chain.chain,1);assert.equal(chain.mode,3);assert(chain.fallsince>0&&chain.clearcount>=4&&chain.clears>=4);
 await chainPicture.page.screenshot({path:join(proof,'twin-actual-cascade-390x844.png')});await close(chainPicture);
 // Actual canonical frame: after the first true two-step cascade, second linked pair is
 // airborne over the unequal tray while last chain 2 remains visible.
 const picture=await pageFor(390,844,'?short&host');await picture.page.locator('#ink').click();await picture.page.clock.runFor(34);await picture.root.focus();const p=await picture.d.canonical();
 assert.equal(p.batch,1);assert.equal(p.mode,1);assert.equal(p.pairlive,1);assert.equal(p.markcount,1);assert.equal(p.lastchain,2);assert.equal(p.totalstages,2);assert.equal(p.cascades,1);assert(p.splitframes>0&&p.py===5);
 console.log('THUMB_WITNESS '+JSON.stringify({age:p.age,batch:p.batch,markcount:p.markcount,lastchain:p.lastchain,totalstages:p.totalstages,cascades:p.cascades,mode:p.mode,px:p.px,py:p.py,orient:p.orient,pa:p.pa,pb:p.pb,id0:p.id0,id1:p.id1,splitframes:p.splitframes,clears:p.clears,score:p.score}));
 const raw=Buffer.from((await canvas(picture)).split(',')[1],'base64'),md=await sharp(raw).metadata();assert.equal(md.width,128);assert.equal(md.height,64);
 const out=await sharp(raw).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer(),a=await sharp(raw).ensureAlpha().raw().toBuffer(),b=await sharp(out).ensureAlpha().raw().toBuffer();
 for(let y=0;y<128;y++)for(let x=0;x<256;x++)for(let q=0;q<4;q++)assert.equal(b[(y*256+x)*4+q],a[(Math.floor(y/2)*128+Math.floor(x/2))*4+q]);
 await writeFile(join(proof,'lab--pocket-falling-twin-cluster-lab.webp'),out);await writeFile(join(proof,'twin-lcd.png'),raw);await picture.page.screenshot({path:join(proof,'twin-airborne-390x844.png')});await picture.page.locator('#cut').click();await picture.page.clock.runFor(100);assert.equal(await picture.d.val('phase'),3);await findings(picture,1,[]);assert.equal(await picture.page.evaluate(k=>localStorage.getItem(k),saveKey),null);await close(picture);

 async function restore(t,first){
  await t.d.press(64);await t.d.want('pause',1);await t.d.press(32);await t.d.want('scene','levels');
  const draft=JSON.parse(await t.page.evaluate(k=>localStorage.getItem(k),saveKey));assert.equal(draft.open,1);assert.equal(draft.best,0);assert.equal(draft.draft.stage,0);assert.deepEqual(draft.scores,Array(8).fill(0));assert.deepEqual(draft.chains,Array(8).fill(0));assert(draft.draft.commands.length>0);
  const committed=beginTwin(0,0,0);for(const [mask,n] of draft.draft.commands)for(let j=0;j<n;j++)stepTwin(committed,mask);
  assert.deepEqual(vector(committed),vector(first),'exact committed full-state midgame draft');
  await t.page.reload({waitUntil:'domcontentloaded'});for(let i=0;i<100&&!await t.d.attr('scene');i++)await t.page.clock.runFor(16);await t.d.start(0);
  const resumed=await t.d.snap();assert(resumed.age>=committed.age&&resumed.age-committed.age<12);for(let j=committed.age;j<resumed.age;j++)stepTwin(committed,0);
  assert.deepEqual(vector(resumed),vector(committed),'exact moving pair/board/clear flash/score reconstructed on actual resume');
 }
 const settlement=await pageFor(1280,800);await settlement.d.start(0);const cs=await settlement.d.cascade();await restore(settlement,cs);await settlement.d.win('resume-resolution');await findings(settlement,0,[]);await close(settlement);
 const full=await pageFor(1280,800);await full.d.start(0);await layout(full);const first=await full.d.partial();await restore(full,first);await full.d.win('resume');
 let scores=[],chains=[];
 for(let stage=0;stage<8;stage++){
  if(stage>0){await full.d.press(16);await full.d.want('scene','field');assert.equal(await full.d.val('stage'),stage);await full.d.win();}
  scores.push(await full.d.val('score'));chains.push(await full.d.val('bestchain'));
  const r=JSON.parse(await full.page.evaluate(k=>localStorage.getItem(k),saveKey));
  assert.equal(r.open,Math.min(8,stage+2));assert.equal(r.best,Math.max(...scores));assert.deepEqual(r.scores,[...scores,...Array(7-stage).fill(0)]);assert.deepEqual(r.chains,[...chains,...Array(7-stage).fill(0)]);assert.equal(r.draft,null);
 }
 await full.d.press(16);await full.d.want('scene','complete');await full.page.screenshot({path:join(proof,'twin-all-eight.png')});await findings(full,0,[]);await close(full);
 console.log('PASS all 8 real short wins, eight finite no-score natural losses, actual overflow, same-seed single-stage contrast including simultaneous two groups, true blocked/opposite rotation, independent unequal gravity, two safe-pad late paths + late loss, actual own/host cut, all eight full midair and real cascade restoration, actual nearest LCD and silence.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true});}
