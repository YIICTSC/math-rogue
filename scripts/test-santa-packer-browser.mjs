import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const root='/math-rogue/',rel='arcade/santas-happy-little-packer/',save='learning-rogue:starlight-packer:v1';
const out=process.env.PACKER_PROOF;if(out)await mkdir(out,{recursive:true});
const files=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt'].map(async s=>[root+rel+s,await readFile('public/'+rel+s)])));
const src=`import React from 'react';import {createRoot} from 'react-dom/client';
import {SantaPackerPilot} from '${resolve('src/mini-games/after-school-rush/pocket/santas-happy-little-packer/SantaPackerPilot.tsx')}';
import {packerKanaComplete} from '${resolve('src/mini-games/after-school-rush/pocket/santas-happy-little-packer/packerVisual.ts')}';
if(!packerKanaComplete())throw Error('Missing in-LCD kana glyph');
const trial=new URLSearchParams(location.search).has('trial');window.result={entered:0,complete:[],score:[]};
function Harness(){const [english,lang]=React.useState(false),[ink,color]=React.useState(false),[paused,wait]=React.useState(false);
return <><button className='fixture' id='lang' onClick={()=>lang(v=>!v)}>Language</button><button className='fixture' id='ink' onClick={()=>color(v=>!v)}>Ink</button><button className='fixture' id='wait' onClick={()=>wait(v=>!v)}>Wait</button>
<SantaPackerPilot languageMode={english?'ENGLISH':'HIRAGANA'} palette={ink?'pocket':'original'} paused={paused} embedded={trial} onPlayable={()=>window.result.entered++} onTrialEnd={trial?v=>window.result.complete.push(v):undefined} onScore={v=>window.result.score.push(v)}/></>; }
createRoot(document.getElementById('root')).render(<Harness/>);
`;
const bundle=await build({stdin:{contents:src,resolveDir:process.cwd(),loader:'tsx'},bundle:true,jsx:'automatic',outdir:'/tmp/packer-bundle',write:false,define:{'import.meta.env.BASE_URL':JSON.stringify(root)}});
for(const ext of ['js','css'])files.set(root+'test.'+ext,bundle.outputFiles.find(x=>x.path.endsWith('.'+ext)).contents);
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname,t={wasm:'application/wasm',js:'text/javascript',css:'text/css',txt:'text/plain'};
 if(files.has(p)){res.setHeader('Content-Type',t[p.split('.').pop()]);return res.end(files.get(p));}
 if(p!==root){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1a2737;font-family:sans-serif}.fixture{position:absolute;width:13px;height:13px;opacity:.02;z-index:6;top:0;left:0}.fixture:nth-child(2){left:14px}.fixture:nth-child(3){left:28px}</style><link rel="stylesheet" href="'+root+'test.css"><div id="root"></div><script defer src="'+root+'test.js"></script>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const uri='http://127.0.0.1:'+server.address().port+root;
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
try{
 for(const [width,height,touch,trial] of [[1280,800,false,false],[390,844,true,false],[568,320,true,true],[320,568,true,true]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>{
   let t=1000,i=0;const frames=new Map();
   window.requestAnimationFrame=cb=>{frames.set(++i,cb);return i;};window.cancelAnimationFrame=i=>frames.delete(i);
   window.ready=()=>frames.size>0;
   window.frame=n=>{for(let j=0;j<n;j++){t+=1000/60+.00001;const q=[...frames.values()];frames.clear();q.forEach(fn=>fn(t));}};
   window.notes=0;const AC=window.AudioContext;
   if(AC){const make=AC.prototype.createOscillator;AC.prototype.createOscillator=function(){window.notes++;return make.call(this);};}
  });
  const ui=p.locator('.starlight-packer'),lcd=ui.locator('canvas'),cab=ui.locator('.arduboy-console');
  const tick=n=>p.evaluate(i=>window.frame(i),n);
  const eq=async(k,v)=>assert.equal(await ui.getAttribute('data-packer-'+k),String(v),k+' in '+width+'x'+height);
  const data=()=>p.evaluate(k=>localStorage.getItem(k),save);
  const ready=async()=>{await p.waitForFunction(()=>window.ready?.(),null,{polling:10,timeout:15000});await tick(1);await ui.focus();};
  const shot=async label=>{if(out)await p.screenshot({path:join(out,label+'-'+width+'x'+height+'.png')});};
  const pixels=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  await p.goto(uri+(trial?'?trial=1':''));await ready();
  const group=await cab.boundingBox(),screen=await lcd.boundingBox(),outer=await ui.boundingBox();
  assert(group&&screen&&outer&&outer.height<=height&&Math.abs(screen.width/screen.height-2)<.02);
  if(width>height)assert(Math.abs(screen.x+screen.width/2-group.x-group.width/2)<=1);
  const cdp=touch?await p.context().newCDPSession(p):null,hit=k=>ui.locator('[data-packer-button="'+k+'"]');
  const box=async k=>{
   const b=await hit(k).boundingBox();
   assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5,JSON.stringify({k,b}));
   assert(await hit(k).evaluate(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
   return b;
  };
  for(const k of [1,2,4,8,16,32])await box(k);
  async function input(mask,frames=2){
   const ks=Object.keys(keys).map(Number).filter(k=>k&mask);
   if(cdp){
    const points=await Promise.all(ks.map(async id=>{const b=await box(id);return {id,x:b.x+b.width/2,y:b.y+b.height/2};}));
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   }else for(const k of ks)await p.keyboard.down(keys[k]);
   await tick(frames);
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else for(const k of ks.toReversed())await p.keyboard.up(keys[k]);
   await tick(1);
  }
  if(!trial){
   const links=await ui.locator('footer a').evaluateAll(e=>e.map(a=>a.href));
   assert.equal(links[0],new URL(rel+'COPYING.txt',uri).href);assert.equal(links[1],new URL(rel+'SOURCE.txt',uri).href);
   assert(links[2].includes('93b6456f3973de4c858821bd74cd020375c757a5'));
   assert.match(await p.request.get(links[0]).then(r=>r.text()),/Erwin Ried/);
   assert.match(await p.request.get(links[1]).then(r=>r.text()),/original to this adaptation/);
   await eq('page','cover');await shot('cover');
   await input(32);await eq('page','route');await input(2);await eq('stage',0);
   await input(16,3);await eq('page','level');await eq('phase',0);
  }else assert.equal(await ui.getByRole('button',{name:/おんがく|Music/}).count(),0);
  const jp=await pixels();await p.locator('#lang').click();await tick(1);assert.notDeepEqual(await pixels(),jp,'internal English/kana pixels differ');
  await p.locator('#ink').click();await tick(1);assert((await pixels()).some((x,i,a)=>i%4===0&&x!==a[i+1]));
  await p.locator('#lang').click();await ui.focus();await tick(1);
  assert.equal(await p.evaluate(()=>window.result.entered),0,'a preview does not count as play');
  await p.locator('#wait').click();await tick(60);await eq('filled',0);await p.locator('#wait').click();
  if(width===1280){
   const b=ui.locator('header button[aria-pressed]');
   assert.equal(await b.getAttribute('aria-pressed'),'false');await b.click();
   await p.waitForFunction(()=>window.notes>=2,null,{polling:10,timeout:4000});assert.equal(await b.getAttribute('aria-pressed'),'true');await b.click();
  }
  await ui.focus();await input(16);await eq('phase',1);assert.equal(await p.evaluate(()=>window.result.entered),1);
  await input(16);await eq('filled',3);await eq('left',2);
  await input(16);await eq('phase',1);await input(16);await eq('notice',1);await eq('filled',3);await shot('overlap-refused');
  if(!trial||width===320){
   await input(48);await eq('notice',3);await eq('filled',0);await eq('phase',0);
   await input(16);await input(16);await input(16);await eq('phase',1);
  }
  await input(2);await input(2);await eq('x',2);await eq('valid',1);await shot('valid-fit');
  await input(16);await eq('filled',6);await input(16);await input(8);await input(16);await eq('phase',2);await eq('filled',9);await eq('left',0);
  await shot('clear');
  if(trial){
   await tick(180);assert.deepEqual(await p.evaluate(()=>window.result),{entered:1,complete:[true],score:[9]});assert.equal(await data(),null);
  }else{
   assert.equal(await data(),'2');await input(16);await eq('stage',1);await eq('phase',0);
   await p.reload({waitUntil:'domcontentloaded'});await ready();await input(32);await eq('unlocked',2);await input(2);await eq('stage',1);await input(16);await eq('phase',0);await shot('next-route');
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log('PASS actual Packer WASM, shared touch/keyboard cabinet, in-LCD kana and independent results',width,height,{trial,touch});
 }
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
