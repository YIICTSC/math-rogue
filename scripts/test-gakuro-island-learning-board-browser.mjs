import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const work=await mkdtemp(join(tmpdir(),'island-learning-board-'));
const shots=process.env.ISLAND_BOARD_SHOTS;
if(shots)await mkdir(shots,{recursive:true});
const titleURL='/island-board-test',key='gakuro-island-save-v1',first='2026-07-01T11:00:00+09:00';
const cases=[
 {lang:'ja',width:1280,height:800,subject:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,fallback:false},
 {lang:'en',width:390,height:844,subject:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,fallback:true},
 {lang:'hi',width:844,height:390,subject:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,fallback:false},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(work,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three','three/addons/loaders/GLTFLoader.js']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-board-launcher',configureServer(server){
    server.middlewares.use(titleURL,async(_req,res)=>{
     res.setHeader('Content-Type','text/html');
     res.end(await server.transformIndexHtml(titleURL,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
    });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port;
 for(const s of cases.filter(s=>!process.env.ISLAND_BOARD_CASE||process.env.ISLAND_BOARD_CASE.split(',').includes(s.lang))){
  const touch=s.lang!=='ja';
  const context=await browser.newContext({viewport:{width:s.width,height:s.height},hasTouch:touch,locale:s.lang==='en'?'en-US':'ja-JP',timezoneId:'Asia/Tokyo'});
  let assetRequests=0;
  await context.route('**/*',r=>{
   const requestURL=r.request().url();
   if(!requestURL.startsWith(url+'/'))return r.abort();
   if(/notice-board.*\.glb(?:[?#]|$)/.test(requestURL)){
    assetRequests++;
    if(s.lang==='hi')return r.fulfill({status:404,body:'test asset not available'});
   }
   return r.continue();
  });
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(80000);
  await page.addInitScript(({fallback})=>{
   const get=HTMLCanvasElement.prototype.getContext;
   if(fallback)HTMLCanvasElement.prototype.getContext=function(name,...args){
    if(/^webgl/.test(name))return null;
    return get.call(this,name,...args);
   };
   const write=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
   Storage.prototype.setItem=function(key,text){
    if(window.failIslandBoard&&key===window.islandBoardKey)throw new DOMException('test capacity','QuotaExceededError');
    return write.call(this,key,text);
   };
   Storage.prototype.removeItem=function(key){
    if(window.failIslandBoard&&key===window.islandBoardKey)throw new DOMException('test capacity','QuotaExceededError');
    return remove.call(this,key);
   };
  },{fallback:s.fallback});
  await page.clock.setFixedTime(new Date(first));
  await page.goto(url+titleURL+'?lang='+s.lang,{waitUntil:'commit'});
  const card=page.locator('[data-mini-game-id=GAKURO_ISLAND]');
  try{await card.waitFor();}catch(e){
   console.error('Launcher did not appear',errors,await page.locator('body').innerText().catch(()=>''));throw e;
  }
  await page.evaluate(async({key,first,low})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const now=new Date(first).getTime(),base=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた'},now);
   const world=e.getIsland(base.seed),at=world.entities.find(p=>p.kind==='hall');
   const candidates=world.tiles.filter(p=>e.canWalk(world,p)&&Math.abs(at.x-p.x)+Math.abs(at.z-p.z)===1);
   const p=candidates.find(p=>p.x===at.x&&p.z>at.z)??candidates[0];
   if(!p)throw Error('No walkable tile at the hall');
   const st={...base,position:{x:p.x,z:p.z},coins:19,energy:13};
   localStorage.setItem(key,e.writeIslandSave(st));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');return {x:at.x,z:at.z};
  },{key,first,low:process.env.ISLAND_BOARD_LOW==='1'});
  const hit=locator=>touch?locator.tap():locator.click();
  const enter=async()=>{
   await hit(card);
   const chooser=page.locator('[data-island-problem-entry]');
   await hit(chooser.getByRole('button',{name:s.subject,exact:true}));
   await hit(chooser.getByRole('button',{name:s.unit}).first());
   await hit(chooser.getByRole('button',{name:s.start}));
   await hit(page.getByRole('button',{name:s.resume}).first());
   await page.locator('[data-island-phase=field]').waitFor();
   await page.locator('[data-island-renderer="'+(s.fallback?'2d':'webgl')+'"]').waitFor();
  };
  const entry=page.locator('[data-island-learning-board-open]'),board=page.locator('[data-island-learning-board]');
  const open=async()=>{await hit(entry);await board.waitFor();};
  const visual=board.locator('[data-island-learning-board-visual]');
  let webglErrors=[];
  page.on('console',msg=>{if(msg.type()==='error'&&webglErrors.length<10)webglErrors.push(msg.text());});
  const leave=async()=>{
   if(s.lang==='ja')await page.keyboard.press('Escape');
   else await hit(page.locator('.island-sheet>header>button').first());
   await board.waitFor({state:'detached'});
   await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-island-learning-board-open'));
  };
  const snapshot=()=>page.evaluate(k=>{
   const x=JSON.parse(localStorage.getItem(k)).state;
   return {...x,clockMinutes:null};
  },key);
  const readBoard=()=>page.evaluate(async k=>{
   const d=await import('/src/mini-games/gakuro-island/islandLearningBoardData.ts');
   const identity=JSON.parse(localStorage.getItem(k)).state;
   const storageKey=d.islandLearningBoardKey(identity);
   window.islandBoardKey=storageKey;
   return localStorage.getItem(storageKey);
  },key);
  await enter();
  const original=await snapshot();
  assert.equal(await readBoard(),null);
  assert.equal(assetRequests,0,'hall preview must not load before opening');
  const ready404=s.lang==='hi'?page.waitForResponse(r=>/notice-board.*\.glb/.test(r.url())&&r.status()===404,{timeout:20000}):null;
  await open();
  if(s.lang==='ja')try{await board.locator('[data-island-learning-board-visual="webgl"] canvas').waitFor({timeout:7000});}catch(e){
   console.error('BOARD_VISUAL_DEBUG',await visual.getAttribute('data-island-learning-board-visual'),assetRequests,webglErrors);throw e;
  }
  if(ready404)await ready404;
  if(s.lang!=='ja')assert.equal(await visual.getAttribute('data-island-learning-board-visual'),'css');
  const topic=id=>board.locator('[data-island-learning-topic="'+id+'"]');
  const choice=i=>board.locator('label').filter({has:page.locator('[data-island-learning-choice="'+i+'"]')});
  const result=name=>board.locator('[data-island-learning-result="'+name+'"]');
  const submit=board.locator('[data-island-learning-submit]');
  const retry=board.locator('[data-island-learning-retry]');
  const answer=async i=>{await hit(choice(i));await hit(submit);};
  await hit(topic('math'));
  await answer(1);await result('incorrect').waitFor();assert.equal(await readBoard(),null);
  await hit(retry);
  await page.evaluate(()=>window.failIslandBoard=true);
  await answer(0);await result('save-failed').waitFor();assert.equal(await readBoard(),null);
  await page.evaluate(()=>window.failIslandBoard=false);
  await hit(retry);await hit(submit);await result('correct').waitFor();
  const math=await readBoard();assert.deepEqual(JSON.parse(math).completed,['math']);
  assert.equal(await topic('math').getAttribute('data-island-learning-complete'),'true');
  if(shots)await page.screenshot({path:join(shots,'island-learning-'+s.lang+'.png')});
  await hit(topic('language'));
  await answer(1);await result('correct').waitFor();
  await hit(topic('science'));
  await answer(2);await result('correct').waitFor();
  const previous=await readBoard(), oldSubjects=['math','language','science'];
  assert.deepEqual(JSON.parse(previous),{version:1,completed:oldSubjects});
  await leave();
  assert.deepEqual(await snapshot(),original,'the optional board must not alter the normal island record or energy');
  await page.reload({waitUntil:'commit'});await enter();
  assert.equal(await readBoard(),previous,'existing three-subject v1 completion is retained');
  await open();
  const progress=board.locator('[data-island-learning-progress]');
  const checkCompleted=async ids=>{
   assert.deepEqual(JSON.parse(await readBoard()),{version:1,completed:ids});
   for(const id of ['math','language','science','social','english']){
    assert.equal(await topic(id).getAttribute('data-island-learning-complete'),String(ids.includes(id)));
   }
   assert.equal(await progress.getAttribute('data-island-learning-progress'),String(ids.length));
   assert.match(await progress.innerText(),new RegExp(ids.length+' / 5$'));
  };
  await checkCompleted(oldSubjects);
  const localized={
   ja:{social:['社会',/川で島の東と西/,/川の向こうに住む友だちの家/],english:['英語',/種を買ってもいいですか/,/種を自分の手元にほしい/]},
   en:{social:['Social studies',/east and west sides/,/friend’s home on the other bank/],english:['English',/politely asks whether you can buy seeds/,/Buying puts the seeds in your bag/]},
   hi:{social:['しゃかい',/しまの ひがしと にし/,/かわの むこうの ともだちの いえ/],english:['えいご',/たねを かっても いいですか/,/たねを じぶんの もちものに/]}
  }[s.lang];
  let complete=oldSubjects;
  for(const [id,correct] of [['social',1],['english',2]]){
   const [label,prompt,hint]=localized[id];
   assert.match(await topic(id).innerText(),new RegExp(label));
   await hit(topic(id));
   assert.match(await board.locator('legend').innerText(),prompt);
   const before=await readBoard();
   await answer(0);await result('incorrect').waitFor();
   assert.match(await result('incorrect').locator('p').innerText(),hint);
   await checkCompleted(complete);
   assert.equal(await readBoard(),before,'incorrect or hint leaves bytes unchanged');
   await hit(retry);
   assert.equal(await submit.isDisabled(),true,'incorrect answer retry requires a new selection');
   await page.evaluate(()=>window.failIslandBoard=true);
   await answer(correct);await result('save-failed').waitFor();
   await checkCompleted(complete);
   assert.equal(await readBoard(),before,'quota failure leaves old v1 record intact');
   await page.evaluate(()=>window.failIslandBoard=false);
   await hit(retry);await hit(submit);
   await result('correct').waitFor();
   complete=[...complete,id];
   await checkCompleted(complete);
  }
  if(shots)await page.screenshot({path:join(shots,'island-learning-five-'+s.lang+'.png')});
  const all=await readBoard();
  await leave();await page.reload({waitUntil:'commit'});await enter();await open();
  assert.equal(await readBoard(),all,'five subjects survive returning through the launcher');
  await checkCompleted(complete);
  await leave();
  assert.deepEqual(await snapshot(),original);
  assert.deepEqual(errors,[]);
  if(s.lang==='en')assert.equal(assetRequests,0,'no WebGL must not try a model download');
  else assert(assetRequests>=1,'normal and 404 cases should request the model');
  await context.close();
  console.log('PASS real island learning board',s.lang,s.width,s.height,'five topics, old v1 3/5 -> 5/5, localized corrective hints, retry both after quota, reload, island payload unchanged, model request count',assetRequests);
 }
}finally{await browser?.close();await vite?.close();await rm(work,{recursive:true,force:true});}
