import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const scratch=await mkdtemp(join(tmpdir(),'lodge-entry-safety-'));
const route='/island-lodge-runtime-test';
const runtime3d=process.env.LODGE_RUNTIME_WEBGL==='1';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(scratch,'vite'),logLevel:'error',
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'lodge-runtime-test',configureServer(s){
   s.middlewares.use(route,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const cases=process.env.LODGE_RUNTIME_CASE?.split(',')??['active','blocked','none'];
 for(const variant of cases){
   const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,locale:'en-US'});
   if(!runtime3d)await page.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return /webgl/i.test(t)?null:orig.call(this,t,...args);};});
   await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+route+'?lang=en');
   await page.locator('[data-mini-game-id=GAKURO_ISLAND]').waitFor();
   const origin=await page.evaluate(async variant=>{
     const e=await import('/src/mini-games/gakuro-island/engine.ts');
     const p=await import('/src/mini-games/gakuro-island/islandLodgePlacement.ts');
     const c=await import('/src/mini-games/gakuro-island/islandLodgeConstruction.ts');
     const state=e.createIsland({mode:'real',name:'Test island',playerName:'Traveler',seed:variant==='none'?'clover-shores':'ribbon-river'});
     const result=p.planIslandLodgePlacement(state);
     if(variant==='none'){
      if(result.code!=='no-site')throw Error('missing no-site fixture');
      localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));return null;
     }
     if(result.code!=='placeable')throw Error('missing active fixture');
     const plan=result.plan,bookmarked={...state,lodgeBookmark:plan.origin};
     const built=c.prepareIslandLodgeConstruction(bookmarked,{owner:state,expectedOrigin:plan.origin});
     if(built.code!=='ready')throw Error(built.code);
     const front=plan.front,bed={x:front.x,z:front.z-1};
     const fixture={...built.state,inventory:{...built.state.inventory,stone:10}, position:variant==='blocked'?bed:front};
     localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(fixture));
     return {front,bed};
   },variant);
   if(runtime3d)await page.evaluate(()=>localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal'));
   await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'Math',exact:true}).click();
   await entry.getByRole('button',{name:/Math G1: Addition and Subtraction/i}).first().click();
   await entry.getByRole('button',{name:'Start with These Settings',exact:true}).click();
   await page.getByRole('button',{name:/Continue/}).click();
   const field=page.locator('[data-island-phase=field]');await field.waitFor();
   const cell=()=>field.getAttribute('data-island-position');
   const key=p=>p.x+','+p.z;
   const expectedLodge=origin?origin.front.x+','+(origin.front.z-1.5):undefined;
   const lodge2d=page.locator('[data-island-lodge-2d]');
   if(variant==='active'){
    if(runtime3d){
     const ready=page.locator('[data-island-lodge-visual="ready"]');
     await ready.waitFor({timeout:80000});
     assert.equal(await ready.getAttribute('data-island-lodge-center'),expectedLodge);
     if(process.env.LODGE_RUNTIME_SHOT)await page.screenshot({path:process.env.LODGE_RUNTIME_SHOT,timeout:90000});
    }else{
     await lodge2d.waitFor();
     assert.equal(await lodge2d.getAttribute('data-island-lodge-2d'),expectedLodge);
    }
    assert.equal(await cell(),key(origin.front));
    await page.keyboard.press('ArrowUp');
    assert.equal(await cell(),key(origin.front),'discrete move cannot enter the footprint');
    await page.keyboard.down('w');await page.waitForTimeout(400);await page.keyboard.up('w');
    assert.equal(await cell(),key(origin.front),'swept move cannot enter the footprint');
    const stick=page.getByRole('group',{name:'Movement'});
    const bounds=await stick.boundingBox();
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:bounds.x+bounds.width/2,y:bounds.y+3}]});
    assert.equal(await stick.getAttribute('data-active'),'true');
    await page.waitForTimeout(400);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await cell(),key(origin.front),'touch continuous movement cannot enter the footprint');
    await page.getByRole('button',{name:'Island map',exact:true}).click();
    await page.locator('[data-open-island-paths]').click();
    await page.locator('[data-path-target="'+key(origin.bed)+'"]').click();
    await page.locator('[data-path-confirm]').click();
    await page.locator('.island-path-notice').filter({hasText:'This change would block the lodge or its entrance.'}).waitFor();
    assert.equal(await page.locator('[data-path-undo]').isDisabled(),true);
    const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('gakuro-island-save-v1')).state);
    assert.equal(Object.keys(state.customPaths).length,0);
   }else if(variant==='blocked'){
    assert.equal(await lodge2d.count(),0,'blocked lodge must not be drawn over a legacy occupant');
    assert.equal(await cell(),key(origin.bed),'legacy player inside footprint is not moved at load');
    await page.keyboard.press('ArrowDown');assert.equal(await cell(),key(origin.front));
    if(!runtime3d){await lodge2d.waitFor();assert.equal(await lodge2d.getAttribute('data-island-lodge-2d'),expectedLodge);}
    await page.keyboard.press('ArrowUp');assert.equal(await cell(),key(origin.front),'leaving the footprint reenables protection');
   }else {assert.ok(await cell());assert.equal(await lodge2d.count(),0);}
   await page.close();
 }
 console.log('Island mini-game entry lodge runtime safety: '+cases.join(', '));
}finally{
 await browser?.close();
 await vite?.close();
 await rm(scratch,{recursive:true,force:true});
}
