import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-doorway-'));
await mkdir(out,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'qa-island-doorway',configureServer(server){server.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await server.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const host='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const [landmark,panel,lang,w,h,touch] of [['hall','workshop','ja',1200,760,false],['shop','market','ja',1200,760,false],['facility-museum','museum','en',390,844,true],['home','home','ja',844,390,false],['house-1','neighborHome','ja',1200,760,false],['house-2','neighborHome','en',390,844,true]]){
  if(process.env.DOOR_CASE&&process.env.DOOR_CASE!==panel)continue;
  const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,locale:lang==='en'?'en-US':'ja-JP'});
  try{
   const page=await context.newPage(),errors=[];
   page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
   if(touch)await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).startsWith('webgl')?null:original.call(this,type,...args);};});
   const act=loc=>touch?loc.tap():loc.click();
   const now=new Date(2026,11,5,11).valueOf();await page.clock.setFixedTime(now);
   await page.goto(host+'?lang='+lang,{waitUntil:'domcontentloaded'});
   const data=await page.evaluate(async({landmark,now})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({mode:'real',name:'Door testing',playerName:'Traveler',seed:'ribbon-river',avatar:'traveler'},now);
    const world=e.getIslandForState(s),entity=world.entities.find(it=>it.id===landmark);
    const door=landmark==='home'?e.islandHomeEntrance(world):{x:entity.x,z:entity.z+1};
    if(!e.canWalk(world,door))throw Error('Unwalkable authored door '+landmark);
    const approaches=[{x:door.x,z:door.z+1},{x:door.x+1,z:door.z},{x:door.x-1,z:door.z}];
    s.position=approaches.find(point=>e.canWalk(world,point))??door;
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(s));
    return {door:door.x+','+door.z,start:s.position.x+','+s.position.z,energy:s.energy};
   },{landmark,now});
   await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
   const picker=page.locator('[data-island-problem-entry]');
   await act(picker.getByRole('button',{name:lang==='ja'?'計算':'Math',exact:true}));
   await act(picker.getByRole('button',{name:lang==='ja'?/1(?:けた|ケタ)のたし算/:/Math G1: Addition and Subtraction/}).first());
   await act(picker.getByRole('button',{name:lang==='ja'?/この条件で開始/:/Start with These Settings/}));
   await act(page.getByRole('button',{name:lang==='ja'?/つづきから/:/Continue/}));
   const field=page.locator('[data-island-phase=field]'),dialog=page.locator('[data-island-interior='+panel+']');
   await field.waitFor();assert.equal(await field.getAttribute('data-island-position'),data.start);
   assert.equal(await dialog.count(),0,'loading a save outside does not auto-open');
   async function hold(locator,direction,done){
    if(!touch){
     const key=direction<0?'w':'s';
     await page.keyboard.down(key);try{await done();}finally{await page.keyboard.up(key);}
     return;
    }
    const hit=locator.first(),bounds=await hit.boundingBox();assert(bounds,'stick should be visible');
    const x=bounds.x+bounds.width*.5,y=bounds.y+bounds.height*.44;
    const c=await context.newCDPSession(page);
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    try{await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+direction*25,id:1}]});await done();}
    finally{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();}
   }
   const manual=field.locator('.island-hud-quick [data-island-door-entry="'+landmark+'"]');
   await manual.waitFor();
   if(data.start!==data.door)await page.screenshot({path:join(out,'door-action-'+landmark+'.png')});
   await act(manual);
   await dialog.waitFor();
   assert.equal(await field.getAttribute('data-island-position'),data.door,'button enters via the actual outside tile');
   await hold(dialog.locator('.island-stick'),1,()=>dialog.waitFor({state:'hidden',timeout:9000}));
   assert.equal(await field.getAttribute('data-island-position'),data.door,'button entry uses the usual exit');
   await hold(field.locator('.island-stick'),-1,()=>dialog.waitFor({timeout:9000}));
   assert.equal(await field.getAttribute('data-island-position'),data.door);
   if(panel==='neighborHome'){
    await dialog.locator('[data-neighbor-furnishings="3"]').waitFor();
    if(touch)await dialog.locator('svg[role=img]').first().waitFor();
    else await dialog.locator('[data-island-home-renderer=webgl] canvas').waitFor();
   }
   await page.waitForTimeout(350);assert(await dialog.isVisible(),'no bounce after outdoor movement ends');
   await page.screenshot({path:join(out,'walk-into-'+(panel==='neighborHome'?landmark:panel)+'.png')});
   await hold(dialog.locator('.island-stick'),1,()=>dialog.waitFor({state:'hidden',timeout:9000}));
   assert.equal(await field.getAttribute('data-island-position'),data.door,'land position returns to exterior door');
   assert.equal(await field.getAttribute('data-island-energy'),String(data.energy),'no action cost');
   await page.waitForTimeout(250);assert.equal(await dialog.count(),0,'walking out does not reopen');
   assert.deepEqual(errors,[]);
   console.log('PASS',panel,lang,w,h,touch?'touch and canvas fallback':'keyboard and WebGL');
  }finally{await context.close();}
 }
 console.log('Screenshots',out);
}finally{await browser?.close();await vite?.close();}
