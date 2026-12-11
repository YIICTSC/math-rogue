import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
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
try{
 await server.listen();
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/island-test';
 const requested=process.env.ISLAND_MOTION_CASE||'webgl';
 const cases=requested==='visual'?[['webgl',720,540,false,'wood','no-preference']]:requested==='webgl'?
  ['wood','stone','dig'].map(k=>['webgl',920,680,false,k,'no-preference']):
  requested==='reduced'?[['webgl',740,570,false,'stone','reduce']]:
  ['wood','stone','dig'].map(k=>['2d',390,844,true,k,'no-preference']);
 for(const [mode,width,height,touch,kind,reducedMotion] of cases){
  const browserMode=()=>chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1',...mode==='webgl'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl']]});
  const browser=await browserMode();
  let resumeBrowser;
  try{
   const screen={viewport:{width,height},hasTouch:touch,isMobile:touch,locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion};
   const context=await browser.newContext(screen);
   const page=await context.newPage();
   page.setDefaultTimeout(35000);page.on('pageerror',e=>errors.push(e.message));
   await page.clock.setFixedTime(now);await page.goto(url);
   await page.evaluate(async({kind,now})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const pickup=await import('/src/mini-games/gakuro-island/islandSeasonalPickups.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',playerName:'旅人',name:'こもれび島',avatar:'magic-minato'},now),w=e.getIslandForState(s);
    const fs=await import('/src/mini-games/gakuro-island/fossils.ts');
    if(kind==='dig')s.inventory.shovel=1;
    const stand=w.tiles.find(t=>e.canWalk(w,t)&&!pickup.nearbyIslandSeasonalPickup({...s,position:t})&&(kind==='dig'?fs.fossilSites(s).some(f=>f.available&&Math.abs(f.x-t.x)+Math.abs(f.z-t.z)<=1):e.interact({...s,position:t}).item===kind));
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
   const action=kind==='dig'?page.getByRole('button',{name:'ここを掘る',exact:true}):page.locator('.island-use'),bubble=scene.locator('[data-island-reward='+kind+']');
   const motionPoint='[data-island-hero-field-motion]';
   if(checkGesture)await page.evaluate(()=>{
    window.islandFieldMotions=[];
    const observe=new MutationObserver(records=>{
     for(const entry of records)if(entry.attributeName==='data-island-hero-field-motion'){
      const id=entry.target.getAttribute(entry.attributeName);
      if(!window.islandFieldMotions.includes(id))window.islandFieldMotions.push(id);
     }
    });
    observe.observe(document.querySelector('[data-island-scene]'),{attributes:true,subtree:true,attributeFilter:['data-island-hero-field-motion']});
   });
   const motions=()=>page.evaluate(()=>window.islandFieldMotions.filter(Number));
   const shouldMove=checkGesture&&mode==='webgl'&&reducedMotion==='no-preference';
   const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
   // Use an ordinary field control first, not the gather whose failed save
   // must leave the complete baseline unchanged.
   await click(page.locator('.island-hud-actions button').first());
   await click(page.getByRole('button',{name:'閉じる',exact:true}));
   await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.residentProgression?.playedDays===1,'gakuro-island-save-v1');
   const base=await save();
   const item=kind==='dig'?'fossil-unassessed-lump':kind;
   {
    await page.evaluate(kind=>{
     const setter=Storage.prototype.setItem;
     window.restoreGatherSave=()=>{Storage.prototype.setItem=setter;};
     Storage.prototype.setItem=function(key,value){
      if(key==='gakuro-island-save-v1'&&JSON.parse(value).state.inventory[kind]===1)throw new DOMException('QA save failure','QuotaExceededError');
      return setter.call(this,key,value);
     };
    },item);
    await click(action);await page.getByText('保存できなかったため変更していません。',{exact:true}).waitFor();
    assert.deepEqual(await save(),base);
    assert.equal(await bubble.count(),0);
    assert.deepEqual(await page.evaluate(()=>window.islandCues),[]);
    if(checkGesture)assert.deepEqual(await motions(),[]);
    await page.evaluate(()=>window.restoreGatherSave());
   }
   if(touch||kind==='dig')await click(action);else await page.keyboard.press('KeyE');
   await bubble.waitFor();
   assert.match(await bubble.textContent(),kind==='wood'?/木材\+1/:kind==='stone'?/石\+1/:/化石\+1/);
   const sound=await page.evaluate(()=>({cues:window.islandCues,tones:window.islandTones.slice(-30)}));
   assert.deepEqual(sound.cues,[kind]);
   await page.waitForFunction(freq=>window.islandTones.includes(freq),kind==='wood'?152:kind==='stone'?480:170,{timeout:1200}).catch(e=>{throw Error(JSON.stringify(sound),{cause:e});});
   const saved=await save();
   assert.equal(saved.inventory[item],(base.inventory[item]||0)+1);
   assert.equal(saved.energy,base.energy-1);
   assert.deepEqual(await page.evaluate(()=>window.islandCues),[kind]);
   if(checkGesture&&reducedMotion==='no-preference'){
    // The existing CSS bounce starts 8px lower at opacity zero. Measure the
    // readable, fully shown state, not an arbitrary point in its entrance.
    await page.waitForFunction(kind=>{
     const node=document.querySelector('[data-island-reward='+kind+']');
     return node&&Number(getComputedStyle(node).opacity)>=.98;
    },kind,{timeout:1500});
   }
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
   if(!checkGesture)await page.screenshot({path:join(output,'island-gather-'+mode+'.png')});
   if(shouldMove)await page.waitForFunction(()=>window.islandFieldMotions.some(Number));
   if(checkGesture){
    assert.equal((await motions()).length,shouldMove?1:0);
    if(process.env.ISLAND_GESTURE_CAPTURE==='1'){
     await page.screenshot({path:join(output,'island-gather-'+mode+'-'+kind+'-'+reducedMotion+'.png'),timeout:12000}).catch(e=>console.warn('Optional screenshot: '+e.message));
    }
   }
   if(requested==='visual')continue;
   await bubble.waitFor({state:'detached'});
   if(kind==='dig')await page.keyboard.press('KeyG');else await click(action);
   assert.deepEqual(await page.evaluate(()=>window.islandCues),[kind]);
   assert.equal(await bubble.count(),0);
   assert.equal((await save()).inventory[item],1);
   assert.equal((await save()).energy,base.energy-1);
   const persisted=await context.storageState();
   assert.equal(persisted.origins.length,1);
   let resumeContext=context;
   if(mode==='webgl'){
    await browser.close();
    resumeBrowser=await browserMode();
    resumeContext=await resumeBrowser.newContext({...screen,storageState:persisted});
   }
   const reopened=await resumeContext.newPage();
   reopened.setDefaultTimeout(45000);
   reopened.on('pageerror',e=>errors.push(e.message));
   await reopened.clock.setFixedTime(now);
   await reopened.goto(url,{waitUntil:'domcontentloaded'});
   await click(reopened.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const newEntry=reopened.locator('[data-island-problem-entry]');
   await click(newEntry.getByRole('button',{name:'計算',exact:true}));
   await click(newEntry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
   await click(newEntry.getByRole('button',{name:'この条件で開始',exact:true}));
   await click(reopened.getByRole('button',{name:/つづきから/}));
   await reopened.locator('[data-island-scene][data-island-renderer="'+mode+'"]').waitFor();
   const reloaded=await reopened.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
   assert.equal(reloaded.inventory[item],1);
   assert.equal(reloaded.energy,base.energy-1);
   assert.equal(await reopened.locator(motionPoint).count(),0);
   assert.equal(await reopened.locator('[data-island-reward]').count(),0);
   await reopened.close();
   if(checkGesture){assert.equal(await scene.locator(motionPoint).count(),0);assert.equal((await motions()).length,shouldMove?1:0);}
   console.log('PASS',mode,kind,'legitimate gather, one original sound, overhead name/count, save and repeat');
  }finally{await resumeBrowser?.close();await browser.close();}
 }
 assert.deepEqual(errors,[]);
}finally{await server.close();}
