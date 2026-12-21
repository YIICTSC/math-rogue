import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {Marble} from './fixtures/sunbeam-marble-works.mjs';
const work=await mkdtemp(join(tmpdir(),'arrow-marble-')),proof=process.env.MARBLE_PROOF;
const root='/math-rogue/',out=join(work,'index.mjs'),folder='public/arcade/sunbeam-marble-works/';
const canonical='learning-rogue:sunbeam-marble-works:v1';
const fixture=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {SunbeamMarbleWorks} from './src/mini-games/after-school-rush/pocket/sunbeam-marble-works/SunbeamMarbleWorks';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), short=q.has('short');",
 "window.marbleProof={found:0,scores:[],ended:[],tones:[],level:.37};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.marbleProof.level}));",
 "const nodes=[],nativeConnect=AudioNode.prototype.connect,nativeStart=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(output,...a){if(output instanceof AudioDestinationNode&&this instanceof GainNode)nodes.push(this);return nativeConnect.call(this,output,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.marbleProof.tones.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return nativeStart.apply(this,a);};",
 "function App(){const back=useRef(null),[ja,J]=useState(true),[color,C]=useState(true),[cut,T]=useState(false);",
 "useLayoutEffect(()=>{back.current?.focus();scope.setAudible(true);},[]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='palette' onClick={()=>C(!color)}>PALETTE</button><button type='button' id='cut' onClick={()=>T(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button ref={back} id='back' data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><SunbeamMarbleWorks embedded={short} hostOwnsDeadline={q.has('host')} hostTimedOut={cut}",
 "palette={color?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'}",
 "getSfxLevel={()=>window.marbleProof.level} onPlayable={()=>window.marbleProof.found++}",
 "onScore={score=>window.marbleProof.scores.push(score)} onTrialEnd={short?v=>window.marbleProof.ended.push(v):undefined} /></PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const map=new Map([[root+'index.mjs',[out,'text/javascript']],[root+'index.css',[join(work,'index.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/sunbeam-marble-works/'+n,[n==='core.wasm'&&process.env.MARBLE_TEMP_WASM||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===root){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#171c27;color:white}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;right:0;top:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><link rel="stylesheet" href="index.css"><div id="root"></div><script type="module" src="index.mjs"></script>');}
 try{const [f,m]=map.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
const results=[];
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const url='http://127.0.0.1:'+server.address().port+root;
 for(const [width,height,touch,kind] of [[1280,800,false,'all-rooms'],[844,390,true,'full-mute'],[568,320,true,'mapped-clear'],[390,844,true,'short-clear'],[320,568,true,'bad-route'],[414,896,true,'expiry'],[932,430,true,'host-authority']]){
  const short=!['all-rooms','full-mute'].includes(kind),host=kind==='host-authority',page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const logs=[];page.on('pageerror',e=>logs.push(e.message));
  await page.clock.install({time:new Date('2026-12-04T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-04T12:00:04Z'));
  const goto=()=>page.goto(url+'?'+(short?'short=1':'')+(host?'&host=1':''),{waitUntil:'domcontentloaded'});
  await goto();
  const game=page.locator('.sunbeam-marble-works'),canvas=game.locator('canvas');
  const read=()=>page.evaluate(()=>window.marbleProof);
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),canonical);
  const at=k=>game.getAttribute('data-marble-'+k);
  const n=async k=>Number(await at(k));
  const tick=ms=>page.clock.runFor(ms);
  async function wait(k,v){
   for(let i=0;i<100;i++){if(await at(k)===String(v))return;await tick(40);}
   assert.equal(await at(k),String(v),kind+' '+k);
  }
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  const ctrl=k=>game.locator('[data-marble-control="'+k+'"]');
  async function hit(k){
    const r=await ctrl(k).boundingBox();assert(r&&r.width>=44&&r.height>=44,kind+' '+k+' target ≥44px');
    assert(r.x>=-1&&r.y>=-1&&r.x+r.width<=width+1&&r.y+r.height<=height+1,kind+' '+k+' fully visible');
    assert(await ctrl(k).evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),kind+' clickable');
    return r;
  }
  async function btn(k){
   if(touch){const r=await hit(k);await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
   else{await game.focus();await page.keyboard.press(keys[k]);}
   await tick(67);
  }
  async function settle(){
   await wait('flying',1);await tick(1300);await wait('flying',0);
  }
  async function solveRoom(i){
   const board=Marble.full[i];
   for(const [j,rec] of board.events.entries()){
    for(const k of rec.route)await btn(k);
    await settle();await wait('placed',j+1);await wait('cup',board.goals[j]);
   }
   await wait('phase',1);await wait('score',board.score);
  }
  async function picture(name){if(proof)await game.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+name+'.png')});}
  await wait('scene',short?'field':'title');await tick(100);
  const lcd=await canvas.boundingBox();assert(lcd&&lcd.width>=110&&Math.abs(lcd.width/lcd.height-2)<.02,kind+' LCD 2:1');
  assert(lcd.y>=0&&lcd.x>=0&&lcd.x+lcd.width<=width&&lcd.y+lcd.height<=height,kind+' LCD fully visible');
  if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.25,kind+' centered playfield');
  for(const k of [1,2,4,8,16,32])await hit(k);
  if(!short){
   assert(await page.locator('#back').evaluate(e=>e===document.activeElement),'shared Back focus survives loading');
   const before=await canvas.evaluate(c=>c.toDataURL());await page.locator('#lang').click();await tick(120);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),before,'LCD text switches kana/English, not outer only');
   const en=await canvas.evaluate(c=>c.toDataURL());await page.locator('#palette').click();await tick(120);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),en,'monochrome mode redraws actual LCD');
   await page.locator('#lang').click();await tick(120);await picture('cover');
   for(const file of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const href=await game.locator('a[href$="'+file+'"]').getAttribute('href');const r=await page.request.get(new URL(href,page.url()).href);
    assert.equal(r.status(),200);assert.deepEqual(await r.body(),await readFile(folder+file));
   }
   await btn(16);await wait('scene','levels');await btn(16);await wait('scene','field');
   await picture('kana-play');
   if(kind==='all-rooms'){
    await btn(64);const pos=await n('entry');await btn(2);assert.equal(await n('entry'),pos);await btn(32);
    await sleep(350);await solveRoom(0);
    const v=await save();assert.equal(v.open,2);assert.equal(v.best,Marble.full[0].score);const routed=(await read()).tones;assert(routed.some(a=>a.some(level=>Math.abs(level-.37)<1e-5)),'new sound reaches only local scope: '+JSON.stringify(routed));
    await page.reload({waitUntil:'domcontentloaded'});await wait('scene','title');await btn(16);await wait('room',1);await btn(16);await wait('scene','field');
    for(let i=1;i<8;i++){await wait('room',i);if(i===4){await tick(70);await picture('third-drop');}await solveRoom(i);await btn(16);}
    await wait('scene','complete');assert.equal((await save()).open,8);await picture('all-clear');
   }else{
    const soundToggle=page.getByRole('button',{name:'ゲームのおと'});
    await soundToggle.tap();await tick(120);await solveRoom(0);
    assert.deepEqual((await read()).tones,[],'mute does not create oscillator output');
    assert.equal((await save()).open,2);
    await page.reload({waitUntil:'domcontentloaded'});await wait('scene','title');
    assert.equal(await soundToggle.getAttribute('aria-pressed'),'false');
    await btn(16);await wait('room',1);await btn(16);await wait('scene','field');await solveRoom(1);
    assert.deepEqual((await read()).tones,[],'local mute remains silent after actual reopen');
    await page.evaluate(()=>{window.marbleProof.level=0;});await soundToggle.tap();await tick(120);
    assert.equal(await soundToggle.getAttribute('aria-pressed'),'true');
    await btn(16);await wait('room',2);await solveRoom(2);
    assert.deepEqual((await read()).tones,[],'master sound 0 wins even after local unmute');
   }
  }else if(kind==='expiry'){
    await tick(12400);await wait('phase',3);const d=await read();assert.deepEqual(d.ended,[false]);assert.equal(d.found,0);
  }else if(kind==='bad-route'){
    const pegs=await at('pegs');
    await btn(2);await btn(2);await wait('entry',5);await btn(16);await settle();
    await wait('cup',4);await wait('via',0);await wait('placed',0);await wait('strikes',1);
    assert.equal(await at('pegs'),pegs);await picture('spring-bypass');
    await btn(1);await btn(1);await wait('entry',3);await btn(16);await settle();
    await wait('cup',2);await wait('placed',0);await wait('via',1);await wait('strikes',2);
    assert.equal((await at('pegs'))[3],'5');await picture('wrong-cup');
    await tick(11000);await wait('phase',3);
    const d=await read();assert.deepEqual(d.ended,[false]);assert.equal(d.found,0);assert.deepEqual(d.tones,[]);
  }else{
    if(host){await tick(11900);await wait('phase',0);assert.equal(await n('ticks'),-1);assert.deepEqual((await read()).ended,[]);}
    await picture('kana-trial');
    await btn(8);await wait('row',0);await btn(32);await wait('turns',1);await wait('placed',0);
    assert.equal((await at('pegs'))[3],'4');
    await btn(16);await wait('flying',1);await btn(32);await btn(16);await btn(2);
    await wait('turns',1);await wait('balls',2);await wait('entry',3);await picture('in-flight');
    await tick(1300);await wait('flying',0);await wait('placed',1);await wait('cup',4);await wait('via',1);
    assert.equal((await at('pegs'))[3],'5');assert.equal((await read()).found,0,'one receipt is only partial');
    await btn(32);await wait('turns',1);assert.equal((await at('pegs'))[3],'5','spent spring cannot be toggled back');
    await btn(4);await btn(16);await settle();
    await wait('phase',1);await wait('placed',2);await wait('cup',2);await wait('via',1);await wait('score',Marble.short.score);
    const d=await read();assert.equal(d.found,1);assert.deepEqual(d.ended,[true]);assert.equal(d.scores.length,1);assert.deepEqual(d.tones,[]);
    await picture('clear');
  }
  assert.deepEqual(logs,[]);
  results.push({kind,viewport:[width,height],lcd:[lcd.width,lcd.height],phase:await at('phase')});
  await page.close();
 }
 console.log(JSON.stringify(results,null,2));
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
