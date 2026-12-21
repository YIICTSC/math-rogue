import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const root='/math-rogue/',folder='public/arcade/dusk-span-relay/',save='learning-rogue:dusk-span-relay:v1';
const scratch=await mkdtemp(join(tmpdir(),'dusk-browser-')),bundle=join(scratch,'fixture.mjs'),out=process.env.DUSK_SPAN_PROOF;
const fixture=[
 "import React,{useLayoutEffect,useState} from 'react';", "import {createRoot} from 'react-dom/client';",
 "import {DuskSpanRelay} from './src/mini-games/after-school-rush/pocket/dusk-span-relay/DuskSpanRelay';",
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
 "<PocketNativeAudioContext.Provider value={scope}><DuskSpanRelay embedded={trial} languageMode={locale} palette={theme} hostTimedOut={ended} hostOwnsDeadline={q.has('host')} getSfxLevel={()=>window.proof.master} onScore={v=>window.proof.scores.push(v)} onPlayable={()=>window.proof.found++} onTrialEnd={trial?win=>window.proof.outcomes.push(win):undefined}/></PocketNativeAudioContext.Provider></main></>;}",
 "createRoot(document.getElementById('root')).render(<Fixture/>);",
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,bundle:true,format:'esm',platform:'browser',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const paths=new Map([[root+'fixture.mjs',[bundle,'text/javascript']],[root+'fixture.css',[join(scratch,'fixture.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/dusk-span-relay/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
 const layouts=[[1280,800,false,'full'],[844,390,true,'full-color'],[568,320,true,'short-landscape'],[390,844,true,'short-win'],[320,568,true,'short-over'],[414,896,true,'short-cancel'],[932,430,true,'short-host']];
 for(const [width,height,touch,kind] of layouts){
  const trial=kind.startsWith('short'),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
  const url=base+(trial?'?trial=1':'')+(kind==='short-host'?'&host=1':'');
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const host=page.locator('.dusk-span-relay'),canvas=host.locator('canvas');
  const control=n=>host.locator('[data-span-control="'+n+'"]');
  const state=()=>page.evaluate(()=>window.proof);
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),save);
  const attr=n=>host.getAttribute('data-span-'+n);
  const val=async n=>+(await attr(n));
  async function wait(n,v,tries=100,ms=18){
   for(let i=0;i<tries;i++){if(await attr(n)===String(v))return;await page.clock.runFor(ms);}
   throw Error(kind+' expected '+n+'='+v+' got '+await attr(n));
  }
  async function snap(n){if(out)await host.screenshot({path:join(out,kind+'-'+n+'.png')});}
  const keys={16:'z',32:'x',1:'ArrowLeft',2:'ArrowRight',64:'p'};
  async function down(n){
   if(!touch){await page.keyboard.down(keys[n]);return;}
   const b=await control(n).boundingBox();
   assert.ok(b&&b.width>=44&&b.height>=44,kind+' '+n+' '+JSON.stringify(b));
   assert.ok(await control(n).evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),kind+' control is covered');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:n}]});
  }
  async function up(n,abort=false){
   if(!touch){await page.keyboard.up(keys[n]);return;}
   await cdp.send('Input.dispatchTouchEvent',{type:abort?'touchCancel':'touchEnd',touchPoints:[]});
  }
  async function tap(n){await down(n);await page.clock.runFor(64);await up(n);await page.clock.runFor(32);}
  async function cross(type='center'){
   const g=await val('gap'),w=await val('width'),s=await val('span');
   const target={center:g+Math.floor(w/2),under:g-1,over:g+w,edge:g}[type];
   await down(32);
   await wait('length',target,200,16);
   if(kind==='full'&&s===0)await snap('charging');
   await up(32);
   const clearAfter=trial?1:2;
   if(type==='under'||type==='over')await wait('phase',6);
   else if(s===clearAfter)await wait('phase',5);
   else await wait('span',s+1);
  }
  await wait('scene',trial?'board':'title');
  const display=await canvas.boundingBox();
  assert.ok(display?.width>100&&Math.abs(display.width/display.height-2)<.03,JSON.stringify(display));
  for(const key of [16,32,1,2,4,8]){
   const r=await control(key).boundingBox();
   assert.ok(r&&r.width>=44&&r.height>=44&&r.x>=0&&r.x+r.width<=width+1&&r.y>=0&&r.y+r.height<=height+1,kind+' control '+key+' '+JSON.stringify(r));
  }
  if(!trial){
   assert.equal(await page.locator('#back').evaluate(x=>document.activeElement===x),true);
   await page.locator('#back').click();assert.equal(await page.locator('body').getAttribute('data-back'),'yes');
   await host.focus();
   const kana=await canvas.evaluate(el=>el.toDataURL());
   await page.locator('#lang').click();await page.clock.runFor(50);
   const english=await canvas.evaluate(el=>el.toDataURL());assert.notEqual(kana,english);
   await page.locator('#lang').click();await page.locator('#ink').click();await page.clock.runFor(50);
   assert.notEqual(await canvas.evaluate(el=>el.toDataURL()),kana);
   await host.focus();await tap(16);await wait('scene','routes');
   await tap(16);await wait('scene','board');
   if(kind==='full-color'){await page.locator('#mute').click();await host.focus();}
   for(let i=0;i<3;i++)await cross();
   await snap('clear');
   assert.deepEqual(await saved(),{unlocked:2,best:480});
   assert.equal((await state()).scores[0],480);
   if(kind==='full')assert.ok((await state()).sfx.some(g=>g.some(v=>Math.abs(v-.42)<.001)));
   else assert.equal((await state()).sfx.length,0);
   await page.reload({waitUntil:'domcontentloaded'});await wait('scene','title');assert.equal(await val('open'),2);assert.equal(await val('route'),1);
   await host.focus();await tap(16);await tap(16);await wait('scene','board');assert.equal(await val('gap'),23);
  }else if(kind==='short-win'||kind==='short-landscape'){
   await cross();assert.equal((await state()).found,0);assert.equal(await val('span'),1);await snap('after-first-span');
   await cross('edge');assert.deepEqual((await state()).outcomes,[true]);assert.equal((await state()).found,1);
   assert.deepEqual((await state()).scores,[230]);assert.equal(await saved(),null);await snap('clear');
  }else if(kind==='short-over'){
   await cross('over');assert.equal(await val('outcome'),1);assert.deepEqual((await state()).outcomes,[false]);assert.equal((await state()).found,0);
   await snap('overshoot');
  }else if(kind==='short-cancel'){
   await down(32);await wait('length',12);await up(32,true);await wait('phase',0);
   assert.equal(await val('length'),0);assert.equal(await val('span'),0);
   await cross('under');assert.equal(await val('outcome'),-1);assert.deepEqual((await state()).outcomes,[false]);assert.equal((await state()).found,0);
  }else{
   assert.equal(await val('remaining'),0);
   await page.clock.runFor(11_500);await wait('phase',0);
   assert.deepEqual((await state()).outcomes,[]);
   await page.locator('#host').click();await wait('phase',7);
   assert.deepEqual((await state()).outcomes,[]);assert.equal((await state()).found,0);
  }
  if(trial)assert.deepEqual((await state()).sfx,[]);
  assert.deepEqual(errors,[]);
  console.log(kind,width,height,'passed');
  await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
