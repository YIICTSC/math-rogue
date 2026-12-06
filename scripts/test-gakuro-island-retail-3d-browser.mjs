import assert from 'node:assert/strict';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-tailor-district-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1';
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
  if(process.env.SHOP_ROOM_CASE&&process.env.SHOP_ROOM_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const shot=process.env.SHOP_ROOM_CAPTURE==='1',seasonProof=process.env.SHOP_SEASON_PROOF==='1';
   let dayNumber=0;
   const month=seasonProof&&q.lang==='en'?7:seasonProof&&q.lang==='hi'?9:11;
   const time=new Date(2026,month,5,11).valueOf();
   const season=month===7?'summer':month===9?'autumn':'winter';
   const hero=q.lang==='ja'?'magic-minato':'high-school-warrior';
   if(process.env.SHOP_ROOM_FALLBACK==='1')await context.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a);};});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(26000);
   await page.route('**/models/protagonists/'+hero+'.*',async route=>{
    const ext=new URL(route.request().url()).pathname.split('.').at(-1);
    if(ext!=='glb'&&ext!=='png')return route.continue();
    await route.fulfill({contentType:ext==='png'?'image/png':'model/gltf-binary',body:await readFile(join(process.env.ISLAND_HERO_ASSETS??'public/models/protagonists',hero+'.'+ext))});
   });
   const snap=async name=>{if(!shot)return;const cdp=await context.newCDPSession(page);
    const r=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true});
    await cdp.detach();await writeFile(join(output,q.lang+'-'+name+'.png'),Buffer.from(r.data,'base64'));
   };
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time,hero,low,seasonProof})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:hero},time),w=e.getIslandForState(s);
    const a=e.islandFacilityDoor(w,'facility-tailor'),b=e.islandFacilityDoor(w,'facility-furniture');
    s.position=b;s.inventory.carrot=1;s.coins=300;s.energy=17;
    if(seasonProof){s.clothesWardrobe={version:1,revision:1,owned:['satchel'],wear:'satchel'};s.salonStyle={version:1,revision:1,look:{shape:'clip',tone:'mint'}};}
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {a,b,coins:s.coins,energy:s.energy,inventory:s.inventory};
   },{key,time,hero,low:q.lang==='hi',seasonProof});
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
   const webgl=process.env.SHOP_ROOM_FALLBACK!=='1';
   const view=kind=>page.locator('[data-store-room='+kind+']');
   async function check(kind,wear){
    const v=view(kind);await v.waitFor();
    if(webgl){await v.locator('[data-room-hero-render=model][data-room-hero='+hero+'][data-room-wear='+wear+']').waitFor();
     assert.equal(await v.getAttribute('data-store-renderer'),'webgl');}
    else{assert.equal(await v.getAttribute('data-store-renderer'),'map');await v.locator('svg').first().waitFor();}
   }
   async function program(kind){
    if(!seasonProof)return;
    const v=view(kind),quiz=page.locator('[data-island-shop-season='+kind+']');
    const audio=page.locator('[data-dining-theme='+kind+']');
    if(webgl)await v.locator('[data-room-keeper=present][data-room-look=satchel][data-room-hair=clip-mint]').waitFor();else await v.locator('[data-shop-keeper-map]').waitFor();
    assert.equal(await quiz.getAttribute('data-shop-season'),season);
    const before=await aft();
    await act(quiz.locator('summary'));
    const correct={summer:{tailor:1,furniture:1,market:0},autumn:{tailor:2,furniture:2,market:1},winter:{tailor:2,furniture:1,market:2}}[season][kind];
    await act(quiz.locator('[data-shop-season-answer="'+((correct+1)%3)+'"]'));
    await quiz.locator('[data-shop-season-result=retry]').waitFor();
    await act(quiz.locator('[data-shop-season-answer="'+correct+'"]'));
    await quiz.locator('[data-shop-season-result=correct]').waitFor();
    if(q.lang==='ja'){
     await act(audio);assert.equal(await audio.getAttribute('aria-pressed'),'true');
     await act(audio);assert.equal(await audio.getAttribute('aria-pressed'),'false');
    }
    const after=await aft();
    for(const field of ['coins','energy','wardrobe','clothesWardrobe','salonStyle','retailRevision','inventory'])assert.deepEqual(after[field],before[field],field);
    await quiz.scrollIntoViewIfNeeded();await snap(kind+'-program');
   }
   async function closeHours(kind){
    if(!seasonProof)return;
    const audio=page.locator('[data-dining-theme='+kind+']');
    const v=view(kind),quiz=page.locator('[data-island-shop-season='+kind+']');
    await page.clock.setFixedTime(time+dayNumber*86_400_000+9*3_600_000);
    await quiz.waitFor({state:'detached'});
    assert(await audio.isDisabled());
    if(webgl)await v.locator('[data-room-keeper=away]').waitFor();else assert.equal(await v.locator('[data-shop-keeper-map]').count(),0);
    dayNumber++;await page.clock.setFixedTime(time+dayNumber*86_400_000);
    await quiz.waitFor();assert(!(await audio.isDisabled()));
   }
   await enter();await door('facility-furniture').waitFor();
   await walkToIslandFacility(page,'facility-tailor');await act(door('facility-tailor'));await room.waitFor();
   await check('tailor','none');await walk(3,3,0,-1,'KeyW');
   await hit('[data-tailor-style=petal]');await hit('[data-tailor-review]');await hit('[data-tailor-cancel]');
   assert.equal((await aft()).coins,300);
   await hit('[data-tailor-review]');await hit('[data-tailor-confirm]');await result('fitted').waitFor();
   await check('tailor','petal');await program('tailor');await closeHours('tailor');await snap('tailor');
   await act(page.locator('.island-sheet[data-island-interior=tailor] > header button').first());
   await door('facility-tailor').waitFor();
   if(webgl)await f.locator('[data-island-scarf-mesh=petal]').waitFor();
   assert.deepEqual((await aft()).position,baseline.a);
   const markets=[['facility-furniture','furniture'],['facility-grocery','market']];
   for(const [id,kind] of markets){
    await walkToIslandFacility(page,id);await act(door(id));const store=page.locator('[data-island-retail='+id+']');
    await check(kind,'petal');const point=()=>store.getAttribute('data-retail-pose');
    const at=await point();const stick=store.locator('.island-stick');
    if(!q.touch){await page.keyboard.down('KeyW');await page.waitForTimeout(420);await page.keyboard.up('KeyW');}
    else{await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox(),c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
     await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
     await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx,y:cy-24,id:1}]});await page.waitForTimeout(410);
     await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
    assert.notEqual(await point(),at);await program(kind);await closeHours(kind);await snap(kind);
    await act(store.locator('[data-retail-back]'));await door(id).waitFor();
   }
   await enter(true);assert.equal((await aft()).wardrobe.wear,'petal');assert.equal((await aft()).avatar,hero);assert.equal((await aft()).coins,245);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,webgl?'three WebGL interiors with fitted existing protagonist':'2D fallback still usable',hero);
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
