import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {solutions} from './pocket-klondike-deals.mjs';
const out=process.env.KLON_PROOF,base='/math-rogue/',arcade='arcade/pocket-klondike-workshop/',save='learning-rogue:pocket-klondike-workshop:v1';
const entry=[
 "import {useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {KlondikeWorkshopPilot} from './src/mini-games/after-school-rush/pocket/pocket-klondike-workshop/KlondikeWorkshopPilot';",
 "import {klonKanaOk} from './src/mini-games/after-school-rush/pocket/pocket-klondike-workshop/klonVisual';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),trial=q.has('trial'),variant=Number(q.get('v')||0);",
 "const stat={kana:klonKanaOk(),tones:0,scopeGains:[],events:[],played:0,scores:[]};",
 "const scope=new PocketNativeAudio(()=>({sfx:0.41,bgm:0}));scope.setAudible(true);",
 "const getDestination=scope.destination.bind(scope);scope.destination=(...args)=>{const node=getDestination(...args);stat.scopeGains.push(node.gain.value);return node;};",
 "Object.assign(window,{klonProof:stat,klonScope:scope});",
 "function App(){",
 " const [en,E]=useState(false),[color,C]=useState(false);",
 " return <><button id='english' style={{position:'fixed',bottom:0,left:0,zIndex:9}} onClick={()=>E(!en)}>EN</button>",
 " <button id='color' style={{position:'fixed',bottom:0,right:0,zIndex:9}} onClick={()=>C(!color)}>COLOR</button>",
 " <PocketNativeAudioContext.Provider value={scope}><KlondikeWorkshopPilot embedded={trial} trialVariant={variant} languageMode={en?'ENGLISH':'HIRAGANA'} palette={color?'pocket':'original'}",
 " getSfxLevel={()=>0.66} onPlayable={()=>stat.played++} onTrialEnd={trial?x=>stat.events.push(x):undefined} onScore={n=>stat.scores.push(n)}/></PocketNativeAudioContext.Provider></>;",
 "}",
 "createRoot(document.getElementById('root')).render(<App/>);"
].join('\n');
const pack=await build({stdin:{contents:entry,loader:'tsx',sourcefile:'klon-cabinet.tsx',resolveDir:process.cwd()},
 bundle:true,outdir:'unused',write:false,platform:'browser',format:'iife',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base),'process.env.NODE_ENV':'"production"'}});
const assets=new Map(pack.outputFiles.map(x=>[x.path.endsWith('.css')?'cabinet.css':'cabinet.js',Buffer.from(x.contents)]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])assets.set(arcade+n,await readFile('public/'+arcade+n));
const html='<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="./cabinet.css"><style>body{margin:0;background:#182e33}*{box-sizing:border-box}</style><div id="root"></div><script src="./cabinet.js"></script>';
const server=createServer((q,res)=>{
 const path=new URL(q.url,'http://test').pathname;
 if(path===base){res.setHeader('content-type','text/html');return res.end(html);}
 const a=assets.get(path.slice(base.length));
 if(!path.startsWith(base)||!a){res.statusCode=404;return res.end('not found');}
 res.setHeader('content-type',path.endsWith('.wasm')?'application/wasm':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/plain; charset=utf-8');
 return res.end(a);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port+base;
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
if(out)await mkdir(out,{recursive:true});
const inspection=[];
try{
 for(const [w,h,kind,variant] of [[1280,800,'full',0],[390,844,'win',0],[568,320,'win',1],[320,568,'blocked',0],[844,390,'retry',0]]){
  const touch=w!==1280,trial=kind==='win'||kind==='blocked';
  const context=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:w===320?'reduce':'no-preference'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const original=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(...args){if(window.klonProof)window.klonProof.tones++;return original.apply(this,args);};
  });
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await page.goto(origin+(trial?'?trial=1&v='+variant:''));
  const root=page.locator('.klondike-workshop'),lcd=root.locator('canvas'),attr=k=>root.getAttribute('data-kc-'+k),num=async k=>Number(await attr(k));
  const check=async(k,v)=>{
   for(let i=0;i<150;i++){if(await attr(k)===String(v))return;await page.clock.runFor(16);if(i%24===0)await new Promise(r=>setTimeout(r,3));}
   throw Error(w+'×'+h+' '+k+' did not reach '+v+', saw '+await attr(k));
  };
  const proof=()=>page.evaluate(()=>window.klonProof),img=()=>lcd.evaluate(c=>c.toDataURL()),data=()=>page.evaluate(k=>localStorage.getItem(k),save);
  const tick=n=>page.clock.runFor(n);
  const pic=async suffix=>{if(out)await page.screenshot({path:join(out,w+'x'+h+'-'+suffix+'.png')});};
  const cdp=touch?await context.newCDPSession(page):null;
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function press(b){
   if(!cdp||b===64){await page.keyboard.press(keys[b]);return;}
   const node=root.locator('[data-kc-control="'+b+'"]'),r=await node.boundingBox();assert(r);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  const cx=i=>i>=6?i-6:i>=2?i+1:i;
  async function select(pile,dep=0){
   for(let k=0;k<24;k++){
    const [cur,depth,lane,x]=await Promise.all([num('cursor'),num('depth'),num('lane'),num('x')]);
    if(cur===pile&&depth===dep)return;
    if(depth>0&&cur!==pile||cur===pile&&depth>dep){await press(4);continue;}
    const diff=(cx(pile)-x+7)%7;
    if(lane&&pile<6){await press(4);continue;}
    if(!lane&&pile>=6){await press(8);continue;}
    if(diff){await press(diff>3?1:2);continue;}
    if(cur===pile&&depth<dep){await press(8);continue;}
   }
   throw Error(w+' D-pad target '+pile+' depth '+dep+' not reached');
  }
  async function place(f,t,depth=0){await select(f,depth);await press(16);await check('picked',f);await select(t);await press(16);}
  async function witness([f,n,t,d]){
   for(let i=0;i<d;i++){await select(0);await press(16);}
   const from=f===11?1:6+f,to=t>=7?2+t-7:6+t;
   const turns=await num('turns');
   await place(from,to,n-1);
   await check('turns',turns+1);
  }
  await root.waitFor();await check('phase',0);await tick(45);
  assert((await proof()).kana,'all LCD words have glyphs, not DOM-only');assert.equal(await root.getAttribute('lang'),'ja');
  const geometry=await root.evaluate(e=>{
    const c=e.querySelector('canvas'),r=c.getBoundingClientRect();
    return {canvas:[c.width,c.height],x:r.x,y:r.y,w:r.width,h:r.height,overflow:document.documentElement.scrollWidth,
     keys:[...e.querySelectorAll('[data-kc-control]')].map(b=>{const p=b.getBoundingClientRect();return {
      x:p.x,y:p.y,w:p.width,h:p.height,hit:b.contains(document.elementFromPoint(p.x+p.width/2,p.y+p.height/2)),label:b.getAttribute('aria-label')};})};
  });
  assert.deepEqual(geometry.canvas,[128,64]);assert(geometry.overflow<=w+1&&Math.abs(geometry.w-geometry.h*2)<=1.1&&Math.abs(geometry.x+geometry.w/2-w/2)<=2,JSON.stringify(geometry));
  assert.equal(geometry.keys.length,6);assert(geometry.keys.every(r=>r.w>=44&&r.h>=44&&r.hit&&r.label&&r.x>=0&&r.y>=0&&r.x+r.w<=w+1&&r.y+r.h<=h+1),JSON.stringify(geometry));
  const ja=await img();await page.locator('#english').click();await tick(36);assert.notEqual(await img(),ja);
  await page.locator('#english').click();await tick(36);assert.equal(await img(),ja);
  await page.locator('#color').click();await tick(36);assert.notEqual(await img(),ja);
  if(w===1280)await pic('credit-title');
  await root.focus();await press(16);await check('phase',trial?2:1);
  if(!trial){
   const link=root.getByRole('link',{name:'MIT'});assert.equal(await link.getAttribute('href'),origin+arcade+'COPYING.txt');
   assert((await root.locator('footer').innerText()).includes('Andy O’Neill'));assert((await root.locator('footer').innerText()).includes('akkera102'));
   for(const name of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt']){
    const r=await page.request.get(origin+arcade+name);assert.equal(r.status(),200);assert.deepEqual(await r.body(),assets.get(arcade+name));
   }
   await press(16);await check('phase',2);await check('home',0);await pic('full-deck');
   const plan=solutions[0];
   for(const x of plan.slice(0,5))await witness(x);
   const checkpoint=await data(),fired=await num('home'),count=await num('moves'),turns=await num('turns');
   assert(checkpoint&&checkpoint.length===204&&count===5);
   await page.reload();await check('phase',2);await check('home',fired);await check('moves',count);await check('turns',turns);assert.equal(await data(),checkpoint);await root.focus();
   if(kind==='full'){
    for(const x of plan.slice(5))await witness(x);
    await check('phase',4);await check('home',52);await check('revealed',21);
    assert.equal((await proof()).scores.length,1);await pic('genuine-52-card-win');
    await page.reload();await check('phase',4);await check('home',52);await root.focus();
    await press(16);await check('phase',2);await check('deal',1);await check('home',0);
   }else{
    await root.getByRole('button',{name:'やりなおし'}).click();await check('phase',3);await press(32);await check('phase',2);assert.equal(await data(),checkpoint);
    await root.getByRole('button',{name:'やりなおし'}).click();await check('phase',3);
    await press(16);await check('phase',2);await check('deal',0);await check('moves',0);await check('turns',0);
   }
  }else{
   await check('home',46);await check('moves',0);await pic('training-deal');
   const a=variant?9:6,b=variant?11:8;
   await place(a,b);await check('event',6);await check('moves',0);assert.equal((await proof()).played,0);
   assert.equal(await attr('qualification'),null);await press(32);await check('picked',-1);
   await select(0);await press(16);await check('turns',0);assert.equal((await proof()).played,0);
   if(kind==='blocked'){
    await tick(31_000);await check('phase',5);assert.deepEqual((await proof()).events,[false]);assert.equal(await data(),null);await pic('no-discovery-after-invalid');
   }else{
    await page.evaluate(()=>window.klonScope.setAudible(false));await place(a,a+1);await check('revealed',1);assert.equal((await proof()).played,1);
    await tick(90);
    await select(a);await press(32);await check('home',47);await tick(100);
    assert((await proof()).scopeGains.includes(0),'valid muted moves remain silent via scoped SFX bus');
    await page.evaluate(()=>window.klonScope.setAudible(true));await place(b,b+1);await check('revealed',2);
    await select(b);await press(32);await select(b+1);await press(32);await select(a+1);await press(32);await press(32);await select(b+1);await press(32);
    await check('phase',4);await check('home',52);assert.deepEqual((await proof()).events,[true]);assert.equal((await proof()).played,1);
    const gains=(await proof()).scopeGains;
    assert(gains.some(value=>Math.abs(value-.41)<1e-6),'valid audible moves route to the actual local Rush level: '+JSON.stringify(gains));assert.equal(await data(),null);
    await pic('trial-real-win');
   }
  }
  assert.deepEqual(errors,[]);
  inspection.push({w,h,kind,variant,orientation:touch?'touch':'keyboard',home:await num('home'),moves:await num('moves'),controls:geometry.keys.map(k=>[k.w,k.h]),kana:(await proof()).kana});
  await context.close();
 }
 console.log(JSON.stringify(inspection,null,2));
 console.log('PASS: ten responsive surfaces (five cabinets and five control sets), virtual keyboard/CDP touch, kana, real wins and persisted 52-card progress, and audio scope');
}finally{await browser.close();await new Promise(r=>server.close(r));}
