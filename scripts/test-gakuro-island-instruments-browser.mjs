import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-windhall-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const legacy=['kalimba','marimba','ocarina','handpan','harp','glockenspiel','accordion','pluck','taiko','tambourine','shamisen','panFlute','clarinet','glassHarp','cajon','tubularBells'];
const added=['saxophone','koto','sitar','bodhran','cabasa','didgeridoo'];
const latest=['violin','trumpet','banjo','rainstick','gong','concertina','steelpan','shakuhachi'];
const all=[...legacy,...added,...latest];
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-windhall',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.WIND_CASE&&process.env.WIND_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   await context.addInitScript(()=>{
    const start=OscillatorNode.prototype.start;
    window.studioStarts=0;
    OscillatorNode.prototype.start=function(...args){if(new Error().stack?.includes('scheduleIslandInstrument')&&this.context instanceof AudioContext)window.studioStarts++;return start.call(this,...args);};
   });
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(43000);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const original=await page.evaluate(async({time,key})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:'magic-minato'},time);
    state.position=e.islandFacilityDoor(e.getIslandForState(state),'facility-wind-hall');
    state.energy=13;state.coins=26;state.inventory.shell=2;
    localStorage.setItem(key,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return {energy:state.energy,coins:state.coins,position:state.position,inventory:state.inventory};
   },{time,key});
   const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const protectedFields=async()=>{const saved=await read();for(const [field,value] of Object.entries(original))assert.deepEqual(saved[field],value,field);};
   const act=loc=>q.touch?loc.tap():loc.click();
   const room=page.locator('[data-island-wind-hall]'),door=page.locator('[data-island-facility-entry=facility-wind-hall]');
   async function enter(){
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));
    await act(door);await room.waitFor();
   }
   await enter();
   const el=s=>room.locator(s),hit=s=>act(el(s)),result=s=>el('[data-wind-result='+s+']');
   async function walk(){
    const wait=()=>page.waitForFunction(()=>{
     const p=document.querySelector('[data-wind-pose]')?.getAttribute('data-wind-pose')?.split(',').map(Number);
     return p&&Math.abs(p[0]-4)<.3&&Math.abs(p[1]-2)<.35;
    },null,{timeout:9000});
    if(!q.touch){await page.keyboard.down('KeyW');try{await wait();}finally{await page.keyboard.up('KeyW');}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox();assert(b);
    const c=await context.newCDPSession(page),x=b.x+b.width/2,y=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-23,id:1}]});
    try{await wait();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   async function notes(a){for(const i of a)await hit('[data-wind-note="'+i+'"]');}
   await act(room.locator('[data-island-service=studio]').first());
   const studio=room.locator('[data-island-instrument-studio]');
   await studio.waitFor();
   const cards=studio.locator('[data-instrument-choice]');
   const selected=()=>studio.locator('[data-instrument-choice][aria-pressed=true]');
   assert.equal(await cards.count(),30);
   assert.deepEqual(await cards.evaluateAll(buttons=>buttons.map(el=>el.getAttribute('data-instrument-choice'))),all);
   await studio.locator('[data-instrument3d=true]').waitFor();
   const dimensions=await studio.locator('.island-instrument-choices').evaluate(el=>[el.clientHeight,el.scrollHeight,el.clientWidth,el.scrollWidth]);
   assert(dimensions[0]<=146&&dimensions[1]>dimensions[0]&&dimensions[3]<=dimensions[2], 'catalog scrolls locally without forcing keys out of the screen');
   const samples=await page.evaluate(async()=>{
    const {INSTRUMENTS,scheduleIslandInstrument}=await import('/src/mini-games/gakuro-island/islandInstruments.ts');
    const {buildInstrument}=await import('/src/mini-games/gakuro-island/IslandInstrumentModel.tsx');
    return await Promise.all(INSTRUMENTS.map(async instrument=>{
     const ctx=new OfflineAudioContext(1,64000,32000);
     let seed=63;
     const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.32),ctx.sampleRate);
     const data=noise.getChannelData(0);
     for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1;}
     scheduleIslandInstrument(ctx,ctx.destination,instrument,0,noise);
     const buffer=(await ctx.startRendering()).getChannelData(0);
     const mesh=buildInstrument(instrument.id,instrument.color);
     const silhouette=JSON.stringify(mesh.model.children.map(o=>[o.geometry.type,o.geometry.parameters,o.position.toArray(),o.scale.toArray(),o.rotation.toArray()]));
     mesh.dispose();
     const peak=Math.max(...buffer.map(Math.abs));
     const fingerprint=[0,1024,4096,12000,22000].map(i=>Math.round(buffer.slice(i,i+1024).reduce((a,b)=>a+b*b,0)*1000)).join('-');
     return {id:instrument.id,peak,fingerprint,silhouette};
    }));
   });
   assert(samples.every(s=>s.peak>.03&&s.peak<.87),JSON.stringify(samples));
   assert.equal(new Set(samples.map(s=>s.fingerprint)).size,30);
   assert.equal(new Set(samples.map(s=>s.silhouette)).size,30);
   const cajon=await page.evaluate(async()=>{
    const {INSTRUMENTS,instrumentPitch,scheduleIslandInstrument,makeInstrumentNoise}=await import('/src/mini-games/gakuro-island/islandInstruments.ts');
    const item=INSTRUMENTS.find(i=>i.id==='cajon');
    return Promise.all(Array.from({length:8},async(_,step)=>{
     const audio=new OfflineAudioContext(1,16000,32000);
     const hit=scheduleIslandInstrument(audio,audio.destination,item,step,makeInstrumentNoise(audio));
     const wave=(await audio.startRendering()).getChannelData(0);
     return {pitch:instrumentPitch(item,step),duration:hit.duration,rms:Math.sqrt(wave.reduce((a,b)=>a+b*b,0)/wave.length)};
    }));
   });
   assert.equal(new Set(cajon.map(hit=>hit.pitch)).size,8);
   assert(cajon.every(hit=>hit.rms>.001));
   assert(cajon[5].duration<cajon[0].duration*.5&&cajon[5].rms<cajon[0].rms*.57);
   const response=await page.evaluate(async()=>{
    const {INSTRUMENTS,instrumentPitch,scheduleIslandInstrument}=await import('/src/mini-games/gakuro-island/islandInstruments.ts');
    return INSTRUMENTS.slice(16).map(item=>{
     const audio=new OfflineAudioContext(1,32000,32000);
     const accents=Array.from({length:8},(_,step)=>[instrumentPitch(item,step),scheduleIslandInstrument(audio,audio.destination,item,step).duration]);
     return {id:item.id,accents};
    });
   });
   for(const {id,accents} of response){
    assert.equal(new Set(accents.map(([hz])=>hz)).size,8,id+' has eight distinct pitches or strike bands');
    assert(accents.every(([hz,d])=>Number.isFinite(hz)&&d>0&&d<2),id+' event duration is finite and bounded');
    if(['bodhran','cabasa','gong'].includes(id))assert(accents[5][1]<accents[0][1]*.55,id+' soft stroke is shorter');
   }
   const starts=()=>page.evaluate(()=>window.studioStarts);
   const atFirst=await starts();
   if(q.touch)await act(studio.locator('[data-instrument-key="0"]'));
   else await page.keyboard.press('1');
   await studio.locator('[data-instrument-key="0"][data-hit=true]').waitFor();
   assert(await starts()>atFirst);
   for(const id of all.slice(1)){
    await act(studio.locator('[data-instrument-choice='+id+']'));
    assert.equal(await selected().getAttribute('data-instrument-choice'),id);
    await studio.locator('[data-instrument3d=true][data-instrument-model='+id+'] canvas').waitFor();
    if(id==='cajon')assert.match(await studio.locator('[data-instrument-key="0"]').innerText(),/低音|Bass|ていおん/);
    const n=await starts();await act(studio.locator('[data-instrument-key="0"]'));assert(await starts()>n);
   }
   const sampleCard=studio.locator('[data-instrument-choice='+(q.lang==='ja'?'gong':q.lang==='en'?'violin':'shakuhachi')+']');
   await act(sampleCard);await studio.locator('[data-instrument3d=true]').waitFor();
   await studio.locator('[data-instrument3d=true]').scrollIntoViewIfNeeded();
   assert.equal(await selected().evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(90, 62, 102)");
   await page.screenshot({path:join(output,'island-instruments-'+q.lang+'.png'),animations:'disabled'});
   const slider=studio.locator('input[type=range]');await slider.fill('0');
   const muted=await starts();await act(studio.locator('[data-instrument-key="1"]'));assert.equal(await starts(),muted);
   assert.equal((await read()).windHall,undefined);await protectedFields();
   await act(page.locator('dialog[open] [data-island-service-close]'));
   await walk();await act(room.locator('[data-island-service=play]').first());
   await hit('[data-wind-program=breeze]');await notes([0,1,2]);await hit('[data-wind-save]');await result('recorded').waitFor();
   assert.deepEqual((await read()).windHall.programs,['breeze']);
   await hit('[data-wind-back-program]');await act(page.locator('dialog[open] [data-island-service-close]'));
   await hit('[data-wind-back]');await door.waitFor();
   await page.reload({waitUntil:'domcontentloaded'});await enter();
   await act(room.locator('[data-island-service=studio]').first());await studio.waitFor();
   await act(studio.locator('[data-instrument-choice=tubularBells]'));
   await studio.locator('[data-instrument3d=true][data-instrument-model=tubularBells] canvas').waitFor();
   const afterResume=await starts();await act(studio.locator('[data-instrument-key="3"]'));assert(await starts()>afterResume);
   assert.deepEqual((await read()).windHall.programs,['breeze']);await protectedFields();
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'30 unique offline audio signatures, keyboard/touch, 3D swaps, volume zero and original wind-chime interaction');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
