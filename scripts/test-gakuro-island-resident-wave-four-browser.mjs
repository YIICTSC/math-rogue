import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT??await mkdtemp(join(tmpdir(),'island-resident-wave-four-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--num-raster-threads=1','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1080,height:770},hasTouch:true,locale:'ja-JP',timezoneId:'UTC'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(70000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 const now=new Date('2026-04-08T18:15:00Z');
 await page.clock.setFixedTime(now);
 await page.addInitScript(()=>{
   window.islandUtterances=0;
   const orig=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...a){
     if(this.buffer?.sampleRate===22050&&this.buffer.numberOfChannels===1&&this.buffer.duration>1)window.islandUtterances++;
     return orig.apply(this,a);
   };
 });
 await page.goto(url,{waitUntil:'commit'});
 await page.evaluate(async value=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const r=await import('/src/mini-games/gakuro-island/residentErrands.ts');
   for(let i=0;i<45;i++){
     const state=e.createIsland({seed:'resident-3d-wave-four-'+i,name:'灯り島',playerName:'みずき',mode:'real'},value);
     // Use the real progression format and game validation; only time, position
     // and saved inventory are seeded here. Action/voice/cost/reload are not.
     state.residentProgression={...state.residentProgression,founding:'new',playedDays:75,lastPlayedDay:75,
       residentIds:state.residentProgression.residentIds.slice(0,28)};
     const residents=e.getResidents(state),npc=residents.find(n=>n.id==='hotaru');
     if(r.residentErrand(state,npc.id)?.activity!=='lanternShadeTest')continue;
     if(residents.some(n=>n.id!==npc.id&&n.x===npc.x&&n.z===npc.z))continue;
     localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave({...state,position:{x:npc.x,z:npc.z},inventory:{...state.inventory,wood:2}}));
     localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
     return;
   }
   throw new Error('Could not generate Hotaru evening event scenario');
 },now.valueOf());
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');

 const chooseIsland=async()=>{
   await card.click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
   await page.screenshot({path:join(output,'island-problem-choice.png')});
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 const field=page.locator('[data-island-phase=field]');
 await field.waitFor();
 const energy=()=>field.getAttribute('data-island-energy').then(Number);
 const scene=field.locator('[data-island-renderer=webgl]');
 await scene.waitFor();
 const kinds=['red-panda','walrus','koala','capybara','crane','armadillo'];
 for(const kind of kinds)await scene.locator('[data-island-resident-kind="'+kind+'"]').waitFor({state:'attached'});
 assert.equal(await scene.locator('[data-island-resident-kind]').count(),28);
 await page.screenshot({path:join(output,'wave-four-actual-island.png')});
 const talk=page.locator('[data-island-talk]'),id=await talk.getAttribute('data-island-talk');
 await talk.tap();await page.locator('.island-resident-details:not([open]) > summary').tap();
 assert.equal(id,'hotaru');
 const resident=page.getByRole('dialog',{name:'住民と話す'});
 const section=resident.locator('[data-resident-errand]');
 assert.equal(await section.getAttribute('data-resident-errand-activity'),'lanternShadeTest');
 const item=await section.getAttribute('data-resident-errand-item');
 const quantity=Number(await section.getAttribute('data-resident-errand-quantity'));
 assert.equal(item,'wood');assert.equal(quantity,2);
 assert.match(await resident.locator('blockquote').textContent(),/灯りにかさを付けて/);
 await page.waitForFunction(()=>window.islandUtterances>0);
 await page.screenshot({path:join(output,'resident-errand-offered.png')});
 const startEnergy=await energy();
 await section.locator('[data-resident-errand-action=accept]').tap();
 await resident.locator('[data-resident-errand=accepted]').waitFor();
 assert.equal(await energy(),startEnergy);
 await button('閉じる').tap();await button('島のタイトルへ').click();await page.reload({waitUntil:'commit'});await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();
 await talk.tap();await page.locator('.island-resident-details:not([open]) > summary').tap();
 await resident.locator('[data-resident-errand=accepted]').waitFor();
 assert.equal(await section.getAttribute('data-resident-errand-activity'),'lanternShadeTest');
 const costEnergy=await energy(),before=Number(await resident.locator('[data-resident-friendship]').getAttribute('data-resident-friendship'));
 await section.locator('[data-resident-errand-action=deliver]').tap();
 await resident.locator('[data-resident-errand=completed]').waitFor();
 assert.equal(await energy(),costEnergy-1,'Delivery costs one energy');
 assert.equal(Number(await resident.locator('[data-resident-friendship]').getAttribute('data-resident-friendship')),before+2);
 await page.screenshot({path:join(output,'resident-errand-completed.png')});
 await button('閉じる').tap();await button('島のタイトルへ').click();await page.reload({waitUntil:'commit'});await chooseIsland();
 await page.getByRole('button',{name:/つづきから/}).click();await talk.tap();
 await resident.locator('[data-resident-errand=completed]').waitFor();
 assert.equal(await section.locator('[data-resident-errand-action=deliver]').count(),0,'An errand cannot pay twice');
 assert.deepEqual(errors,[]);
 console.log('PASS actual WebGL resident actors all 28 and six new kinds, unique Hotaru contextual voiced errand, accept/reload/deliver/reload, friendship, energy, duplicate blocker');console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
