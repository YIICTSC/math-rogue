import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const fixture='/fantasia-equipment-qa';
const out=process.env.FANTASIA_SHOTS;
if(out)await mkdir(out,{recursive:true});
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'fantasia-hands-entry',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-request-entry.tsx"></script>'));
  });
 }}]});
const launch={executablePath:process.env.CHROMIUM_PATH||undefined,
 args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_SERIAL_LIGHT==='1'?['--no-zygote','--disable-gpu','--disable-software-rasterizer','--single-process']:[])]};
let browser;
try{
 await server.listen();const url='http://127.0.0.1:'+server.httpServer.address().port+fixture;
 for(const [lang,width,height,touch] of [['ja',1200,760,false],['en',844,390,true],['hi',390,844,true]]){
  browser=await chromium.launch(launch);
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  await context.addInitScript(()=>{
   const key='gakuro-fantasia:save:v1';
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
    version:1,position:{x:0,z:17.4,yaw:0,pitch:-.1},view:'third',hero:'magic-akari',
    worldMinute:625,villageRequest:'inspected',discoveries:['inscription','lookout'],
   }));
  });
  const page=await context.newPage();page.setDefaultTimeout(28000);
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  const entry=page.locator('button[data-mini-game-id=GAKURO_FANTASIA]');
  await context.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/))/,route=>route.abort());
  const training=page.locator('[data-fantasia-training]');
  const title=page.locator('[data-fantasia-title]');
  const hit=el=>touch?el.tap():el.click();
  const attr=(name,value)=>page.locator(`[data-fantasia-training][data-training-${name}="${value}"]`).waitFor();
  const left=page.locator('[data-training-hand=left]'),right=page.locator('[data-training-hand=right]');
  const save=()=>page.evaluate(()=>localStorage.getItem('gakuro-fantasia:save:v1'));
  if(lang==='ja'){
   await page.goto(url,{waitUntil:'commit'});await page.locator('.mini-game-select-grid').waitFor();
   assert.equal(await entry.count(),0);
   await page.goto(url+'?direct',{waitUntil:'commit'});await page.locator('[data-fantasia-unavailable]').waitFor();
  }
  await page.goto(url+'?debug=1&lang='+lang,{waitUntil:'commit'});
  await hit(entry);await title.waitFor();
  const before=await save(),open=title.locator('[data-fantasia-open-training]');
  assert.equal(JSON.parse(before).worldMinute,625,'Protect a real preexisting v1 field save');
  const startTraining=async()=>{await hit(open);await attr('mode','brief');};
  const exit=async()=>{await hit(training.locator('[data-fantasia-training-exit]'));await title.waitFor();assert.equal(await save(),before);};
  await startTraining();
  const opt=training.locator('[data-training-hands-open]');
  const setup=training.locator('[data-training-hands-setup]');
  await hit(opt);await setup.waitFor();
  assert.match(await setup.innerText(),{ja:/この練習の間だけ/,en:/only for this practice/,hi:/あいだだけ/}[lang]);
  await setup.locator('select[data-training-equip=left]').selectOption(lang==='en'?'shield':'spark');
  await setup.locator('select[data-training-equip=right]').selectOption(lang==='en'?'spark':'shield');
  assert.equal(await training.getAttribute('data-training-tick'),'0','Setup cannot start combat early');
  if(out)await page.screenshot({path:join(out,'gakurodia-equipment-setup-'+lang+'.png')});
  await hit(setup.locator('[data-training-hands-start]'));
  await page.locator('[data-training-equipment=hands][data-training-mode=running]').waitFor();
  assert.equal(await left.getAttribute('data-training-hand-item'),lang==='en'?'shield':'spark');
  assert.equal(await right.getAttribute('data-training-hand-item'),lang==='en'?'spark':'shield');
  assert.equal(await training.locator('[data-training-action=spark]').count(),0);
  for(const control of [left,right]){
   const box=await control.boundingBox();assert(box&&box.height>=44&&box.y>=0&&box.y+box.height<=height+1&&box.width>=44);
  }
  const cdp=touch?await context.newCDPSession(page):null;
  const point=async el=>{const b=await el.boundingBox();assert(b);return{x:b.x+b.width*.5,y:b.y+b.height*.5,id:1};};
  if(touch){
   const shield=lang==='en'?left:right;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await point(shield)]});
   await attr('guarding','true');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
   await attr('guarding','false');
   const magic=lang==='en'?right:left;
   // A real touch cancellation must leave even the attack pointer safe for a later tap.
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await point(magic)]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
   // Fixed-step pure tests enforce the sub-frame case. Here a tick may already
   // have started the move, which is deliberately allowed to finish.
   await attr('player-phase','ready');
   if(await training.getAttribute('data-training-cast')==='false')await hit(magic);
   await attr('cast','true');
  }else{
   await page.keyboard.down('k');await attr('guarding','true');await page.keyboard.up('k');await attr('guarding','false');
   await page.keyboard.press('j');await attr('cast','true');await attr('player-phase','ready');
   await page.keyboard.down('k');await attr('guarding','true');
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await attr('mode','paused');
   await page.keyboard.up('k');
   await hit(training.getByRole('button',{name:'訓練を再開',exact:true}));await attr('mode','running');await attr('guarding','false');
  }
  if(out)await page.screenshot({path:join(out,'gakurodia-equipment-play-'+lang+'.png')});
  if(lang==='en'){
   await attr('outcome','try-again');await hit(training.getByRole('button',{name:'Try again',exact:true}));
   await attr('mode','running');await attr('cast','false');await attr('guarding','false');
   assert.equal(await training.getAttribute('data-training-equipment'),'hands');
   await hit(right);await attr('cast','true');
  }
  await exit();await startTraining();
  assert.equal(await training.getAttribute('data-training-equipment'),null);
  await hit(training.getByRole('button',{name:{ja:'訓練を始める',en:'Begin training',hi:'くんれんを はじめる'}[lang],exact:true}));
  await attr('mode','running');assert.equal(await left.count(),0);
  await hit(training.locator('[data-training-action=spark]'));await attr('cast','true');
  await exit();assert.deepEqual(errors,[]);
  console.log(`PASS ${lang}: real debug mini-game list, localized equipment, left/right, ${touch?'true touch cancellation':'keyboard and blur resume'}, exit/re-entry, unchanged vanilla action and save`);
  await context.close();await browser.close().catch(()=>{});browser=undefined;
 }
}finally{await browser?.close();await server.close();}
