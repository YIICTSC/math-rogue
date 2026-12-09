import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'phase5-harbor-proof-'));
await mkdir(output,{recursive:true});
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'phase5-harbor-proof',configureServer(s){
  s.middlewares.use('/harbor-proof',async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/harbor-proof',
    '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const key='gakuro-island-save-v1',now=Date.parse('2026-08-05T10:00:00+09:00');
 const caseId=process.env.FESTIVAL_CASE??'ja',touch=caseId!=='ja';
 const dims=caseId==='en'?{width:390,height:844}:caseId==='hi'?{width:844,height:390}:{width:1200,height:760};
 const context=await browser.newContext({viewport:dims,hasTouch:touch,timezoneId:'Asia/Tokyo'});
 await disableCivicWebgl(context);
 const page=await context.newPage();page.setDefaultTimeout(45000);
 const fallback=process.env.CIVIC_FALLBACK==='1';
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(now);
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/harbor-proof?lang='+caseId;
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.evaluate(async({now,key})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
  const state=e.createIsland({seed:'ribbon-river',mode:'real',name:'祭の島',playerName:'旅人',avatar:'magic-minato'},now);
  const {RETAIL_FURNITURE}=await import('/src/mini-games/gakuro-island/islandRetailData.ts');
  const {FESTIVAL_FURNITURE_IDS}=await import('/src/mini-games/gakuro-island/islandFestivalFurniture.ts');
  if(FESTIVAL_FURNITURE_IDS.some(id=>Object.hasOwn(RETAIL_FURNITURE,id)))throw Error('Seasonal rewards must not be in the ordinary shop');
  state.position=h.homeEntrance(state);state.coins=17;state.inventory.lantern=1;
  localStorage.setItem(key,e.writeIslandSave(state));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',touchQuality());
  function touchQuality(){return matchMedia('(pointer:coarse)').matches?'low':'normal';}
 },{now,key});
 const act=l=>touch?l.tap():l.click(),btn=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'});
 const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,key);
 const enter=async()=>{
  await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
  const p=page.locator('[data-island-problem-entry]');
  await act(btn(/^(?:計算|けいさん|Math)$/,p));await act(btn(/1(?:けた|ケタ)のたし算|Math G1: Addition and Subtraction/,p).first());
  await act(btn(/この条件で開始|この\s*じょうけんで\s*(?:はじめる|かいし)|Start with These Settings/,p));await act(btn(/つづきから|Continue/));
 };
 const book=async()=>{
  await act(btn(/^(アイランドノート|Island notebook)$/));
  await act(btn(/^(島の行事カレンダー|Island event calendar|しまの ぎょうじ カレンダー)$/));
 };
 const calendar=page.locator('[data-island-festival]'),select=id=>calendar.locator('[data-festival-event='+id+']');
 const result=code=>calendar.locator('[data-festival-result='+code+']');
 const playAgain=()=>act(calendar.locator('[data-festival-again]'));
 const view=id=>act(calendar.locator('[data-festival-view='+id+']'));
 const month=n=>act(calendar.locator('[data-festival-month="'+n+'"]'));
 const closePlay=()=>act(calendar.locator('[data-festival-back]'));
 const submit=()=>act(calendar.locator('[data-festival-harbor-submit]'));
 await enter();await book();const before=await read();
 const plan=await page.evaluate(async({key})=>{
  const f=await import('/src/mini-games/gakuro-island/islandFestivalEvents.ts');
  const h=await import('/src/mini-games/gakuro-island/islandFestivalHarborRules.ts');
  const {day}=f.festivalDate(JSON.parse(localStorage.getItem(key)).state),shells=h.shellChallenge(day);
  return {melon:h.melonChallenge(day),wrongShell:shells.cards.find(c=>c.pattern===shells.targetPattern&&c.silhouette!==shells.targetSilhouette).slot,correctShell:shells.matches[0],bite:h.fishingBite(day)};
 },{key});
 await view('year');await month(6);await act(select('watermelon'));
 const cut=n=>act(calendar.locator('[data-festival-cut="'+n+'"]'));
 const serve=async()=>{for(let i=0;i<plan.melon.visitors;i++)for(let n=0;n<plan.melon.perGuest;n++)await act(calendar.locator('[data-festival-serve="'+i+'"]'));};
 await calendar.locator('[data-festival-furniture-reward=festivalMelonStand]').waitFor();
 await cut(plan.melon.answer);await submit();await result('retry').waitFor();
 assert.equal((await read()).inventory.festivalMelonStand,0);
 await playAgain();await cut(plan.melon.answer);await serve();
 await civicScreenshot(context,page,output,'summer-harbor-melon-'+caseId);
 await page.evaluate(k=>{
  const save=Storage.prototype.setItem;window.restoreHarbor=()=>{Storage.prototype.setItem=save;};
  Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.festivalJournal?.stamps.includes('watermelon'))throw new DOMException('Proof','QuotaExceededError');return save.call(this,key,value);};
 },key);
 await submit();await result('save-failed').waitFor();
 assert.equal((await read()).coins,17);assert.equal((await read()).inventory.festivalMelonStand,0);
 await page.evaluate(()=>window.restoreHarbor());await act(calendar.locator('[data-festival-save-retry]'));await result('recorded').waitFor();
 await playAgain();await cut(plan.melon.answer);await serve();await submit();await result('replayed').waitFor();
 assert.equal((await read()).inventory.festivalMelonStand,1);assert.equal((await read()).coins,20);
 await closePlay();await month(7);await act(select('sea-opening'));
 const shell=n=>act(calendar.locator('[data-festival-shell="'+n+'"]'));
 await shell(plan.wrongShell);await submit();await result('retry').waitFor();assert.equal((await read()).inventory.festivalTideFrame,0);
 await playAgain();await shell(plan.correctShell);await civicScreenshot(context,page,output,'summer-harbor-shell-'+caseId);
 await submit();await result('recorded').waitFor();assert.equal((await read()).inventory.festivalTideFrame,1);
 await closePlay();await view('daily');await act(select('fishing'));
 const cast=()=>act(calendar.locator('[data-festival-cast]'));
 const watch=()=>act(calendar.locator('[data-festival-watch]'));
 await cast();await submit();await result('retry').waitFor();
 await playAgain();await cast();for(let i=0;i<plan.bite;i++)await watch();
 await calendar.locator('[data-festival-float=dip]').waitFor();await submit();await result('recorded').waitFor();
 await closePlay();await view('year');await month(8);await act(select('fireworks'));
 const notes=await calendar.locator('.gf-festival-pattern li').allTextContents();assert.equal(notes.length,5);
 await act(calendar.locator('[data-festival-start]'));
 const choices=await calendar.locator('[data-festival-input]').allTextContents();
 for(const n of notes)await act(calendar.locator('[data-festival-input="'+[2,0,1][choices.findIndex(x=>x.trim()===n.trim())]+'"]'));
 await result('recorded').waitFor();await civicScreenshot(context,page,output,'summer-harbor-fireworks-'+caseId);
 assert.equal((await read()).clockMinutes,before.clockMinutes);assert.equal((await read()).coins,29);
 await page.goto(url,{waitUntil:'domcontentloaded'});await enter();
 await act(page.locator('[data-island-enter-home]'));
 await act(btn(/^(ビルド|Build)$/,page.locator('.island-home')));
 for(const [n,item] of ['festivalMelonStand','festivalTideFrame','festivalFireworkFrame'].entries()){
  const tile=page.locator('[data-home-tile="'+(n+1)+',2"]');
  await act(tile);await act(page.locator('[data-home-place='+item+']'));
  await tile.and(page.locator('[data-home-tile-kind='+item+']')).waitFor();
 }
 await act(btn(/^(室内を歩く|Walk|へやを あるく)$/,page.locator('.island-home')));
 if(!fallback)await page.locator('[data-island-home-renderer=webgl][data-island-home-festival-models*="festivalMelonStand"][data-island-home-festival-models*="festivalTideFrame"][data-island-home-festival-models*="festivalFireworkFrame"]').waitFor();
 else for(const item of ['festivalMelonStand','festivalTideFrame','festivalFireworkFrame'])await page.locator('.island-home-map [data-home-tile-kind='+item+']').waitFor();
 await civicScreenshot(context,page,output,'summer-harbor-home-'+caseId);
 await page.goto(url,{waitUntil:'domcontentloaded'});await enter();
 await act(page.locator('[data-island-enter-home]'));
 for(const [n,item] of ['festivalMelonStand','festivalTideFrame','festivalFireworkFrame'].entries()){
  const placed=(await read()).homeFurnishings.find(f=>f.item===item);
  assert.deepEqual(placed,{item,x:n+1,z:2,rotation:0});
 }
 assert.deepEqual(errors,[]);console.log('PASS '+caseId+' harbor: game diversity, failed award/save retry, replay protection, visual design, three physical furnishings after reopen');
}finally{await browser?.close();await server.close();}
