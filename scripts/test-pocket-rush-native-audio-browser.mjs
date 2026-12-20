import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {microOpen,microRelease,microPrepareSecond} from './fixtures/microtd-garden-trial.mjs';
import {driveAurora,observeAurora} from './fixtures/fast-aurora-circuit-route.mjs';
import {driveCanopy,readCanopyBrowser} from './fixtures/mystic-balloon-canopy-route.mjs';
import {farkleDriver} from './fixtures/farkle-rush-driver.mjs';
import {beatCabinet} from './fixtures/starlamp-beat-rush-driver.mjs';
import {sparkRushDriver} from './fixtures/spark-chime-rush-driver.mjs';
import {bangiRushDriver} from './fixtures/bangi-star-seeds-rush-driver.mjs';
import {archiveRoute} from './fixtures/escaper-droid-archive-route.mjs';

const fixture='/rush-audio-fixture';
const vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{
    name:'rush-audio-fixture',configureServer(server){server.middlewares.use(fixture,async(req,res)=>{
      res.setHeader('content-type','text/html');
      res.end(await server.transformIndexHtml(req.url??fixture,'<!doctype html><html><head><style>html,body,#root{width:100%;height:100%;margin:0;overflow:hidden}#open,#close{position:fixed;bottom:4px;left:4px;z-index:20}#close{left:105px}</style></head><body><div id="root"></div><script type="module" src="/scripts/fixtures/rush-native-audio.tsx"></script></body></html>'));
    });},
  }],
});
await vite.listen();
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const addr='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
try{
 const p=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(13000);
 await p.addInitScript(()=>{
   // Previously discovered titles plus a real MicroTD discovery exercise the native mixer families.
   const entries=Object.fromEntries(['lab/pocket-santa-packer','lab/pocket-fantasy-rampage','lab/pocket-escaper-droid-mirror-archive','yard/pocket-fast-aurora-circuit','lab/pocket-mystic-balloon-canopy-lab','lab/pocket-farkle-classroom-dice','lab/pocket-hashi-star-waterway','lab/pocket-starlamp-beat-lab','lab/pocket-spark-chime-school','lab/pocket-bangi-star-seeds'].map(k=>[k,{best:0}]));
   localStorage.setItem('learning-rogue:licensed-pocket-wave:v1',JSON.stringify({v:1,entries}));
   const links=new WeakMap(),tones=[],originalConnect=AudioNode.prototype.connect,originalStart=OscillatorNode.prototype.start;
   AudioNode.prototype.connect=function(target,...args){
     if(target instanceof AudioNode){let prior=links.get(this);if(!prior)links.set(this,prior=new Set());prior.add(target);}
     return originalConnect.apply(this,[target,...args]);
   };
   function route(node,depth=0){
     if(depth>8)return null;
     for(const next of links.get(node)??[]){
       if(next instanceof AudioDestinationNode)return node instanceof GainNode?node:null;
       const found=route(next,depth+1);if(found)return found;
     }
     return null;
   }
   OscillatorNode.prototype.start=function(...args){
     const bus=route(this);
     if(bus)tones.push({bus,level:bus.gain.value,ctx:this.context});
     return originalStart.apply(this,args);
   };
   window.rushNativeToneEvents=tones;
 });
 await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
 await p.clock.pauseAt(new Date('2026-12-01T00:00:01Z'));
 await p.goto(addr,{waitUntil:'domcontentloaded'});
 const tick=ms=>p.clock.runFor(ms);
 const reach=async(check,why,limit=180)=>{
   for(let i=0;i<limit;i++){if(await check())return;await tick(25);if(i%20===0)await new Promise(r=>setTimeout(r,0));}
   throw Error('Never reached '+why);
 };
 const state=()=>p.evaluate(()=>{const {shellContext,...output}=window.rushAudio.observe();return output;});
 const native=()=>p.evaluate(()=>{const ctx=window.rushAudio.observe().shellContext;return window.rushNativeToneEvents.filter(t=>t.ctx!==ctx).map(t=>[t.level,t.bus.gain.value,t.ctx.state]);});
 const calls=()=>p.evaluate(()=>window.rushAudio.cues.slice());
 const sound=js=>p.evaluate(js);
 const cab=p.locator('.asr-native-cabinet'),game=p.locator('.microtd-garden-lab');
 const phase=async(owner,x)=>reach(async()=>await owner.getAttribute('data-micro-phase')===String(x),'actual native screen '+x);
 const play=async(keys)=>{for(const bit of keys){await p.keyboard.press(({1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'})[bit]);await tick(55);}};
 const closeMusic=()=>p.getByRole('button',{name:'Leave Rush'}).click();
 await p.locator('#open').click();
 await p.getByRole('heading',{name:'Mini-game Rush',exact:true}).waitFor();
 const home=await state();
 assert(home.bgm>0,'lobby BGM active');
 await sound(()=>{window.restoreAudioSeed=window.rushAudio.seed('lab/pocket-microtd-garden-lab');});
 await p.getByRole('button',{name:'Mix Rush',exact:true}).click();
 await sound(()=>window.restoreAudioSeed());
 assert.equal(await cab.getAttribute('data-asr-phase'),'ready');
 assert((await state()).bgm>0,'READY still has shell music');assert((await calls()).includes('ready'));
 await reach(async()=>await cab.getAttribute('data-asr-phase')==='play','real native short handoff');
 await phase(game,1);
 assert.equal((await state()).bgm,0);assert.equal((await state()).mutedHtml,true);
 assert.equal((await state()).rushSources,0,'any ready jingle is cancelled as cabinet takes audio');
 await sound(()=>window.rushAudio.app.setSfxVolume(.31));
 await game.focus();await play(microOpen);
 await reach(async()=>(await native()).some(t=>Math.abs(t[0]-.31)<.01),'actual owned placement oscillators at chosen SE level');
 await p.getByRole('button',{name:'Pause',exact:true}).click();
 assert.equal((await state()).bgm,0);assert((await native()).every(t=>t[1]===0),'pause closes only native outputs');
 await p.getByRole('button',{name:'Resume',exact:true}).click();
 assert.equal((await state()).bgm,0);
 await sound(()=>{window.rushAudio.app.setBgmMode('STUDY');window.rushAudio.app.setSfxVolume(0);});
 const count=await native();await game.focus();await play(microRelease);
 assert((await native()).every(t=>t[1]===0));assert.equal((await native()).length,count.length);
 await reach(async()=>Number(await game.getAttribute('data-micro-tagged'))>0,'true native tag for discovery',240);
 await sound(()=>{window.rushAudio.app.setBgmMode('NEW');window.rushAudio.app.setBgmVolume(.55);window.rushAudio.app.setSfxVolume(.5);});
 assert.equal((await state()).bgm,0,'new BGM settings cannot reopen the shell in play');
 await reach(async()=>await cab.getAttribute('data-asr-outcome')==='time','ordinary timed feedback',1300);
 assert(!(await calls()).includes('count'),'Rush countdown suppressed only in native play');assert(!(await calls()).includes('time'),'no shell verdict over the shown cabinet');
 assert.equal((await state()).bgm,0,'native result keeps the shell silent');
 await reach(async()=>await cab.getAttribute('data-asr-phase')==='ready','true return to the next READY');
 assert(Math.abs((await state()).bgm-.55)<.01,'next READY restores configured shell music');
 assert((await native()).every(t=>t[1]===0||t[2]==='closed'),'native finish tails cannot leak into the shell');
 await p.getByRole('button',{name:'Pause',exact:true}).click();
 await p.getByRole('button',{name:'Title',exact:true}).click();
 await p.getByRole('button',{name:'Game Library',exact:true}).click();
 assert((await state()).bgm>0,'library shell music restored');
 const micro=p.locator('[data-asr-library-entry="lab/pocket-microtd-garden-lab"]');
 assert(!(await micro.isDisabled()),'real short run unlocked actual full game');
 await micro.click();await phase(game,0);
 assert.equal((await state()).bgm,0);assert.equal((await state()).mutedHtml,true);
 await game.focus();await play([16,16,16]);
 await reach(async()=>(await native()).some(t=>Math.abs(t[0]-.5)<.01),'native full-game placement effect is audible');
 await p.locator('[data-asr-library-back]').click();
 await p.getByRole('heading',{name:'Game Library',exact:true}).waitFor();
 assert(Math.abs((await state()).bgm-.55)<.01);
 const packer=p.locator('[data-asr-library-entry="lab/pocket-santa-packer"]'), cargo=p.locator('.starlight-packer');
 await packer.click();await cargo.waitFor();assert.equal((await state()).bgm,0);
 const toggle=cargo.locator('header button[aria-pressed]');
 await toggle.click();
 await reach(async()=>await toggle.getAttribute('aria-pressed')==='true','native Packer toggle stays functional');
 await reach(async()=>(await native()).some(t=>Math.abs(t[0]-.55)<.01&&t[2]==='running'),'owned melody bus follows BGM level');
 await sound(()=>window.rushAudio.app.setBgmMode('STUDY'));
 assert((await native()).filter(t=>Math.abs(t[0]-.55)<.01).every(t=>t[1]===0),'BGM off mutes native melody');
 await cargo.focus();
 // Keep the actual key down and then up across multiple native frames. An
 // instantaneous press under Playwright's frozen clock can share the previous
 // edge on the route screen.
 const cargoA=async()=>{
   assert(await cargo.evaluate(node=>node.contains(document.activeElement)),'Packer has actual keyboard focus for A');
   await p.keyboard.down('z');await tick(67);await p.keyboard.up('z');await tick(83);
 };
 await cargoA();await reach(async()=>await cargo.getAttribute('data-packer-page')==='route','Native Packer route menu');
 await cargoA();await reach(async()=>await cargo.getAttribute('data-packer-page')==='level','Native Packer packing board');
 await cargoA();await reach(async()=>await cargo.getAttribute('data-packer-phase')==='1','Packer actually picks an item');
 await cargoA();await reach(async()=>Number(await cargo.getAttribute('data-packer-filled'))>0,'Packer actually places the item');
 await reach(async()=>(await native()).some(t=>Math.abs(t[0]-.5)<.01&&t[2]==='running'),'native Packer effect remains active with BGM off');
 await sound(()=>window.rushAudio.app.setSfxVolume(0));
 assert((await native()).every(t=>t[1]===0),'changing SFX level silences already-playing native effects');
 await sound(()=>{window.rushAudio.app.setBgmMode('NEW');window.rushAudio.sibling(true);});
 assert(Math.abs((await state()).bgm-.55)<.01,'owning Rush silence cannot mute a separate higher-priority BGM scene');
 await sound(()=>window.rushAudio.sibling(false));
 assert.equal((await state()).bgm,0,'releasing higher scene retains cabinet exclusivity');
 const back=()=>p.locator('[data-asr-library-back]').click();
 const openFull=id=>p.locator('[data-asr-library-entry="lab/pocket-'+id+'"]').click();
 const emitted=async(from,level,why)=>reach(async()=>(await native()).slice(from).some(([at,out,ctx])=>Math.abs(at-level)<.01&&Math.abs(out-level)<.01&&ctx==='running'),why);
 const nothingLeaves=async(why)=>assert((await native()).every(([,out,ctx])=>out===0||ctx==='closed'),why);
 await back();
 await sound(()=>{window.rushAudio.app.setBgmMode('STUDY');window.rushAudio.app.setSfxVolume(.36);});
 await openFull('escaper-droid-mirror-archive');
 const archive=p.locator('.escaper-droid-mirror-archive');
 const ed=(attr,v)=>reach(async()=>await archive.getAttribute('data-ed-'+attr)===String(v),'actual archive '+attr+' '+v);
 await ed('phase',0);await archive.focus();await play([16]);await ed('phase',1);await play([16]);await ed('phase',2);
 const archiveState=()=>archive.evaluate(e=>{const d=e.dataset;return {grid:d.edGrid.split('/'),x:+d.edX,y:+d.edY,ordinary:+d.edOrdinary,
  exitKey:+d.edExitKey,ordinaryOpened:+d.edOrdinaryOpened,exitOpened:+d.edExitOpened};});
 let before=(await native()).length;
 const keyPath=await archiveState();await play(archiveRoute(keyPath.grid,keyPath,'round'));await ed('ordinary',1);
 await emitted(before,.36,'real Escaper key routes through configured Rush-only effects with BGM off');
 assert.equal((await state()).bgm,0);
 await sound(()=>window.rushAudio.app.setSfxVolume(0));await nothingLeaves('live Escaper effect obeys immediate global mute');
 before=(await native()).length;
 const lockPath=await archiveState();await play(archiveRoute(lockPath.grid,lockPath,'door'));await ed('ordinary-opened',1);
 assert.equal((await native()).length,before,'muted real matched door does not schedule any notes');
 await back();await nothingLeaves('Escaper closes on shared return');

 await sound(()=>{window.rushAudio.app.setBgmMode('NEW');window.rushAudio.app.setSfxVolume(.39);});
 await openFull('fantasy-rampage');
 const four=p.locator('.fantasy-rampage-four-lights');
 const fr=(attr,v)=>reach(async()=>await four.getAttribute('data-four-lights-'+attr)===String(v),'actual Four Lights '+attr+' '+v);
 await fr('scene','cover');
 const ownMusic=four.getByRole('button',{name:'Music',exact:true});assert.equal(await ownMusic.getAttribute('aria-pressed'),'false');
 assert.equal((await state()).bgm,0);
 await four.focus();await play([16]);await fr('scene','select');await play([16]);await fr('scene','board');
 before=(await native()).length;await play([16]);await fr('picks',1);
 await emitted(before,.39,'a real committed Four Lights card sounds even without opting into music');
 assert((await native()).slice(before).every(([at])=>Math.abs(at-.39)<.01),'no melody has started without opting in');
 before=(await native()).length;await ownMusic.click();
 await reach(async()=>await ownMusic.getAttribute('aria-pressed')==='true','optional Four Lights music becomes active');
 await emitted(before,.55,'the original new melody uses only the owned music bus');
 await sound(()=>window.rushAudio.app.setBgmMode('STUDY'));
 assert((await native()).filter(([at])=>Math.abs(at-.55)<.01).every(([,out])=>out===0),'BGM off zeros only the Four Lights melody');
 await fr('phase',0);before=(await native()).length;
 await four.focus();await play([16]);await fr('picks',2);
 await emitted(before,.39,'BGM off leaves Four Lights card SE audible');
 await back();await nothingLeaves('both Four Lights channels close on shared return');
 await sound(()=>window.rushAudio.app.setSfxVolume(.43));
 await p.locator('[data-asr-library-entry="yard/pocket-fast-aurora-circuit"]').click();
 const aurora=p.locator('.fast-aurora-circuit');
 const fc=(attr,v)=>reach(async()=>await aurora.getAttribute('data-fc-'+attr)===String(v),'actual Aurora '+attr+' '+v);
 await fc('phase',0);await aurora.focus();await play([16]);await fc('phase',1);await play([16]);await fc('phase',2);
 const holdAurora=async mask=>{
   const keys=[[1,'ArrowLeft'],[2,'ArrowRight'],[16,'z'],[32,'x']].filter(([bit])=>mask&bit).map(([,key])=>key);
   for(const key of keys)await p.keyboard.down(key);
   return async()=>{for(const key of keys.toReversed())await p.keyboard.up(key);};
 };
 const fly=until=>driveAurora({observe:()=>observeAurora(aurora),hold:holdAurora,tick,until,spend:false});
 before=(await native()).length;
 await fly(s=>s.passed>0);await fc('passed',1);await fc('hits',0);
 await emitted(before,.43,'real Fast restricted gate uses only the owned SFX bus');
 assert.equal((await state()).bgm,0);
 await sound(()=>window.rushAudio.app.setSfxVolume(0));await nothingLeaves('Fast effect is muted in place');
 before=(await native()).length;await fly(s=>s.charged>0);await fc('charged',1);
 assert.equal((await native()).length,before,'genuine muted charge never schedules any notes');
 await back();await nothingLeaves('Fast cannot leak a cue on return');
 await sound(()=>window.rushAudio.app.setSfxVolume(.45));
 await p.locator('[data-asr-library-entry="lab/pocket-mystic-balloon-canopy-lab"]').click();
 const canopy=p.locator('.mystic-balloon-canopy-lab'),canopyPhase=n=>reach(async()=>await canopy.getAttribute('data-mb-phase')===String(n),'actual Canopy phase '+n);
 await canopyPhase(0);await canopy.focus();
 const jumpMenu=async()=>{await p.keyboard.down('z');await tick(70);await p.keyboard.up('z');await tick(65);};
 await jumpMenu();await canopyPhase(1);await jumpMenu();await canopyPhase(2);
 let held=0;
 async function canopyKeys(mask){
  for(const [bit,key] of [[1,'ArrowLeft'],[2,'ArrowRight'],[16,'z'],[32,'x']])if((held&bit)&&!(mask&bit))await p.keyboard.up(key);
  for(const [bit,key] of [[1,'ArrowLeft'],[2,'ArrowRight'],[16,'z'],[32,'x']])if((mask&bit)&&!(held&bit))await p.keyboard.down(key);
  held=mask;
 }
 const canopyGlide=until=>driveCanopy({observe:()=>readCanopyBrowser(canopy),until,step:async(mask,frames)=>{
  await canopyKeys(mask);await tick(Math.ceil(frames*1000/60));
 }});
 before=(await native()).length;
 await canopyGlide(s=>s.caught===1);assert.equal(await canopy.getAttribute('data-mb-qualified'),'true');
 assert(Number(await canopy.getAttribute('data-mb-feathers'))>0);
 await emitted(before,.45,'effective held glide and marker use owned Mystic Balloon SFX');
 assert.equal((await state()).bgm,0);
 await sound(()=>window.rushAudio.app.setSfxVolume(0));await nothingLeaves('Mystic Balloon mutes in place');
 before=(await native()).length;
 await canopyGlide(s=>s.caught===2);await canopyKeys(0);
 assert.equal(await canopy.getAttribute('data-mb-caught'),'2','muting does not interfere with marker collection');
 assert.equal((await native()).length,before,'muted lift, land and marker do not schedule a new oscillator');
 await back();await nothingLeaves('Canopy audio cannot outlive shared Return');
 await sound(()=>{window.rushAudio.app.setBgmMode('NEW');window.rushAudio.app.setSfxVolume(.44);});
 await openFull('farkle-classroom-dice');
 const diceHost=p.locator('.farkle-classroom-dice');
 const fk=farkleDriver({host:diceHost,reach,tap:async(bit,ms)=>{
   const key=({1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'})[bit];
   await p.keyboard.down(key);await tick(ms);await p.keyboard.up(key);await tick(64);
 }});
 await fk.want('scene','cover');await diceHost.focus();
 await fk.press(16);await fk.want('scene','select');await fk.press(16);await fk.want('phase',1);
 before=(await native()).length;
 await fk.record([0,2,4],200);
 await emitted(before,.44,'valid Farkle dice recording is exclusively routed through the owned effects bus');
 assert.equal((await state()).bgm,0);
 await sound(()=>window.rushAudio.app.setSfxVolume(0));
 await fk.want('phase',1);await nothingLeaves('Farkle follows global real-time mute');
 before=(await native()).length;
 await fk.record([1,2,3,5],400);
 assert.equal((await native()).length,before,'muted real score cannot schedule audible Farkle notes');
 await back();await nothingLeaves('Farkle unmount closes its private audio context');
 await sound(()=>{window.rushAudio.app.setBgmMode('STUDY');window.rushAudio.app.setSfxVolume(.42);});
 await openFull('hashi-star-waterway');
 const waterway=p.locator('.hashi-star-waterway');
 const needHashi=(attribute,expected)=>reach(async()=>await waterway.getAttribute('data-hs-'+attribute)===String(expected),'Hashi '+attribute+' '+expected);
 const pulseHashi=async(key)=>{await p.keyboard.down(key);await tick(64);await p.keyboard.up(key);await tick(52);};
 await needHashi('phase',0);await waterway.focus();await pulseHashi('z');await needHashi('phase',1);await pulseHashi('z');await needHashi('phase',2);
 await pulseHashi('ArrowRight');await needHashi('cursor',1);
 before=(await native()).length;
 await pulseHashi('z');await needHashi('filled',1);await needHashi('qualified',true);
 await emitted(before,.42,'a true completed Hashi island plays through only the owned SFX bus');
 assert.equal((await state()).bgm,0,'no inherited BGM plays in the Hashi cabinet');
 await sound(()=>window.rushAudio.app.setSfxVolume(0));await nothingLeaves('Hashi obeys the global SFX mute in place');
 before=(await native()).length;await pulseHashi('x');await needHashi('marks',0);await needHashi('filled',0);
 assert.equal((await native()).length,before,'a real bridge removal still works without scheduling sound when muted');
 await back();await nothingLeaves('Hashi audio closes with shared Return');
 await sound(()=>{window.rushAudio.app.setBgmMode('NEW');window.rushAudio.app.setBgmVolume(.55);window.rushAudio.app.setSfxVolume(.46);});
 await openFull('starlamp-beat-lab');
 const star=p.locator('.starlamp-beat-lab');
 const starKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
 const playStar=async(mask,time)=>{const ks=Object.keys(starKeys).map(Number).filter(k=>mask&k).map(k=>starKeys[k]);for(const k of ks)await p.keyboard.down(k);await tick(time);for(const k of ks.reverse())await p.keyboard.up(k);await tick(41);};
 const rhythm=beatCabinet({page:p,host:star,tap:playStar,reach});
 await rhythm.expect('ready',true);await rhythm.expect('scene','cover');await star.focus();
 await playStar(16,64);await rhythm.expect('scene','select');before=(await native()).length;
 await playStar(16,64);await rhythm.expect('scene','stage');await rhythm.one();
 await emitted(before,.55,'independent original Starlamp beat enters only the owned global BGM bus');
 await emitted(before,.46,'a real on-beat hit enters only the owned global effects bus');
 assert.equal((await state()).bgm,0);assert.equal((await state()).mutedHtml,true);
 await playStar(64,64);await rhythm.expect('pause',1);const frozenTick=await rhythm.number('tick');
 await tick(420);assert.equal(await rhythm.number('tick'),frozenTick,'native pause freezes the phase of the rhythm');
 await playStar(64,64);await rhythm.expect('pause',0);
 await sound(()=>window.rushAudio.app.setBgmMode('STUDY'));before=(await native()).length;
 assert((await native()).filter(([at])=>Math.abs(at-.55)<.01).every(([,out])=>out===0),'inherited BGM settings apply immediately to Starlamp');
 await rhythm.one();await emitted(before,.46,'a valid new hit still has an effect with global BGM off');
 await sound(()=>window.rushAudio.app.setSfxVolume(0));await nothingLeaves('turning off both global buses silences a live beat');
 const beforeSilent=(await native()).length;await rhythm.one();
 assert.equal(await rhythm.number('hit'),3);
 assert((await native()).slice(beforeSilent).every(([at,now])=>at===0&&now===0),'no audible output when both global buses are off');
 await back();await nothingLeaves('Starlamp owns and closes both private paths on the shared Return');
 await sound(()=>{window.rushAudio.app.setBgmMode('NEW');window.rushAudio.app.setSfxVolume(.43);});
 await openFull('spark-chime-school');
 const quiz=p.locator('.spark-chime-school'),spark=sparkRushDriver({page:p,host:quiz,tap:playStar,reach});
 await spark.want('ready',true);await spark.want('scene','cover');await quiz.focus();
 await spark.pulse(16);await spark.want('scene','select');await spark.pulse(16);await spark.want('scene','play');
 await spark.claim(1);before=(await native()).length;
 await spark.pulse(4);await spark.want('p1',1);
 await emitted(before,.43,'a real correct Spark Chime answer reaches only the scoped effects output');
 assert.equal((await state()).bgm,0,'no shell music behind the solo buzzer game');
 await sound(()=>window.rushAudio.app.setSfxVolume(0));await nothingLeaves('Spark Chime effects mute immediately at the global output');
 const noSpark=(await native()).length;
 await spark.nextQuestion(1);await spark.answer(1,2);await spark.want('p1',2);
 assert((await native()).slice(noSpark).every(([at,out])=>at===0&&out===0),'a muted correct answer must remain silent');
 await back();await nothingLeaves('Spark Chime cannot leak its buzzer on the shared Return');
 await sound(()=>{window.rushAudio.app.setBgmMode('NEW');window.rushAudio.app.setSfxVolume(.48);});
 await openFull('bangi-star-seeds');
 const seeds=p.locator('.bangi-star-seeds'),bangi=bangiRushDriver({page:p,host:seeds,tap:playStar,reach});
 await bangi.want('phase',0);await seeds.focus();await bangi.pulse(16);await bangi.want('phase',1);
 await bangi.pulse(16);await bangi.want('phase',2);
 await bangi.one(true,{inFlight:async()=>{before=(await native()).length;}});
 await bangi.want('lit',1);await emitted(before,.48,'a genuine Bangi matched pair reaches only the scoped SFX output');
 assert.equal((await state()).bgm,0,'standalone seed stems cannot play behind a Rush cabinet');
 await sound(()=>window.rushAudio.app.setSfxVolume(0));await nothingLeaves('Bangi obeys the global SFX mute without losing pad control');
 const bangiSilent=(await native()).length;
 await bangi.one(true);await bangi.want('lit',3);await bangi.want('phase',4);
 assert((await native()).slice(bangiSilent).every(([at,out])=>at===0&&out===0),'a real muted Bangi match remains silent');
 await back();await nothingLeaves('Bangi native audio cannot leak on the shared Return');
 await sound(()=>window.rushAudio.app.setBgmMode('NEW'));
 await closeMusic();
 // Play a naturally winning short game. Its final chord must survive the in-place
 // native feedback but end before the next shell prelude.
 await p.locator('#open').click();
 await p.getByRole('heading',{name:'Mini-game Rush',exact:true}).waitFor();
 await sound(()=>{window.rushAudio.cues.length=0;window.rushAudio.app.setSfxVolume(.47);window.restoreAudioSeed=window.rushAudio.seed('lab/pocket-microtd-garden-lab');});
 await p.getByRole('button',{name:'Mix Rush',exact:true}).click();await sound(()=>window.restoreAudioSeed());
 await reach(async()=>await cab.getAttribute('data-asr-phase')==='play','new real native short play');
 await phase(game,1);await game.focus();await play(microOpen);await play(microRelease);await phase(game,3);
 await reach(async()=>await game.getAttribute('data-micro-phase')==='1','first winning route wave complete',450);await play(microPrepareSecond);await play(microRelease);await phase(game,3);
 await reach(async()=>await cab.getAttribute('data-asr-outcome')==='clear','real native win feedback',450);
 assert.equal((await state()).bgm,0);assert(!(await calls()).includes('clear'),'native cabinet only during winning finish');
 assert((await native()).some(t=>Math.abs(t[0]-.47)<.01&&Math.abs(t[1]-.47)<.01&&t[2]==='running'),'owned final channel stays audible in native feedback');
 await closeMusic();
 const after=await state();assert(Math.abs(after.bgm-.55)<.01);assert.equal(after.track,'map');
 assert((await native()).every(t=>t[1]===0||t[2]==='closed'),'unmount cannot leak cabinet audio');
 assert.deepEqual(errors,[]);
 console.log('PASS actual Rush short and real library/full cabinet audio, global levels/toggles, pause, prior scene restore, late playback, and unmount');
}finally{await browser.close();await vite.close();}
