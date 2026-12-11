import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-action-feedback-'));
await mkdir(output,{recursive:true});
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'island-action-test',configureServer(s){s.middlewares.use('/island-test',async(_req,res)=>{
  res.setHeader('Content-type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
 });}}]});
const now=Date.UTC(2026,5,13,2);
const errors=[];
const checkGesture=process.env.ISLAND_FIELD_GESTURE==='1';
const canvasCapture=process.env.ISLAND_GESTURE_CAPTURE==='canvas';
try{
 await server.listen();
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/island-test';
 const cases=canvasCapture?[['webgl',1200,780,false,'wood','no-preference']]:checkGesture?
  [['webgl',1200,780,false,'wood','no-preference'],['webgl',1200,780,false,'stone','reduce'],['2d',390,844,true,'stone','no-preference']]:
  [['webgl',1200,780,false,'wood','reduce'],['2d',390,844,true,'stone','reduce']];
 for(const [mode,width,height,touch,kind,reducedMotion] of cases){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1',...mode==='webgl'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl']]});
  try{
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion});
   page.setDefaultTimeout(35000);page.on('pageerror',e=>errors.push(e.message));
   if(canvasCapture&&mode==='webgl'&&reducedMotion==='no-preference')await page.addInitScript(()=>{
    const context=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,settings){
     return context.call(this,kind,/^(?:webgl2?|experimental-webgl)$/.test(kind)?{...settings,preserveDrawingBuffer:true}:settings);
    };
   });
   await page.clock.setFixedTime(now);await page.goto(url);
   await page.evaluate(async({kind,now})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const pickup=await import('/src/mini-games/gakuro-island/islandSeasonalPickups.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',playerName:'旅人',name:'こもれび島',avatar:'magic-minato'},now),w=e.getIslandForState(s);
    const stand=w.tiles.find(t=>e.canWalk(w,t)&&!pickup.nearbyIslandSeasonalPickup({...s,position:t})&&e.interact({...s,position:t}).item===kind);
    if(!stand)throw Error('No legitimate gathering position found');
    s.position={x:stand.x,z:stand.z};
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(s));
   },{kind,now});
   await page.reload();
   await page.evaluate(async()=>{
    const {audioService}=await import('/src/services/audioService.ts');
    const original=audioService.playIslandAction.bind(audioService);
    const create=AudioContext.prototype.createOscillator;
    window.islandCues=[];window.islandTones=[];
    audioService.playIslandAction=(key)=>{window.islandCues.push(key);original(key);};
    AudioContext.prototype.createOscillator=function(){
     const oscillator=create.call(this),frequency=oscillator.frequency,start=oscillator.start.bind(oscillator),set=frequency.setValueAtTime.bind(frequency);
     let pitch=frequency.value;
     frequency.setValueAtTime=(value,at)=>{pitch=value;return set(value,at);};
     oscillator.start=(...a)=>{window.islandTones.push(pitch);return start(...a);};
     return oscillator;
    };
   });
   const click=l=>touch?l.tap():l.click();
   await click(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const entry=page.locator('[data-island-problem-entry]');
   await click(entry.getByRole('button',{name:'計算',exact:true}));
   await click(entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
   await click(entry.getByRole('button',{name:'この条件で開始',exact:true}));
   await click(page.getByRole('button',{name:/つづきから/}));
   const scene=page.locator('[data-island-scene][data-island-renderer="'+mode+'"]');
   await scene.waitFor();
   if(mode==='webgl')await scene.locator('[data-island-hero-ready=magic-minato]').waitFor();
   const action=page.locator('.island-use'),bubble=scene.locator('[data-island-reward='+kind+']');
   const motionPoint='[data-island-hero-field-motion]';
   if(checkGesture)await page.evaluate(({capturePose})=>{
    window.islandFieldMotions=[];
    const observe=new MutationObserver(records=>{
     for(const entry of records)if(entry.attributeName==='data-island-hero-field-motion'){
      const id=entry.target.getAttribute(entry.attributeName);
      if(!window.islandFieldMotions.includes(id))window.islandFieldMotions.push(id);
      if(capturePose&&id&&!window.islandPosingShot){
       const started=performance.now(),host=entry.target;
       const sample=()=>{
        if(host.getAttribute('data-island-hero-field-motion')!==id||window.islandPosingShot)return;
        if(performance.now()-started<165){requestAnimationFrame(sample);return;}
        // Run after the renderer RAF that sampled the active skeletal pose.
        const canvas=host.querySelector('canvas.gi-scene-canvas');
        if(canvas)window.islandPosingShot=canvas.toDataURL('image/png');
       };
       requestAnimationFrame(sample);
      }
     }
    });
    observe.observe(document.querySelector('[data-island-scene]'),{attributes:true,subtree:true,attributeFilter:['data-island-hero-field-motion']});
   },{capturePose:canvasCapture&&mode==='webgl'&&reducedMotion==='no-preference'});
   const motions=()=>page.evaluate(()=>window.islandFieldMotions.filter(Number));
   const shouldMove=checkGesture&&mode==='webgl'&&reducedMotion==='no-preference';
   const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
   // Use an ordinary field control first, not the gather whose failed save
   // must leave the complete baseline unchanged.
   await click(page.locator('.island-hud-actions button').first());
   await click(page.getByRole('button',{name:'閉じる',exact:true}));
   await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.residentProgression?.playedDays===1,'gakuro-island-save-v1');
   const base=await save();
   if(mode==='webgl'){
    await page.evaluate(kind=>{
     const setter=Storage.prototype.setItem;
     window.restoreGatherSave=()=>{Storage.prototype.setItem=setter;};
     Storage.prototype.setItem=function(key,value){
      if(key==='gakuro-island-save-v1'&&JSON.parse(value).state.inventory[kind]===1)throw new DOMException('QA save failure','QuotaExceededError');
      return setter.call(this,key,value);
     };
    },kind);
    await click(action);await page.getByText('保存できなかったため変更していません。',{exact:true}).waitFor();
    assert.deepEqual(await save(),base);
    assert.equal(await bubble.count(),0);
    assert.deepEqual(await page.evaluate(()=>window.islandCues),[]);
    if(checkGesture)assert.deepEqual(await motions(),[]);
    await page.evaluate(()=>window.restoreGatherSave());
   }
   if(touch)await click(action);else await page.keyboard.press('KeyE');
   await bubble.waitFor();
    if(canvasCapture&&shouldMove){
     await page.waitForFunction(()=>Boolean(window.islandPosingShot));
     const frame=await page.evaluate(()=>window.islandPosingShot);
     assert.match(frame,/^data:image\/png;base64,/);
     const png=Buffer.from(frame.split(',')[1],'base64');
     assert(png.length>10000,'Active rendered field frame must not be an empty canvas');
     await writeFile(join(output,'island-gather-webgl-actual-work-pose.png'),png);
    }
   assert.match(await bubble.textContent(),kind==='wood'?/木材\+1/:/石\+1/);
   const sound=await page.evaluate(()=>({cues:window.islandCues,tones:window.islandTones.slice(-30)}));
   assert.deepEqual(sound.cues,[kind]);
   await page.waitForFunction(freq=>window.islandTones.includes(freq),kind==='wood'?152:480,{timeout:1200}).catch(e=>{throw Error(JSON.stringify(sound),{cause:e});});
   const saved=await save();
   assert.equal(saved.inventory[kind],base.inventory[kind]+1);
   assert.equal(saved.energy,base.energy-1);
   assert.deepEqual(await page.evaluate(()=>window.islandCues),[kind]);
   if(checkGesture&&!canvasCapture&&reducedMotion==='no-preference'){
    // The existing CSS bounce starts 8px lower at opacity zero. Measure the
    // readable, fully shown state, not an arbitrary point in its entrance.
    await page.waitForFunction(kind=>{
     const node=document.querySelector('[data-island-reward='+kind+']');
     return node&&Number(getComputedStyle(node).opacity)>=.98;
    },kind,{timeout:1500});
   }
   if(!canvasCapture){
   const {box,player}=await bubble.evaluate(node=>{
    const get=element=>{
     if(!element)return null;
     const {x,y,width,height}=element.getBoundingClientRect();return {x,y,width,height};
    };
    return {box:get(node),player:get(node.closest('[data-island-scene]')?.querySelector('[data-actor=player]'))};
   });
   assert(box&&box.y>25&&box.y<height*.56&&box.x>width*.2&&box.x<width*.7);
   if(mode==='webgl'){
    assert(player&&box.y+box.height<=player.y+3,'bubble sits above the hero label: '+JSON.stringify({box,player}));
   }
   }
   if(!checkGesture)await page.screenshot({path:join(output,'island-gather-'+mode+'.png')});
   if(shouldMove)await page.waitForFunction(()=>window.islandFieldMotions.some(Number));
   if(checkGesture){
    assert.equal((await motions()).length,shouldMove?1:0);
    if(process.env.ISLAND_GESTURE_CAPTURE==='1'||canvasCapture&&mode==='2d'){
     await page.screenshot({path:join(output,'island-gather-'+mode+'-'+reducedMotion+'.png'),timeout:5000}).catch(e=>console.warn('Optional screenshot: '+e.message));
    }
   }
   await bubble.waitFor({state:'detached'});
   await click(action);
   assert.deepEqual(await page.evaluate(()=>window.islandCues),[kind]);
   assert.equal(await bubble.count(),0);
   assert.equal((await save()).inventory[kind],1);
   if(checkGesture){assert.equal(await scene.locator(motionPoint).count(),0);assert.equal((await motions()).length,shouldMove?1:0);}
   console.log('PASS',mode,kind,'legitimate gather, one original sound, overhead name/count, save and repeat');
  }finally{await browser.close();}
 }
 assert.deepEqual(errors,[]);
}finally{await server.close();}
