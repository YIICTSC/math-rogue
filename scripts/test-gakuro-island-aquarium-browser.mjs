import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-observation-'));
await mkdir(output,{recursive:true});
const fixture='/museum-aquarium',saveKey='gakuro-island-save-v1';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-museum-observation',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
 await vite.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 const specs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,continued:/つづきから/,
   workshop:'工作台を開く',museum:'博物館に入る',fish:'魚の水族館',back:'展示室に戻る'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,continued:/Continue/,
   workshop:'Open workshop',museum:'Enter museum',fish:'Aquarium',back:'Back to gallery'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,continued:/つづきから/,
   workshop:'こうさくだいを ひらく',museum:'はくぶつかんに はいる',fish:'さかなの すいぞくかん',back:'てんじしつに もどる'},
 ];
 for(const spec of specs){
  if(process.env.AQUARIUM_CASE&&process.env.AQUARIUM_CASE!==spec.lang)continue;
  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja',locale:spec.lang==='en'?'en-US':'ja-JP'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(38000);
  const tap=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const b=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  try{
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'commit'});
   await page.evaluate(async key=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた'});
    const world=e.getIslandForState(s);
    const p=e.islandFacilityDoor(world,'facility-museum');
    if(!p)throw Error('Hall must be reachable');
    s.position={x:p.x,z:p.z};s.energy=13;s.coins=17;s.inventory.medaka=2;
    s.fishDonations={funa:true,ayu:true,dojo:true,saba:true,suzuki:true,hirame:true};
    localStorage.setItem(key,e.writeIslandSave(s));
   },saveKey);
   await page.reload();
   const enter=async()=>{
    await tap(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await tap(picker.getByRole('button',{name:spec.math,exact:true}));
    await tap(picker.getByRole('button',{name:spec.unit}).first());
    await tap(picker.getByRole('button',{name:spec.start}));
    await tap(b(spec.continued));await tap(page.locator('[data-island-facility-entry=facility-museum]'));
   };
   const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,saveKey);
   const stable=s=>{const {clockMinutes,seasonalPickups,...rest}=s;return rest;};
   await enter();
   const hall=page.locator('[data-island-museum]'),opener=hall.locator('[data-aquarium-lab-open]');
   assert.equal(await opener.count(),0);await tap(b(spec.fish));
   await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.residentProgression?.playedDays===1,saveKey);
   const before=await save();
   await tap(opener);
   const lab=page.locator('[data-aquarium-lab]');await lab.waitFor();
   assert(await lab.locator('h3').evaluate(el=>document.activeElement===el));
   const at=()=>hall.getAttribute('data-museum-position');
   const position=await at();
   await page.keyboard.press('ArrowUp');assert.equal(await at(),position);
   const fish=id=>lab.locator('[data-aquarium-fish="'+id+'"]');
   const available=id=>fish(id).getAttribute('data-available');
   assert.equal(await available('ayu'),'true');assert.equal(await available('saba'),'true');assert.equal(await available('suzuki'),'false');
   assert.equal(await fish('medaka').count(),0);
   const set=async type=>{const button=lab.locator('[data-aquarium-setting="'+type+'"]');const bounds=await button.boundingBox();
    assert(bounds&&bounds.height>=44);await tap(button);assert.equal(await button.getAttribute('aria-pressed'),'true');};
   await set('daytime-false');await set('warm-false');await set('wet-true');
   assert.equal(await available('ayu'),'false');assert.equal(await available('saba'),'false');assert.equal(await available('suzuki'),'true');
   assert.equal(await available('hirame'),'true');assert.equal(await available('dojo'),'true');
   for(const tank of ['river','sea'])assert.equal(await lab.locator('[data-aquarium-tank='+tank+'] [data-aquarium-count]').textContent(),'2');
   const snow=lab.locator('[data-aquarium-setting=wet-true]');
   if(spec.lang==='ja')await snow.hover();
   assert.equal(await snow.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(36, 93, 88)');
   if(process.env.QA_OUTPUT){
    await lab.locator('h3').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'aquarium-controls-'+spec.lang+'.png')});
    await fish('dojo').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'aquarium-conditions-'+spec.lang+'.png')});
   }
   const after=await save();
   assert.deepEqual(stable(after),stable(before));assert(Math.abs(after.clockMinutes-before.clockMinutes)<3);
   if(spec.lang==='ja')await page.keyboard.press('Escape');else await tap(b(spec.back));
   await lab.waitFor({state:'detached'});
   await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-aquarium-lab-open'));
   await tap(opener);assert.equal(await available('ayu'),'true');assert.equal(await available('suzuki'),'false');
   assert.deepEqual(stable(await save()),stable(before));assert.deepEqual(errors,[]);
   console.log('PASS aquarium '+spec.lang+' '+spec.width+'×'+spec.height+': real room, condition controls and focus, unchanged save/clock, no spoilers.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
