import assert from 'node:assert/strict';
import {createServer as netServer} from 'node:net';
import {mkdtemp,mkdir,rm,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash,createHmac,randomBytes,X509Certificate} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {build as viteBuild,createServer,preview} from 'vite';
import {WebSocket as NodeSocket} from 'ws';
const work=await mkdtemp(join(tmpdir(),'island-visit-dev-'));
const output=process.env.QA_OUTPUT||work;
await mkdir(output,{recursive:true});
const compiled=await mkdtemp(join(process.cwd(),'.island-visit-browser-'));
const trialProof=process.env.ISLAND_VISIT_TLS_PROOF==='1';
const builtSocial=process.env.ISLAND_VISIT_BUILT_SOCIAL==='1';
assert(!builtSocial||trialProof,'The built pilot requires the TLS test.');
const groupProof=trialProof&&process.env.ISLAND_VISIT_GROUP_UI_PROOF==='1';
const synthetic=[];
const exchangeProof=trialProof&&process.env.ISLAND_VISIT_EXCHANGE_PROOF==='1';
const buildProof=trialProof&&process.env.ISLAND_VISIT_BUILD_PROOF==='1';
const albumProof=trialProof&&process.env.ISLAND_VISIT_ALBUM_PROOF==='1';
const gardenProof=trialProof||process.env.ISLAND_SHARED_GARDEN_PROOF==='1';
await build({entryPoints:['server/islandVisitDevelopment.ts','server/islandGardenDevStore.ts',...(builtSocial?['server/islandVisitPilotHost.ts']:[])],outdir:compiled,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
const {createIslandVisitDevService,createIslandVisitStagingService}=await import(pathToFileURL(join(compiled,'islandVisitDevelopment.mjs')).href);
const {createIslandGardenDevStore}=await import(pathToFileURL(join(compiled,'islandGardenDevStore.mjs')).href);
const lease=netServer();await new Promise((r,j)=>{lease.once('error',j);lease.listen(0,'127.0.0.1',r);});
const port=lease.address().port;await new Promise(r=>lease.close(r));
const origin=(trialProof?'https':'http')+'://127.0.0.1:'+port;
const store=gardenProof?createIslandGardenDevStore(join(work,'garden')):undefined;
const secret=trialProof?randomBytes(32):null;
const service=builtSocial?null:trialProof?createIslandVisitStagingService(origin,secret,{gardenStore:store,maxPlayers:groupProof?12:4}):createIslandVisitDevService(origin,{gardenStore:store});
const internalPort=await service?.listen();
const ep=trialProof?origin.replace('https:','wss:')+'/island-visit-trial':'ws://127.0.0.1:'+internalPort+'/island-visit-dev';
let httpsOptions,spki;
function credential(wrongAudience=false){
 const now=Date.now();
 const data={v:1,scope:'island-visit-trial',aud:wrongAudience?'https://example.invalid':origin,sub:randomBytes(16).toString('hex'),iat:now-300,exp:now+5*60_000};
 const payload=Buffer.from(JSON.stringify(data)).toString('base64url');
 return payload+'.'+createHmac('sha256',secret).update('learning-rogue:island:closed-trial:v1\n').update(payload).digest('base64url');
}
if(trialProof){
 const cert=join(work,'cert.pem'),key=join(work,'key.pem');
 execFileSync('openssl',['req','-x509','-nodes','-newkey','rsa:2048','-days','1','-keyout',key,'-out',cert,'-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
 httpsOptions={cert:await readFile(cert),key:await readFile(key)};
 spki=createHash('sha256').update(new X509Certificate(httpsOptions.cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
}
const route=builtSocial?'/island-social-trial.html':'/island-visit-test', key='gakuro-island-save-v1';
let vite,b,pilot;
try{
 if(builtSocial){
  const outDir=join(work,'built-social');
  process.env.VITE_ISLAND_VISIT_TRIAL='1';
  process.env.VITE_ISLAND_VISIT_TRIAL_ORIGIN=origin;
  await viteBuild({configFile:'build-tools/vite-island-social-pilot.ts',mode:'island-closed-trial',build:{outDir}});
  const {launchIslandVisitPilot}=await import(pathToFileURL(join(compiled,'islandVisitPilotHost.mjs')).href);
  pilot=await launchIslandVisitPilot({ISLAND_SOCIAL_PILOT_ENABLE:'1',ISLAND_SOCIAL_PILOT_DIST:outDir,ISLAND_TRIAL_ORIGIN:origin,ISLAND_TRIAL_STORE:join(work,'pilot-store'),ISLAND_TRIAL_SIGNING_KEY:secret.toString('base64url'),ISLAND_TRIAL_PARTICIPANTS:groupProof?'12':'4',PORT:'0'});
  const live=await preview({configFile:false,logLevel:'error',build:{outDir},preview:{host:'127.0.0.1',port,strictPort:true,https:httpsOptions,proxy:{'/':{target:'http://127.0.0.1:'+pilot.port,ws:true,changeOrigin:false,rewriteWsOrigin:false}}}});
  vite={close:()=>new Promise(resolve=>live.httpServer.close(resolve))};
 }else{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(work,'vite'),logLevel:'error',
  define:{'import.meta.env.VITE_ISLAND_VISIT_DEV':JSON.stringify(trialProof?'0':'1'),'import.meta.env.VITE_ISLAND_VISIT_TRIAL':JSON.stringify(trialProof?'1':'0'),'import.meta.env.VITE_ISLAND_VISIT_DEV_ENDPOINT':JSON.stringify(ep)},
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three','three/addons/loaders/GLTFLoader.js']},
  server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null,https:httpsOptions,proxy:trialProof?{'/island-visit-trial':{target:'http://127.0.0.1:'+internalPort,ws:true,changeOrigin:false,rewriteWsOrigin:false}}:undefined},plugins:[{name:'island-visit-fixture',configureServer(s){
   s.middlewares.use(route,async(_req,res)=>{res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 }
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(buildProof?['--use-angle=swiftshader','--enable-unsafe-swiftshader','--num-raster-threads=1']:[]),...(spki?['--ignore-certificate-errors-spki-list='+spki]:[])]});
 const errors=[];
 async function open(lang,viewport){
  const en=lang==='en',touch=en, c=await b.newContext({viewport,hasTouch:touch,locale:en?"en-US":"ja-JP",timezoneId:"Asia/Tokyo"});
  await c.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const p=await c.newPage();
  // Keep the autonomous day/minute save from racing the whole-save assertion.
  await p.clock.setFixedTime(new Date('2026-07-01T11:00:00+09:00'));
  p.setDefaultTimeout(30000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  p.on('response',r=>{if(r.status()>=500)console.error(r.status(),r.url());});
  await p.addInitScript(endpoint=>{
   const Base=window.WebSocket;window.visitSockets=[];
   window.WebSocket=class extends Base{constructor(url,...args){super(url,...args);if(url===endpoint)window.visitSockets.push(this);}};
  },ep);
  if(buildProof)await p.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...rest){
    // Use the supported 2D fallback for the personal island. Enable WebGL only for the shared plaza.
    if((type==='webgl'||type==='webgl2'||type==='experimental-webgl')&&!document.querySelector('[data-visit-build-preview]'))return null;
    return original.call(this,type,...rest);
   };
  });
  const hit=l=>touch?l.tap():l.click();
  const response=await p.goto(origin+route+'?lang='+lang,{waitUntil:'domcontentloaded'});
  if(builtSocial){
   assert(response?.ok());assert.match(response.headers()['content-security-policy']||'',/frame-ancestors 'none'/);
   assert.equal(await p.locator('[data-mini-game-id=GAKURO_ISLAND]').count(),0);
   await p.evaluate(key=>localStorage.setItem(key,JSON.stringify({state:{sentinel:'normal-save-not-for-pilot'}})),key);
  }else{
  const card=p.locator('[data-mini-game-id=GAKURO_ISLAND]');await card.waitFor();
  await p.evaluate(async({key,en})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),s=await import('/src/mini-games/gakuro-island/islandFieldStations.ts');
   const base=e.createIsland({mode:'real',seed:'ribbon-river',name:en?'Guest test island':'ひなた島',playerName:en?'Guest fixture':'ホストのみ'},Date.now());
   const tile=s.islandFieldStations(e.getIslandForState(base)).find(x=>x.id==='board');
   localStorage.setItem(key,e.writeIslandSave({...base,position:{x:tile.x,z:tile.z},seasonalPickups:{day:1,collected:[]},coins:en?33:91}));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
  },{key,en});
  await hit(card);
  const chooser=p.locator('[data-island-problem-entry]');
  try{await hit(chooser.getByRole('button',{name:en?'Math':'計算',exact:true}));}catch(e){console.error((await p.locator('body').innerText({timeout:3000}).catch(()=>'' )).slice(0,2200));throw e;}
  await hit(chooser.getByRole('button',{name:en?/Math G1: Addition and Subtraction/:/1(?:けた|ケタ)のたし算/}).first());
  await hit(chooser.getByRole('button',{name:en?/Start with These Settings/:/この条件で開始/}));
  await hit(p.getByRole('button',{name:en?/Continue/:/つづきから/}));
  await hit(p.locator('[data-island-learning-board-open]'));
  }
  const panel=p.locator('[data-island-visit-dev]');
  await hit(panel.locator('summary'));
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  let authCount=0;
  p.on('websocket',ws=>{if(ws.url()!==ep)return;ws.on('framesent',event=>{try{if(JSON.parse(event.payload).type==='authenticate')authCount++;}catch{}});});
  return {p,panel,hit,read,authCount:()=>authCount,at:s=>panel.locator('[data-visit-state='+s+']').waitFor()};
 }
 const host=await open('ja',{width:1280,height:800}),guest=await open('en',{width:390,height:844});
 const hostSave=await host.read(),guestSave=await guest.read();
 const h=s=>host.panel.locator(s),g=s=>guest.panel.locator(s);
 assert(await h('[data-visit-open]').isDisabled());
 await host.hit(h('[data-visit-consent]'));
 const hCred=trialProof?credential():null,gCred=trialProof?credential():null;
 if(trialProof){
  assert(await h('[data-visit-open]').isDisabled());
  assert.equal(await h('[data-visit-trial-credential]').getAttribute('type'),'password');
  await h('[data-visit-trial-credential]').fill(credential(true));
  await host.hit(h('[data-visit-open]'));await host.at('denied');
  assert.equal(await h('[data-visit-trial-credential]').inputValue(),'');
  await host.hit(h('[data-visit-consent]'));
  await h('[data-visit-trial-credential]').fill(hCred);
  await g('[data-visit-trial-credential]').fill(gCred);
 }
 if(gardenProof)await host.hit(h('[data-visit-garden-opt]'));
 await host.hit(h('[data-visit-open]'));await host.at('host');
 const code=await h('[data-visit-code]').textContent();assert.match(code,/^[A-F0-9]{16}$/);
 await g('[data-visit-code-input]').fill(code);await guest.hit(g('[data-visit-request]'));await guest.at('waiting');
 assert.equal(await g('[data-visit-map]').count(),0);
 assert.equal(await g('[data-visit-garden]').count(),0);
 assert.equal(await g('[data-visit-supper]').count(),0);assert.equal(await g('[data-visit-survey]').count(),0);assert.equal(await g('[data-visit-album]').count(),0);assert.equal(await g('[data-visit-build]').count(),0);assert.equal(await g('[data-visit-exchange]').count(),0);
 await host.hit(h('[data-visit-approve]'));await guest.at('view');
 await g('[data-visit-map]').waitFor();assert(await g('[data-visit-map] rect').count()>0);
 assert.doesNotMatch(await guest.panel.innerText(),/ひなた島|ホストのみ/);
 await g('[data-visit-map]').scrollIntoViewIfNeeded();if(!buildProof)await guest.p.screenshot({path:join(output,'island-visit-guest.png')});
 if(gardenProof){
  const plot='[data-visit-plot="0"] [data-visit-garden-act]';
  await guest.panel.locator('[data-visit-garden="0"]').waitFor();
  await host.hit(h(plot));await g('[data-visit-garden="1"] [data-plot-state=planted]').waitFor();
  await guest.hit(g(plot));await h('[data-visit-garden="2"] [data-plot-state=watered]').waitFor();
  await host.hit(h(plot));await g('[data-visit-garden="3"] [data-visit-garden-harvest="1"]').waitFor();
  await g('[data-visit-garden]').scrollIntoViewIfNeeded();
  if(!buildProof)await guest.p.screenshot({path:join(output,'island-visit-shared-garden.png')});
  await host.hit(h('[data-visit-gift-send="1"]'));
  await g('[data-visit-gift-offer=incoming]').waitFor();
  assert.equal(await g('[data-visit-gift-count]').getAttribute('data-visit-gift-count'),'1');
  await guest.hit(g('[data-visit-gift-accept]'));await g('[data-visit-gift-count="2"]').waitFor();
  await h('[data-visit-gift-count="0"]').waitFor();
  await guest.hit(g('[data-visit-gift-send="0"]'));await h('[data-visit-gift-offer=incoming]').waitFor();
  await host.hit(h('[data-visit-gift-decline]'));await g('[data-visit-gift-count="2"]').waitFor();
  await g('[data-visit-gifts]').scrollIntoViewIfNeeded();
  if(!buildProof)await guest.p.screenshot({path:join(output,'island-practice-gifts.png')});
  await g('[data-visit-supper="0"]').waitFor();assert(await g('[data-visit-cook]').isDisabled());
  const river='[data-visit-fish=river]',sea='[data-visit-fish=sea]';
  await host.hit(h(river));await g('[data-visit-supper="1"] [data-visit-fishing-spot=river][data-line-cast=true]').waitFor();
  await guest.hit(g(river));await h('[data-visit-supper="2"] [data-visit-fishing-spot=river] [data-visit-fish-count="1"]').waitFor();
  assert(await h('[data-visit-cook]').isDisabled());
  await guest.hit(g(sea));await h('[data-visit-supper="3"] [data-visit-fishing-spot=sea][data-line-cast=true]').waitFor();
  await host.hit(h(sea));await g('[data-visit-supper="4"] [data-visit-fishing-spot=sea] [data-visit-fish-count="1"]').waitFor();
  await h('[data-visit-supper]').scrollIntoViewIfNeeded();
  assert(await h('[data-visit-cook]').isEnabled());
  if(!buildProof)await h('[data-visit-supper]').screenshot({path:join(output,'island-shared-supper-pc.png')});
  await guest.hit(g('[data-visit-cook]'));
  await h('[data-visit-supper="5"] [data-visit-bowls="1"]').waitFor();
  await g('[data-visit-supper="5"] [data-visit-bowls="1"]').waitFor();
  assert.equal(await g('[data-visit-supper] [data-visit-fish-count="0"]').count(),2);
  assert(await g('[data-visit-cook]').isDisabled());
  if(!buildProof)await g('[data-visit-supper]').screenshot({path:join(output,'island-shared-supper-phone.png')});
  await g('[data-visit-survey="0"]').waitFor();
  const surveyButton=(scope,i,a)=>scope(`[data-visit-survey-spot="${i}"] [data-visit-survey-act="${a}"]`);
  const surveySpot=(scope,rev,i,state)=>scope(`[data-visit-survey="${rev}"] [data-visit-survey-spot="${i}"][data-survey-state="${state}"]`);
  await host.hit(surveyButton(h,0,'inspect'));await surveySpot(g,1,0,'wings').waitFor();
  await guest.hit(surveyButton(g,0,'dig'));await g('[data-visit-survey] [role=status]').filter({hasText:'Try the other tool'}).waitFor();
  await guest.hit(surveyButton(g,0,'net'));await surveySpot(h,2,0,'butterfly').waitFor();
  await guest.hit(surveyButton(g,3,'inspect'));await surveySpot(h,3,3,'shine').waitFor();
  if(!buildProof)await h('[data-visit-survey]').screenshot({path:join(output,'island-shared-survey-pc.png')});
  await host.hit(surveyButton(h,3,'dig'));await surveySpot(g,4,3,'shell').waitFor();
  await g('[data-visit-survey] [data-visit-finds="2"]').waitFor();
  if(!buildProof)await g('[data-visit-survey]').screenshot({path:join(output,'island-shared-survey-phone.png')});
  if(exchangeProof){
   await h('[data-visit-exchange="0"]').waitFor();await g('[data-visit-exchange="0"]').waitFor();
   await host.hit(h('[data-visit-exchange-join]'));await g('[data-visit-exchange="1"]').waitFor();
   await guest.hit(g('[data-visit-exchange-join]'));await h('[data-visit-exchange="2"] [data-visit-exchange-send]').waitFor();
   await host.hit(h('[data-visit-exchange-send]'));
   await g('[data-visit-exchange="3"] [data-visit-exchange-offer=in]').waitFor();
   await g('[data-visit-exchange]').screenshot({path:join(output,'island-exchange-confirm-touch.png')});
   await guest.hit(g('[data-visit-exchange-accept]'));
   await h('[data-visit-exchange="4"] [data-visit-exchange-shell="2"]').waitFor();
   await g('[data-visit-exchange="4"] [data-visit-exchange-seed="3"]').waitFor();
   await h('[data-visit-exchange-mode]').selectOption('gift');
   await h('[data-visit-exchange-give]').selectOption('shell');
   await host.hit(h('[data-visit-exchange-send]'));
   await g('[data-visit-exchange="5"] [data-visit-exchange-offer=in]').waitFor();
   await guest.hit(g('[data-visit-exchange-accept]'));
   await h('[data-visit-exchange="6"] [data-visit-exchange-seed="1"]').waitFor();
   await g('[data-visit-exchange="6"] [data-visit-exchange-shell="1"]').waitFor();
   await h('[data-visit-exchange]').screenshot({path:join(output,'island-exchange-result-pc.png')});
  }
  if(buildProof){
   const hostBuild=h('[data-visit-build]'),guestBuild=g('[data-visit-build]');
   const cell=(s,i)=>s.locator(`[data-visit-build-cell="${i}"]`);
   await h('[data-visit-build="0"][data-build-editable=true]').waitFor();
   await g('[data-visit-build="0"][data-build-editable=false]').waitFor();
   assert(await cell(guestBuild,30).isDisabled());
   await host.hit(h('[data-visit-build-access="1"]'));await g('[data-build-editable=true]').waitFor();
   await host.hit(cell(hostBuild,30));await g('[data-visit-build="1"] [data-visit-build-cell="30"][data-ground=path]').waitFor();
   await guestBuild.locator('[data-visit-build-kit]').selectOption('museum');
   await guest.hit(cell(guestBuild,25));await h('[data-visit-build="2"] [data-visit-build-cell="25"][data-prop=museum]').waitFor();
   await hostBuild.locator('[data-visit-build-kit]').selectOption('pond');
   await host.hit(cell(hostBuild,31));await g('[data-visit-build="3"] [data-visit-build-cell="31"][data-ground=water]').waitFor();
   await hostBuild.locator('[data-visit-build-kit]').selectOption('lamp');
   await host.hit(cell(hostBuild,24));await g('[data-visit-build="4"] [data-visit-build-cell="24"][data-prop=lamp]').waitFor();
   await hostBuild.locator('[data-visit-build-kit]').selectOption('shop');
   await host.hit(cell(hostBuild,23));await g('[data-visit-build="5"] [data-visit-build-cell="23"][data-prop=shop]').waitFor();
   await hostBuild.screenshot({path:join(output,'island-shared-plaza-plan.png')});
   await host.hit(h('[data-visit-build-show3d]'));
   await guest.hit(g('[data-visit-build-show3d]'));
   const canvas=g('[data-visit-build-preview] canvas[data-workshop-webgl=true]');
   const hostCanvas=h('[data-visit-build-preview] canvas[data-workshop-webgl=true]');
   try{await canvas.waitFor({timeout:30000});await hostCanvas.waitFor({timeout:30000});}
   catch(error){
    const preview=g('[data-visit-build-preview]');
    console.error('3D preview:',await preview.innerText({timeout:1500}).catch(()=>''),await guest.p.evaluate(()=>Boolean(document.createElement('canvas').getContext('webgl2'))));
    throw error;
   }
   await h('[data-visit-plaza-count="2"]').waitFor();await g('[data-visit-plaza-count="2"]').waitFor();
   const start=await g('[data-visit-build-preview] .workshop-3d-frame').getAttribute('data-workshop-walker');
   await guest.hit(g('[data-workshop-step=ArrowDown]'));
   await guest.p.waitForFunction(before=>document.querySelector('[data-visit-build-preview] .workshop-3d-frame').dataset.workshopWalker!==before,start);
   const after=await g('[data-visit-build-preview] .workshop-3d-frame').getAttribute('data-workshop-walker');
   await host.p.waitForFunction(at=>document.querySelector('[data-visit-build-preview] canvas').dataset.workshopRemote==='1:'+at,after);
   const hStart=await h('[data-visit-build-preview] .workshop-3d-frame').getAttribute('data-workshop-walker');
   await host.hit(h('[data-workshop-step=ArrowRight]'));
   await host.p.waitForFunction(before=>document.querySelector('[data-visit-build-preview] .workshop-3d-frame').dataset.workshopWalker!==before,hStart);
   const hAfter=await h('[data-visit-build-preview] .workshop-3d-frame').getAttribute('data-workshop-walker');
   await guest.p.waitForFunction(at=>document.querySelector('[data-visit-build-preview] canvas').dataset.workshopRemote==='0:'+at,hAfter);
   await guest.hit(g('[data-workshop-zoom]'));
   await g('[data-visit-build-preview]').screenshot({path:join(output,'island-shared-plaza-3d-touch.png')});
   await host.hit(h('[data-workshop-zoom]'));
   await h('[data-visit-build-preview]').screenshot({path:join(output,'island-shared-plaza-two-walkers-pc.png')});
   async function moveOutside(peer,locator,keys){
    for(const key of keys){
     const walker=locator('[data-visit-build-preview] .workshop-3d-frame');
     const before=await walker.getAttribute('data-workshop-walker');
     await peer.hit(locator(`[data-workshop-step="${key}"]`));
     await peer.p.waitForFunction(prev=>document.querySelector('[data-visit-build-preview] .workshop-3d-frame').dataset.workshopWalker!==prev,before);
    }
   }
   await host.hit(h('[data-plaza-door=shop]'));
   await h('canvas[data-plaza-interior-webgl=shop]').waitFor({timeout:30000});
   await guest.p.waitForFunction(()=>document.querySelector('[data-visit-build-preview] canvas').dataset.workshopRemote==='');
   await moveOutside(guest,g,['ArrowLeft','ArrowDown']);
   await guest.hit(g('[data-plaza-door=museum]'));
   await g('canvas[data-plaza-interior-webgl=museum]').waitFor();
   await h('[data-plaza-interior-count="1"]').waitFor();await g('[data-plaza-interior-count="1"]').waitFor();
   await h('[data-plaza-interior=shop]').screenshot({path:join(output,'island-shared-plaza-shop.png')});
   await host.hit(h('[data-plaza-room-exit]'));await hostCanvas.waitFor();
   await moveOutside(host,h,['ArrowLeft','ArrowLeft','ArrowDown']);
   await host.hit(h('[data-plaza-door=museum]'));
   const hMuseum=h('canvas[data-plaza-interior-webgl=museum]');
   await hMuseum.waitFor();await h('[data-plaza-interior-count="2"]').waitFor();await g('[data-plaza-interior-count="2"]').waitFor();
   const insideBefore=await hMuseum.getAttribute('data-plaza-interior-walkers');
   await guest.hit(g('[data-plaza-room-step=ArrowLeft]'));
   await host.p.waitForFunction(before=>document.querySelector('canvas[data-plaza-interior-webgl=museum]').dataset.plazaInteriorWalkers!==before,insideBefore);
   await h('[data-plaza-interior=museum]').screenshot({path:join(output,'island-shared-plaza-museum.png')});
   await guest.hit(g('[data-plaza-room-exit]'));await canvas.waitFor();await guest.hit(g('[data-workshop-plan]'));
   await h('[data-plaza-interior-count="1"]').waitFor();
   await host.hit(h('[data-plaza-room-exit]'));await hostCanvas.waitFor();await host.hit(h('[data-workshop-plan]'));
   await host.hit(h('[data-visit-build-access="1"]'));await g('[data-build-editable=false]').waitFor();
   assert(await cell(guestBuild,30).isDisabled());
  }
  if(albumProof){
   await h('[data-visit-album="0"]').waitFor();await g('[data-visit-album="0"]').waitFor();
   const hostPng=()=>h('[data-visit-camera] canvas').evaluate(node=>node.toDataURL());
   const guestPng=()=>g('[data-visit-camera] canvas').evaluate(node=>node.toDataURL());
   const day=await hostPng();
   await host.hit(h('[data-visit-camera-tone=sunset]'));
   await host.p.waitForFunction(old=>document.querySelector('[data-visit-camera] canvas').toDataURL()!==old,day);
   const sunset=await hostPng();
   await host.hit(h('[data-visit-camera-move="東へ"]'));
   await host.p.waitForFunction(old=>document.querySelector('[data-visit-camera] canvas').toDataURL()!==old,sunset);
   await host.hit(h('[data-visit-camera-capture]'));
   await g('[data-visit-album="1"] [data-visit-camera-photo="1"]').waitFor();
   await host.hit(h('[data-visit-camera-photo="1"]'));await guest.hit(g('[data-visit-camera-photo="1"]'));
   await guest.p.waitForFunction(expected=>document.querySelector('[data-visit-camera] canvas').toDataURL()===expected,await hostPng());
   assert.equal(await guestPng(),await hostPng());assert.notEqual(await guestPng(),day);
   assert.equal(await g('[data-visit-camera-remove]').count(),0);
   const download=guest.p.waitForEvent('download');await guest.hit(g('[data-visit-camera-download]'));
   const file=await download;assert.equal(file.suggestedFilename(),'island-visit-1.png');
   const png=await readFile(await file.path());assert.equal(png.readUInt32BE(16),640);assert.equal(png.readUInt32BE(20),416);
   await h('[data-visit-album]').screenshot({path:join(output,'island-shared-album-pc.png')});
   await g('[data-visit-album]').screenshot({path:join(output,'island-shared-album-phone.png')});
  }
 }else {
  assert.equal(await g('[data-visit-gifts]').count(),0);
  assert.equal(await g('[data-visit-supper]').count(),0);assert.equal(await g('[data-visit-survey]').count(),0);assert.equal(await g('[data-visit-album]').count(),0);assert.equal(await g('[data-visit-build]').count(),0);assert.equal(await g('[data-visit-exchange]').count(),0);
 }
 await guest.p.evaluate(()=>window.visitSockets.at(-1).close());await guest.at('offline');
 await guest.hit(g('[data-visit-resume]'));await guest.at('view');
 if(albumProof)await g('[data-visit-album="1"] [data-visit-camera-photo="1"]').waitFor();
 if(exchangeProof)await g('[data-visit-exchange="6"] [data-visit-exchange-seed="3"]').waitFor();
 if(gardenProof){await g('[data-visit-garden="3"]').waitFor();await g('[data-visit-gift-count="2"]').waitFor();await g('[data-visit-supper="5"] [data-visit-bowls="1"]').waitFor();await g('[data-visit-survey="4"] [data-visit-finds="2"]').waitFor();}
 await host.p.evaluate(()=>window.visitSockets.at(-1).close());await host.at('offline');await guest.at('paused');
 assert.equal(await g('[data-visit-map]').count(),0);assert.equal(await g('[data-visit-garden]').count(),0);assert.equal(await g('[data-visit-supper]').count(),0);assert.equal(await g('[data-visit-survey]').count(),0);assert.equal(await g('[data-visit-album]').count(),0);assert.equal(await g('[data-visit-build]').count(),0);assert.equal(await g('[data-visit-exchange]').count(),0);
 await host.hit(h('[data-visit-resume]'));await host.at('host');await guest.at('view');
 await host.hit(h('[data-visit-remove]'));await guest.at('closed');assert.equal(await g('[data-visit-map]').count(),0);
 await host.hit(h('[data-visit-close]'));await host.at('closed');
 await g('[data-visit-code-input]').fill(code);await guest.hit(g('[data-visit-request]'));await guest.at('denied');
 if(gardenProof){
  assert.equal(await g('[data-visit-garden]').count(),0);
  assert.equal(await g('[data-visit-supper]').count(),0);assert.equal(await g('[data-visit-survey]').count(),0);assert.equal(await g('[data-visit-album]').count(),0);assert.equal(await g('[data-visit-build]').count(),0);assert.equal(await g('[data-visit-exchange]').count(),0);
  await host.hit(h('[data-visit-consent]'));await host.hit(h('[data-visit-garden-restore]'));await host.at('host');
  await h('[data-visit-garden="3"] [data-visit-garden-harvest="1"]').waitFor();
  const nextCode=await h('[data-visit-code]').textContent();assert.notEqual(nextCode,code);
  await g('[data-visit-code-input]').fill(nextCode);await guest.hit(g('[data-visit-request]'));await guest.at('waiting');
  assert.equal(await g('[data-visit-garden]').count(),0);
  assert.equal(await g('[data-visit-supper]').count(),0);assert.equal(await g('[data-visit-survey]').count(),0);assert.equal(await g('[data-visit-album]').count(),0);assert.equal(await g('[data-visit-build]').count(),0);assert.equal(await g('[data-visit-exchange]').count(),0);
  await host.hit(h('[data-visit-approve]'));await guest.at('view');
  await g('[data-visit-garden="3"] [data-visit-garden-harvest="1"]').waitFor();
  await g('[data-visit-gift-count="1"]').waitFor();
  await g('[data-visit-supper="5"] [data-visit-bowls="1"]').waitFor();
  await g('[data-visit-survey="4"] [data-visit-finds="2"]').waitFor();
  if(albumProof){
   await g('[data-visit-album="1"] [data-visit-camera-photo="1"]').waitFor();
   await host.hit(h('[data-visit-camera-photo="1"]'));
   await host.hit(h('[data-visit-camera-remove]'));await host.hit(h('[data-visit-camera-confirm]'));
   await g('[data-visit-album="2"] [data-visit-photo-count="0"]').waitFor();
   console.log('PASS two real clients share an identical island postcard, export the PNG, reopen the album, and revoke sharing.');
  }
  if(buildProof){
   await g('[data-visit-build="5"][data-build-editable=false] [data-visit-build-cell="25"][data-prop=museum]').waitFor();
   console.log('PASS two real clients use separate building rights, place terrain and museum, walk together in WebGL, visit separate and shared facilities, and restore a read-only layout.');
  }
  if(exchangeProof){
   await h('[data-visit-exchange="6"] [data-visit-exchange-seed="1"]').waitFor();
   await g('[data-visit-exchange="6"] [data-visit-exchange-seed="3"]').waitFor();
   assert.equal(await g('[data-visit-exchange-join]').count(),0);
   console.log('PASS two real clients accept a swap then a gift; item balances survive reconnect and a renewed invitation.');
  }
  console.log('PASS two real clients investigate clues, correct a wrong tool, split the insect and treasure hunt, and restore discoveries.');
  console.log('PASS two real clients split fishing steps and use the shared recipe, with reconnect, host pause and restored progress.');
  console.log('PASS consensual trial gift transfer, declined item refunded, reconnect retained the balance; new session starts with fresh trial stock.');
  console.log('PASS two-screen shared practice garden: sow → water by guest → harvest, reopen with a fresh invitation, revocation.');
 }
 if(groupProof){
  const code=await h('[data-visit-code]').textContent();
  for(let id=2;id<=11;id++){
   const ws=new NodeSocket(ep,{origin,ca:httpsOptions.cert});synthetic.push(ws);
   let waiting=false;
   ws.on('message',data=>{
    const msg=JSON.parse(data.toString());
    if(msg.type==='authenticated')ws.send(JSON.stringify({type:'request',code}));
    if(msg.type==='waiting')waiting=true;
   });
   await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
   ws.send(JSON.stringify({type:'authenticate',credential:credential()}));
   const seat=h(`[data-visit-seat="${id}"]`);
   await seat.waitFor();
   await host.hit(seat.locator('[data-visit-approve]'));
   assert(waiting);
  }
  await h('[data-visit-seat-count="12"]').waitFor();
  assert.match(await h('[data-visit-seat-count]').innerText(),/12\/12/);
  assert.equal(await h('[data-visit-seat]').count(),11);
  await h('[data-visit-seat-count]').scrollIntoViewIfNeeded();
  await h('[data-visit-roster]').screenshot({path:join(output,'island-closed-room-capacity.png')});
  console.log('PASS real desktop and touch clients with ten signed synthetic clients; all twelve seats appear in the host UI.');
 }
 if(trialProof){
  for(const [peer,token] of [[host,hCred],[guest,gCred]]){
   assert(peer.authCount()>=3,'Every new socket must authenticate');
   const privateLeak=await peer.p.evaluate(token=>[location.href,...Object.values(localStorage),...Object.values(sessionStorage)].some(v=>v.includes(token)),token);
   assert.equal(privateLeak,false,'A trial credential never ends up in URLs or storage');
  }
  console.log('PASS real two-browser HTTPS/WSS trial with an isolated SPKI trust root, expired/wrong-origin credential rejection covered by service tests, independent access keys and reconnect authentication.');
 }
 assert.deepEqual(await host.read(),hostSave);assert.deepEqual(await guest.read(),guestSave);assert.deepEqual(errors,[]);
 if(builtSocial)console.log('PASS built friends-only social pilot, normal save untouched, no dev app routing.');
 console.log('PASS real Island UI desktop JA + independent touch EN; explicit host consent, no map before approval, terrain, both reconnects, revoke and unchanged saves. '+output);
}finally{for(const ws of synthetic)ws.terminate();await b?.close();await vite?.close();await pilot?.close();await service?.close();await rm(compiled,{recursive:true,force:true});}
