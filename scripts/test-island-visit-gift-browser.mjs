import assert from 'node:assert/strict';
import {createServer as reservePort} from 'node:net';
import {createRequire} from 'node:module';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import WebSocket from 'ws';
import {createServer} from 'vite';
import {createIslandGiftLab} from './fixtures/island-gift-lab-ledger.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-visit-local-ui-'));
await mkdir(output,{recursive:true});
const probe=reservePort();
const port=await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',()=>resolve(probe.address().port));});
await new Promise((resolve,reject)=>probe.close(err=>err?reject(err):resolve()));
const origin='http://127.0.0.1:'+port,at=new Date(2026,11,10,11).valueOf();
const enableExercise=process.env.QA_ISLAND_VISIT_COOP==='1';
const compactExercise=enableExercise&&process.env.QA_ISLAND_VISIT_COMPACT==='1';
const treasureTest=enableExercise&&process.env.QA_ISLAND_VISIT_TREASURE==='1';
const pondTest=enableExercise&&process.env.QA_ISLAND_VISIT_POND==='1';
const buildingTest=enableExercise&&process.env.QA_ISLAND_VISIT_BUILD==='1';
const {outputFiles:[file]}=await build({entryPoints:['server/islandVisitLoopback.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
const nodeModule={exports:{}};
new Function('require','module','exports',file.text)(createRequire(import.meta.url),nodeModule,nodeModule.exports);
// Existing visit controls keep a fixed server fixture clock. The pond plays against
// the real loopback timer so a cue can only appear from the actual server tick.
let pondClockStart=null;
const serverClock=()=>pondClockStart===null?at:at+Math.max(0,Math.floor(performance.now()-pondClockStart));
const giftDir=await mkdtemp(join(tmpdir(),'island-gift-lab-'));
let miss=true,requests=[];
const visit=await nodeModule.exports.startIslandVisitLoopback({enabled:true,origin,now:serverClock,cooperativeEnabled:true,giftLab:{create:async()=>{
 const ledger=await createIslandGiftLab({enabled:true,directory:giftDir,offerTtlMs:120000});
 return {...ledger,async apply(role,action){
  const output=await ledger.apply(role,action);
  if(action.type==='accept'){requests.push(action.request);if(miss&&output.status==='accepted'){miss=false;throw Error('Committed result not delivered');}}
  return output;
 }};
}}});
let vite,browser;
const contexts=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  define:{'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK':JSON.stringify('1'),'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK_PORT':JSON.stringify(String(visit.port)),
   'import.meta.env.VITE_ISLAND_VISIT_COOP':JSON.stringify('1'),'import.meta.env.VITE_ISLAND_VISIT_GIFT':JSON.stringify('1')},
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null},plugins:[{name:'local-island-visit-ui',configureServer(v){
   v.middlewares.use('/island-visit-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await v.transformIndexHtml('/island-visit-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});

 async function session(config){
  const c=await browser.newContext({viewport:config.viewport??(config.touch?{width:390,height:844}:{width:1120,height:740}),hasTouch:config.touch,locale:config.touch?'en-US':'ja-JP'});
  contexts.push(c);
  await c.addInitScript(()=>{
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
  const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
  await page.clock.setFixedTime(at);
  await page.goto(origin+'/island-visit-test?lang='+config.lang,{waitUntil:'domcontentloaded'});
  const before=await page.evaluate(async({at,who})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const f=await import('/src/mini-games/gakuro-island/islandFieldStations.ts');
   const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'Local island',playerName:who,avatar:'high-school-warrior'},at);
   const world=f.islandFieldStationWorld(s),board=f.islandFieldStations(world).find(x=>x.id==='board');
   const atBoard=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-board.x)+Math.abs(p.z-board.z)===1);
   if(!atBoard)throw new Error('synthetic board route unavailable');
   s.position={x:atBoard.x,z:atBoard.z};
   localStorage.setItem('gakuro-island-save-v1',e.writeIslandSave(s));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
   return {inventory:s.inventory,coins:s.coins,position:s.position};
  },{at,who:config.who});
  const click=locator=>config.touch?locator.tap():locator.click();
  const button=(name,root=page)=>root.getByRole('button',{name});
  await click(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const picker=page.locator('[data-island-problem-entry]');
  await click(picker.getByRole('button',{name:config.touch?'Math':'計算',exact:true}));
  await click(button(config.touch?/Math G1: Addition and Subtraction/:/1(?:けた|ケタ)のたし算/,picker).first());
  await click(button(config.touch?/Start with These Settings/:/この条件で開始/,picker));
  await click(button(config.touch?/Continue/:/つづきから/));
  await click(page.locator('[data-island-learning-board-open]'));
  await click(page.locator('[data-island-visit-entry]'));
  const panel=page.locator('[data-island-visit-panel]'),phase=name=>panel.locator('[data-island-visit-phase="'+name+'"]').waitFor();
  return {before,errors,page,panel,phase,click,button};
 }


 const host=await session({lang:'ja',who:'Synthetic Host',touch:false});
 const guest=await session({lang:'en',who:'Synthetic Guest',touch:true,viewport:{width:390,height:844}});
 const gift=s=>s.panel.locator('[data-island-visit-gift]');
 const have=(s,item)=>gift(s).locator('[data-island-gift-held="'+item+'"]');
 const opt=(s,item)=>gift(s).locator('[data-island-gift-item="'+item+'"][data-island-gift-state="offered"]');
 const mark=(s,item,status)=>gift(s).locator('[data-island-gift-item="'+item+'"][data-island-gift-state="'+status+'"]');
 const exact=(s,name,root=gift(s))=>root.getByRole('button',{name,exact:true});
 const save=async s=>s.page.evaluate(()=>{
  const v=JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state;
  return {inventory:v.inventory,coins:v.coins,position:v.position};
 });
 const assets=await Promise.all([save(host),save(guest)]);
 await host.panel.getByLabel('見学できる範囲').selectOption('near');
 await host.panel.getByRole('checkbox').check();
 await host.click(host.button('招待を開く',host.panel));await host.phase('hosting');
 const code=await host.panel.locator('.island-visit-code').innerText();
 const requestVisit=async()=>{
  await guest.panel.getByLabel('Invitation code').fill(code);
  await guest.click(guest.button('Request a visit',guest.panel));await guest.phase('waiting');
  assert.equal(await gift(guest).count(),0);
  assert.equal(await guest.panel.locator('[data-island-visit-map]').count(),0);
 };
 const approve=()=>host.click(host.button(/見学者 [0-9]+を承認/,host.panel));
 // An older client joins and is approved before the new browser. No gift
 // frames can be sent to it, nor can it be assigned the lab ledger.
 const legacy=new WebSocket(visit.url,{origin}),legacyPackets=[];
 legacy.on('message',raw=>legacyPackets.push(JSON.parse(String(raw)).type));
 const waitForLegacy=async type=>{
  for(let i=0;i<150;i++){if(legacyPackets.includes(type))return;await new Promise(ok=>setTimeout(ok,20));}
  throw Error('Missing legacy visit frame: '+type);
 };
 await new Promise((ok,no)=>{legacy.once('open',ok);legacy.once('error',no);});
 legacy.send(JSON.stringify({type:'request',code}));await waitForLegacy('waiting');
 await approve();await waitForLegacy('view');assert.equal(await gift(host).count(),0);
 await requestVisit();assert.equal(await gift(host).count(),0);
 await approve();await guest.phase('viewing');
 for(const s of [host,guest]){await gift(s).waitFor();await s.click(gift(s).locator('summary'));}
 const shell='paper-shell',leaf='foam-leaf';
 await have(host,shell).waitFor();assert.equal(await have(guest,shell).count(),0);
 const confirm=async(s,label)=>s.click(exact(s,label,gift(s).locator('[data-island-gift-confirm]')));
 const offer=async item=>{
  await host.click(gift(host).locator('[data-island-gift-send="'+item+'"]'));
  await confirm(host,'確定');await opt(guest,item).waitFor();
 };
 await offer(shell);assert.equal(await have(host,shell).count(),1);assert.equal(await have(guest,shell).count(),0);
 await guest.page.screenshot({path:join(output,'island-visit-gift-receive.png'),animations:'disabled'});
 await guest.click(exact(guest,'Accept',opt(guest,shell)));
 await confirm(guest,'Go back');assert.equal(await have(guest,shell).count(),0);
 await guest.click(exact(guest,'Accept',opt(guest,shell)));
 await confirm(guest,'Confirm');
 await gift(guest).locator('[data-island-gift-outcome="unavailable"]').waitFor();
 await have(guest,shell).waitFor();await have(host,shell).waitFor({state:'detached'});
 const durable=await readFile(join(giftDir,'ledger.json'),'utf8');
 assert.equal(JSON.parse(durable).owners[shell],'b');
 await guest.page.evaluate(()=>window.endLocalVisitTransport());
 await guest.phase('paused');assert.equal(await gift(guest).count(),0);
 await guest.click(guest.button('Reconnect in this tab',guest.panel));await guest.phase('viewing');
 await gift(guest).waitFor();await guest.click(gift(guest).locator('summary'));
 await have(guest,shell).waitFor();
 await guest.click(exact(guest,'Check the same action again'));
 await mark(guest,shell,'accepted').waitFor();await gift(guest).locator('[data-island-gift-outcome="accepted"]').waitFor();
 assert.equal(await have(guest,shell).count(),1);assert.equal(await readFile(join(giftDir,'ledger.json'),'utf8'),durable);
 assert.equal(requests.length,2);assert.equal(requests[0],requests[1]);
 await guest.page.screenshot({path:join(output,'island-visit-gift-received.png'),animations:'disabled'});

 if(!(await gift(host).locator('summary').evaluate(el=>el.parentElement.open)))await host.click(gift(host).locator('summary'));
 await offer(leaf);const decline=exact(guest,'Decline',opt(guest,leaf));
 await guest.page.setViewportSize({width:320,height:568});
 const touch=await decline.boundingBox();assert(touch&&touch.height>=44);
 assert(await guest.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await guest.click(decline);await confirm(guest,'Confirm');await mark(host,leaf,'declined').waitFor();
 assert.equal(await have(host,leaf).count(),1);assert.equal(await have(guest,leaf).count(),0);
 await offer(leaf);
 await host.click(exact(host,'提示を取り消す',opt(host,leaf)));await confirm(host,'確定');
 await mark(guest,leaf,'canceled').waitFor();
 assert.equal(await have(host,leaf).count(),1);

 await host.click(host.button('見学者 2の許可を取り消す',host.panel));
 await guest.phase('ended');assert.equal(await gift(guest).count(),0);await gift(host).waitFor({state:'detached'});
 await guest.click(guest.button('Start over',guest.panel));await guest.phase('idle');
 await requestVisit();await approve();await guest.phase('viewing');
 assert.equal(await gift(guest).count(),0);assert.equal(await gift(host).count(),0);
 await guest.click(guest.button('Back to bulletin board',guest.panel));
 await guest.panel.waitFor({state:'detached'});
 assert.deepEqual(await Promise.all([save(host),save(guest)]),assets);
 for(const s of [host,guest])assert.deepEqual(s.errors,[]);
 assert(!legacyPackets.some(type=>type.startsWith('gift-')),'Older guest stays on unchanged visit transport');legacy.close();
 console.log('PASS actual game bulletin/visit gift: approved pair, confirmation/back, durable commit + failed reply, reconnection and exact retry, decline, withdrawal, revocation, no gifting to reapproved new seat, normal saves unchanged');
}finally{
 await Promise.all(contexts.map(c=>c.close()));await browser?.close();await vite?.close();await visit.close();await rm(giftDir,{recursive:true,force:true});
}
