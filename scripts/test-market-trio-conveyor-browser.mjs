import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {Trio} from './fixtures/market-trio-conveyor.mjs';
const work=await mkdtemp(join(tmpdir(),'market-trio-')),proof=process.env.TRIO_PROOF;
const root='/math-rogue/',out=join(work,'index.mjs'),folder='public/arcade/market-trio-conveyor/';
const canonical='learning-rogue:market-trio-conveyor:v1';
const fixture=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {MarketTrioConveyor} from './src/mini-games/after-school-rush/pocket/market-trio-conveyor/MarketTrioConveyor';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), short=q.has('short');",
 "window.trioProof={found:0,scores:[],ended:[],tones:[],level:.37};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.trioProof.level}));",
 "const nodes=[],nativeConnect=AudioNode.prototype.connect,nativeStart=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(output,...a){if(output instanceof AudioDestinationNode&&this instanceof GainNode)nodes.push(this);return nativeConnect.call(this,output,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.trioProof.tones.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return nativeStart.apply(this,a);};",
 "function App(){const back=useRef(null),[ja,J]=useState(true),[color,C]=useState(true),[cut,T]=useState(false);",
 "useLayoutEffect(()=>{back.current?.focus();scope.setAudible(true);},[]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='palette' onClick={()=>C(!color)}>PALETTE</button><button type='button' id='cut' onClick={()=>T(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button ref={back} id='back' data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><MarketTrioConveyor embedded={short} hostOwnsDeadline={q.has('host')} hostTimedOut={cut}",
 "palette={color?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'}",
 "getSfxLevel={()=>window.trioProof.level} onPlayable={()=>window.trioProof.found++}",
 "onScore={score=>window.trioProof.scores.push(score)} onTrialEnd={short?v=>window.trioProof.ended.push(v):undefined} /></PocketNativeAudioContext.Provider></div></>;}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const map=new Map([[root+'index.mjs',[out,'text/javascript']],[root+'index.css',[join(work,'index.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/market-trio-conveyor/'+n,[n==='core.wasm'&&process.env.TRIO_TEMP_WASM||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,kind] of [[1280,800,false,'all-rooms'],[844,390,true,'full-mute'],[568,320,true,'mapped-clear'],[390,844,true,'short-clear'],[320,568,true,'bad-order'],[414,896,true,'wrong-lane'],[932,430,true,'host-authority']]){
  const short=!['all-rooms','full-mute'].includes(kind),host=kind==='host-authority',page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const logs=[];page.on('pageerror',e=>logs.push(e.message));
  await page.clock.install({time:new Date('2026-12-04T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-04T12:00:04Z'));
  const goto=()=>page.goto(url+'?'+(short?'short=1':'')+(host?'&host=1':''),{waitUntil:'domcontentloaded'});
  await goto();
  const game=page.locator('.market-trio-conveyor'),canvas=game.locator('canvas');
  const read=()=>page.evaluate(()=>window.trioProof);
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),canonical);
  const at=k=>game.getAttribute('data-trio-'+k);
  const n=async k=>Number(await at(k));
  const tick=ms=>page.clock.runFor(ms);
  async function wait(k,v){
   for(let i=0;i<100;i++){if(await at(k)===String(v))return;await tick(40);}
   assert.equal(await at(k),String(v),kind+' '+k);
  }
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  const ctrl=k=>game.locator('[data-trio-control="'+k+'"]');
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
  let touchSession;
  if(touch)touchSession=await page.context().newCDPSession(page);
  async function boost(ms){
   if(touch){
    const p=await hit(1),x=p.x+p.width/2,y=p.y+p.height/2;
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await tick(ms);
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await game.focus();await page.keyboard.down(keys[1]);await tick(ms);await page.keyboard.up(keys[1]);
   }
   await tick(60);
  }
  async function aim(c,fixLane=true,fixOrder=true){
   let a=await n('track');
   if(fixLane)while(a!==c.lane){const diff=c.lane>a?1:-1;a+=diff;await btn(diff>0?8:4);await wait('track',a);}
   let r=await n('spin');
   if(fixOrder)while(r){r=(r+2)%3;await btn(16);await wait('spin',r);}
  }
  async function deliver(){await boost((Math.ceil((await n('pos'))/4)+3)*34);}
  async function solveRoom(i){
   for(const [j,c] of Trio.full[i].entries()){await wait('index',j);await aim(c);await deliver();await wait('sent',j+1);}
   await wait('phase',1);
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
    await btn(64);const pos=await n('pos');await btn(2);assert.equal(await n('pos'),pos);await btn(32);
    await sleep(350);await solveRoom(0);
    const v=await save();assert.equal(v.open,2);assert.equal(v.best,220);const routed=(await read()).tones;assert(routed.some(a=>a.some(level=>Math.abs(level-.37)<1e-5)),'new sound reaches only local scope: '+JSON.stringify(routed));
    await page.reload({waitUntil:'domcontentloaded'});await wait('scene','title');await btn(16);await wait('room',1);await btn(16);await wait('scene','field');
    for(let i=1;i<8;i++){await wait('room',i);if(i===4){await tick(70);await picture('other-market');}await solveRoom(i);await btn(16);}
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
    await page.evaluate(()=>{window.trioProof.level=0;});await soundToggle.tap();await tick(120);
    assert.equal(await soundToggle.getAttribute('aria-pressed'),'true');
    await btn(16);await wait('room',2);await solveRoom(2);
    assert.deepEqual((await read()).tones,[],'master sound 0 wins even after local unmute');
   }
  }else if(kind==='bad-order'||kind==='wrong-lane'){
    await aim(Trio.short[0],kind==='bad-order',kind==='wrong-lane');
    await deliver();await wait('phase',2);await wait('sent',0);
    const d=await read();assert.deepEqual(d.ended,[false]);assert.equal(d.found,0);assert.deepEqual(d.tones,[]);
  }else if(host){
    assert.equal(await n('ticks'),-1);
    await aim(Trio.short[0]);await btn(32);await wait('brake',1);
    const before=await n('pos');await btn(32);assert(await n('pos')<before,'brake only once per shipment');
    const remaining=await n('pos');await boost(230);assert(remaining-(await n('pos'))>=16,'actual held boost');
    await page.locator('#cut').click();await tick(170);await wait('phase',3);await wait('host-cut',1);
    assert.equal((await read()).found,0);assert.equal(await n('sent'),0);
    await picture('host-expiry');
  }else{
    await picture('kana-trial');
    await aim(Trio.short[0]);await deliver();await wait('sent',1);
    assert.equal((await read()).found,0,'first actual shipment never qualifies alone');
    await wait('index',1);await aim(Trio.short[1]);await deliver();await wait('phase',1);await wait('sent',2);
    const d=await read();assert.equal(d.found,1);assert.deepEqual(d.ended,[true]);assert.deepEqual(d.scores,[160]);assert.deepEqual(d.tones,[]);
    await picture('clear');
  }
  assert.deepEqual(logs,[]);
  results.push({kind,viewport:[width,height],lcd:[lcd.width,lcd.height],phase:await at('phase')});
  await page.close();
 }
 console.log(JSON.stringify(results,null,2));
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
