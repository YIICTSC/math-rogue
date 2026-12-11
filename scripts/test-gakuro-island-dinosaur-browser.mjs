import assert from 'node:assert/strict';
import {armCivicStop,civicScreenshot,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-dinosaur-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-dinosaur',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.DINO_CASE&&process.env.DINO_CASE!==q.lang)continue;
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:q.touch,locale:q.lang==='en'?'en-US':'ja-JP'});
  let page;const errors=[];
  try{
   if(process.env.DINO_NO_WEBGL)await context.addInitScript(()=>{
    const base=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:base.call(this,type,...args);};
   });
   page=await context.newPage();await routeCivicHero(page,'magic-minato');page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);
   const act=loc=>q.touch?loc.tap():loc.click(),museum='facility-museum';
   await page.clock.setFixedTime(time);await page.goto(url+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const start=await page.evaluate(async({key,time,museum,low})=>{
    const g=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=g.createIsland({mode:'real',name:'こもれび島',playerName:'ユウ',avatar:'magic-minato',seed:'ribbon-river'},time);
    s.coins=71;s.energy=15;s.position=g.islandFacilityDoor(g.getIslandForState(s),museum);
    localStorage.setItem(key,g.writeIslandSave(s));
    if(low)localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return {coins:s.coins,energy:s.energy,inventory:s.inventory,pos:s.position};
   },{key,time,museum,low:q.touch});
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   async function open(reload=false){
    if(reload)await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());await act(picker.getByRole('button',{name:q.start}));
    await act(page.getByRole('button',{name:q.resume}));await act(page.locator('[data-island-facility-entry='+museum+']'));
    await act(page.locator('[data-dinosaur-open]'));
   }
   const room=page.locator('[data-island-dino-wing]');
   async function move(x,z,dx,dz,key){
    const stopped=await armCivicStop(page,{attr:'data-dino-pose',x,z,dx,dz,key,touch:q.touch,tolerance:.26,axisTolerance:.47,timeout:18000});
    if(!q.touch){await page.keyboard.down(key);try{await stopped();}finally{await page.keyboard.up(key);}return;}
    const stick=room.locator('.island-stick');await stick.scrollIntoViewIfNeeded();const b=await stick.boundingBox();assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=q.w&&b.y+b.height<=q.h);
    const c=await context.newCDPSession(page),cx=b.x+b.width/2,cy=b.y+b.height/2;
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:1}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+dx*24,y:cy+dz*24,id:1}]});
    try{await stopped();}finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   const fallback=Boolean(process.env.DINO_NO_WEBGL),scene=room.locator('[data-dino-room-renderer='+(fallback?'map':'webgl')+']');
   const restoration=bits=>scene.locator('[data-dino-room-restored="'+bits+'"]');
   async function checkWalkableRenderer(){
    await scene.waitFor();
    if(fallback){await scene.locator('svg[role=img]').waitFor();return;}
    await scene.locator('[data-room-hero=magic-minato][data-room-hero-render=model]').waitFor();
    assert(Number(await scene.locator('canvas').evaluate(canvas=>canvas.parentElement.dataset.dinoRoomTriangles))>0);
   }
   await open();
   const dialog=page.locator('[data-island-interior=museum]'),b=await dialog.boundingBox();assert(b&&b.width>=q.w-2&&b.height>=q.h-2);
   await checkWalkableRenderer();
   if(!fallback)await restoration(0).waitFor();
   assert.equal(await room.locator('[data-dino-restore]').count(),0);
   await move(4,4,0,-1,'KeyW');
   if(!fallback)await page.waitForFunction(()=>{
    const value=document.querySelector('[data-dino-room-pose]')?.getAttribute('data-dino-room-pose')?.split(',').map(Number);
    return value&&Math.abs(value[1]-4)<=.32;
   });
   await act(room.locator('[data-dino-restore=trike]'));
   await act(room.locator('[data-dino-match=rex]'));await room.locator('[data-dino-result=mismatch]').waitFor();
   assert.equal((await save()).dinoLedger,undefined);
   await act(room.locator('[data-dino-cancel]'));assert.equal((await save()).dinoLedger,undefined);
   await act(room.locator('[data-dino-restore=trike]'));
   if(q.lang==='ja'){
    await page.evaluate(k=>{const set=Storage.prototype.setItem;window.restoreQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(key,value){if(key===k&&JSON.parse(value).state.dinoLedger)throw new DOMException('test only','QuotaExceededError');return set.call(this,key,value);};
    },key);await act(room.locator('[data-dino-match=trike]'));await room.locator('[data-dino-result=save-failed]').waitFor();
    assert.equal((await save()).dinoLedger,undefined);await page.evaluate(()=>window.restoreQA());
   }
   await act(room.locator('[data-dino-match=trike]'));await room.locator('[data-dino-result=restored]').waitFor();
   if(!fallback)await restoration(1).waitFor();
   await move(1,4,-1,0,'KeyA');await move(1,2,0,-1,'KeyW');
   if(!fallback)await civicScreenshot(context,page,output,'dinosaur-walkable-'+q.lang);
   await act(room.locator('[data-dino-inspect=trike]'));
   if(process.env.DINO_NO_WEBGL){
    await room.locator('[data-dino-model=trike][data-dino-renderer=profile] > svg').waitFor();
    assert.equal(await room.locator('[data-dino-right]').count(),0);
   }else{
    const model=room.locator('[data-dino-model=trike][data-dino-renderer=webgl]');
    await model.locator('canvas').waitFor();
    assert.equal(await model.getAttribute('data-dino-yaw'),'23');
    await act(room.locator('[data-dino-right]'));assert.equal(await model.getAttribute('data-dino-yaw'),'48');
   }
   await act(room.locator('[data-dino-record]'));await room.locator('[data-dino-result=observed]').waitFor();
   if(!fallback)await scene.locator('[data-dino-room-observed="1"]').waitFor();
   const persisted=await save();assert.deepEqual(persisted.dinoLedger,{version:1,restored:['trike'],observed:['trike']});
   assert.deepEqual(persisted.position,start.pos);assert.equal(persisted.coins,start.coins);assert.equal(persisted.energy,start.energy);assert.deepEqual(persisted.inventory,start.inventory);
   if(q.lang==='ja'&&!process.env.DINO_NO_WEBGL){await page.waitForTimeout(250);await page.screenshot({path:join(output,'dinosaur-wing-ja.png')});}
   await act(dialog.locator(':scope > header > button'));await open(true);await checkWalkableRenderer();
   if(!fallback)await restoration(1).waitFor();
   await move(1,5,-1,0,'KeyA');await move(1,2,0,-1,'KeyW');
   await act(room.locator('[data-dino-inspect=trike]'));assert.equal(await room.locator('[data-dino-record]').isDisabled(),true);
   if(q.lang==='ja'&&!process.env.DINO_NO_WEBGL){
    await act(room.locator('[data-dino-close-model]'));await move(1,4,0,1,'KeyS');await move(4,4,1,0,'KeyD');
    for(const id of ['stego','rex','apato']){
     await act(room.locator('[data-dino-restore='+id+']'));await act(room.locator('[data-dino-match='+id+']'));
     await room.locator('[data-dino-result=restored]').waitFor();
    }
    await restoration(15).waitFor();
    await civicScreenshot(context,page,output,'dinosaur-all-stands-'+q.lang);
    let x=4;
    for(const [id,nextX] of [['stego',3],['rex',5],['apato',7]]){
     const dx=Math.sign(nextX-x);
     await move(nextX,4,dx,0,dx>0?'KeyD':'KeyA');await move(nextX,2,0,-1,'KeyW');
     await act(room.locator('[data-dino-inspect='+id+']'));
     const figure=room.locator('[data-dino-model='+id+']');
     await figure.locator('canvas').waitFor();
     await act(room.locator('[data-dino-record]'));await room.locator('[data-dino-result=observed]').waitFor();
     await page.waitForTimeout(160);
     if(id==='apato')await page.screenshot({path:join(output,'dinosaur-four-cards-ja.png')});
     await act(room.locator('[data-dino-close-model]'));await move(nextX,4,0,1,'KeyS');x=nextX;
    }
    assert.deepEqual((await save()).dinoLedger,{version:1,restored:['trike','stego','rex','apato'],observed:['trike','stego','rex','apato']});
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,q.w,q.h,'real museum entry, walking view/avatar or accessible fallback, mismatch/cancel, restoration, model rotation or fallback, saved card and reload');
  }catch(error){console.log('BROWSER ERROR',q.lang,errors,await page.locator('body').innerText());await page.screenshot({path:join(output,'dino-diagnostic-'+q.lang+'.png')});throw error;}finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
