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
  if(process.env.FURNITURE_CASE&&process.env.FURNITURE_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{

   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(26000);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const home=await page.evaluate(async({key,time})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const h=await import('/src/mini-games/gakuro-island/home.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:'high-school-warrior'},time),w=e.getIslandForState(s);
    const a=e.islandFacilityDoor(w,'facility-furniture');
    s.position=a;s.coins=1000;s.energy=17;s.homeFurnishings=[{item:'lantern',x:5,z:1,rotation:0}];
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
    return h.homeEntrance(s);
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
    if(!q.touch){
     try{await page.keyboard.down(k);await wait();}
     catch(error){throw new Error('Cannot reach '+x+','+z+' (pose '+await room.getAttribute('data-retail-pose')+')',{cause:error});}
     finally{await page.keyboard.up(k);}
     return;
    }
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();
    const b=await stick.boundingBox();assert(b);const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+23*dx,y:cy+23*dz,id:1}]});
    try{await wait();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }

   const screenshot=async name=>page.screenshot({path:join(output,q.lang+'-'+name+'.png'),timeout:12000,animations:'disabled'});
   await enter();await act(door('facility-furniture'));await room.waitFor();
   await room.locator('[data-store-room=furniture][data-store-renderer=webgl] canvas').waitFor();
   await walk(3,2,0,-1,'KeyW');await walk(1,2,-1,0,'KeyA');
   const showCatalog=()=>hit('[data-island-service-interact]');
   const closeCatalog=()=>hit('[data-island-service-close]');
   async function purchase(id,cost,withProof){
    await showCatalog();await hit('[data-retail-furniture='+id+']');
    assert.equal(await room.locator('[data-retail-quote]').getAttribute('data-retail-quote'),String(cost));
    if(withProof){
     await act(room.getByRole('button',{name:q.lang==='en'?'View in 3D':'3Dで見る',exact:true}));
     const model=room.locator('[data-island-item-model='+id+'][data-island-item-renderer=ready]');
     await model.locator('canvas').waitFor();await model.scrollIntoViewIfNeeded();await screenshot('shop-'+id);
     await hit('[data-island-item-preview-close]');
    }
    await hit('[data-retail-review]');await hit('[data-retail-purchase]');await result('bought').waitFor();
    assert.equal((await aft()).inventory[id],1);
    await closeCatalog();
   }
   await purchase('lighthouseChest',86,true);
   await purchase('tatamiChair',52,false);
   await walk(3,2,1,0,'KeyD');await purchase('schoolGlobe',95,true);
   await walk(5,2,1,0,'KeyD');await purchase('antiqueMantel',141,true);
   assert.equal((await aft()).coins,626);
   await hit('[data-retail-back]');
   await walkToIslandFacility(page,null,{target:home});
   const dialog=page.getByRole('dialog',{name:q.lang==='en'?'My tent':'マイテント',exact:true});
   async function homeBuild(){
    await act(page.locator('[data-island-enter-home]'));
    await act(dialog.getByRole('button',{name:q.lang==='en'?'Build':'ビルド',exact:true}));
   }
   await homeBuild();
   const tile=(x,z)=>dialog.locator('[data-home-tile="'+x+','+z+'"]');
   const layout=[['lighthouseChest',1,1],['schoolGlobe',3,1],['antiqueMantel',1,3],['tatamiChair',3,3]];
   assert.equal(await dialog.locator('[data-home-tile-kind=lantern]').count(),1);
   for(const [id,x,z] of layout){
    await act(tile(x,z));await act(dialog.locator('[data-home-place='+id+']'));
    assert.equal(await tile(x,z).getAttribute('data-home-tile-kind'),id);
   }
   await screenshot('home-build');
   await act(dialog.locator('.island-home-exit'));
   await enter(true);await homeBuild();
   for(const [id,x,z] of layout){
    assert.equal(await tile(x,z).getAttribute('data-home-tile-kind'),id);
    assert.equal((await aft()).inventory[id],0);
   }
   assert.equal(await dialog.locator('[data-home-tile-kind=lantern]').count(),1);
   assert.equal((await aft()).coins,626);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,'15-item expansion: all three real displays, WebGL previews, purchased 3 new items and 1 existing item, placed them alongside a legacy lantern and reloaded');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
