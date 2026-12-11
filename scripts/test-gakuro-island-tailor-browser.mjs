import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-tailor-district-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-tailor-district',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.TAILOR_CASE&&process.env.TAILOR_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const shot=Boolean(process.env.TAILOR_CAPTURE);
   if(!process.env.TAILOR_WEBGL)await context.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a);};});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(26000);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},time),w=e.getIslandForState(s);
    const a=e.islandFacilityDoor(w,'facility-tailor'),b=e.islandFacilityDoor(w,'facility-furniture');
    s.position=b;s.inventory.carrot=1;s.coins=300;s.energy=17;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return {a,b,coins:s.coins,energy:s.energy,inventory:s.inventory};
   },{key,time});
   const act=loc=>q.touch?loc.tap():loc.click(),f=page.locator('[data-island-phase=field]');
   const aft=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const room=page.locator('[data-island-tailor]');
   const hit=sel=>act(room.locator(sel)),result=s=>room.locator('[data-tailor-result='+s+']');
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
     const p=document.querySelector('[data-tailor-pose]')?.getAttribute('data-tailor-pose')?.split(',').map(Number);
     return p&&Math.abs(p[0]-x)<.35&&Math.abs(p[1]-z)<.35;
    },{x,z},{timeout:8500});
    if(!q.touch){await page.keyboard.down(k);try{await wait();}finally{await page.keyboard.up(k);}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();
    const b=await stick.boundingBox();assert(b);const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+23*dx,y:cy+23*dz,id:1}]});
    try{await wait();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   await enter();await door('facility-furniture').waitFor();
   await walkToIslandFacility(page,'facility-tailor');await act(door('facility-tailor'));await room.waitFor();
   assert.equal(await room.locator('[data-tailor-review]').count(),0);
   await walk(3,3,0,-1,'KeyW');await room.locator('[data-tailor-review]').waitFor();
   await hit('[data-tailor-style=petal]');await hit('[data-tailor-review]');await hit('[data-tailor-cancel]');
   assert.equal((await aft()).coins,300);assert.equal((await aft()).wardrobe,undefined);
   await hit('[data-tailor-review]');
   if(q.lang==='ja'){
    await page.evaluate(k=>{const set=Storage.prototype.setItem;window.restoreTailorQA=()=>Storage.prototype.setItem=set;Storage.prototype.setItem=function(key,v){if(key===k&&JSON.parse(v).state.wardrobe)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,v);};},key);
    await hit('[data-tailor-confirm]');await result('save-failed').waitFor();
    assert.equal((await aft()).coins,300);assert.equal((await aft()).wardrobe,undefined);
    await page.evaluate(()=>window.restoreTailorQA());
   }
   await hit('[data-tailor-confirm]');await result('fitted').waitFor();
   if(shot)await page.screenshot({path:join(output,'island-tailor-'+q.lang+'.png'),timeout:10000,animations:'disabled'});
   const saved=await aft();assert.equal(saved.coins,245);assert.equal(saved.energy,17);assert.deepEqual(saved.wardrobe.owned,['petal']);
   assert.equal(saved.wardrobe.wear,'petal');
   await page.locator('.island-sheet[data-island-interior=tailor] > header button').filter({visible:true}).first().click();
   await door('facility-tailor').waitFor();await f.locator('[data-island-wear=petal]').waitFor();
   assert.deepEqual((await aft()).position,baseline.a);
   if(process.env.TAILOR_WEBGL)await f.locator('[data-island-scarf-mesh=petal]').waitFor();
   await enter(true);await f.locator('[data-island-wear=petal]').waitFor();assert.deepEqual((await aft()).position,baseline.a);
   assert.equal((await aft()).coins,245);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'physical tailor door, walk to fitting, cancel, atomic purchase, outdoor visible scarf, v1 reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
