import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {armCivicStop,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-hometown-museum-'));
await mkdir(output,{recursive:true});
const time=new Date(2026,11,5,11).valueOf(),key='gakuro-island-save-v1';
const spec=[
 {lang:'ja',w:1200,h:760,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',w:390,h:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',w:568,h:320,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-hometown-museum',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.HOME_CASE&&process.env.HOME_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{
   const shot=Boolean(process.env.HOME_CAPTURE);
   if(!shot)await context.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:g.call(this,t,...a);};});
   const page=await context.newPage(),errors=[];
   if(shot)await routeCivicHero(page,'magic-minato');page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(27000);
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const baseline=await page.evaluate(async({key,time,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:'magic-minato'},time);
    const pos=e.islandFacilityDoor(e.getIslandForState(s),'facility-museum');
    s.position=pos;s.inventory.tomisatoWatermelon=2;s.coins=21;s.energy=13;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {pos,coins:s.coins,energy:s.energy,inventory:s.inventory};
   },{key,time,low:!shot});
   const act=loc=>q.touch?loc.tap():loc.click();
   const field=page.locator('[data-island-phase=field]');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   const door=page.locator('[data-island-facility-entry=facility-museum]'),main=page.locator('[data-island-interior=museum]');
   const room=page.locator('[data-island-hometown-wing]');
   const hit=sel=>act(room.locator(sel)),notice=k=>room.locator('[data-hometown-result='+k+']');
   async function enter(reload=false){
    if(reload){
     await act(field.locator('.island-hud > button').first());await page.locator('[data-island-phase=title]').waitFor();
     await page.reload({waitUntil:'commit'});
    }
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));
    await act(door);await act(main.locator('[data-museum-hometown-open]'));await room.waitFor();
   }
   async function walk(x,z,dx,dz,k){
    const wait=()=>page.waitForFunction(({x,z})=>{
     const p=document.querySelector('[data-hometown-pose]')?.getAttribute('data-hometown-pose')?.split(',').map(Number);
     return p&&Math.abs(p[0]-x)<.38&&Math.abs(p[1]-z)<.38;
    },{x,z},{timeout:8500});
    const stop=shot?await armCivicStop(page,{attr:'data-hometown-pose',x,z,dx,dz,key:k,tolerance:.20,axisTolerance:.5,touch:q.touch}):undefined;
    const reach=stop??wait;
    if(!q.touch){await page.keyboard.down(k);try{await reach();}finally{await page.keyboard.up(k);}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox();assert(b);
    const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*23,y:cy+dz*23,id:1}]});
    try{await reach();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   await enter();
   const gallery=room.locator('[data-hometown-gallery-renderer='+(shot?'webgl':'map')+']');await gallery.waitFor();
   assert.equal(await gallery.getAttribute('data-hometown-room-size'),'11x8');
   assert.deepEqual(await room.locator('[data-hometown-zone]').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-hometown-zone'))),['watermelon','bank','suehiro']);
   const model=gallery.locator('[data-hometown-hero=magic-minato][data-hometown-hero-render=model]');
   if(shot){
    await model.waitFor();
    assert.equal(await model.getAttribute('data-hometown-museum-models'),'bank,suehiro');
    const canvas=await gallery.locator('canvas').boundingBox();assert(canvas&&canvas.width>130&&canvas.height>=130);
   }else await gallery.locator('svg[role=img]').waitFor();
   assert.equal(await room.locator('[data-hometown-donate]').count(),0);
   await walk(5,2,0,-1,'KeyW');await walk(1,2,-1,0,'KeyA');
   await hit('[data-hometown-donate]');await hit('[data-hometown-cancel]');
   assert.equal((await save()).inventory.tomisatoWatermelon,2);
   if(q.lang==='ja'&&!shot){
    await page.evaluate(k=>{const set=Storage.prototype.setItem;window.restoreHometown=()=>Storage.prototype.setItem=set;Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.hometown?.donated)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};},key);
    await hit('[data-hometown-donate]');await hit('[data-hometown-confirm]');await notice('save-failed').waitFor();
    assert.equal((await save()).inventory.tomisatoWatermelon,2);assert.equal((await save()).hometown,undefined);
    await page.evaluate(()=>window.restoreHometown());
   }else await hit('[data-hometown-donate]');
   await hit('[data-hometown-confirm]');await notice('donated').waitFor();assert.equal((await save()).inventory.tomisatoWatermelon,1);
   if(shot){
    await gallery.locator('[data-hometown-museum-models="watermelon,bank,suehiro"]').waitFor();
    await gallery.scrollIntoViewIfNeeded();await civicScreenshot(context,page,output,'island-hometown-gallery-'+q.lang);
   }
   await hit('[data-hometown-inspect=watermelon]');
   await room.locator('[data-hometown-renderer='+(shot?'webgl':'illustration')+']').waitFor();
   if(shot){
    await hit('[data-hometown-turn-right]');await room.locator('[data-hometown-yaw="49"]').waitFor();
    await civicScreenshot(context,page,output,'island-hometown-watermelon-'+q.lang);
   }
   await hit('[data-hometown-question]');await hit('[data-hometown-answer="0"]');await notice('retry').waitFor();
   assert.deepEqual((await save()).hometown.observed,[]);
   await hit('[data-hometown-answer="1"]');await notice('observed').waitFor();
   await hit('[data-hometown-close-model]');await walk(5,2,1,0,'KeyD');await hit('[data-hometown-inspect=bank]');
   await hit('[data-hometown-question]');await hit('[data-hometown-answer="0"]');await notice('observed').waitFor();
   await hit('[data-hometown-close-model]');await walk(9,2,1,0,'KeyD');await hit('[data-hometown-inspect=suehiro]');
   await hit('[data-hometown-question]');await hit('[data-hometown-answer="2"]');await notice('observed').waitFor();
   await hit('[data-hometown-back]');await main.locator('[data-museum-hometown-open]').waitFor();
   await act(main.locator(':scope > header > button'));await door.waitFor();await enter(true);
   const s=await save();assert.deepEqual(s.hometown,{version:1,donated:true,observed:['watermelon','bank','suehiro']});
   assert.deepEqual(s.position,baseline.pos);assert.equal(s.coins,baseline.coins);assert.equal(s.energy,baseline.energy);
   const inv={...baseline.inventory,tomisatoWatermelon:1};assert.deepEqual(s.inventory,inv);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'real museum door, physical walk, donation/cancel, three local history observations, no economy except one explicit donation, back and reload');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
