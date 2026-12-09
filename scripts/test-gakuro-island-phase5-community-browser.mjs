import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'phase5-daily-proof-'));
await mkdir(output,{recursive:true});
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'phase5-daily-proof',configureServer(s){
  s.middlewares.use('/daily-proof',async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/daily-proof',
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
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/daily-proof?lang='+caseId;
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
 const openSection=id=>act(calendar.locator('[data-festival-view='+id+']'));
 const closePlay=()=>act(calendar.locator('[data-festival-back]'));
 const submit=()=>act(calendar.locator('[data-festival-daily-submit]'));
 const next=()=>act(calendar.locator('[data-festival-again]'));
 const selector=(key,n)=>calendar.locator('[data-festival-'+key+'="'+n+'"]');
 await enter();await book();const before=await read();
 const plan=await page.evaluate(async({key})=>{
  const f=await import('/src/mini-games/gakuro-island/islandFestivalEvents.ts');
  const m=await import('/src/mini-games/gakuro-island/islandFestivalDailyRules.ts');
  const {day}=f.festivalDate(JSON.parse(localStorage.getItem(key)).state);
  return {gift:m.birthdayGift(day),album:m.anniversaryAlbum(day),shelf:m.merchantShelf(day).solution,
   trail:day%2?[13,14,10,6,5,1,2,3]:[13,14,15,11,7,6,2,3],cleanup:m.cleanupKinds(day),exercise:m.exerciseMoves(day),song:m.ensembleScore(day)};
 },{key});
 await openSection('daily');await act(select('birthday'));
 const wrap=async values=>{for(const [i,v] of values.entries())await act(selector('birthday-choice',i+','+v));};
 await wrap([(plan.gift[0]+1)%3,plan.gift[1],plan.gift[2]]);await submit();await result('retry').waitFor();
 assert.equal((await read()).inventory.festivalBirthdayGift,0);
 await next();await wrap(plan.gift);await civicScreenshot(context,page,output,'daily-birthday-gift-'+caseId);
 await submit();await result('recorded').waitFor();assert.equal((await read()).inventory.festivalBirthdayGift,1);
 await next();await wrap(plan.gift);await submit();await result('replayed').waitFor();assert.equal((await read()).inventory.festivalBirthdayGift,1);
 await closePlay();await act(select('anniversary'));
 for(const i of plan.album)await act(selector('photo',i));
 await submit();await result('recorded').waitFor();assert.equal((await read()).inventory.festivalMemoryAlbum,1);
 await closePlay();await openSection('visitors');await act(select('traveling-merchant'));await act(calendar.locator('[data-festival-visitor-talk]'));
 for(const [i,j] of plan.shelf.entries()){await act(selector('shelf',i));await act(selector('stock',j));}
 await submit();await result('recorded').waitFor();
 await closePlay();await act(select('wayfarer'));await act(calendar.locator('[data-festival-visitor-talk]'));
 assert(await selector('way',3).isDisabled());assert(await calendar.locator('[data-festival-daily-submit]').isDisabled());
 for(const n of plan.trail)await act(selector('way',n));
 await civicScreenshot(context,page,output,'daily-wayfarer-route-'+caseId);
 await submit();await result('recorded').waitFor();
 await closePlay();await openSection('daily');await act(select('clean-up'));
 for(const [i,n] of plan.cleanup.entries()){await act(selector('litter',i));await act(selector('bin',n));}
 await civicScreenshot(context,page,output,'daily-beach-clean-up-'+caseId);
 await submit();await result('recorded').waitFor();
 await closePlay();await act(select('exercise'));
 await act(calendar.locator('[data-festival-exercise-practice]'));await act(calendar.locator('[data-festival-exercise-start]'));
 for(const n of plan.exercise)await act(selector('motion-button',n));
 await submit();await result('recorded').waitFor();
 await closePlay();await act(select('ensemble'));
 for(const [i,j] of plan.song.entries()){await act(selector('song-cell',i));await act(selector('note',j));}
 await submit();await result('recorded').waitFor();
 assert.equal((await read()).coins,before.coins+21);assert.equal((await read()).clockMinutes,before.clockMinutes);
 await page.goto(url,{waitUntil:'domcontentloaded'});await enter();
 assert.equal((await read()).festivalJournal.stamps.length,7);
 await act(page.locator('[data-island-enter-home]'));
 await act(btn(/^(ビルド|Build)$/,page.locator('.island-home')));
 for(const [i,item] of ['festivalBirthdayGift','festivalMemoryAlbum'].entries()){
  const tile=page.locator('[data-home-tile="'+(i+1)+',2"]');
  await act(tile);await act(page.locator('[data-home-place='+item+']'));
  await tile.and(page.locator('[data-home-tile-kind='+item+']')).waitFor();
 }
 await act(btn(/^(室内を歩く|Walk|へやを あるく)$/,page.locator('.island-home')));
 if(!fallback)await page.locator('[data-island-home-renderer=webgl][data-island-home-festival-models*="festivalBirthdayGift"][data-island-home-festival-models*="festivalMemoryAlbum"]').waitFor();
 else for(const item of ['festivalBirthdayGift','festivalMemoryAlbum'])await page.locator('.island-home-map [data-home-tile-kind='+item+']').waitFor();
 await civicScreenshot(context,page,output,'daily-celebration-home-'+caseId);
 assert.deepEqual(errors,[]);
 console.log('PASS '+caseId+' daily events: seven games, replay guard, reward persistence and two physical keepsakes');
}finally{await browser?.close();await server.close();}
