import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const out=process.env.MEMORY_POST_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'memory-post-')),base='/math-rogue/';
const bundle=join(scratch,'post.mjs'),assets='public/arcade/starlight-memory-post/',key='learning-rogue:starlight-memory-post:v1';
const JSX="\n import React,{useState} from 'react';\n import {createRoot} from 'react-dom/client';\n import {StarlightMemoryPost} from './src/mini-games/after-school-rush/pocket/starlight-memory-post/StarlightMemoryPost';\n import {memoryGlyphsOK} from './src/mini-games/after-school-rush/pocket/starlight-memory-post/memoryVisual';\n import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';\n const trial=new URLSearchParams(location.search).has('trial');\n let level=.41;\n const scope=new PocketNativeAudio(()=>({bgm:.75,sfx:level}));\n scope.setAudible(true,false);\n const buses=[];\n const wired=scope.destination.bind(scope);\n scope.destination=(ctx,k)=>{const b=wired(ctx,k);buses.push([k,b]);return b;};\n window.postProof={glyphs:memoryGlyphsOK(),qualify:0,ends:[],scores:[],notes:0,backs:0};\n window.postAudio=()=>buses.map(([k,b])=>[k,b.gain.value]);\n const start=OscillatorNode.prototype.start;\n OscillatorNode.prototype.start=function(...args){window.postProof.notes++;return start.apply(this,args);};\n function Game(){\n  const [lang,setLang]=useState('HIRAGANA'),[hidden,hide]=useState(false);\n  if(hidden)return <button id=\"library\">Library</button>;\n  return <><aside style={{display:'flex',gap:4,justifyContent:'center'}}>\n   <button id=\"locale\" onClick={()=>setLang(lang==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN/KANA</button>\n   <button id=\"mute\" onClick={()=>{level=level>0?0:.41;scope.refresh();}}>MUTE</button>\n  </aside><PocketNativeAudioContext.Provider value={scope}>\n   <StarlightMemoryPost embedded={trial} palette=\"pocket\" languageMode={lang} getSfxLevel={()=>level}\n    onBack={()=>{window.postProof.backs++;hide(true);requestAnimationFrame(()=>document.querySelector('#library')?.focus());}}\n    onPlayable={()=>window.postProof.qualify++}\n    onTrialEnd={trial?(won)=>window.postProof.ends.push(won):undefined}\n    onScore={n=>window.postProof.scores.push(n)} />\n  </PocketNativeAudioContext.Provider></>;\n }\n createRoot(document.getElementById('root')).render(<Game/>);\n";
await build({stdin:{contents:JSX,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const files=new Map([[base+'post.mjs',[bundle,'text/javascript']],[base+'post.css',[join(scratch,'post.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/starlight-memory-post/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===base){res.setHeader('content-type','text/html');res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#141827}</style><link rel="stylesheet" href="post.css"><div id="root"></div><script type="module" src="post.mjs"></script>');return;}
 const f=files.get(url.pathname);
 try{if(!f)throw Error('missing');res.setHeader('Content-Type',f[1]);res.end(await readFile(f[0]));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const site='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 if(out)await mkdir(out,{recursive:true});
 for(const [width,height,touch,mode] of [[1280,800,false,'full'],[844,390,true,'full'],[390,844,true,'clear'],[568,320,true,'miss'],[320,568,true,'timeout']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});page.setDefaultTimeout(9000);
  const cdp=touch?await page.context().newCDPSession(page):null,errs=[],fetched=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('request',r=>fetched.push(r.url()));
  const full=mode==='full',url=site+base+(full?'':'?trial=1');
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:01Z'));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const host=page.locator('.starlight-memory-post'),lcd=host.locator('canvas'),caption=host.locator('figcaption');
  const ctrl=n=>host.locator('[data-smp-control="'+n+'"]');
  const read=n=>host.getAttribute('data-smp-'+n),num=async n=>Number(await read(n));
  const data=()=>page.evaluate(()=>window.postProof);
  const audio=()=>page.evaluate(()=>window.postAudio());
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),key);
  const advance=ms=>page.clock.runFor(ms);
  const shot=async name=>{if(out)await page.screenshot({path:join(out,name+'-'+width+'x'+height+'.png')});};
  async function want(name,value,tries=160){
   for(let i=0;i<tries;i++){if(await read(name)===String(value))return;await advance(34);}
   assert.equal(await read(name),String(value),name+' at '+width+'x'+height);
  }
  const KEYS={1:'ArrowLeft',2:'d',4:'ArrowUp',8:'s',16:'z',32:'x',64:'p'};
  async function hold(n){
   if(!touch){await page.keyboard.down(KEYS[n]);return ()=>page.keyboard.up(KEYS[n]);}
   const el=ctrl(n);await el.scrollIntoViewIfNeeded();const r=await el.boundingBox();
   assert(r&&r.width>=44&&r.height>=44,'touch target '+n);
   assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}));
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}]});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function press(n){
   const up=await hold(n);await advance(102);await up();await advance(70);
  }
  async function walk(pattern){
   const bit={L:1,R:2,U:4,D:8};let i=0;
   for(const d of pattern){await press(bit[d]);await want('cursor',++i,10);}
  }
  await want('scene',full?'title':'map');
  assert((await data()).glyphs);
  const b=await lcd.boundingBox(),caseBounds=await host.locator('.arduboy-console').boundingBox();
  assert(b&&caseBounds&&b.width>120&&Math.abs(b.width/b.height-2)<.012);
  assert(caseBounds.x>=0&&caseBounds.x+caseBounds.width<=width+1&&caseBounds.y+caseBounds.height<=height+1);
  assert(Math.abs(b.x+b.width/2-width/2)<3,'LCD not centered');
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');
  if(full){
   await shot('title-kana');
   const jp=await lcd.evaluate(c=>c.toDataURL());await page.locator('#locale').click();await advance(70);
   assert.notEqual(jp,await lcd.evaluate(c=>c.toDataURL()));assert.match(await caption.innerText(),/Remember/);
   await page.locator('#locale').click();await advance(70);
   // Refocus cabinet via an actual button click only on touch; click toolbar to change language not a movement.
   if(!touch)await host.focus();
   const release=await hold(16);await advance(480);await want('scene','select');await release();await advance(180);
   await want('scene','select',2);
   await press(2);await want('active',0); // course 2 is locked
   await press(16);await want('mode',0);const uncovered=await lcd.evaluate(c=>c.toDataURL());await shot('preview');
   await want('mode',1);assert.notEqual(uncovered,await lcd.evaluate(c=>c.toDataURL()));
   assert.equal(await num('cursor'),0);assert.match(await caption.innerText(),/Bで/);
   const beforeAudio=(await data()).notes;await press(1);await want('misses',1);assert.equal((await data()).qualify,0);
   assert((await data()).notes>beforeAudio);assert((await audio()).some(([c,v])=>c==='sfx'&&Math.abs(v-.41)<.01));assert((await audio()).every(([c])=>c==='sfx'));
   await page.locator('#mute').click();assert((await audio()).every(([,v])=>v===0));
   if(!touch)await host.focus();
   const notes=(await data()).notes;await press(32);await want('replays',1);await want('mode',1);
   assert.equal((await data()).notes,notes,'muted hint must emit no oscillators');
   await walk('DRRURRU');await want('mode',2);await shot('saved-delivery');
   assert.equal((await data()).qualify,0);assert.equal((await data()).ends.length,0);
   const s=await save();assert.equal(s.unlocked,2);assert(s.best[0]>0);
   await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');await press(16);await want('scene','select');await press(2);await want('active',1);
   await press(16);await want('mode',0);await want('stage',1);
   if(!touch){
    await press(64);await want('paused',1);const before=await num('tick');await advance(400);assert.equal(await num('tick'),before);
    await press(64);await want('paused',0);
   }
   assert.deepEqual(await save(),s);
   await page.getByRole('button',{name:'もどる',exact:true}).click();await advance(64);await page.locator('#library').waitFor();
   assert.equal(await page.evaluate(()=>document.activeElement.id),'library');assert.equal((await data()).backs,1);
  }else if(mode==='clear'){
   await shot('trial-preview');await want('mode',1);await walk('RUURRDRU');assert.equal((await data()).qualify,0);
   await walkTail();
   async function walkTail(){await press(2);await want('deliveries',1);assert.equal((await data()).qualify,1);assert.equal((await data()).ends.length,0);}
   await want('stage',1);await want('mode',1);
   await walk('RRUULURRRDRUR');await want('mode',3);
   const p=await data();assert.equal(p.qualify,1);assert.deepEqual(p.ends,[true]);assert.equal(p.scores.length,1);
   assert.match(await caption.innerText(),/2つの/);await shot('trial-two-deliveries');assert.equal(await save(),null);
  }else if(mode==='miss'){
   await want('mode',1);await press(32);await want('replays',1);await want('mode',1);
   assert.equal((await data()).qualify,0);assert.equal(await num('deliveries'),0);
   for(let i=0;i<4;i++){await press(1);await want('misses',i+1);}
   await want('mode',5);assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).qualify,0);
   assert.match(await caption.innerText(),/4かい/);await shot('trial-wrong-route');assert.equal(await save(),null);
  }else{
   await want('mode',1);await advance(28000);await want('mode',4);
   assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).qualify,0);
   assert.match(await caption.innerText(),/じかんぎれ/);await shot('trial-timed-out');assert.equal(await save(),null);
  }
  assert.deepEqual(errs,[]);
  assert(fetched.some(u=>u.endsWith('/arcade/starlight-memory-post/core.wasm')));
  assert(!fetched.some(u=>/\.(?:mp3|wav|ogg)(?:\?|$)/i.test(u)));
  await page.close();console.log(width+'x'+height+' '+mode+': real '+(touch?'CDP touchscreen':'keyboard')+' cabinet passed');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
