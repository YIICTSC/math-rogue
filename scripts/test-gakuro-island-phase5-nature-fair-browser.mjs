import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {civicScreenshot,disableCivicWebgl} from './fixtures/island-civic-room-proof.mjs';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'phase5-nature-proof-'));
await mkdir(output,{recursive:true});
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'phase5-nature-proof',configureServer(s){
  s.middlewares.use('/nature-proof',async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/nature-proof',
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
 const url='http://127.0.0.1:'+server.httpServer.address().port+'/nature-proof?lang='+caseId;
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
 const again=()=>act(calendar.locator('[data-festival-again]'));
 const month=n=>act(calendar.locator('[data-festival-month="'+n+'"]'));
 const closePlay=()=>act(calendar.locator('[data-festival-back]'));
 const submit=()=>act(calendar.locator('[data-festival-nature-submit]'));
 await enter();await book();const before=await read();
 const plan=await page.evaluate(async({key})=>{
  const f=await import('/src/mini-games/gakuro-island/islandFestivalEvents.ts');
  const n=await import('/src/mini-games/gakuro-island/islandFestivalNatureRules.ts');
  const {day}=f.festivalDate(JSON.parse(localStorage.getItem(key)).state);
  return {beds:n.springBeds(day),leaves:n.autumnOrder(day),snow:n.snowTargets(day)};
 },{key});
 await act(calendar.locator('[data-festival-view=year]'));await month(3);await act(select('spring-flowers'));
 const plant=async(values)=>{for(const [i,seed] of values.entries()){
  await act(calendar.locator('[data-festival-flower-bed="'+i+'"]'));
  await act(calendar.locator('[data-festival-plant="'+seed+'"]'));
 }};
 await plant([plan.beds[1],plan.beds[0],plan.beds[2]]);await submit();await result('retry').waitFor();
 assert.equal((await read()).inventory.festivalSpringPlanter,0);
 await again();await plant(plan.beds);await civicScreenshot(context,page,output,'nature-flower-bed-'+caseId);
 await submit();await result('recorded').waitFor();
 assert.equal((await read()).inventory.festivalSpringPlanter,1);
 await again();await plant(plan.beds);await submit();await result('replayed').waitFor();
 assert.equal((await read()).inventory.festivalSpringPlanter,1);
 await closePlay();await month(11);await act(select('autumn'));
 const leaf=n=>act(calendar.locator('[data-festival-leaf="'+n+'"]'));
 for(const n of plan.leaves.slice().reverse())await leaf(n);
 await submit();await result('retry').waitFor();await again();
 for(const n of plan.leaves)await leaf(n);
 await civicScreenshot(context,page,output,'nature-autumn-album-'+caseId);
 await submit();await result('recorded').waitFor();assert.equal((await read()).inventory.festivalMapleStand,1);
 await closePlay();await month(1);await act(select('snow'));
 await submit();await result('retry').waitFor();await again();
 for(const key of ['body','head'])for(let i=1;i<plan.snow[key];i++)await act(calendar.locator('[data-festival-snow-roll='+key+']'));
 await submit();await result('recorded').waitFor();
 await calendar.locator('[data-festival-snow-complete]').waitFor();
 await civicScreenshot(context,page,output,'nature-snowman-'+caseId);
 assert.equal((await read()).coins,before.coins+9);assert.equal((await read()).clockMinutes,before.clockMinutes);
 await page.goto(url,{waitUntil:'domcontentloaded'});await enter();
 await act(page.locator('[data-island-enter-home]'));
 await act(btn(/^(ビルド|Build)$/,page.locator('.island-home')));
 for(const [i,item] of ['festivalSpringPlanter','festivalMapleStand','festivalSnowFriend'].entries()){
  const tile=page.locator('[data-home-tile="'+(i+1)+',2"]');
  await act(tile);await act(page.locator('[data-home-place='+item+']'));
  await tile.and(page.locator('[data-home-tile-kind='+item+']')).waitFor();
 }
 await act(btn(/^(室内を歩く|Walk|へやを あるく)$/,page.locator('.island-home')));
 if(!fallback)await page.locator('[data-island-home-renderer=webgl][data-island-home-festival-models*="festivalSpringPlanter"][data-island-home-festival-models*="festivalMapleStand"][data-island-home-festival-models*="festivalSnowFriend"]').waitFor();
 else for(const item of ['festivalSpringPlanter','festivalMapleStand','festivalSnowFriend'])await page.locator('.island-home-map [data-home-tile-kind='+item+']').waitFor();
 await civicScreenshot(context,page,output,'nature-home-'+caseId);
 assert.deepEqual(errors,[]);console.log('PASS '+caseId+' three seasons: matching, spatial filing, shape adjustment, replay, two new and one existing seasonal home décor rewards');
}finally{await browser?.close();await server.close();}
