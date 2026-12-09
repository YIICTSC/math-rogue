import assert from 'node:assert/strict';
import {createServer as netServer} from 'node:net';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const work=await mkdtemp(join(tmpdir(),'island-visit-dev-'));
const output=process.env.QA_OUTPUT||work;
await mkdir(output,{recursive:true});
const compiled=await mkdtemp(join(process.cwd(),'.island-visit-browser-'));
const gardenProof=process.env.ISLAND_SHARED_GARDEN_PROOF==='1';
await build({entryPoints:['server/islandVisitDevelopment.ts','server/islandGardenDevStore.ts'],outdir:compiled,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
const {createIslandVisitDevService}=await import(pathToFileURL(join(compiled,'islandVisitDevelopment.mjs')).href);
const {createIslandGardenDevStore}=await import(pathToFileURL(join(compiled,'islandGardenDevStore.mjs')).href);
const lease=netServer();await new Promise((r,j)=>{lease.once('error',j);lease.listen(0,'127.0.0.1',r);});
const port=lease.address().port;await new Promise(r=>lease.close(r));
const origin='http://127.0.0.1:'+port, service=createIslandVisitDevService(origin,{gardenStore:gardenProof?createIslandGardenDevStore(join(work,'garden')):undefined});
const ep='ws://127.0.0.1:'+await service.listen()+'/island-visit-dev';
const route='/island-visit-test', key='gakuro-island-save-v1';
let vite,b;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(work,'vite'),logLevel:'error',
  define:{'import.meta.env.VITE_ISLAND_VISIT_DEV':JSON.stringify('1'),'import.meta.env.VITE_ISLAND_VISIT_DEV_ENDPOINT':JSON.stringify(ep)},
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three','three/addons/loaders/GLTFLoader.js']},
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null},plugins:[{name:'island-visit-fixture',configureServer(s){
   s.middlewares.use(route,async(_req,res)=>{res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[];
 async function open(lang,viewport){
  const en=lang==='en',touch=en, c=await b.newContext({viewport,hasTouch:touch,locale:en?"en-US":"ja-JP",timezoneId:"Asia/Tokyo"});
  await c.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  p.on('response',r=>{if(r.status()>=500)console.error(r.status(),r.url());});
  await p.addInitScript(endpoint=>{
   const Base=window.WebSocket;window.visitSockets=[];
   window.WebSocket=class extends Base{constructor(url,...args){super(url,...args);if(url===endpoint)window.visitSockets.push(this);}};
  },ep);
  const hit=l=>touch?l.tap():l.click();
  await p.goto(origin+route+'?lang='+lang,{waitUntil:'domcontentloaded'});
  const card=p.locator('[data-mini-game-id=GAKURO_ISLAND]');await card.waitFor();
  await p.evaluate(async({key,en})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),s=await import('/src/mini-games/gakuro-island/islandFieldStations.ts');
   const base=e.createIsland({mode:'real',seed:'ribbon-river',name:en?'Guest test island':'ひなた島',playerName:en?'Guest fixture':'ホストのみ'},Date.now());
   const tile=s.islandFieldStations(e.getIslandForState(base)).find(x=>x.id==='board');
   localStorage.setItem(key,e.writeIslandSave({...base,position:{x:tile.x,z:tile.z},coins:en?33:91}));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
  },{key,en});
  await hit(card);
  const chooser=p.locator('[data-island-problem-entry]');
  try{await hit(chooser.getByRole('button',{name:en?'Math':'計算',exact:true}));}catch(e){console.error((await p.locator('body').innerText({timeout:3000}).catch(()=>'' )).slice(0,2200));throw e;}
  await hit(chooser.getByRole('button',{name:en?/Math G1: Addition and Subtraction/:/1(?:けた|ケタ)のたし算/}).first());
  await hit(chooser.getByRole('button',{name:en?/Start with These Settings/:/この条件で開始/}));
  await hit(p.getByRole('button',{name:en?/Continue/:/つづきから/}));
  await hit(p.locator('[data-island-learning-board-open]'));
  const panel=p.locator('[data-island-visit-dev]');
  await hit(panel.locator('summary'));
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  return {p,panel,hit,read,at:s=>panel.locator('[data-visit-state='+s+']').waitFor()};
 }
 const host=await open('ja',{width:1280,height:800}),guest=await open('en',{width:390,height:844});
 const hostSave=await host.read(),guestSave=await guest.read();
 const h=s=>host.panel.locator(s),g=s=>guest.panel.locator(s);
 assert(await h('[data-visit-open]').isDisabled());
 await host.hit(h('[data-visit-consent]'));
 if(gardenProof)await host.hit(h('[data-visit-garden-opt]'));
 await host.hit(h('[data-visit-open]'));await host.at('host');
 const code=await h('[data-visit-code]').textContent();assert.match(code,/^[A-F0-9]{16}$/);
 await g('[data-visit-code-input]').fill(code);await guest.hit(g('[data-visit-request]'));await guest.at('waiting');
 assert.equal(await g('[data-visit-map]').count(),0);
 assert.equal(await g('[data-visit-garden]').count(),0);
 await host.hit(h('[data-visit-approve]'));await guest.at('view');
 await g('[data-visit-map]').waitFor();assert(await g('[data-visit-map] rect').count()>0);
 assert.doesNotMatch(await guest.panel.innerText(),/ひなた島|ホストのみ/);
 await g('[data-visit-map]').scrollIntoViewIfNeeded();await guest.p.screenshot({path:join(output,'island-visit-guest.png')});
 if(gardenProof){
  const plot='[data-visit-plot="0"] [data-visit-garden-act]';
  await guest.panel.locator('[data-visit-garden="0"]').waitFor();
  await host.hit(h(plot));await g('[data-visit-garden="1"] [data-plot-state=planted]').waitFor();
  await guest.hit(g(plot));await h('[data-visit-garden="2"] [data-plot-state=watered]').waitFor();
  await host.hit(h(plot));await g('[data-visit-garden="3"] [data-visit-garden-harvest="1"]').waitFor();
  await g('[data-visit-garden]').scrollIntoViewIfNeeded();
  await guest.p.screenshot({path:join(output,'island-visit-shared-garden.png')});
 }
 await guest.p.evaluate(()=>window.visitSockets.at(-1).close());await guest.at('offline');
 await guest.hit(g('[data-visit-resume]'));await guest.at('view');
 if(gardenProof)await g('[data-visit-garden="3"]').waitFor();
 await host.p.evaluate(()=>window.visitSockets.at(-1).close());await host.at('offline');await guest.at('paused');
 assert.equal(await g('[data-visit-map]').count(),0);assert.equal(await g('[data-visit-garden]').count(),0);
 await host.hit(h('[data-visit-resume]'));await host.at('host');await guest.at('view');
 await host.hit(h('[data-visit-remove]'));await guest.at('closed');assert.equal(await g('[data-visit-map]').count(),0);
 await host.hit(h('[data-visit-close]'));await host.at('closed');
 await g('[data-visit-code-input]').fill(code);await guest.hit(g('[data-visit-request]'));await guest.at('denied');
 if(gardenProof){
  assert.equal(await g('[data-visit-garden]').count(),0);
  await host.hit(h('[data-visit-consent]'));await host.hit(h('[data-visit-garden-restore]'));await host.at('host');
  await h('[data-visit-garden="3"] [data-visit-garden-harvest="1"]').waitFor();
  const nextCode=await h('[data-visit-code]').textContent();assert.notEqual(nextCode,code);
  await g('[data-visit-code-input]').fill(nextCode);await guest.hit(g('[data-visit-request]'));await guest.at('waiting');
  assert.equal(await g('[data-visit-garden]').count(),0);
  await host.hit(h('[data-visit-approve]'));await guest.at('view');
  await g('[data-visit-garden="3"] [data-visit-garden-harvest="1"]').waitFor();
  console.log('PASS two-screen shared practice garden: sow → water by guest → harvest, reopen with a fresh invitation, revocation.');
 }
 assert.deepEqual(await host.read(),hostSave);assert.deepEqual(await guest.read(),guestSave);assert.deepEqual(errors,[]);
 console.log('PASS real Island UI desktop JA + independent touch EN; explicit host consent, no map before approval, terrain, both reconnects, revoke and unchanged saves. '+output);
}finally{await b?.close();await vite?.close();await service.close();await rm(compiled,{recursive:true,force:true});}
