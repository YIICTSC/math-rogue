import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {relayDriver,relayKeys,relaySave,relayThumbRecipe} from './fixtures/reflection-club-relay-rush-driver.mjs';

const sub='/math-rogue/',arcade=sub+'arcade/reflection-club-relay/',dir='public/arcade/reflection-club-relay/';
const imageFile='gym--pocket-reflection-club-relay.webp';
const productThumb='public/sprites/after-school-rush/gameplay-thumbs/'+imageFile;
const proof=process.env.RELAY_PROOF,engine=process.env.RELAY_ENGINE??'chromium';
const output=await build({
 stdin:{contents:`
import React,{useState,useLayoutEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {ReflectionClubRelay} from './src/mini-games/after-school-rush/pocket/reflection-club-relay/ReflectionClubRelay';
import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
const q=new URLSearchParams(location.search),short=q.has('short'),jikkuri=q.has('jikkuri');
window.proof={found:0,ends:[],points:[],osc:[],volume:.43};
const sound=new PocketNativeAudio(()=>({bgm:0,sfx:window.proof.volume}));
const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start,buses=[];
AudioNode.prototype.connect=function(target,...rest){if(this instanceof GainNode&&target instanceof AudioDestinationNode)buses.push(this);return connect.call(this,target,...rest)};
OscillatorNode.prototype.start=function(...args){window.proof.osc.push({hz:this.frequency.value,gains:buses.filter(n=>n.context===this.context).map(n=>n.gain.value)});return start.apply(this,args)};
window.soundLevel=n=>{window.proof.volume=n;sound.refresh()};
function App(){
 const [language,lang]=useState('HIRAGANA'),[colored,color]=useState(true),[paused,pause]=useState(false),[cut,timeout]=useState(false),[inside,show]=useState(true);
 const back=useRef(null);
 useLayoutEffect(()=>{if(!short)back.current?.focus()},[]);
 useLayoutEffect(()=>{sound.setAudible(inside&&!paused&&(!cut||jikkuri))},[inside,paused,cut]);
 useLayoutEffect(()=>{if(!short||jikkuri)return;const timer=setTimeout(()=>timeout(true),12000);return ()=>clearTimeout(timer)},[]);
 return <>
  <nav className="qa" aria-label="Verification tools">
   <button type="button" id="language" onClick={()=>lang(language==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>LANG</button>
   <button type="button" id="palette" onClick={()=>color(!colored)}>INK</button>
   <button type="button" id="pause" onClick={()=>pause(!paused)}>PAUSE</button>
   <button type="button" id="cut" onClick={()=>timeout(true)}>CUT</button>
  </nav>
  <div data-asr-full-player>
   {!short&&<button type="button" id="back" ref={back} data-asr-library-back onClick={()=>{show(false);back.current?.focus()}}>Back</button>}
   {inside&&<PocketNativeAudioContext.Provider value={sound}><ReflectionClubRelay
    embedded={short} paused={paused} hostOwnsDeadline={short} hostTimedOut={cut} untimedTrial={short&&jikkuri}
    onPlayable={()=>window.proof.found++} onTrialEnd={short?v=>window.proof.ends.push(v):undefined} onScore={n=>window.proof.points.push(n)}
    getSfxLevel={()=>window.proof.volume} palette={colored?'pocket':'original'} languageMode={language}
   /></PocketNativeAudioContext.Provider>}
  </div></>;
}
createRoot(document.getElementById('root')).render(<App/>);`,loader:'tsx',sourcefile:'reflection-proof.tsx',resolveDir:process.cwd()},
 write:false,outfile:'reflection.js',platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning',
});
const responses=new Map(output.outputFiles.map(x=>[sub+x.path.split('/').at(-1),[x.contents,x.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const k of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])responses.set(arcade+k,[await readFile(dir+k),k.endsWith('.wasm')?'application/wasm':'text/plain']);
const html='<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Reflection Club Proof</title><link rel=stylesheet href=reflection.css><style>body{margin:0;background:#151725;color:white}#root{box-sizing:border-box;min-height:100dvh;display:grid;align-content:center;padding:8px max(8px,env(safe-area-inset-left)) 8px max(8px,env(safe-area-inset-right))}.qa{position:absolute;right:0;top:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><div id=root></div><script type=module src=reflection.js></script>';
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p===sub){res.setHeader('Content-Type','text/html');return res.end(html);}
 const f=responses.get(p);if(!f){res.statusCode=404;return res.end();}
 res.setHeader('Content-Type',f[1]);return res.end(f[0]);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 const bits=Object.keys(relayKeys).map(Number);
 async function setup(width,height,qs=''){
  const phone=width<930,page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-23T00:00:00Z');
  await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+1000));await page.goto(base+qs);
  const host=page.locator('.reflection-club-relay'),lcd=host.locator('canvas'),advance=ms=>page.clock.runFor(ms);
  const reach=async (pred,label)=>{for(let n=0;n<40;n++){if(await pred())return;await advance(17);}assert.fail('Could not reach '+label);};
  await reach(async()=>!!await host.getAttribute('data-relay-scene'),'WASM ready');
  await page.evaluate(async()=>{await document.fonts.ready;});
  const hold=async mask=>{
   const active=bits.filter(b=>mask&b);
   for(const b of active)await page.keyboard.down(relayKeys[b]);
   return async()=>{for(const b of active.toReversed())await page.keyboard.up(relayKeys[b]);};
  };
  const positions={},controls=[1,2,4,8,16,32];
  for(const bit of controls){
   const box=await host.locator('[data-relay-control="'+bit+'"]').boundingBox();
   assert.ok(box&&box.width>=43.9&&box.height>=43.9,'44px target '+bit+' '+JSON.stringify(box));
   assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height+.1,'control in bounds '+JSON.stringify({width,height,box}));
   const x=box.x+box.width/2,y=box.y+box.height/2;
   assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-relay-control]')?.getAttribute('data-relay-control'),{x,y}),String(bit));
   positions[bit]={x,y,id:bit};
  }
  const box=await lcd.boundingBox();
  assert.ok(box&&Math.abs(box.width/box.height-2)<.04,'2:1 LCD '+JSON.stringify(box));
  assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height+.1,'LCD in bounds');
  const cdp=engine==='chromium'&&phone?await page.context().newCDPSession(page):null;
  const touch=async mask=>{
   const touchPoints=controls.filter(b=>mask&b).map(b=>positions[b]);
   if(!touchPoints.length)return ()=>{};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const driver=relayDriver({host,hold,reach,advance});
  return {page,host,lcd,advance,reach,hold,touch,cdp,driver,errors,focus:()=>host.evaluate(e=>e.focus())};
 }
 const ends=(x,a)=>x.page.evaluate(()=>[window.proof.found,window.proof.ends,window.proof.points]).then(b=>assert.deepEqual(b,a));
 {
  const x=await setup(844,390,'?short&jikkuri');await x.focus();await x.advance(relayThumbRecipe.initialMs);
  for(const {keys,ms,after} of relayThumbRecipe.input){
   for(const k of keys)await x.page.keyboard.down(k);await x.advance(ms);
   for(const k of keys.toReversed())await x.page.keyboard.up(k);if(after)await x.advance(after);
  }
  assert.equal(await x.driver.n('phase'),0);assert.equal(await x.driver.n('passed'),1);assert.equal(await x.driver.n('contacts'),1);
  const raw=Buffer.from(await x.lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
  const b=await sharp(raw).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  if(proof){await writeFile(join(proof,imageFile),b);await x.page.screenshot({path:join(proof,'reflection-live-aperture.png')});}
  if(engine==='chromium'){
   const shipped=await readFile(productThumb).catch(err=>{if(err.code==='ENOENT')return undefined;throw err});
   if(shipped){
    assert.equal(createHash('sha256').update(shipped).digest('hex'),'172c378dbb4d6c16f7e5b7f4abb9b5c6f5ae74d6cb82c461f83f0cd8341134cc','production thumbnail matches the captured canonical Chromium asset');
    if(!shipped.equals(b)){
     // Browser minor versions can differ in text antialiasing, but never in the LCD state.
     const [canonical,current]=await Promise.all([shipped,b].map(v=>sharp(v).removeAlpha().raw().toBuffer({resolveWithObject:true})));
     assert.deepEqual(canonical.info,current.info);
     let changed=0;
     for(let i=0;i<canonical.data.length;i+=3)if(Math.max(...[0,1,2].map(k=>Math.abs(canonical.data[i+k]-current.data[i+k])))>25)changed++;
     assert.ok(changed<1024,'cross-runtime LCD pixel drift '+changed);
     console.log('Cross-runtime pixel drift: '+changed+' / 32768');
    }
   }else console.log('RELAY_GAMEPLAY_WEBP='+b.toString('base64'));
  }
  await x.page.close();console.log('PASS '+engine+' captured native 256x128 visible aperture from an actual held input route');
 }
 if(process.env.RELAY_THUMB_ONLY==='1')process.exitCode=0;
 else {
  for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
   const x=await setup(w,h,'?short&jikkuri');
   await x.advance(43500);await x.driver.want('untimed',1);await x.driver.want('ready',1);await x.driver.want('phase',0);
   assert.equal(await x.lcd.getAttribute('aria-label'),'はんしゃ クラブの えきしょう');
   if(w===390){await x.page.locator('#cut').evaluate(b=>b.click());await x.advance(66);assert.equal(await x.host.locator('[data-relay-control="16"]').isEnabled(),true);}
   const driver=x.cdp?relayDriver({host:x.host,hold:x.touch,reach:x.reach,advance:x.advance}):x.driver;
   if(!x.cdp)await x.focus();
   const win=await driver.play();assert.equal(win.score,188);await ends(x,[1,[true],[188]]);
   assert.deepEqual(x.errors,[]);await x.page.close();console.log('PASS '+engine+' '+w+'x'+h+' 43.5s late '+(x.cdp?'physical touch':'keyboard')+' short clear');
  }
  {
   const x=await setup(844,390,'?short&jikkuri');await x.focus();await x.advance(43500);await x.driver.missingReceiver();await ends(x,[0,[],[]]);
   await x.driver.press(16);await x.advance(1400);await x.driver.want('phase',2);await x.driver.want('life',0);await ends(x,[0,[false],[]]);
   await x.page.close();console.log('PASS gate-only non-win followed by genuine Jikkuri loss');
  }
  {
   const x=await setup(568,320,'?short');await x.advance(12100);await x.driver.want('phase',3);await ends(x,[0,[],[]]);await x.page.close();
   console.log('PASS ordinary Rush deadline');
  }
  {
   const x=await setup(1280,800,'?short');await x.focus();assert.equal((await x.driver.play()).score,188);await ends(x,[1,[true],[188]]);await x.page.close();
   console.log('PASS ordinary Rush true clear before clock');
  }
  {
   const x=await setup(1280,800);assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');
   await x.focus();await x.driver.press(16);await x.driver.want('scene','levels');await x.driver.press(16);await x.driver.want('course',0);
   assert.equal((await x.driver.play()).score,201);
   if(engine==='chromium')assert.ok(await x.page.evaluate(()=>window.proof.osc.some(x=>x.hz===270&&x.gains.some(g=>Math.abs(g-.43)<.001))));
   assert.deepEqual(await x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),relaySave),{open:2,best:201});
   await x.page.reload();await x.driver.want('scene','title');assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');
   const kana=await x.lcd.evaluate(c=>c.toDataURL());
   await x.page.locator('#language').evaluate(b=>b.click());await x.advance(75);assert.equal(await x.lcd.getAttribute('aria-label'),'Reflection Club LCD');
   const colored=await x.lcd.evaluate(c=>c.toDataURL());assert.notEqual(colored,kana);
   await x.page.locator('#palette').evaluate(b=>b.click());await x.advance(75);assert.notEqual(await x.lcd.evaluate(c=>c.toDataURL()),colored);
   await x.focus();await x.driver.press(16);await x.driver.want('stage',1);await x.driver.press(16);await x.driver.want('course',1);
   if(engine==='chromium'){
    await x.page.evaluate(()=>window.soundLevel(0));await x.advance(50);
    await x.driver.tick(16);
    for(let i=0;i<45;i++)await x.driver.tick((await x.driver.snapshot()).vx<0?17:34);
    assert.equal(await x.page.evaluate(()=>window.proof.osc.length),0,'global mute');
    await x.page.evaluate(()=>window.soundLevel(.6));await x.advance(15);
    await x.page.locator('header button[aria-pressed]').evaluate(b=>b.click());await x.focus();
    assert.equal(await x.host.locator('header button[aria-pressed]').getAttribute('aria-pressed'),'false');
    await x.driver.press(16);assert.equal(await x.page.evaluate(()=>window.proof.osc.length),0,'explicit local mute');
   }
   if(proof)await x.page.screenshot({path:join(proof,'reflection-stage-2.png')});
   await x.page.locator('#back').evaluate(b=>b.click());assert.equal(await x.host.count(),0);
   assert.equal(await x.page.evaluate(()=>document.activeElement?.id),'back');assert.deepEqual(x.errors,[]);
   await x.page.close();console.log('PASS full save/reload, Back, actual localized/color canvas and scoped cues');
  }
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
