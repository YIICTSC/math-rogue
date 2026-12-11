import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
const scenario=process.env.ISLAND_RESUME_SCENARIO??'close-first';
assert(['close-first','parallel','reload'].includes(scenario));
let stage='initial';const timeline=[];
const record=(kind,detail)=>{const e={stage,kind,detail,time:Date.now()};timeline.push(e);console.log('RESUME_TRACE '+JSON.stringify(e));};
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-action-feedback-'));
await mkdir(output,{recursive:true});
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'island-action-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
  res.setHeader('Cache-Control','no-store');record('document-server-request',{method:req.method,href:req.originalUrl??req.url});res.once('finish',()=>record('document-server-finish',{status:res.statusCode}));
  res.setHeader('Content-type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><title>Island Gather Reopen QA</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
 });}}]});
const now=Date.UTC(2026,5,13,2);
const errors=[];
const checkGesture=process.env.ISLAND_FIELD_GESTURE==='1';
try{
 await server.listen();
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/island-test';
 const cases=[['webgl',920,680,false,'wood','no-preference']];
 for(const [mode,width,height,touch,kind,reducedMotion] of cases){
  const browserMode=()=>chromium.launch({headless:false,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1',...mode==='webgl'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl']]});
  const browser=await browserMode();
  const cdp=await browser.newBrowserCDPSession();
  const processes=async label=>{
   const boundary=new Promise(r=>setTimeout(()=>r({error:'Browser CDP timed out'}),3500));
   const sample=await Promise.race([boundary,cdp.send('SystemInfo.getProcessInfo').catch(e=>({error:e.message}))]);
   record('processes:'+label,(sample.processInfo??[]).filter(p=>['renderer','GPU','browser'].includes(p.type)).map(({type,id})=>({type,id})));};
  try{
   const screen={viewport:{width,height},hasTouch:touch,isMobile:touch,locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion};
   const context=await browser.newContext(screen);
   const keeper=await context.newPage(); // keep the original browser process/profile alive after closing the old game tab
   const page=await context.newPage();
   const watch=(p,label)=>{
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',msg=>{if(msg.text().startsWith('FIELD_BROWSER '))record(label+':DOM',msg.text().slice(14));});
    p.on('request',r=>{if(r.isNavigationRequest()&&r.url().includes('/island-test'))record(label+':document-request',r.url());});
    p.on('response',r=>{if(r.request().isNavigationRequest()&&r.url().includes('/island-test'))record(label+':document-response',r.status());});
    p.on('framenavigated',f=>{if(f===p.mainFrame()&&f.url().includes('/island-test'))record(label+':document-commit',f.url());});
   };
   await context.addInitScript(()=>{
    let frames=0;
    const frame=()=>{frames++;if(frames===1||frames===30)console.log('FIELD_BROWSER RAF '+frames);requestAnimationFrame(frame);};
    requestAnimationFrame(frame);
    for(const event of ['pointerdown','pointerup','click','keydown'])document.addEventListener(event,e=>{
     const button=e.target.closest?.('button'),name=button?.getAttribute('aria-label')||button?.textContent?.trim()||e.code;
     if(name)console.log('FIELD_BROWSER '+e.type+' '+e.isTrusted+' '+name.slice(0,55)+' frames='+frames);
    },true);
    document.addEventListener('webglcontextlost',()=>console.log('FIELD_BROWSER native webglcontextlost'),true);
    let announced=false;new MutationObserver(()=>{if(!announced&&document.querySelector('[data-island-renderer=webgl] [data-island-hero-ready=magic-minato]')){announced=true;console.log('FIELD_BROWSER real webgl hero ready frames='+frames);}}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-island-hero-ready']});
   });
   watch(page,'old');
   page.setDefaultTimeout(35000);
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
   const base=await save();
   const item='wood';
   const gpu=await scene.locator('canvas').evaluate(c=>{
    const gl=c.getContext('webgl2')||c.getContext('webgl'),d=gl?.getExtension('WEBGL_debug_renderer_info');
    return {renderer:d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER),width:c.width,height:c.height};
   });
   record('actual-renderer',gpu);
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
   // DOM geometry after success is checked without a short compositor-opacity race.
   const {box,player}=await bubble.evaluate(node=>{
    const get=element=>{
     if(!element)return null;
     const {x,y,width,height}=element.getBoundingClientRect();return {x,y,width,height};
    };
    return {box:get(node),player:get(node.closest('[data-island-scene]')?.querySelector('[data-actor=player]'))};
   });
   assert(box&&box.y>25&&box.y<height*.56&&box.x>width*.2&&box.x<width*.7);
   if(mode==='webgl'){
    assert(player&&box.y+box.height<=player.y+11,'bubble sits above the hero label: '+JSON.stringify({box,player}));
   }
   if(!checkGesture)await page.screenshot({path:join(output,'island-gather-'+mode+'.png')});
   if(shouldMove)await page.waitForFunction(()=>window.islandFieldMotions.some(Number));
   if(checkGesture){
    assert.equal((await motions()).length,shouldMove?1:0);
    if(process.env.ISLAND_GESTURE_CAPTURE==='1'){
     await page.screenshot({path:join(output,'island-gather-'+mode+'-'+kind+'-'+reducedMotion+'.png'),timeout:5000}).catch(e=>console.warn('Optional screenshot: '+e.message));
    }
   }
   await bubble.waitFor({state:'detached'});
   assert.deepEqual(await page.evaluate(()=>window.islandCues),[kind]);
   assert.equal(await bubble.count(),0);
   assert.equal((await save()).inventory[item],1);
   assert.equal((await save()).energy,base.energy-1);
   if(checkGesture){assert.equal(await scene.locator(motionPoint).count(),0);assert.equal((await motions()).length,shouldMove?1:0);}
   record('gather-saved',{item,qty:(await save()).inventory[item],energy:(await save()).energy});
   await processes('before-transition');
   let reopened;
   stage='resume-'+scenario;
   if(scenario==='close-first'){
    record('old-close:start',null);await page.close({runBeforeUnload:false});record('old-close:end',page.isClosed());
   }
   if(scenario==='reload'){
    reopened=page;
    const found=await run('xdotool',['search','--onlyvisible','--name','Island Gather Reopen QA'],{timeout:8000});
    const id=found.stdout.trim().split('\n').at(-1);assert(id);
    await run('xdotool',['windowfocus','--sync',id],{timeout:8000});
    await Promise.all([
     reopened.waitForEvent('framenavigated',{predicate:f=>f===reopened.mainFrame()&&f.url().includes('/island-test'),timeout:35000}),
     run('xdotool',['key','--clearmodifiers','ctrl+r'],{timeout:8000})
    ]);
   }else{
    reopened=await context.newPage();watch(reopened,'new');
    await reopened.clock.setFixedTime(now);
    await reopened.goto(url,{waitUntil:'domcontentloaded'});
   }
   reopened.setDefaultTimeout(35000);
   await click(reopened.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const newEntry=reopened.locator('[data-island-problem-entry]');
   await click(newEntry.getByRole('button',{name:'計算',exact:true}));
   await click(newEntry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
   await click(newEntry.getByRole('button',{name:'この条件で開始',exact:true}));
   record('continue-visible',await reopened.getByRole('button',{name:/つづきから/}).isVisible());
   await click(reopened.getByRole('button',{name:/つづきから/}));record('continue-input-ack',true);
   await reopened.locator('[data-island-scene][data-island-renderer=webgl] [data-island-hero-ready=magic-minato]').waitFor();
   record('normal-model-resumed',true);
   const reloaded=await reopened.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
   assert.equal(reloaded.inventory[item],1);
   assert.equal(reloaded.energy,base.energy-1);
   assert.equal(await reopened.locator(motionPoint).count(),0);
   assert.equal(await reopened.locator('[data-island-reward]').count(),0);
   await reopened.close();
   console.log('PASS',mode,kind,'legitimate gather, one original sound, overhead name/count, save and repeat');
  }catch(e){await processes('failure');record('failure',e.message);throw e;}
  finally{await browser.close();}
 }
 assert.deepEqual(errors,[]);
}finally{await server.close();}
