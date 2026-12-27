import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {CourtReference} from './fixtures/marker-court-reference.mjs';
import {makeCourtDriver,winRoutes} from './fixtures/marker-court-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'marker-court-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/three-line-marker-court/',proof=process.env.COURT_PROOF??'marker-court-proof';
const saveKey='learning-rogue:three-line-marker-court:v1';
const src=[
 "import React,{useState} from 'react';import {createRoot} from 'react-dom/client';",
 "import {ThreeLineMarkerCourt} from './src/mini-games/after-school-rush/pocket/three-line-marker-court/ThreeLineMarkerCourt';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.courtProof={found:0,ends:[],scores:[],audio:0};",
 "const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){window.courtProof.audio++;return orig.apply(this,a);};",
 "function App(){const [lang,L]=useState('JAPANESE'),[ink,I]=useState('original'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "return <><nav className='qa-tools'><button id='lang' onClick={()=>L(lang==='JAPANESE'?'HIRAGANA':lang==='HIRAGANA'?'ENGLISH':'JAPANESE')}>LANG</button><button id='ink' onClick={()=>I(ink==='original'?'pocket':'original')}>INK</button><button id='pause' onClick={()=>P(!pause)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></nav><div data-asr-full-player><ThreeLineMarkerCourt embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={q.has('host')} onPlayable={()=>window.courtProof.found++} onTrialEnd={short?(v)=>window.courtProof.ends.push(v):undefined} onScore={n=>window.courtProof.scores.push(n)} onBack={()=>{}}/></div></>}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/three-line-marker-court/'+n,[(n==='core.wasm'&&process.env.COURT_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:fixed;top:0;left:0;z-index:5;display:flex;gap:2px}.qa-tools button{font-size:9px;padding:1px;height:15px}a{color:inherit}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(proof,{recursive:true});let browser;
try{
 browser=process.env.COURT_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 const fields=['phase','reason','age','stage','turn','pending','cursor','selected','reserve0','reserve1','count0','count1','played','moved','flew','retired0','retired1','placements0','placements1','turns','quiet','lastLines','lastOwnFrom','lastOwnTo','lastOwnRet','lastCpuFrom','lastCpuTo','lastCpuRet','dual','logN','score','mills0','mills1','short','untimed','historyN','remaining',...Array.from({length:18},(_,i)=>'p'+i),...Array.from({length:18},(_,i)=>'protected'+i),...Array.from({length:18},(_,i)=>'legal'+i),...Array.from({length:12},(_,i)=>'line'+i),'mode'];
 const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
 const attr=(root,k)=>root.getAttribute('data-court-'+k),state=p=>p.evaluate(()=>window.courtProof);
 async function harness(width,height,flags=''){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=930,isMobile:width<=930});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-27T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(base+flags);
  const root=page.locator('.three-line-marker-court');for(let i=0;i<100&&!await attr(root,'scene');i++)await page.clock.runFor(40);assert.ok(await attr(root,'scene'));await page.evaluate(()=>document.fonts.ready.then(()=>true));
  let oracle;const probe=()=>root.evaluate((el,f)=>Object.fromEntries(f.map(k=>[k,Number(el.getAttribute('data-court-'+(k==='phase'?'outcome':k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase()))))])),fields);
  const check=s=>assert.deepEqual(fields.map(k=>s[k]),oracle.fields(),'real UI input vs independent board, actual age '+s.age);
  function sync(s){if(!oracle){oracle=new CourtReference(s.stage,!!s.short,!!s.untimed);for(let i=0;i<s.age;i++)oracle.tick(0,0);}else{for(let i=oracle.age;i<s.age;i++)oracle.tick(0,0);}check(s);}
  async function scan(before){for(let i=0;i<12;i++){await page.clock.runFor(17);const s=await probe();if(s.age!==before.age||s.phase!==before.phase)return s;}throw Error('No handheld input at '+before.age);}
  async function tap(k,touch=false){await root.focus();const before=await probe();sync(before);if(touch)await root.locator('[data-court-control="'+k+'"]').tap();else await page.keyboard.press(keys[k]);const after=await scan(before),delta=after.age-before.age;assert(delta>=1&&delta<=4);oracle.tick(k,k);for(let i=1;i<delta;i++)oracle.tick(0,0);check(after);return after;}
  async function advance(n){const before=await probe();sync(before);await page.clock.runFor(n*50);const after=await probe();for(let i=before.age;i<after.age;i++)oracle.tick(0,0);check(after);return after;}
  async function menu(key){let prev=[await attr(root,'scene'),await attr(root,'phase'),await attr(root,'stage'),await attr(root,'pause')].join('/');await root.focus();await page.keyboard.press(key);for(let i=0;i<14;i++){await page.clock.runFor(17);if([await attr(root,'scene'),await attr(root,'phase'),await attr(root,'stage'),await attr(root,'pause')].join('/')!==prev){oracle=undefined;return;}}throw Error('Menu did not transition '+prev);}
  function restoreOracle(saved){const r=new CourtReference(saved.stage,false,false);for(const a of saved.moves)assert.equal(r.click(a),1);if(saved.selected>=0)assert.equal(r.click(saved.selected),1);r.restoreAge(saved.age);oracle=r;}
  const d=makeCourtDriver(probe,tap,advance);return {page,root,probe,tap,advance,menu,restoreOracle,d,errors};
 }
 function won(s){assert.equal(s.phase,1);assert.ok(s.reason===1||s.reason===2);assert(s.played>0);assert.equal(s.reserve0+s.count0+s.retired1,6);assert.equal(s.reserve1+s.count1+s.retired0,6);assert.ok(s.count1<3||s.reason===2);}
 async function capture(h){const {root,page,d}=h;const first=winRoutes[8][0];await d.click(first[1]);const s=await h.probe();assert.equal(s.pending,1);assert.equal(s.lastLines,1);assert.equal(s.reserve0,0);assert.equal(s.lastOwnTo,5);assert.equal(s.played,1);assert.equal(s.lastOwnRet,-1);const data=await root.locator('canvas').evaluate(c=>c.toDataURL()),png=Buffer.from(data.split(',')[1],'base64'),thumbPath=join(proof,'lab--pocket-three-line-marker-court.webp');
  await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toFile(thumbPath);
  const raw=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true}),scaled=await sharp(thumbPath).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([raw.info.width,raw.info.height,raw.info.channels],[128,64,4]);assert.deepEqual([scaled.info.width,scaled.info.height,scaled.info.channels],[256,128,4]);for(let y=0;y<128;y++)for(let x=0;x<256;x++)for(let k=0;k<4;k++)assert.equal(scaled.data[(y*256+x)*4+k],raw.data[(Math.floor(y/2)*128+Math.floor(x/2))*4+k]);
  await page.screenshot({path:join(proof,'actual-mandatory-retirement.png')});await d.click(first[2]);for(const a of winRoutes[8].slice(1))await d.play(a);won(await h.probe());
 }
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,720]]){
  const h=await harness(width,height,'?short&host'),{page,root,d}=h;const c=await root.locator('canvas').boundingBox();assert(c&&Math.abs(c.width/c.height-2)<.035&&c.x>=0&&c.y>=0&&c.x+c.width<=width+1&&c.y+c.height<=height+1);
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-court-control="'+k+'"]').boundingBox();assert(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'44px '+k+' '+width+'x'+height);}
  assert.equal((await state(page)).found,0);
  if(width===390){for(const lang of [2,1,0]){const before=await root.locator('canvas').evaluate(c=>c.toDataURL());await page.locator('#lang').click();await page.clock.runFor(68);assert.equal(await root.locator('canvas').getAttribute('data-court-lang'),String(lang));assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),before);await page.screenshot({path:join(proof,'lcd-language-'+lang+'.png')});}const old=await root.locator('canvas').evaluate(c=>c.toDataURL());await page.locator('#ink').click();await page.clock.runFor(68);assert.notEqual(await root.locator('canvas').evaluate(c=>c.toDataURL()),old);await page.screenshot({path:join(proof,'lcd-color.png')});await page.locator('#ink').click();await page.clock.runFor(68);}
  if(width<=930){await h.tap(2,true);assert.equal((await h.probe()).played,0);await d.go(winRoutes[8][0][1]);const p=await h.tap(16,true);assert.equal(p.pending,1);const before=p.retired0;await h.tap(32,true);assert.equal((await h.probe()).pending,1);assert.equal((await h.probe()).retired0,before);await d.go(winRoutes[8][0][2]);await h.tap(16,true);for(const a of winRoutes[8].slice(1))await d.play(a);}else await d.win(8);
  won(await h.probe());const p=await state(page);assert.deepEqual(p.ends,[true]);assert.equal(p.found,1);assert.equal(p.scores.length,1);assert.equal(p.audio,0);assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);assert.deepEqual(h.errors,[]);
  await page.screenshot({path:join(proof,width+'x'+height+'-win.png')});await page.close();console.log('actual short legal victory',width,height);
 }
 {const h=await harness(390,844,'?short&host');await capture(h);assert.deepEqual(h.errors,[]);await h.page.close();}
 {const h=await harness(390,844,'?short&host');await h.advance(1400);assert.equal((await h.probe()).played,0);assert.equal((await state(h.page)).found,0);await h.d.win(8);won(await h.probe());assert.ok((await h.probe()).age>1400);assert.deepEqual((await state(h.page)).ends,[true]);assert.deepEqual(h.errors,[]);console.log('late Jikkuri real win',(await h.probe()).age);await h.page.close();}
 {const h=await harness(568,320,'?short');await h.advance(1110);const s=await h.probe();assert.equal(s.phase,2);assert.equal(s.reason,5);assert.equal(s.played,0);assert.deepEqual((await state(h.page)).ends,[false]);assert.deepEqual(h.errors,[]);await h.page.close();}
 {const h=await harness(390,844,'?short&host');const first=winRoutes[8][0];await h.d.go(first[1]);await h.root.focus();const prior=await h.probe();await h.page.keyboard.down('z');const before=prior.age;await h.page.clock.runFor(600);await h.page.keyboard.up('z');const s=await h.probe();assert.equal(s.pending,1);assert.equal(s.played,1);assert.equal(s.retired0,prior.retired0);assert(s.age>before+8);await h.page.locator('#pause').click();await h.page.clock.runFor(200);const stopped=(await h.probe()).age;await h.page.clock.runFor(500);assert.equal((await h.probe()).age,stopped);await h.page.locator('#cut').click();await h.page.clock.runFor(100);assert.equal(await attr(h.root,'phase'),'3');assert.deepEqual((await state(h.page)).ends,[]);assert.deepEqual(h.errors,[]);await h.page.close();}
 // Both are real legal routes found by the independent model, not result injections.
 for(const [route,phase,reason] of [[[[ -1,5,15],[9,15,-1],[5,4,-1],[4,5,14],[3,4,-1]],2,2],[[[-1,8,-1],[10,4,-1],[17,16,-1],[16,17,-1],[8,7,-1],[7,8,-1]],3,3]]){
  const h=await harness(390,844,'?short&host');for(const a of route)await h.d.play(a);const q=await h.probe();assert.equal(q.phase,phase);assert.equal(q.reason,reason);assert.deepEqual((await state(h.page)).ends,[false]);assert.equal((await state(h.page)).found,1);assert.deepEqual(h.errors,[]);await h.page.close();console.log('actual CPU block or repeated-position draw',phase,reason);
 }
 {const h=await harness(1280,720),{page,root}=h;await h.menu('z');await h.menu('z');
  for(let i=0;i<8;i++){assert.equal((await h.probe()).stage,i);if(i===1||i===6){const [f,d,k]=winRoutes[i][0];if(f>=0)await h.d.click(f);await h.d.click(d);const q=await h.probe();assert.equal(q.pending,1);assert.equal(q.lastLines,i===6?2:1);assert.equal(q.selected,-1);const ret=q.retired0;const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(saved.active.stage,i);assert.equal(saved.active.selected,-1);assert(saved.active.moves.length>0);
    await page.reload();for(let j=0;j<100&&!await attr(root,'scene');j++)await page.clock.runFor(40);await h.menu('z');await h.menu('z');h.restoreOracle(saved.active);const restored=await h.probe();assert.equal(restored.pending,1);assert.equal(restored.lastLines,i===6?2:1);assert.equal(restored.selected,-1);assert.equal(restored.retired0,ret);assert.deepEqual(fields.filter(k=>/^p[0-9]+$/.test(k)).map(k=>restored[k]),fields.filter(k=>/^p[0-9]+$/.test(k)).map(k=>q[k]));await h.d.click(k);assert.equal((await h.probe()).retired0,ret+1);for(const a of winRoutes[i].slice(1))await h.d.play(a);
   }else await h.d.win(i);const end=await h.probe();won(end);const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);assert.equal(saved.open,Math.min(8,i+2));assert.equal(saved.scores[i],end.score);assert(saved.ticks[i]>0);assert.equal(saved.active,null);console.log('full actual',i,end.age,end.score,end.reason);await h.menu('z');}
  assert.equal(await attr(root,'scene'),'complete');assert.deepEqual(h.errors,[]);assert.equal((await state(page)).audio,0);await page.close();}
 console.log('Actual five sizes, touch and keyboard, native oracle, true wins/losses, late, movement and dual retirement save/reopen, all eight records, JA/EN/kana, actual LCD, silence passed.');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
