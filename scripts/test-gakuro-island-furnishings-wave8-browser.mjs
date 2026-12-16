import assert from 'node:assert/strict';
import {findIslandFurniture} from './fixtures/island-furniture-browse.mjs';
import {walkToIslandFacility} from "./fixtures/island-civic-walk.mjs";
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const wave=['9','10','11','12','13','14','15','16','17','18','19','20','21','22','23'].includes(process.env.FURNITURE_WAVE)?process.env.FURNITURE_WAVE:'8';
const variants=wave==='23'?[
 ['joineryHandToolArmoire',145,1,1],['rehearsalEarRestNiche',146,3,1],['postalWindowStepCounter',151,1,3],['astroCometTailStudyDome',170,5,3],
]:wave==='22'?[
 ['canopyTrestleSupper',137,1,1],['youthQuietNest',147,3,1],['marineTideGaugeCabinet',157,1,3],
]:wave==='21'?[
 ['hybridFoldawayWorkstation',144,1,1],['festivalRibbonArchive',124,3,1],['nordicWoolRollCradle',110,1,3],
]:wave==='20'?[
 ['resortBreezeBookHammock',157,1,1],['tailorCoatTurner',145,3,1],['farmPreserveWindowCabinet',149,1,3],
]:wave==='19'?[
 ['onsenYukataChest',138,1,1],['classSciencePrismViewingHood',128,3,1],['retroPaddedHeadboard',148,1,3],
]:wave==='18'?[
 ['bistroNoodleCounter',139,1,1],['hobbySoundAlbumFlipRack',112,3,1],['magicSporeFloorLantern',122,1,3],
]:wave==='17'?[
 ['nordicWegSeat',139,1,1],['farmsteadKitchenHearthCrane',127,3,1],['childPocketBookSling',121,1,3],
]:wave==='16'?[
 ['bookbindSewingFrame',124,1,1],['ceramicSgraffitoWheel',136,3,1],['libraryBookRepairTray',122,1,3],
]:wave==='15'?[
 ['railBogieCutaway',151,1,1],['schoolKaleidoscope',150,3,1],['retroMixerCup',115,1,3],
]:wave==='14'?[
 ['studioMiniatureSet',148,1,1],['lodgeWaterfallGauge',149,3,1],['marketBreadCooler',129,1,3],
]:wave==='13'?[
 ['magicDragonNest',153,1,1],['orbitalLiquidLab',158,3,1],['fairCandyFloss',145,1,3],
]:wave==='12'?[
 ['coastalLensPedestal',147,1,1],['schoolWindTunnel',149,3,1],['retroCashRegister',143,1,3],
]:wave==='11'?[
 ['japaneseFanDisplay',115,1,1],['schoolWaterCycle',134,3,1],['townLaundryDryer',142,1,3],
]:wave==='10'?[
 ['orbitalStarTable',157,1,1],['antiqueBookPress',133,3,1],['coastDayShapeStand',122,1,3],
]:wave==='9'?[
 ['japaneseTokonoma',138,1,1],['cityBikeRepair',147,3,1],['parkPopcornCart',143,1,3],
]:[
 ['antiqueRolltopDesk',138,1,1],['magicScryingMirror',149,3,1],['orbitalAirRecycler',139,1,3],
];
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-furnishings-wave'+wave+'-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-furnishings-wave8',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const q of spec){
  if(process.env.FURNITURE_CASE&&process.env.FURNITURE_CASE!==q.lang)continue;
  const context=await browser.newContext({locale:q.lang==='en'?'en-US':'ja-JP',viewport:{width:q.w,height:q.h},hasTouch:q.touch});
  try{

   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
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
     await act(f.locator('.island-hud > button').first());await page.locator('[data-island-phase=title]').waitFor();await page.reload({waitUntil:'domcontentloaded'});
    }
    await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
    await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));await f.waitFor();
   }
   async function walk(x,z){
    // Use short real input pulses, then inspect the rendered position after release.
    // Keeping input down while a polling assertion resolves can sail past a stall
    // on a software-WebGL runner before Playwright gets to send keyup.
    const axes=[['KeyA','KeyD'],['KeyW','KeyS']];
    let current=[];
    const client=q.touch?await context.newCDPSession(page):null;
    try{
     const stick=q.touch?room.locator('.island-stick'):null;
     if(stick)await stick.scrollIntoViewIfNeeded();
     const b=await stick?.boundingBox();
     if(stick)assert(b,'touch movement pad must be on screen');
     const center=b?{x:b.x+b.width/2,y:b.y+b.height/2,id:1}:null;
     for(let pulse=0;pulse<56;pulse++){
      current=(await room.getAttribute('data-retail-pose')).split(',').map(Number);
      assert(current.every(Number.isFinite),'retail pose must be readable');
      const delta=[x-current[0],z-current[1]];
      if(delta.every(value=>Math.abs(value)<.29))return;
      const axis=Math.abs(delta[1])>.29?1:0,direction=Math.sign(delta[axis]);
      const duration=Math.abs(delta[axis])>.65?100:55;
      if(!client){
       await page.keyboard.press(axes[axis][direction>0?1:0],{delay:duration});
      }else{
       await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[center]});
       try{
        const offset=23*direction;
        await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...center,
         x:center.x+(axis===0?offset:0),y:center.y+(axis===1?offset:0),
        }]});
        await page.waitForTimeout(duration);
       }finally{
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
       }
      }
      await page.waitForTimeout(24);
     }
     assert.fail('Cannot reach '+x+','+z+' with '+(q.touch?'touch':'keyboard')+' (pose '+current+')');
    }finally{await client?.detach();}
   }

   const screenshot=async name=>page.screenshot({path:join(output,q.lang+'-'+name+'.png'),timeout:12000,animations:'disabled'});
   await enter();await act(door('facility-furniture'));await room.waitFor();
   await room.locator('[data-store-room=furniture][data-store-renderer=webgl] canvas').waitFor();
   await walk(3,2);await walk(1,2);
   const showCatalog=()=>hit('[data-island-service-interact]');
   const closeCatalog=()=>hit('[data-island-service-close]');
   async function purchase(id,cost,withProof){
    await showCatalog();
    const search=room.locator('[data-retail-furniture-search]'),selected=()=>room.locator('[data-retail-preview-item]').getAttribute('data-retail-preview-item');
    const quote=()=>room.locator('[data-retail-quote]').getAttribute('data-retail-quote');
    if((wave==='15'||wave==='16'||wave==='17'||wave==='18'||wave==='19'||wave==='20'||wave==='21'||wave==='22'||wave==='23')&&id===variants[0][0]){
     const current=await selected(),costBefore=await quote();
     assert.equal(await room.locator('[data-retail-furniture]').count(),12);
     await hit('[data-retail-furniture-next]');
     assert.equal(await selected(),current);assert.equal(await quote(),costBefore);
     assert.equal(await room.locator('[data-retail-furniture]').count(),12);
     await hit('[data-retail-furniture-prev]');
     const position=await room.getAttribute('data-retail-pose');
     if(!q.touch){
      await search.focus();await page.keyboard.type('wasd');
      assert.equal(await search.inputValue(),'wasd');
     }
     await search.fill('xxxxxxxx-no-such-furniture');
     await room.locator('[data-retail-furniture-results="0"]').waitFor();
     assert.equal(await room.getAttribute('data-retail-pose'),position);
     assert.equal(await selected(),current);assert.equal(await quote(),costBefore);
     await hit('[data-retail-furniture-clear]');assert.equal(await search.inputValue(),'');
    }
    await act(await findIslandFurniture(page,room,id,q.lang,{useKana:(wave==='15'||wave==='16'||wave==='17'||wave==='18'||wave==='19'||wave==='20'||wave==='21'||wave==='22'||wave==='23')&&q.lang==='ja'}));
    assert.equal(await room.locator('[data-retail-quote]').getAttribute('data-retail-quote'),String(cost));
    if(withProof){
     await act(room.getByRole('button',{name:q.lang==='en'?'View in 3D':'3Dで見る',exact:true}));
     const model=room.locator('[data-island-item-model='+id+'][data-island-item-renderer=ready]');
     await model.locator('canvas').waitFor();await model.scrollIntoViewIfNeeded();await screenshot('shop-'+id);
     if((wave==='15'||wave==='16'||wave==='17'||wave==='18'||wave==='19'||wave==='20'||wave==='21'||wave==='22'||wave==='23')&&id===variants[0][0]){
      await search.fill('xxxxxxxx-no-such-furniture');
      assert.equal(await selected(),id);assert.equal(await quote(),String(cost));
      assert.equal(await model.locator('canvas').count(),1);
      await hit('[data-retail-furniture-clear]');
      await hit('[data-retail-furniture-next]');
      assert.equal(await selected(),id);assert.equal(await quote(),String(cost));
      assert.equal(await model.locator('canvas').count(),1);
     }
     await hit('[data-island-item-preview-close]');
    }
    await hit('[data-retail-review]');await hit('[data-retail-purchase]');await result('bought').waitFor();
    assert.equal((await aft()).inventory[id],1);
    await closeCatalog();
   }
   await purchase(...variants[0].slice(0,2),true);
   await purchase('tatamiChair',52,false);
   await walk(3,2);await purchase(...variants[1].slice(0,2),true);
   await walk(5,2);await purchase(...variants[2].slice(0,2),true);
   if(wave==='23')await purchase(...variants[3].slice(0,2),true);
   const remaining=1000-52-variants.reduce((cost,item)=>cost+item[1],0);
   assert.equal((await aft()).coins,remaining);
   await hit('[data-retail-back]');
   await walkToIslandFacility(page,null,{target:home});
   const dialog=page.getByRole('dialog',{name:q.lang==='en'?'My tent':'マイテント',exact:true});
   async function homeBuild(){
    await act(page.locator('[data-island-enter-home]'));
    await act(dialog.getByRole('button',{name:q.lang==='en'?'Build':'ビルド',exact:true}));
   }
   await homeBuild();
   const tile=(x,z)=>dialog.locator('[data-home-tile="'+x+','+z+'"]');
   const layout=[...variants.map(([id,,x,z])=>[id,x,z]),['tatamiChair',3,3]];
   assert.equal(await dialog.locator('[data-home-tile-kind=lantern]').count(),1);
   for(const [id,x,z] of layout){
    await act(tile(x,z));await act(dialog.locator('[data-home-place='+id+']'));
    assert.equal(await tile(x,z).getAttribute('data-home-tile-kind'),id);
    await act(dialog.locator('[data-home-action=rotate]'));
    assert.equal((await aft()).homeFurnishings.find(f=>f.item===id).rotation,1);
   }
   await screenshot('home-build');
   await act(dialog.getByRole('button',{name:q.lang==='en'?'Walk':'室内を歩く',exact:true}));
   const view=dialog.locator('[data-island-home-renderer=webgl]');
   await view.locator('canvas').waitFor();
   const rendered=new Set((await view.getAttribute('data-island-home-indoor-models')).split(','));
   assert.deepEqual(rendered,new Set(layout.map(([id])=>id)), 'all placed furniture has a live room mesh');
   if(process.env.FURNITURE_HERO_PROOF)
    await view.and(dialog.locator('[data-island-home-avatar=high-school-warrior][data-island-home-avatar-render=model]')).waitFor();
   await screenshot('home-display');
   await act(dialog.locator('.island-home-exit'));
   await enter(true);await homeBuild();
   for(const [id,x,z] of layout){
    assert.equal(await tile(x,z).getAttribute('data-home-tile-kind'),id);
    assert.equal((await aft()).inventory[id],0);
    assert.equal((await aft()).homeFurnishings.find(f=>f.item===id).rotation,1);
   }
   assert.equal(await dialog.locator('[data-home-tile-kind=lantern]').count(),1);
   assert.equal((await aft()).coins,remaining);assert.deepEqual(errors,[]);
   console.log('PASS',q.lang,'wave '+wave,Number(wave)>=11?'catalog expansion:':'12-item expansion:',' all three real displays, WebGL previews, purchased '+variants.length+' new items and 1 existing item, placed them alongside a legacy lantern and reloaded');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
