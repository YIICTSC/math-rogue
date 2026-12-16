import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-villa-visit-'));
await mkdir(output,{recursive:true});
const villaId='facility-villa-yuzuha';
const path='/island-villa-visit',key='gakuro-island-save-v1',at=Date.parse('2026-12-05T11:00:00+09:00');
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-villa-visit',configureServer(vite){
  vite.middlewares.use(path,async(_req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end(await vite.transformIndexHtml(path,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island-clinic.tsx"></script>'));});
 }}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const context=await browser.newContext({locale:'ja-JP',timezoneId:'Asia/Tokyo',viewport:{width:1120,height:760}});
 const page=await context.newPage();page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE',e.message);});
 const address='http://127.0.0.1:'+server.httpServer.address().port+path;
 await page.clock.setFixedTime(at);await page.goto(address,{waitUntil:'commit'});
 const plot=await page.evaluate(async({key,at,low,villaId})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),a=await import('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts'),r=await import('/src/mini-games/gakuro-island/farmCatalog.ts');
  const studio=await import('/src/mini-games/gakuro-island/islandDesignStudio.ts');
  const s=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},at);
  const w=e.getIslandForState(s),h=w.entities.find(x=>x.id==='hall'),p=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1);
  s.position={x:p.x,z:p.z};s.coins=105;s.energy=17;s.gathered=Object.fromEntries(w.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1]));s.recipeJournal={version:1,made:r.DISH_IDS.slice(0,6)};
  let plan=studio.newStudio();plan=studio.studioPlace(plan,'flower',16);plan=studio.studioPlace(plan,'rug',7);
  if(!studio.saveStudio(s,'yuzuha',null,{...plan,finished:true,options:{...plan.options,wall:1,garden:1,weather:2}}))throw Error('design save not staged');
  const plot=a.listConstructionParcels(s,villaId).find(p=>a.prepareFacilityConstruction(s,a.constructionChoice(s,villaId,p.lot)).code==='built');
  if(!plot)throw Error('safe building lot missing');
  localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');return plot;
 },{key,at,low:process.env.VILLA_LOW==='1',villaId});
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
 const resume=async()=>{
  await page.reload({waitUntil:'commit'});const picker=page.locator('[data-island-problem-entry]');
  await picker.getByRole('button',{name:'計算',exact:true}).click();
  await picker.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
  await picker.getByRole('button',{name:/この条件で開始/}).click();
  await page.getByRole('button',{name:/つづきから/}).click();
  await page.locator('[data-island-phase=field]').waitFor();
 };
 await resume();console.log('Vacation villa field resumed');
 await page.getByRole('button',{name:'工作台を開く',exact:true}).click();
 await page.locator('[data-island-interior=workshop] [data-island-service=construction]').filter({visible:true}).click();
 await page.locator('[data-open-island-construction]').click();
 const planner=page.locator('[data-island-construction]');
 await planner.locator('[data-construction-facility]').selectOption(villaId);
 await planner.locator('[data-construction-plot]').selectOption(String(plot.lot));
 await planner.locator('[data-construction-confirm]').click();
 await planner.locator('[data-construction-result=built]').waitFor();
 assert.equal((await read()).facilityConstruction.lots[villaId],plot.lot);
 await planner.locator('[data-construction-back]').click();await page.locator('.island-sheet > header > button').click();
 await walkToIslandFacility(page,villaId);
 if(process.env.VILLA_SCREEN==='1')await page.screenshot({path:join(output,'villa-map.png')});
 const door=page.locator('[data-island-facility-entry='+villaId+']'),room=page.locator('[data-vacation-villa='+villaId+']'),editor=page.locator('[data-island-design-studio]');
 await door.click();await room.locator('[data-villa-published=true]').waitFor();const before=await read();
 await room.locator('[data-vacation-reaction]').click();await room.getByRole('status').getByText(/花をながめながら/).waitFor();
 await room.getByRole('button',{name:'庭を見る',exact:true}).click();
 if(process.env.VILLA_SCREEN==='1')await page.screenshot({path:join(output,'villa-garden.png')});
 await room.locator('[data-vacation-design]').click();await editor.locator('[data-studio-remodel]').click();
 await editor.getByRole('button',{name:'室内',exact:true}).click();
 await editor.getByRole('combobox',{name:'壁',exact:true}).selectOption('2');
 await editor.getByRole('button',{name:'別荘に戻る',exact:true}).click();
 await room.locator('[data-villa-published=true]').waitFor();
 if(process.env.VILLA_SCREEN==='1')await page.screenshot({path:join(output,'villa-indoor.png')});
 await room.getByRole('button',{name:'南',exact:true}).click();await door.waitFor();
 const after=await read();assert.deepEqual(after.position,{x:plot.x,z:plot.z+1});
 for(const k of ['coins','energy','inventory','facilityConstruction'])assert.deepEqual(after[k],before[k],k);
 await resume();await door.click();await room.locator('[data-villa-published=true]').waitFor();
 const presets=await page.evaluate(async key=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts'),s=await import('/src/mini-games/gakuro-island/islandDesignStudio.ts');
  const island=e.readIslandSave(localStorage.getItem(key));
  return [s.readStudio(island,'yuzuha').plan.options.wall,s.publishedStudio(island,'yuzuha').options.wall];
 },key);
 assert.deepEqual(presets,[2,1]);assert.deepEqual(errors,[]);
 console.log('PASS real construction, walk, villa indoors/garden, reaction, remodel, physical exit, and reload.');
}finally{await browser?.close();await server.close();}
