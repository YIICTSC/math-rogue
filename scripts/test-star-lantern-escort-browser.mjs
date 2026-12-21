import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {escortDriver,escortTrial} from './fixtures/star-lantern-escort-rush-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'escort-proof-')),proof=process.env.ESCORT_PROOF;
const base='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/star-lantern-escort/';
const id='yard/pocket-star-lantern-escort',thumb=id.replace('/','--')+'.webp';
const evidence='Lead two real mascots in distinct following cells before the safe mat';const saveKey='learning-rogue:star-lantern-escort:v1';
const jsx=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {StarLanternEscort} from './src/mini-games/after-school-rush/pocket/star-lantern-escort/StarLanternEscort';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "import './src/mini-games/after-school-rush/pocket/pocketLibraryPlayer.css';",
 "import './src/mini-games/after-school-rush/rushMobileLayout.css';",
 "const q=new URLSearchParams(location.search),trial=q.has('trial');",
 "window.escortProof={found:0,ends:[],points:[],voices:[],level:.42};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.escortProof.level})),nodes=[];",
 "const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return connect.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.escortProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const back=useRef(null),[ja,J]=useState(true),[mono,P]=useState(false),[paused,F]=useState(false),[cut,C]=useState(false);",
 "useLayoutEffect(()=>{back.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!paused&&!cut);},[paused,cut]);",
 "return <><div className='qa-tools'><button id='lang' onClick={()=>J(!ja)}>LANG</button><button id='ink' onClick={()=>P(!mono)}>INK</button><button id='freeze' onClick={()=>F(!paused)}>STOP</button><button id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div className='asr-library-player' data-asr-full-player lang='ja'><header className='asr-library-player-nav'><button ref={back} data-asr-library-back>Back</button></header>",
 "<div className='asr-library-player-body'><div className='asr-licensed-pocket'><PocketNativeAudioContext.Provider value={scope}><StarLanternEscort embedded={trial} paused={paused} hostOwnsDeadline={q.has('external')} hostTimedOut={cut}",
 "palette={mono?'original':'pocket'} languageMode={ja?'HIRAGANA':'ENGLISH'}",
 "onPlayable={()=>window.escortProof.found++} onTrialEnd={trial?x=>window.escortProof.ends.push(x):undefined} onScore={n=>window.escortProof.points.push(n)} getSfxLevel={()=>window.escortProof.level}/></PocketNativeAudioContext.Provider></div></div></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:jsx,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const map=new Map([[base+'runner.mjs',[out,'text/javascript']],[base+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[base+'arcade/star-lantern-escort/'+n,[n==='core.wasm'&&process.env.ESCORT_WASM||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===base){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{margin:0;width:100%;height:100%;background:#191624;color:white}.qa-tools{position:absolute;top:4px;right:6px;z-index:3;display:flex;gap:2px;pointer-events:auto}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [file,mime]=map.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(file));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=user-gesture-required']});
 const url='http://127.0.0.1:'+server.address().port+base;
 for(const [w,h,touch,kind] of [[1280,800,false,'saved-keyboard'],[844,390,true,'clear-touch'],[390,844,true,'gust-recovery'],[320,568,true,'owned-time'],[568,320,true,'ordinary-host-cut'],[414,896,true,'untimed-late'],[932,430,true,'true-fail']]){
  const trial=kind!=='saved-keyboard',owned=kind==='owned-time';
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  const t=new Date('2026-12-03T12:00:00Z');await page.clock.install({time:t});await page.clock.pauseAt(new Date(t.getTime()+4000));
  const urlForTest=url+(trial?'?trial'+(owned?'':'&external'):'?full');
  await page.goto(urlForTest,{waitUntil:'domcontentloaded'});
  const g=page.locator('.star-lantern-escort'),canvas=g.locator('canvas');
  const data=()=>page.evaluate(()=>window.escortProof);
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const advance=ms=>page.clock.runFor(ms);
  const reach=async(yes,label)=>{for(let i=0;i<250;i++){if(await yes())return;await advance(17);}assert(await yes(),kind+' '+label);};
  async function hit(k){
   const a=g.locator('[data-escort-control="'+k+'"]'),b=await a.boundingBox();
   assert(b&&b.width>=44&&b.height>=44&&b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,kind+' reachable 44px '+k+' '+JSON.stringify(b));
   assert(await a.evaluate(e=>{const d=e.getBoundingClientRect();return e.contains(document.elementFromPoint(d.x+d.width/2,d.y+d.height/2));}),kind+' hit '+k);
   return b;
  }
  async function hold(mask){
   await g.focus();const btns=Object.keys(key).map(Number).filter(k=>(mask&k)!==0);
   if(touch){
    const points=[];for(const k of btns){const b=await hit(k);points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:k});}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
   for(const k of btns)await page.keyboard.down(key[k]);
   return async()=>{for(const k of btns.reverse())await page.keyboard.up(key[k]);};
  }
  async function press(mask){const end=await hold(mask);try{await advance(54);}finally{await end();}await advance(35);}
  const k=escortDriver({host:g,hold,advance,reach});
  const shot=name=>proof?page.screenshot({animations:'disabled',path:join(proof,kind+'-'+name+'.png')}):undefined;
  try{
  await reach(async()=>await g.getAttribute('data-escort-ready')==='true','native WASM loaded');
  await k.seek('scene',trial?'field':'title');
  const lcd=await canvas.boundingBox();assert(lcd&&lcd.width>=92&&Math.abs(lcd.width/lcd.height-2)<.025,kind+' true 2:1 LCD');
  const left=await hit(1),right=await hit(16);
  if(w>h&&w>=440)assert(left.x+left.width<=lcd.x+3&&right.x>=lcd.x+lcd.width-3,kind+' real landscape D-pad and A/B flank the screen');
  for(const z of [2,4,8,32])await hit(z);
  const png=()=>canvas.evaluate(c=>c.toDataURL('image/png'));
  if(kind==='saved-keyboard'){
   assert(await page.locator('[data-asr-library-back]').evaluate(el=>el===document.activeElement));
   await press(16);await k.seek('scene','routes');await press(16);await k.seek('scene','field');
   await k.first();await k.second();await k.rim();await k.finish();
   assert.equal((await saved()).open,2);
   await reach(async()=> (await data()).voices.some(values=>values.some(v=>v>0)),'actual local scoped SFX');
   const pixel=()=>canvas.evaluate(c=>[...c.getContext('2d').getImageData(0,0,1,1).data]);
   assert.deepEqual(await pixel(),[23,36,60,255]);
   await page.locator('#ink').click();await advance(51);assert.deepEqual(await pixel(),[29,36,39,255],'live monochrome palette changes actual pixels');
   const picture=await png();await page.locator('#lang').click();await advance(51);assert.notEqual(await png(),picture,'actual LCD rendered kana/English');
   const voicesBefore=(await data()).voices.length;
   await g.getByRole('button',{name:'Game sound'}).click();await advance(52);
   await press(16);await k.seek('stage',1);await k.seek('phase',0);
   await k.solveStage();assert.equal((await saved()).open,3);
   assert.equal((await data()).voices.length,voicesBefore,'persisted mute stops a second real full clear');
   await page.evaluate(()=>{window.escortProof.level=0;});
   await g.getByRole('button',{name:'Game sound'}).click();await advance(60);
   await press(16);await k.seek('stage',2);await k.seek('phase',0);
   await k.solveStage();assert.equal((await saved()).open,4);
   assert.equal((await data()).voices.length,voicesBefore,'master SFX off stops a third real full clear');
   await g.getByRole('button',{name:'Game sound'}).click();await advance(60);
   const old=await saved();
   await page.reload({waitUntil:'domcontentloaded'});await k.seek('open',4);assert.deepEqual(await saved(),old);
   await g.getByRole('button',{name:'ゲームのおと'}).waitFor();assert.equal(await g.getByRole('button',{name:'ゲームのおと'}).getAttribute('aria-pressed'),'false');
   await press(16);await k.seek('scene','routes');await k.seek('stage',3);await press(16);await k.seek('scene','field');await k.seek('stage',3);
  }else if(kind==='clear-touch'){
   await k.first();const first=(await k.pups())[0][0];await k.drive(8);assert.equal((await k.pups())[0][0],first);
   await k.gather();await k.walk([2,2,2,2,8]);await k.seek('seen',3);await k.seek('cargo',2);await k.seek('phase',0);
   assert.equal((await data()).found,0,'contacts alone do not discover');assert.equal(await saved(),null);
   await k.walk([4,4,4,2]);await k.seek('phase',0);
   assert.equal(await k.num('cargo'),2);assert(await k.num('steps')>10);
   const pupils=await k.pups();assert(pupils.every(x=>x[1]===1));const leader=await k.num('leader');assert(pupils.every(x=>x[0]!==leader)&&pupils[0][0]!==pupils[1][0],'actual line has distinct delayed positions');
   await reach(async()=>await k.num('ticks')%16===0,'canonical animation phase of actual live screenshot');
   const original=await png();
   if(proof){
    const bytes=await sharp(Buffer.from(original.split(',')[1],'base64')).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
    const imgs=await sharp(bytes).metadata();
    assert.equal(imgs.width,256);assert.equal(imgs.height,128);assert(bytes.length>240&&bytes.length<11000);
    assert((await sharp(bytes).stats()).entropy>1.18,'color/structure details from actual action');
    await writeFile(join(proof,thumb),bytes);
    await writeFile(join(proof,'escort-thumb-receipt.json'),JSON.stringify({[id]:{file:thumb,bytes:bytes.length,digest:createHash('sha256').update(bytes).digest('hex'),evidence}},null,2)+'\n');
    await writeFile(join(proof,'escort-lcd-evidence.json'),JSON.stringify({id,proof:evidence,leader:await k.num('leader'),actualPupils:pupils,steps:await k.num('steps'),phase:'live',knownMat:await k.num('mat'),screen:[256,128]},null,2)+'\n');
   }
   await shot('action-frame');
   await k.drive(2);await k.gather();await k.seek('leader',escortTrial.gate);assert.equal(await k.num('phase'),0);assert(await k.num('mat')<2);
   await k.finish();assert.deepEqual((await data()).ends,[true]);assert.equal((await data()).found,1);
  }else if(kind==='gust-recovery'){
   await k.first();await k.gust();await k.seek('loss',1);await k.seek('cargo',0);
   assert.equal((await k.pups())[0][1],2);assert.deepEqual((await data()).ends,[]);
   await shot('lost-line');
   await k.recover();await k.second();await k.rim();await k.finish();
   assert.deepEqual((await data()).ends,[true]);assert.equal((await data()).found,1);
  }else if(owned){
   await advance(36700);await k.seek('phase',3);assert.equal((await data()).found,0);assert.deepEqual((await data()).ends,[false]);
  }else if(kind==='ordinary-host-cut'){
   await k.first();assert.equal(await k.num('left'),-1);await page.locator('#cut').tap();await k.seek('cut',1);
   const count=await k.num('ticks');await g.focus();await page.keyboard.press('ArrowRight');await advance(14000);assert.equal(await k.num('ticks'),count);
   assert.equal((await data()).found,0);assert.deepEqual((await data()).ends,[]);
  }else if(kind==='untimed-late'){
   await advance(40300);await k.seek('phase',0);assert.equal(await k.num('left'),-1);
   await k.first();await k.second();await k.rim();await k.finish();assert.deepEqual((await data()).ends,[true]);assert.equal((await data()).found,1);
  }else{
   await k.first();
   for(let n=1;n<=3;n++){await k.gust();await k.seek('loss',n);if(n<3)await k.recover();}
   await k.seek('phase',2);assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).found,0);
  }
  await shot('result');assert.deepEqual(errors,[]);await page.close();
  }catch(error){
   if(proof){
    const state=await g.evaluate(e=>({...e.dataset})).catch(()=>null),core=await data().catch(()=>null);
    console.log('ESCORT BROWSER STATE',kind,String(error),JSON.stringify({state,core,errors}));
    await writeFile(join(proof,kind+'-failure.json'),JSON.stringify({state,core,errors},null,2)+'\n');
    await shot('failure').catch(()=>{});
   }
   throw error;
  }
  console.log('PASS Star Lantern Escort real keyboard/touch/save/clock/audio',kind,w,h);
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
