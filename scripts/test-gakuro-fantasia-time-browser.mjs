import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import sharp from 'sharp';

const saveKey='gakuro-fantasia:save:v1',fixture='/fantasia-clock',shotDir=process.env.FANTASIA_SHOTS;
const server=await createServer({configFile:false,cacheDir:'tmp/vite-fantasia-time',appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},
 server:{host:'127.0.0.1',port:4191,hmr:false,watch:null},plugins:[{name:'fantasia-time-fixture',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const base='http://127.0.0.1:'+server.httpServer.address().port+fixture,errors=[];
 if(shotDir)await fs.mkdir(shotDir,{recursive:true});
 const read=(page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
 const button=(page,name)=>page.getByRole('button',{name,exact:true});
 const world=page=>page.locator('.gf-world');
 const observed=page=>world(page).evaluate(e=>({minute:Number(e.dataset.fantasiaTime),z:Number(e.dataset.fantasiaZ),phase:e.dataset.fantasiaPhase,weather:e.dataset.fantasiaWeather}));
 const clock=page=>page.locator('[data-fantasia-clock]');
 const waitTime=(page,limit)=>page.waitForFunction(n=>Number(document.querySelector('.gf-world')?.dataset.fantasiaTime)>n,limit);
 const open=async (lang,minute,geometry={viewport:{width:1200,height:760}},seed=true)=>{
  const page=await browser.newPage(geometry);page.setDefaultTimeout(30000);
  page.on('pageerror',e=>errors.push(String(e.message)));
  page.on('console',m=>{ if(m.type()==='error'&&/three|shader/i.test(m.text()))errors.push(m.text()); });
  if(seed) await page.addInitScript(({key,minute})=>{
   if(localStorage.getItem(key))return;
   const save={version:1,position:{x:0,z:23,yaw:0,pitch:.08},view:'third'};
   if(minute!==null)save.worldMinute=minute;
   localStorage.setItem(key,JSON.stringify(save));
  },{key:saveKey,minute});
  const labels=lang==='ENGLISH'?{continue:'Continue',start:'New game'}:lang==='HIRAGANA'?{continue:'つづきから',start:'はじめから'}:{continue:'続きから',start:'はじめから'};
  await page.goto(base+'?locale='+lang,{waitUntil:'domcontentloaded'});
  await button(page,seed?labels.continue:labels.start).click();
  await page.getByTestId('gakuro-fantasia-canvas').waitFor();
  await clock(page).waitFor();
  return page;
 };
 const snap=async(page,name)=>{
  const png=await page.screenshot(shotDir?{path:shotDir+'/'+name+'.png'}:{});
  const {width,height}=await sharp(png).metadata();
  const {channels}=await sharp(png).stats();
  const light=channels.slice(0,3).reduce((sum,c)=>sum+c.mean,0)/3;
  const track=await sharp(png).extract({left:Math.floor(width*.46),top:Math.floor(height*.59),
    width:Math.floor(width*.07),height:Math.floor(height*.16)}).png().toBuffer();
  const path=await sharp(track).stats();
  return {light,path:path.channels.slice(0,3).reduce((sum,c)=>sum+c.mean,0)/3};
 };

 const legacy=await open('JAPANESE',null);
 const first=await observed(legacy);
 assert(first.minute>=600&&first.minute<625);
 assert.match(await clock(legacy).textContent(),/昼.*晴れ/);
 const day=await snap(legacy,'gakurodia-day-desktop');
 await legacy.keyboard.down('w');
 await legacy.waitForFunction(()=>Number(document.querySelector('.gf-world')?.dataset.fantasiaZ)<22.4);
 await legacy.keyboard.up('w');
 await legacy.keyboard.press('Escape');
 await legacy.getByRole('dialog').waitFor();
 const paused=await observed(legacy);
 const saved=await read(legacy);
 assert.equal(saved.version,1);
 assert(Math.abs(saved.worldMinute-paused.minute)<1);
 await legacy.waitForTimeout(950);
 assert.deepEqual(await observed(legacy),paused);
 await button(legacy,'探索を再開').click();
 await waitTime(legacy,paused.minute+2);
 // Exercise the visibility handler deterministically even in a single-window CI browser.
 await legacy.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  document.dispatchEvent(new Event('visibilitychange'));
 });
 const beforeHidden=await observed(legacy);
 await legacy.waitForTimeout(800);
 assert.deepEqual(await observed(legacy),beforeHidden);
 await legacy.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
 await waitTime(legacy,beforeHidden.minute+2);
 await button(legacy,'保存').click();
 const beforeReload=await read(legacy);
 await legacy.reload(); await button(legacy,'続きから').click(); await clock(legacy).waitFor();
 const restored=await observed(legacy);
 assert(restored.minute>=beforeReload.worldMinute&&restored.minute<beforeReload.worldMinute+24);
 assert(Math.abs(restored.z-beforeReload.position.z)<.1);
 await legacy.close();

 const clouds=await open('JAPANESE',719);
 await clouds.waitForFunction(()=>document.querySelector('.gf-world')?.dataset.fantasiaWeather==='cloudy');
 await clock(clouds).getByText(/曇り/).waitFor();
 await clouds.close();
 const change=await open('JAPANESE',1063);
 await change.waitForFunction(()=>document.querySelector('.gf-world')?.dataset.fantasiaPhase==='dusk');
 await clock(change).getByText(/夕/).waitFor();
 await change.close();

 const duskPage=await open('JAPANESE',1128);
 assert.match(await clock(duskPage).textContent(),/夕.*晴れ/);
 const dusk=await snap(duskPage,'gakurodia-dusk-desktop');
 await duskPage.close();

 const nightPage=await open('JAPANESE',1340);
 assert.match(await clock(nightPage).textContent(),/夜/);
 const night=await snap(nightPage,'gakurodia-night-desktop');
 assert(day.light>night.light+22&&dusk.light>night.light+12);
 assert(night.path>33,'night still leaves the player/ground legible '+JSON.stringify(night));
 await nightPage.close();

 const phone=await open('ENGLISH',1500,{viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 assert.match(await clock(phone).textContent(),/Night.*Mist/);
 await snap(phone,'gakurodia-mist-mobile');
 const beforePause=await observed(phone);
 await button(phone,'Pause').tap();
 await phone.getByRole('dialog').waitFor();
 const phoneStopped=await observed(phone);
 assert(phoneStopped.minute>=beforePause.minute);
 await phone.waitForTimeout(500);
 assert.deepEqual(await observed(phone),phoneStopped);
 await button(phone,'Resume exploration').tap();
 await waitTime(phone,phoneStopped.minute+2);
 await phone.close();

 const invalid=await open('HIRAGANA','bad');
 assert.match(await clock(invalid).textContent(),/ひる.*はれ/);
 assert((await observed(invalid)).minute>=600 && (await observed(invalid)).minute<625);
 await invalid.close();
 const newGame=await open('JAPANESE',null,undefined,false);
 assert((await observed(newGame)).minute>=600 && (await observed(newGame)).minute<625);
 await newGame.close();
 assert.deepEqual(errors,[]);
 console.log('PASS: live WebGL light/weather and contrast, phase transition, new/legacy/invalid save, clock restores and freezes in pause/hidden, actual movement and touch, Japanese/English/Hiragana',JSON.stringify({day,dusk,night}));
}finally{await browser?.close();await server.close();}
