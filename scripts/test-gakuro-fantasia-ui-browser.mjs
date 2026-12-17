import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const key='gakuro-fantasia:save:v1';
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'fantasia-ui-fixture',configureServer(s){
    s.middlewares.use('/fantasia-ui',async(_req,res)=>{
      res.setHeader('Content-Type','text/html');
      res.end(await s.transformIndexHtml('/fantasia-ui','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-fantasia-ui.tsx"></script>'));
    });
  }}]});
let browser;
try {
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const base='http://127.0.0.1:'+server.httpServer.address().port+'/fantasia-ui';
 const errors=[];
 const install=page=>{page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));};
 const button=(page,name)=>page.getByRole('button',{name,exact:true});
 const save=async page=>await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const canvas=page=>page.getByTestId('gakuro-fantasia-canvas');
 const distance=(a,b)=>Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z);
 const shots=process.env.FANTASIA_SHOTS;
 if(shots) await fs.mkdir(shots,{recursive:true});
 const shot=async(page,name)=>{if(shots) await page.screenshot({path:shots+'/'+name+'.png'});};
 const titleArt=page=>page.locator('[data-gakurodia-title-art]');
 const checkTitle=async(page,{withArt=true}={})=>{
   await page.getByRole('heading',{name:'Gakurodia',exact:true}).waitFor();
   if(withArt)await page.waitForFunction(()=>{const e=document.querySelector('[data-gakurodia-title-art]');return e?.complete&&e.naturalWidth>=1200;});
   else await titleArt(page).waitFor({state:'hidden'});
   assert.equal(await titleArt(page).getAttribute('alt'),'');
   assert.equal(await page.locator('[data-fantasia-open-training]').count(),1);
   const boxes=await page.locator('.gf-title h1,.gf-title-menu > button,.gf-hero-menu > summary').evaluateAll(els=>els.map(e=>{
     const b=e.getBoundingClientRect();return {title:e.tagName==='H1',text:e.textContent,left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height,w:innerWidth,h:innerHeight};
   }));
   assert(boxes.every(b=>b.left>=0&&b.top>=0&&b.right<=b.w+1&&b.bottom<=b.h+1),JSON.stringify(boxes));
   assert(boxes.every(b=>b.title||(b.width>=44&&b.height>=44)),JSON.stringify(boxes));
 };
 const pc=await browser.newPage({viewport:{width:1280,height:800}});
 install(pc);
 await pc.goto(base);
 await button(pc,'はじめから').waitFor();
 await checkTitle(pc);
 assert(await button(pc,'続きから').isDisabled());
 await shot(pc,'title');
 await button(pc,'はじめから').click(); await canvas(pc).waitFor(); await button(pc,'保存').click();
 const start=await save(pc); assert.equal(start.version,1); assert.equal(start.view,'third');
 const compass=pc.locator('.gf-wayfinder');
 const compassHeading=()=>compass.evaluate(el=>Number(el.style.getPropertyValue('--gf-heading')));
 assert(Number.isFinite(await compassHeading()));
 const initialHeading=await compassHeading();
 await shot(pc,'desktop-third-person');
 await canvas(pc).focus();
 await pc.keyboard.down('Shift');
 await pc.keyboard.down('w');
 await pc.locator('[data-fantasia-sprinting="true"]').waitFor();
 await pc.waitForTimeout(300);
 await pc.keyboard.up('w');
 await pc.keyboard.up('Shift');
 await pc.keyboard.press('Space');
 await pc.locator('[data-fantasia-grounded="false"]').waitFor();
 await pc.mouse.move(590,375); await pc.mouse.down(); await pc.mouse.move(655,380,{steps:4}); await pc.mouse.up();
 await pc.waitForFunction(before=>Math.abs(Number(document.querySelector('.gf-wayfinder')?.style.getPropertyValue('--gf-heading'))-before)>1,initialHeading);
 await pc.keyboard.press('f');
 await pc.getByText('一人称',{exact:true}).waitFor();
 await button(pc,'保存').click();
 const moved=await save(pc); assert(distance(start,moved)>.2); assert(Math.abs(start.position.yaw-moved.position.yaw)>.02); assert.equal(moved.view,'first');
 await shot(pc,'desktop-first-person');
 await button(pc,'タイトルへ戻る').click();
 assert(await button(pc,'続きから').isEnabled());
 const beforeCancel=await save(pc);
 assert.deepEqual(beforeCancel.position,moved.position);
 await button(pc,'はじめから').click();
 await button(pc,'キャンセル').click();
 assert.deepEqual(await save(pc),beforeCancel);
 await pc.reload();
 await button(pc,'続きから').click();
 await pc.getByText('一人称',{exact:true}).waitFor();
 await button(pc,'保存').click();
 assert(distance(await save(pc),moved)<.1);
 await button(pc,'タイトルへ戻る').click(); await button(pc,'戻る').click();
 await button(pc,'Open Fantasia again').waitFor();
 await pc.close();
 const phone=await browser.newPage({viewport:{width:800,height:390},hasTouch:true,isMobile:true});
 install(phone);
 await phone.goto(base+'?locale=ENGLISH');
 await checkTitle(phone); await shot(phone,'title-landscape');
 await button(phone,'New game').click(); await canvas(phone).waitFor();
 await button(phone,'Save').tap();
 const touchStart=await save(phone);
 const stick=await phone.locator('.gf-stick').boundingBox(), look=await phone.locator('.gf-look').boundingBox();
 assert(stick && look);
 const cdp=await phone.context().newCDPSession(phone);
 const p1={x:stick.x+stick.width*.70,y:stick.y+stick.height*.27,id:1};
 const p2={x:look.x+look.width*.6,y:look.y+look.height*.5,id:2};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p1,p2]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[p1,{...p2,x:p2.x+65}]});
 await phone.waitForTimeout(550);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await button(phone,'Save').tap();
 const touchMoved=await save(phone); assert(distance(touchStart,touchMoved)>.2); assert(Math.abs(touchStart.position.yaw-touchMoved.position.yaw)>.02);
 await phone.waitForTimeout(250); await button(phone,'Save').tap();
 assert(distance(touchMoved,await save(phone))<.1,'touch release prevents drift');
 await button(phone,'Jump').tap(); await button(phone,'Switch view').tap();
 await phone.getByText('First person',{exact:true}).waitFor();
 await shot(phone,'mobile-landscape');
 await phone.setViewportSize({width:320,height:568});
 const controlBounds=await phone.locator('.gf-hud button,.gf-touch button,.gf-stick').evaluateAll(nodes=>nodes.map(e=>{
   const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height};
 }));
 assert(controlBounds.every(b=>b.w>=44&&b.h>=44&&b.x>=0&&b.y>=0&&b.x+b.w<=321&&b.y+b.h<=569));
 await shot(phone,'mobile-portrait');
 await phone.close();
 const fallback=await browser.newPage({viewport:{width:320,height:568}});
 install(fallback);
 await fallback.addInitScript(key=>{
   localStorage.setItem(key, JSON.stringify({version:1,position:{x:1,z:2,yaw:0,pitch:0},view:'third'}));
   const getContext=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...args){return String(kind).includes('webgl')?null:getContext.call(this,kind,...args);};
 },key);
 await fallback.goto(base+'?locale=HIRAGANA');
 await checkTitle(fallback); await shot(fallback,'title-portrait');
 await button(fallback,'つづきから').click();
 await fallback.getByRole('heading',{name:'3Dがめんを ひらけませんでした'}).waitFor();
 assert.equal((await save(fallback)).position.z,2);
 await button(fallback,'タイトルへ もどる').click();
 assert(await button(fallback,'つづきから').isEnabled());
 const noArt=await browser.newPage({viewport:{width:390,height:844}});
 await noArt.route('**/*gakurodia-title-world.webp',route=>route.fulfill({status:404,body:''}));
 await noArt.goto(base);
 await noArt.getByRole('heading',{name:'Gakurodia',exact:true}).waitFor();
 await checkTitle(noArt,{withArt:false});
 assert(await button(noArt,'はじめから').isEnabled());
 await noArt.close();
 for(const [locale,width,height] of [['JAPANESE',800,390],['ENGLISH',844,390],['HIRAGANA',800,390],['ENGLISH',390,844]]){
   const compact=await browser.newPage({viewport:{width,height},hasTouch:true});
   install(compact);
   await compact.goto(base+'?locale='+locale);
   await checkTitle(compact);
   if(height===390){
     const picker=compact.locator('.gf-hero-menu');
     await picker.locator('summary').tap();
     await picker.getByRole('radio').last().check();
     assert(await picker.getByRole('radio').last().isChecked());
     await picker.locator('summary').tap();
     await checkTitle(compact);
   }
   await shot(compact,'title-'+locale.toLowerCase()+'-'+width+'x'+height);
   await compact.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS Fantasia title, versioned save/continue, mouse/keys, simultaneous diagonal touch/look, touch release, view, responsive controls and WebGL failure (Japanese, English, Hiragana)');
} finally {
 await browser?.close();
 await server.close();
}
