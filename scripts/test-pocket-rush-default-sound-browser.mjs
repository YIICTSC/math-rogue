import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium,webkit } from 'playwright';
import { createServer } from 'vite';
import { startRushMix } from './fixtures/rush-title-navigation.mjs';

const engine=process.argv[2]==='webkit'?'webkit':'chromium';
const touch=engine==='webkit';
const capture=process.env.QA_OUTPUT;
if(capture)await mkdir(capture,{recursive:true});
const fixture='/rush-default-sound-fixture';
const vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'rush-default-sound',configureServer(server){server.middlewares.use(fixture,async(req,res)=>{
  res.setHeader('content-type','text/html');
  res.end(await server.transformIndexHtml(req.url??fixture,
   '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body,#root{width:100%;height:100%;margin:0;overflow:hidden}#open,#close{position:fixed;bottom:4px;left:4px;z-index:20}#close{left:105px}</style></head><body><div id="root"></div><script type="module" src="/scripts/fixtures/rush-native-audio.tsx"></script></body></html>'));
 });}}]});
await vite.listen();
const b=await (touch?webkit:chromium).launch(touch?{}:{args:['--no-sandbox','--disable-dev-shm-usage']});
const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
const PACK='lab/pocket-santa-packer',BANANA='lab/pocket-banana-rocker',DEMON='lab/pocket-ardudemon-starvault';
const HOP='roof/hopper-spire-pilot',HOLLOW='lab/pocket-hollow-seeker',BRICK='gym/pocket-breakout-v';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
 const ctx=await b.newContext({viewport:touch?{width:844,height:390}:{width:1280,height:800},hasTouch:touch,isMobile:touch});
 await ctx.addInitScript(({hollow,brick,pack,banana,demon})=>{
  if(!localStorage.getItem('rush-sound-test-discovery')){
   localStorage.setItem('rush-sound-test-discovery','1');
   localStorage.setItem('learning-rogue:hopper-spire:v1',JSON.stringify({v:1,encountered:true,best:10}));
   localStorage.setItem('learning-rogue:licensed-pocket-wave:v1',JSON.stringify({v:1,entries:{[hollow]:{best:0},[brick]:{best:0},[pack]:{best:0},[banana]:{best:0},[demon]:{best:0}}}));
  }
  const routes=new WeakMap(), seen=[];
  const originalConnect=AudioNode.prototype.connect, originalStart=OscillatorNode.prototype.start;
  AudioNode.prototype.connect=function(next,...args){
   if(next instanceof AudioNode){const links=routes.get(this)??new Set();links.add(next);routes.set(this,links);}
   return originalConnect.apply(this,[next,...args]);
  };
  function finalBus(node,depth=0){
   if(depth>8)return null;
   for(const n of routes.get(node)??[]){
    if(n instanceof AudioDestinationNode)return node instanceof GainNode?node:null;
    const bus=finalBus(n,depth+1);if(bus)return bus;
   }
   return null;
  }
  OscillatorNode.prototype.start=function(...args){
   const bus=finalBus(this);
   if(bus)seen.push({hz:this.frequency.value,level:bus.gain.value,ctx:this.context,bus});
   return originalStart.apply(this,args);
  };
  window.defaultSoundNotes=seen;
 },{hollow:HOLLOW,brick:BRICK,pack:PACK,banana:BANANA,demon:DEMON});
 const p=await ctx.newPage();p.setDefaultTimeout(12000);
 const faults=[];p.on('pageerror',e=>faults.push(e.message));
 const act=loc=>touch?loc.tap():loc.click();
 const h=p.locator('.hopper-spire'),hollow=p.locator('.pocket-hollow'), brick=p.locator('.bv-pilot');
 const back=()=>act(p.locator('[data-asr-library-back]'));
 const card=id=>p.locator('[data-asr-library-entry="'+id+'"]');
 const shelf=()=>p.getByRole('heading',{name:'Game Library',exact:true}).waitFor();
 const pref=()=>p.getByRole('button',{name:'Game sounds',exact:true});
 async function open(){
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  await act(p.locator('#open'));
  await act(p.getByRole('button',{name:'Game Library',exact:true}));
  await shelf();
 }
 const noteCount=()=>p.evaluate(()=>window.defaultSoundNotes.filter(n=>n.ctx!==window.rushAudio.observe().shellContext).length);
 const audible=(since,level)=>p.waitForFunction(({since,level})=>window.defaultSoundNotes.filter(n=>n.ctx!==window.rushAudio.observe().shellContext)
  .slice(since).some(n=>Math.abs(n.level-level)<.012&&n.ctx.state==='running'),{since,level});
 async function owned(){
  await p.waitForFunction(()=>{const s=window.rushAudio.observe();return s.bgm===0&&s.mutedHtml&&s.rushSources===0;});
 }
 async function fullHopper(){
  await act(card(HOP));
  await h.locator('canvas').waitFor();
  await p.waitForFunction(()=>document.querySelector('.hopper-spire')?.dataset.spireReady==='true');
  const arrow=h.locator('[data-dir="1"]');
  // A real activation (not evaluate()) unlocks WebKit after the async core boots.
  if(touch)await arrow.tap();
  else{await p.keyboard.down('ArrowLeft');await pause(35);await p.keyboard.up('ArrowLeft');}
 }
 await open();
 await p.evaluate(()=>window.rushAudio.app.setSfxVolume(.46));
 let count=await noteCount();
 await fullHopper();assert.equal(await pref().getAttribute('aria-pressed'),'true');
 await p.waitForFunction(()=>document.querySelector('.hopper-spire')?.dataset.spirePhase==='1');
 await audible(count,.46);await owned();
 if(capture)await p.screenshot({path:capture+'/hopper-audible.png'});
 await act(pref());assert.equal(await pref().getAttribute('aria-pressed'),'false');
 assert.equal(await p.evaluate(id=>localStorage.getItem('math-rogue-pocket-sound:'+id),HOP),'off');
 await back();await shelf();
 await p.waitForFunction(()=>window.rushAudio.observe().bgm>0);
 await open();count=await noteCount();
 await fullHopper();assert.equal(await pref().getAttribute('aria-pressed'),'false');
 await p.waitForFunction(()=>document.querySelector('.hopper-spire')?.dataset.spirePhase==='1');
 await pause(210);assert.equal(await noteCount(),count,'explicit Hopper mute survives reload and real landing');
 await act(pref());await back();await shelf();
 await p.evaluate(()=>window.rushAudio.app.setSfxVolume(0));count=await noteCount();
 await fullHopper();
 await p.waitForFunction(()=>document.querySelector('.hopper-spire')?.dataset.spirePhase==='1');
 await pause(210);assert.equal(await noteCount(),count,'global mute dominates default-on at a real landing');
 await back();await shelf();
 await p.evaluate(()=>window.rushAudio.app.setSfxVolume(.41));count=await noteCount();
 await act(card(HOLLOW));await hollow.waitFor();
 await p.waitForFunction(()=>document.querySelector('.pocket-hollow')?.dataset.hollowReady==='true');
 assert.equal(await pref().getAttribute('aria-pressed'),'true');
 await act(hollow.locator('[data-hollow-dir="1"]'));await audible(count,.41);await owned();
 await back();await shelf();
 await act(card(BRICK));await brick.locator('[data-bv-button="b"]').waitFor();
 await act(brick.locator('[data-bv-button="b"]'));
 assert.equal(await brick.getAttribute('data-bv-audio'),'off','explicit legacy B plays silently');
 await back();await shelf();
 count=await noteCount();await act(card(BRICK));await act(brick.locator('[data-bv-start]'));
 assert.equal(await brick.getAttribute('data-bv-audio'),'on','fresh legacy A plays with sound');
 await audible(count,.41);await owned();
 if(capture)await p.screenshot({path:capture+'/breakout-audible.png'});
 await back();await shelf();
 console.log(engine+' full Hopper/Hollow/Breakout and mute persistence verified');
 count=await noteCount();
 await act(card(PACK));
 const packer=p.locator('.starlight-packer');
 const packA=packer.locator('[data-packer-button="16"]');
 assert.equal(await packer.getByRole('button',{name:'Music',exact:true}).getAttribute('aria-pressed'),'false','native music keeps its separate opt-in');
 for(let i=0;i<4;i++){await act(packA);await pause(110);}
 await audible(count,.41);await owned();
 assert.equal(await packer.getByRole('button',{name:'Music',exact:true}).getAttribute('aria-pressed'),'false','real pick and placement produce effects without requesting music');
 await back();await shelf();
 for(const [id,css,tag,active,real] of [
  [BANANA,'.banana-rocker-balance','balance','work',1],
  [DEMON,'.ardudemon-starvault','starvault','arena',16],
 ]){
  const cab=p.locator(css), titleMusic=cab.getByRole('button',{name:'Music',exact:true});
  const key=n=>cab.locator('[data-'+tag+'-control="'+n+'"]');
  const phase=next=>cab.locator('canvas').evaluate((el,{css,tag,next})=>el.closest(css)?.getAttribute('data-'+tag+'-scene')===next,{css,tag,next});
  async function reachScene(next){
   for(let i=0;i<48;i++){if(await phase(next))return;await pause(40);}
   throw Error('Did not reach real '+tag+' '+next);
  }
  async function realEvent(){
   await act(card(id));await reachScene('cover');
   assert.equal(await titleMusic.getAttribute('aria-pressed'),'false');
   await act(key(16));await reachScene('select');
   await act(key(16));await reachScene(active);
   const prior=Number(await cab.getAttribute('data-'+tag+'-event'));
   await pause(90);await act(key(real));
   await p.waitForFunction(({css,tag,prior})=>Number(document.querySelector(css)?.getAttribute('data-'+tag+'-event'))>prior,{css,tag,prior});
  }
  count=await noteCount();await realEvent();await audible(count,.41);await owned();
  await act(pref());assert.equal(await pref().getAttribute('aria-pressed'),'false');
  await back();await shelf();count=await noteCount();
  await realEvent();await pause(125);
  assert.equal(await pref().getAttribute('aria-pressed'),'false');
  assert.equal(await noteCount(),count,tag+' genuine event remains silent after local mute and reopen');
  await act(pref());await back();await shelf();
  console.log(engine+' '+tag+' actual event with default effect, music off, and local mute after reopen');
 }
 await act(p.locator('.asr-top [data-gamepad-back]'));
 await p.evaluate(id=>{window.restoreDefaultShortSeed=window.rushAudio.seed(id);},HOP);
 await startRushMix(p);
 await p.evaluate(()=>window.restoreDefaultShortSeed());
 await p.locator('[data-spire-embedded]').waitFor();
 await p.waitForFunction(()=>document.querySelector('[data-spire-embedded]')?.dataset.spireReady==='true');
 const shortCount=await noteCount();
 console.log(engine+' entered true Hopper short');
 if(touch)await h.locator('[data-dir="1"]').tap();
 else {await p.keyboard.down('ArrowLeft');await pause(35);await p.keyboard.up('ArrowLeft');}
 await audible(shortCount,.41);await owned();
 assert.deepEqual(faults,[]);
 console.log(engine+' verified default-on Hopper full and short, restored local mute/global zero, game-only output, regular return, Hollow Seeker and original Breakout A/B audio behavior.');
}finally{await b.close();await vite.close();}
