import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {createServer as reservePort} from 'node:net';
import {createRequire} from 'node:module';
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {build as buildBrowser,createServer} from 'vite';
import react from '@vitejs/plugin-react';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-visit-local-ui-'));
await mkdir(output,{recursive:true});
const probe=reservePort();
const port=await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',()=>resolve(probe.address().port));});
await new Promise((resolve,reject)=>probe.close(err=>err?reject(err):resolve()));
const origin='http://127.0.0.1:'+port,at=Date.now();
// Local QA-only, in memory. Never rewrite the tracked wire module or expand server bounds.
const cap=Number(process.env.ISLAND_QA_SEATS||4);
assert([4,12].includes(cap));
const wire=/[/\\]islandVisitWire\.ts$/;
const seatTransform=(code)=>{
 const from='export const VISIT_MAX_PLAYERS=4 as const;';
 assert.equal(code.split(from).length,2,'check normal product is exactly four seats');
 return cap===4?code:code.replace(from,'export const VISIT_MAX_PLAYERS=12 as const;');
};
const swizzleWire={name:'local-capacity-qa',setup(b){
 b.onLoad({filter:wire},async({path})=>({contents:seatTransform(await readFile(path,'utf8')),loader:'ts'}));
}};
const {outputFiles:[file]}=await build({entryPoints:['server/islandVisitLoopback.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['ws'],plugins:[swizzleWire]});
const nodeModule={exports:{}};
new Function('require','module','exports',file.text)(createRequire(import.meta.url),nodeModule,nodeModule.exports);
const visit=await nodeModule.exports.startIslandVisitLoopback({enabled:true,origin});
let vite,browser;
const contexts=[];
try{
 const bundleDir=join(output,'compiled',String(cap)), begin=performance.now();
 const define={'import.meta.env.DEV':'true','import.meta.env.PROD':'false',
  'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK':JSON.stringify('1'),
  'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK_PORT':JSON.stringify(String(visit.port)),
  'import.meta.env.VITE_ISLAND_VISIT_COOP':JSON.stringify('0')};
 const input='\0prebuilt-island-capacity';
 const core=(path)=>JSON.stringify(resolve(path));
 await buildBrowser({configFile:false,publicDir:false,logLevel:'error',define,plugins:[react(),
  {name:'isolated-island-capacity',enforce:'pre',resolveId(id){if(id==='prebuilt-island-capacity')return input;},
   load(id){if(id===input)return `
    import ${core('scripts/fixtures/gakuro-island.tsx')};
    import {createIsland,canWalk,writeIslandSave} from ${core('src/mini-games/gakuro-island/engine.ts')};
    import {islandFieldStationWorld,islandFieldStations} from ${core('src/mini-games/gakuro-island/islandFieldStations.ts')};
    window.seedCapacityFixture=({at,who})=>{
      const s=createIsland({seed:'ribbon-river',mode:'real',name:'Local island',playerName:who,avatar:'high-school-warrior'},at);
      const world=islandFieldStationWorld(s),board=islandFieldStations(world).find(x=>x.id==='board');
      const atBoard=world.tiles.find(p=>canWalk(world,p)&&Math.abs(p.x-board.x)+Math.abs(p.z-board.z)===1);
      if(!atBoard)throw new Error('synthetic board route unavailable');
      s.position={x:atBoard.x,z:atBoard.z};
      localStorage.setItem('gakuro-island-save-v1',writeIslandSave(s));
      localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    };
   `;},
   transform(code,id){if(wire.test(id))return seatTransform(code);}}],
   build:{outDir:bundleDir,emptyOutDir:true,copyPublicDir:false,minify:false,cssCodeSplit:false,modulePreload:false,
    rollupOptions:{input:'prebuilt-island-capacity',output:{entryFileNames:'capacity-assets/entry.mjs',chunkFileNames:'capacity-assets/[name]-[hash].mjs',assetFileNames:'capacity-assets/[name][extname]'}}}});
 console.log('BUNDLED local fixture ms=',Math.round(performance.now()-begin));
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:[]},
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null},plugins:[{name:'prebuilt-capacity-fixture',configureServer(v){
   v.middlewares.use((req,res,next)=>{
    const path=new URL(req.url,origin).pathname;
    if(path==='/island-visit-test'){
     res.setHeader('Content-Type','text/html');
     res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><link rel="stylesheet" href="/capacity-assets/style.css"><div id="root"></div><script type="module" src="/capacity-assets/entry.mjs"></script>');
     return;
    }
    const parts=path.split('/');
    if(parts.length!==3||parts[1]!=='capacity-assets'||!(/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/).test(parts[2]))return next();
    readFile(join(bundleDir,path.slice(1))).then(data=>{res.setHeader('Content-Type',path.endsWith('.css')?'text/css':path.endsWith('.mjs')?'text/javascript':'application/octet-stream');res.end(data);},()=>{res.statusCode=404;res.end();});
   });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=6'],ignoreDefaultArgs:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});

 async function session(config){
  const started=performance.now(),en=config.lang==='en';
  const c=await browser.newContext({reducedMotion:'reduce',viewport:config.viewport??(config.touch?{width:390,height:844}:{width:1120,height:740}),hasTouch:config.touch,locale:en?'en-US':'ja-JP'});
  contexts.push(c);
  await c.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await c.addInitScript(()=>{
   // Shared CI hardware emulates many separate devices. Idle clients keep
   // running real WebSockets, React, input and autosave, but cap RAF used by
   // the decorative open Island scene to 10Hz after entry. WS clocks untouched.
   const nativeRaf=window.requestAnimationFrame.bind(window),nativeCancel=window.cancelAnimationFrame.bind(window),scheduled=new Map();
   let passive=false, ticket=0;
   window.setCapacityIdleRendering=()=>{passive=true;};
   window.requestAnimationFrame=cb=>{
    if(!passive)return nativeRaf(cb);
    const id=--ticket;
    const timeout=setTimeout(()=>{scheduled.delete(id);cb(performance.now());},100);
    scheduled.set(id,timeout);
    return id;
   };
   window.cancelAnimationFrame=id=>{
    if(id<0){clearTimeout(scheduled.get(id));scheduled.delete(id);}
    else nativeCancel(id);
   };
   const Native=window.WebSocket,created=[];
   let nextFailure='';
   window.failNextLocalVisitConnection=kind=>{nextFailure=kind;};
   window.WebSocket=new Proxy(Native,{construct(target,args,newTarget){
    if(!String(args[0]).endsWith('/island-visit-loopback'))return Reflect.construct(target,args,newTarget);
    const attempt=nextFailure;nextFailure='';
    if(attempt==='throw')throw new Error('Simulated local connection unavailable');
    if(attempt==='stall')return new class extends EventTarget{
     readyState=0;
     close(){this.readyState=3;this.dispatchEvent(new Event('close'));}
    }();
    const s=Reflect.construct(target,args,newTarget);created.push(s);return s;
   }});
   window.endLocalVisitTransport=()=>created.at(-1)?.close();
   window.localVisitTransportCount=()=>created.length;
  });
  const page=await c.newPage(),errors=[];await page.bringToFront();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
  // Freeze only the game client's Date to avoid passive save-clock changes.
  // Real WS transport and real server reconnect/expiry clocks remain unmodified.
  await page.clock.setFixedTime(at);
  await page.goto(origin+'/island-visit-test?lang='+config.lang,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof window.seedCapacityFixture==='function');
  await page.evaluate(data=>window.seedCapacityFixture(data),{at,who:config.who});
  // The app switches React state, not document URLs. Wait for the next
  // expected DOM marker rather than Playwright's generic navigation wait.
  const click=locator=>config.touch?locator.tap({noWaitAfter:true}):locator.click({noWaitAfter:true});
  const button=(name,root=page)=>root.getByRole('button',{name});
  await click(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const picker=page.locator('[data-island-problem-entry]');
  await click(picker.getByRole('button',{name:en?'Math':'計算',exact:true}));
  await click(button(en?/Math G1: Addition and Subtraction/:/1(?:けた|ケタ)のたし算/,picker).first());
  await click(button(en?/Start with These Settings/:/この条件で開始/,picker));
  await click(button(en?/Continue/:/つづきから/));
  const boardButton=page.locator('[data-island-learning-board-open]');
  await page.bringToFront();
  if(config.touch){
   await boardButton.waitFor({state:'visible',timeout:120000});
   await boardButton.scrollIntoViewIfNeeded({timeout:60000});
   const point=await boardButton.evaluate(e=>{const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;return !e.disabled&&e.contains(document.elementFromPoint(x,y))?{x,y}:null;});
   assert(point,'starter board button center actually visible and hittable');
   await page.touchscreen.tap(point.x,point.y);
  }else await click(boardButton);
  await click(page.locator('[data-island-visit-entry]'));
  const panel=page.locator('[data-island-visit-panel]'),phase=name=>panel.locator('[data-island-visit-phase="'+name+'"]').waitFor();
  const save=()=>page.evaluate(()=>localStorage.getItem('gakuro-island-save-v1'));
  // Let the real autosave finish the seeded save's normal boot-time migration before comparing.
  await page.waitForFunction(()=>{const save=JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state;return Object.hasOwn(save,'tailorSite')&&save.residentProgression?.lastPlayedDay===1;});
  page.setDefaultTimeout(45000);
  await page.evaluate(()=>window.setCapacityIdleRendering());
  console.log('SESSION READY browser inputs',config.touch?'touch':'mouse',Math.round(performance.now()-started),'ms');
  return {before:await save(),save,errors,page,panel,phase,click,button};
 }


 const map=q=>q.panel.locator('[data-island-visit-map] svg');
 const status=(host,pending,approved)=>host.panel.getByRole('status').filter({hasText:'承認待ち：'+pending+'人。承認済み：'+approved+'人。'}).waitFor();
 const land=async(q,edge)=>{
  await map(q).waitFor();
  assert.equal(await map(q).getAttribute('viewBox'),`0 0 ${edge} ${edge}`);
 };
 const setupHost=async(h,scope)=>{
  const select=h.panel.getByLabel('見学できる範囲'), consent=h.panel.getByRole('checkbox'), open=h.button('招待を開く',h.panel);
  await select.selectOption('whole'); await consent.check();
  await select.selectOption(scope);
  assert(!(await consent.isChecked()) && await open.isDisabled(),'changing map scope needs fresh consent');
  await consent.check(); await h.click(open);await h.phase('hosting');
  const code=await h.panel.locator('.island-visit-code').innerText();
  assert.match(code,/^[A-F0-9]{16}$/);
  return Object.assign(h,{code});
 };
 const client=i=>session({lang:'en',who:'Synthetic visitor '+i,touch:[1,2,21,40].includes(i),viewport:i%2?{width:390,height:844}:{width:568,height:320}});
 const request=async(q,h)=>{
  await q.panel.getByLabel('Invitation code').fill(h.code);
  await q.click(q.button('Request a visit',q.panel));
 };
 const approve=async(h,q,seat,edge)=>{
  assert.equal(await map(q).count(),0,'pending visitor must not see terrain');
  await h.click(h.button('見学者 '+seat+'を承認',h.panel));
  await q.phase('viewing');await land(q,edge);
  const visible=await q.panel.innerText();
  assert(!visible.includes(h.code)&&!visible.includes('Synthetic'));
 };
 const hide=async q=>{assert.equal(await map(q).count(),0);assert.equal(await q.panel.locator('[data-island-visit-guest-walk]').count(),0);};
 // No invite exists during browser startup. A slow runner must not eat the real 15-minute room lifetime.
 const extra=await client(40);
 const hostA=await session({lang:'ja',who:'Synthetic room A',touch:false});
 const hostB=await session({lang:'ja',who:'Synthetic room B',touch:false});
 const ga=[],gb=[];
 for(let i=1;i<cap;i++){
  ga.push(await client(i)); if(i<=3)gb.push(await client(20+i));
  console.log('READY browser contexts:',3+ga.length+gb.length);
 }
 const clients=[extra,...ga,...gb];
 const a=await setupHost(hostA,'near'),b=await setupHost(hostB,'around');
 assert.notEqual(a.code,b.code);
 // Enter sequentially to make seat selection deterministic, keep all members connected.
 for(let i=1;i<cap;i++){
  const q=ga[i-1];
  await request(q,a);await q.phase('waiting');await status(a,1,i-1);
  await approve(a,q,i,7);
  if(i<=3){
   const r=gb[i-1];
   await request(r,b);await r.phase('waiting');await status(b,1,i-1);
   await status(a,0,i);await approve(b,r,i,13);
  }
 }
 await status(a,0,cap-1);await status(b,0,3);
 for(const q of ga)await land(q,7);
 for(const q of gb)await land(q,13);
 console.log('ACTIVE_ROOMS,'+cap+',approved site A,'+(ga.length+1)+',approved site B,'+(gb.length+1));
 if(cap===12){
  await ga[0].page.screenshot({path:join(output,'island-capacity-active-room-a.png'),animations:'disabled'});
  await gb[0].page.screenshot({path:join(output,'island-capacity-active-room-b.png'),animations:'disabled'});
 }
 await request(extra,a);await extra.phase('denied');await hide(extra);
 await status(a,0,cap-1);await status(b,0,3);
 console.log('CAPACITY,'+cap+',primary approved,'+(cap-1)+',second room participants,4,overflow refused,1');
 
 // Room A fails in place and recovers; room B stays viewable throughout.
 const hostDisruption=performance.now();
 await a.page.evaluate(()=>window.endLocalVisitTransport());await a.phase('paused');
 for(const q of ga){await q.phase('paused');await hide(q);}
 for(const q of gb)await land(q,13);
 await a.click(a.button('この画面で再接続',a.panel));await a.phase('hosting');
 for(const q of ga){await q.phase('viewing');await land(q,7);}
 const hostResumeMs=Math.round(performance.now()-hostDisruption);
 const reconnecting=ga.slice(0,Math.min(6,ga.length));
 const guestDisruption=performance.now();
 await Promise.all(reconnecting.map(q=>q.page.evaluate(()=>window.endLocalVisitTransport())));
 for(const q of reconnecting){await q.phase('paused');await hide(q);}
 await Promise.all(reconnecting.map(q=>q.click(q.button('Reconnect in this tab',q.panel))));
 for(const q of reconnecting){await q.phase('viewing');await land(q,7);}
 const sixResumeMs=Math.round(performance.now()-guestDisruption);
 await status(a,0,cap-1);for(const q of gb)await land(q,13);
 
 const leaving=ga.at(-1);
 await leaving.click(leaving.button('Leave visit',leaving.panel));await leaving.phase('idle');await hide(leaving);
 await status(a,0,cap-2);
 await extra.click(extra.button('Start over',extra.panel));await extra.phase('idle');
 await request(extra,a);await extra.phase('waiting');await status(a,1,cap-2);
 await approve(a,extra,cap,7);
 await status(a,0,cap-1);await status(b,0,3);
 
 if(cap===12){
  const walk=extra.panel.locator('[data-island-visit-guest-walk]');
  await extra.click(extra.panel.locator('[data-island-visit-start-walk]'));await walk.waitFor();
  await extra.page.screenshot({path:join(output,'island-capacity-room-a-visitor.png'),animations:'disabled'});
  await gb[0].page.screenshot({path:join(output,'island-capacity-room-b-visitor.png'),animations:'disabled'});
 }
 await a.click(a.button('招待を終了',a.panel));await a.phase('idle');
 for(const q of [...ga.slice(0,-1),extra]){await q.phase('ended');await hide(q);}
 await status(b,0,3);for(const q of gb)await land(q,13);
 await b.click(b.button('招待を終了',b.panel));await b.phase('idle');
 for(const q of gb){await q.phase('ended');await hide(q);}
 const saveFieldDifferences=[];
 for(const [i,q] of [a,b,...clients].entries()){
  const x=JSON.parse(q.before),y=JSON.parse(await q.save());
  const diff=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!isDeepStrictEqual(a[k],b[k]));
  const fields=diff(x.state,y.state);
  const envelope=diff({...x,state:null},{...y,state:null});
  if(fields.length||envelope.length)saveFieldDifferences.push({context:i,fields,envelope});
  assert.deepEqual(q.errors,[]);
 }
 console.log('PASS exits, actual transport reconnects, and scoped consent at '+cap+' seats');
 const result={capacity:cap,primary:cap,second:4,maxConcurrentApprovedPlayers:cap+4,
    realChromiumContexts:clients.length+2,overflowDenied:1,guestReconnects:reconnecting.length,hostReconnects:1,
    hostResumeMs,sixResumeMs,assembledFixture:true,idleRenderingHz:10,sameRoomConsentAndClose:true,roomIsolation:true,unchangedSaveStructures:saveFieldDifferences.length===0,saveFieldDifferences,network:'local HTTP + WS'};
 await writeFile(join(output,'island-capacity-'+cap+'.json'),JSON.stringify(result,null,2));
 console.log('RESULT '+JSON.stringify(result));
 assert.deepEqual(saveFieldDifferences,[],'ordinary save changes: only anonymous field names, never values');
}finally{
 for(const c of contexts)await c.close();
 await browser?.close();await vite?.close();await visit.close();
}
