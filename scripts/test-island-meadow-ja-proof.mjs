import assert from 'node:assert/strict';
import {createServer as reservePort} from 'node:net';
import {createRequire} from 'node:module';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-visit-local-ui-'));
await mkdir(output,{recursive:true});
const probe=reservePort();
const port=await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',()=>resolve(probe.address().port));});
await new Promise((resolve,reject)=>probe.close(err=>err?reject(err):resolve()));
const origin='http://127.0.0.1:'+port,at=new Date(2026,11,10,11).valueOf();
const enableExercise=true;
const {outputFiles:[file]}=await build({entryPoints:['server/islandVisitLoopback.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
const nodeModule={exports:{}};
new Function('require','module','exports',file.text)(createRequire(import.meta.url),nodeModule,nodeModule.exports);
// Existing visit controls keep a fixed server fixture clock. The pond plays against
// the real loopback timer so a cue can only appear from the actual server tick.
let pondClockStart=null;
const serverClock=()=>pondClockStart===null?at:at+Math.max(0,Math.floor(performance.now()-pondClockStart));
const visit=await nodeModule.exports.startIslandVisitLoopback({enabled:true,origin,now:serverClock,...(enableExercise?{cooperativeEnabled:true}:{})});
let vite,browser;
const contexts=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  define:{'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK':JSON.stringify('1'),'import.meta.env.VITE_ISLAND_VISIT_LOOPBACK_PORT':JSON.stringify(String(visit.port)),
   'import.meta.env.VITE_ISLAND_VISIT_COOP':JSON.stringify(enableExercise?'1':'0')},
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null},plugins:[{name:'local-island-visit-ui',configureServer(v){
   v.middlewares.use('/island-visit-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');res.end(await v.transformIndexHtml('/island-visit-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1']});

 async function session(config){
  const c=await browser.newContext({viewport:config.viewport??(config.touch?{width:390,height:844}:{width:1120,height:740}),hasTouch:config.touch,locale:config.lang==='en'?'en-US':'ja-JP'});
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
  await click(picker.getByRole('button',{name:config.lang==='en'?'Math':'計算',exact:true}));
  await click(button(config.lang==='en'?/Math G1: Addition and Subtraction/:/1(?:けた|ケタ)のたし算/,picker).first());
  await click(button(config.lang==='en'?/Start with These Settings/:/この条件で開始/,picker));
  await click(button(config.lang==='en'?/Continue/:/つづきから/));
  await click(page.locator('[data-island-learning-board-open]'));
  await click(page.locator('[data-island-visit-entry]'));
  const panel=page.locator('[data-island-visit-panel]'),phase=name=>panel.locator('[data-island-visit-phase="'+name+'"]').waitFor();
  return {before,errors,page,panel,phase,click,button};
 }


 const host=await session({lang:'ja',who:'QA ホスト',touch:false});
 const first=await session({lang:'ja',who:'QA ゲストA',touch:false});
 const second=await session({lang:'ja',who:'QA ゲストB',touch:false});
 const clients=[host,first,second];
 const saved=()=>Promise.all(clients.map(({page})=>page.evaluate(()=>localStorage.getItem('gakuro-island-save-v1'))));
 const find=(s,name)=>s.panel.getByRole('button',{name,exact:true});
 await host.panel.getByLabel('見学できる範囲').selectOption('near');
 await host.panel.getByRole('checkbox').check();
 await host.click(find(host,'招待を開く'));await host.phase('hosting');
 const code=await host.panel.locator('.island-visit-code').innerText();
 for(const guest of [first,second]){
  await guest.panel.getByLabel('招待番号').fill(code);
  await guest.click(find(guest,'見学を申し込む'));await guest.phase('waiting');
  await host.click(host.panel.getByRole('button',{name:/見学者 [0-9]+を承認/}));
  await guest.phase('viewing');
 }
 await first.page.setViewportSize({width:390,height:844});
 await second.page.setViewportSize({width:390,height:844});
 // Let the app finish initial state normalization and its first scheduled save.
 await Promise.all(clients.map(s=>s.page.waitForTimeout(3_800)));
 const before=await saved();
 pondClockStart=performance.now();
 await host.click(find(host,'共同虫取りを始める'));
 await first.click(find(first,'共同虫取りに参加'));
 await first.panel.getByText('2人以上の参加を待っています。',{exact:true}).waitFor();
 await second.click(find(second,'共同虫取りに参加'));
 const act=s=>s.panel.locator('[data-pond-action]');
 for(const guest of [first,second]){
  await guest.click(find(guest,'そっと近づく'));
  await guest.panel.locator('[data-insect-cue="landed"]').waitFor();
  await guest.panel.getByRole('status').filter({hasText:'今だ！ 虫が花に止まった！'}).waitFor();
  assert.equal(await act(guest).textContent(),'あみを振る');
  if(guest===first)await guest.page.screenshot({path:join(output,'island-meadow-landed-ja.png'),animations:'disabled'});
  await guest.click(find(guest,'あみを振る'));
 }
 for(const player of clients)await player.panel.getByText('2人で虫をつかまえた！',{exact:true}).waitFor();
 await second.page.screenshot({path:join(output,'island-meadow-complete-ja.png'),animations:'disabled'});
 await host.click(find(host,'共同虫取りを終了'));
 for(const guest of [first,second]){
  await guest.panel.locator('[data-island-visit-pond]').waitFor({state:'detached'});
  await guest.panel.locator('[data-island-visit-map]').waitFor();
 }
 const after=await saved();
 for(let n=0;n<clients.length;n++){
  if(after[n]===before[n])continue;
  const a=JSON.parse(after[n]).state,b=JSON.parse(before[n]).state;
  const keys=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(key=>JSON.stringify(a[key])!==JSON.stringify(b[key]));
  assert.fail('Ordinary save changed while playing: client '+n+' keys='+keys.join(','));
 }
 for(const player of clients)assert.deepEqual(player.errors,[]);
 console.log('PASS Japanese noticeboard meadow: actual pointer controls with two guests, landed cue and two-catch completion on Japanese UI, unchanged ordinary saves.');
}finally{
 for(const c of contexts)await c.close();
 await browser?.close();await vite?.close();await visit.close();
}
