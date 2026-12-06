import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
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
   await context.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a);};});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(26000);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},time),w=e.getIslandForState(s);
    const a=e.islandFacilityDoor(w,'facility-furniture'),b=e.islandFacilityDoor(w,'facility-grocery');
    s.position=a;s.inventory.carrot=1;s.coins=300;s.energy=17;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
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
    const wait=()=>page.waitForFunction(({x,z})=>{
     const p=document.querySelector('[data-retail-pose]')?.getAttribute('data-retail-pose')?.split(',').map(Number);
     return p&&Math.abs(p[0]-x)<.35&&Math.abs(p[1]-z)<.35;
    },{x,z},{timeout:8500});
    if(!q.touch){await page.keyboard.down(k);try{await wait();}finally{await page.keyboard.up(k);}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();
    const b=await stick.boundingBox();assert(b);const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+23*dx,y:cy+23*dz,id:1}]});
    try{await wait();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   const first=async()=>{await walk(3,2,0,-1,'KeyW');await walk(1,2,-1,0,'KeyA');};
   await enter();await act(door('facility-furniture'));await room.waitFor();
   assert.equal(await room.locator('[data-retail-review]').count(),0);await first();
   await room.locator('[data-retail-furniture=bench]').waitFor();
   assert.equal(await room.locator('[data-retail-footprint="2"]').count(),1);
   const shape=()=>room.locator('[data-retail-covered]').evaluateAll(n=>n.map(x=>x.getAttribute('data-retail-covered')));
   const before=await shape();await hit('[data-retail-rotate]');assert.notDeepEqual(await shape(),before);
   await hit('[data-retail-review]');await hit('[data-retail-cancel]');assert.equal((await aft()).coins,300);
   if(q.lang==='ja'){
    await page.evaluate(k=>{const set=Storage.prototype.setItem;window.restoreRetailQA=()=>Storage.prototype.setItem=set;Storage.prototype.setItem=function(key,v){if(key===k&&JSON.parse(v).state.retailRevision)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,v);};},key);
    await hit('[data-retail-review]');await hit('[data-retail-purchase]');await result('save-failed').waitFor();
    assert.equal((await aft()).inventory.bench,0);assert.equal((await aft()).coins,300);
    await page.evaluate(()=>window.restoreRetailQA());
   }else await hit('[data-retail-review]');
   await hit('[data-retail-purchase]');await result('bought').waitFor();
   assert.equal((await aft()).inventory.bench,1);assert.equal((await aft()).coins,202);
   if(shot)await page.screenshot({path:join(output,'island-furniture-shop.png'),timeout:8000,animations:'disabled'});
   await hit('[data-retail-back]');await door('facility-furniture').waitFor();
   await walkToIslandFacility(page,'facility-grocery');await act(door('facility-grocery'));await room.waitFor();
   await first();await hit('[data-retail-servings="3"]');
   assert.match(await room.locator('[data-retail-line=carrot]').innerText(),/2/);
   const quote=Number(await room.locator('[data-retail-quote]').getAttribute('data-retail-quote'));assert(quote>0);
   await hit('[data-retail-review]');
   if(shot)await page.screenshot({path:join(output,'island-market-basket.png'),timeout:8000,animations:'disabled'});
   await hit('[data-retail-purchase]');await result('bought').waitFor();
   let now=await aft();assert.equal(now.coins,202-quote);assert.equal(now.energy,17);
   assert.equal(now.inventory.carrot,3);assert.equal(now.inventory.islandRice,3);assert.equal(now.inventory.kelpStock,3);assert.equal(now.inventory.bench,1);
   assert.equal(now.retailRevision,2);assert.equal(await room.locator('[data-retail-review]').isDisabled(),true);
   await hit('[data-retail-back]');await door('facility-grocery').waitFor();
   await enter(true);await door('facility-grocery').waitFor();assert.deepEqual((await aft()).position,baseline.b);
   now=await aft();assert.equal(now.coins,202-quote);assert.equal(now.inventory.bench,1);assert.equal(now.inventory.carrot,3);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'real furniture and grocery doors, stage walking, layout preview, explicit atomic sale, only missing ingredients and v1 reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
