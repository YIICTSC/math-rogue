import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-retail-district-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:844,h:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-retail-district',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.RETAIL_CASE&&process.env.RETAIL_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const shot=Boolean(process.env.RETAIL_CAPTURE);
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(26000);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},time),w=e.getIslandForState(s);
    const a=e.islandFacilityDoor(w,'facility-furniture'),b=e.islandFacilityDoor(w,'facility-grocery');
    s.position=a;s.inventory.carrot=1;s.coins=300;s.energy=17;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return {a,b,coins:s.coins,energy:s.energy,inventory:s.inventory};
   },{key,time});
   const act=loc=>q.touch?loc.tap():loc.click(),f=page.locator('[data-island-phase=field]');
   const aft=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-retail]');
   const hit=sel=>act(room.locator(sel)),result=s=>room.locator('[data-retail-result='+s+']');
   const door=id=>page.locator('[data-island-facility-entry='+id+']');
   async function enter(reload=false){
    if(reload){
     await act(f.locator('.island-hud > button').first());await page.locator('[data-island-phase=title]').waitFor();await page.reload({waitUntil:'commit'});
    }
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await f.waitFor();
   }
   async function walk(x,z,dx,dz,k){
    const audit=()=>room.evaluate(el=>({pose:el.dataset.retailPose,active:document.activeElement?.outerHTML.slice(0,200),paused:[...document.querySelectorAll('[role=dialog]')].map(el=>el.getAttribute('aria-label'))}));
    console.log('WALK BEGIN',k,x,z,await audit());
    const wait=()=>page.waitForFunction(({x,z})=>{
     const p=document.querySelector('[data-retail-pose]')?.getAttribute('data-retail-pose')?.split(',').map(Number);
     return p&&Math.abs(p[0]-x)<.35&&Math.abs(p[1]-z)<.35;
    },{x,z},{timeout:8500});
    if(!q.touch){await page.keyboard.down(k);try{await wait();}catch(err){console.error('WALK FAILED',k,await audit(),errors);throw err;}finally{await page.keyboard.up(k);}console.log('WALK END',await audit());return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();
    const b=await stick.boundingBox();assert(b);const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+23*dx,y:cy+23*dz,id:1}]});
    try{await wait();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   const first=async()=>{await walk(3,2,0,-1,'KeyW');await walk(1,2,-1,0,'KeyA');};
   await enter();await act(door('facility-furniture'));await room.waitFor();
   await first();
   await hit('[data-island-service-interact]');
   await room.locator('[data-retail-furniture=bench]').waitFor();
   const pageButtons=room.locator('[data-retail-furniture]');
   const pageNext=room.locator('[data-retail-furniture-next]'), pagePrev=room.locator('[data-retail-furniture-prev]');
   const search=room.locator('[data-retail-furniture-search]');
   const ids=()=>pageButtons.evaluateAll(nodes=>nodes.map(x=>x.getAttribute('data-retail-furniture')));
   const initial=await ids();
   assert.equal(initial.length,12);assert(await pagePrev.isDisabled());
   await act(pageNext);const atTwo=await ids();
   assert.equal(atTwo.length,12);assert(atTwo.every(id=>!initial.includes(id)));
   await act(pagePrev);assert.deepEqual(await ids(),initial);
   await search.fill('a');
   const filtered=await ids();
   assert.equal(filtered.length,12);assert(await pagePrev.isDisabled());
   await act(pageNext);assert.notDeepEqual(await ids(),filtered);
   await act(pagePrev);assert.deepEqual(await ids(),filtered);
   await search.fill('confection tray');
   await room.locator('[data-retail-furniture=oldShopDangoTrayOven]').waitFor();
   await hit('[data-retail-furniture=oldShopDangoTrayOven]');
   const open=room.locator('.retail-furniture-preview > button').first();
   await act(open);
   const ready=id=>room.locator('[data-island-item-model='+id+'][data-island-item-renderer=ready]');
   const firstReady=ready('oldShopDangoTrayOven');
   await firstReady.waitFor({timeout:40000});
   const canvas=await firstReady.locator('canvas').elementHandle();assert(canvas);
   if(shot)await page.screenshot({path:join(output,q.lang+'-dango-furniture.png'),timeout:8000,animations:'disabled'});
   await search.fill('bogie');await hit('[data-retail-furniture=railBogieCutaway]');
   const nextReady=ready('railBogieCutaway');
   await nextReady.waitFor({timeout:40000});
   assert.equal(await page.evaluate(el=>document.querySelector('[data-island-item-model=railBogieCutaway] canvas')===el,canvas),true,'selection changes must reuse the same WebGL context');
   assert.equal(await room.locator('.island-item-model-stage canvas').count(),1);
   await hit('[data-island-item-set-angle="1"]');assert.equal(await nextReady.getAttribute('data-island-item-angle'),'1');
   if(shot)await page.screenshot({path:join(output,q.lang+'-compare-furniture.png'),timeout:8000,animations:'disabled'});
   await hit('[data-island-item-preview-close]');
   assert.equal(await page.evaluate(el=>el.isConnected,canvas),false,'explicit close releases the old canvas');
   await canvas.dispose();
   const quote=Number(await room.locator('[data-retail-quote]').getAttribute('data-retail-quote'));
   await hit('[data-retail-review]');await hit('[data-retail-purchase]');await result('bought').waitFor();
   assert.equal((await aft()).inventory.railBogieCutaway,1);
   await hit('[data-island-service-close]');
   await hit('[data-retail-back]');await door('facility-furniture').waitFor();
   await enter(true);await door('facility-furniture').waitFor();
   assert.equal((await aft()).coins,baseline.coins-quote);
   assert.equal((await aft()).inventory.railBogieCutaway,1);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'catalogue page and filtered page controls, one real canvas across different furniture selections, view angle, close, purchase and reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
