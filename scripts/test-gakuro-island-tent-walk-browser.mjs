import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.ISLAND_HOME_SCREENSHOTS?resolve(process.env.ISLAND_HOME_SCREENSHOTS):await mkdtemp(join(tmpdir(),'gakuro-island-tent-'));
await mkdir(output,{recursive:true});
let vite,browser;
const errors=[];
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const [mode,width,height,level] of [['desktop',1280,800,0],['portrait',390,844,0],['landscape',844,390,0],['fallback',390,844,1]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'ja-JP'});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(25000);
  const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
  await card.waitFor();
  const before=await page.evaluate(async ({level,mode})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
   const state=e.createIsland({mode:'real',name:'こもれび島',playerName:'ひなた',seed:'ribbon-river'});
   state.position=h.homeEntrance(state);state.homeLevel=level;
   state.homeFurnishings=[{item:'bench',x:2,z:3,rotation:0}];
   state.inventory.lantern=2;
   localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2',mode==='fallback'?'low':'normal');
   return {energy:state.energy,position:state.position.x+','+state.position.z};
  },{level,mode});
  const choose=async()=>{
   await card.click();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
   await page.getByRole('button',{name:/つづきから/}).click();
  };
  await choose();
  const button=(name)=>page.getByRole('button',{name,exact:true});
  const door=page.locator('[data-island-enter-home]');
  await door.click();
  const home=page.getByRole('dialog',{name:level?'マイハウス':'マイテント'});
  const room=home.locator('.island-home');
  const at=async()=>(await room.getAttribute('data-island-home-pose')).split(',').map(Number);
  const readEnergy=()=>page.locator('[data-island-energy]').getAttribute('data-island-energy').then(Number);
  const walk=home.getByRole('button',{name:'室内を歩く',exact:true}),build=home.getByRole('button',{name:'ビルド',exact:true});
  const stick=home.getByRole('group',{name:'室内の移動'});
  assert.equal(await walk.getAttribute('aria-pressed'),'true');
  assert.equal(await home.locator('[data-home-tile]').count(),0);
  assert.deepEqual(await at(),[3,level?8:6]);
  if(mode==='fallback'){
   await home.getByRole('img',{name:'室内マップ'}).waitFor();
   assert.equal(await home.locator('canvas').count(),0);
  } else await home.locator('[data-island-home-renderer=webgl] canvas').waitFor();
  await page.screenshot({path:join(output,'tent-walk-'+mode+'.png')});
  if(mode==='desktop'){
   const hold=async(key,ms)=>{await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key);};
   await hold('ArrowDown',450);
   // Walking through the doorway returns to the same outdoor tile without using energy.
   await home.waitFor({state:'hidden',timeout:5000});
   assert.equal(await page.locator('[data-island-position]').getAttribute('data-island-position'),before.position);
   assert.equal(await readEnergy(),before.energy);
   await page.waitForTimeout(180);
   assert.equal(await home.count(),0,'leaving does not immediately re-enter the tent');
   await door.click();
   assert.deepEqual(await at(),[3,6]);
   const readPoseUntil=async(bounds)=>{
    await page.waitForFunction(({xMin,zMax})=>{
     const p=document.querySelector('.island-home')?.getAttribute('data-island-home-pose');
     if(!p)return false;
     const [x,z]=p.split(',').map(Number);
     return x>xMin&&z<zMax;
    },bounds,{timeout:15000});
   };
   await page.keyboard.down('ArrowUp');
   try{
    // Wait for the actual animation pose instead of assuming CI's rendering rate.
    await readPoseUntil({xMin:2.9,zMax:3.87});
    await page.waitForTimeout(450);
   }finally{await page.keyboard.up('ArrowUp');}
   const hit=await at();
   assert(hit[1]>3.69&&hit[1]<3.87,'solid bench stops movement at '+hit);
   await page.keyboard.down('KeyW');await page.keyboard.down('KeyD');
   await readPoseUntil({xMin:hit[0]+.35,zMax:hit[1]-.15});
   const diagonal=await at();
   assert(diagonal[0]>hit[0]+.35&&diagonal[1]<hit[1]-.15,'diagonal walks continuously around the bench '+diagonal);
   await build.click();
   const stopped=await at();
   await page.waitForTimeout(130);
   assert.deepEqual(await at(),stopped);
   await walk.click();await page.waitForTimeout(130);
   assert.deepEqual(await at(),stopped,'held keys must not carry into the next walk');
   await page.keyboard.up('KeyW');await page.keyboard.up('KeyD');
   // Held input must also stop when the in-room study overlay opens.
   await page.keyboard.down('KeyA');
   await home.getByRole('button',{name:'問題',exact:true}).click();
   const study=page.locator('[data-island-study]');await study.waitFor();
   const paused=await at();await page.waitForTimeout(120);
   assert.deepEqual(await at(),paused);
   await study.getByRole('button',{name:'島へ戻る'}).click();await study.waitFor({state:'detached'});
   await page.waitForTimeout(120);assert.deepEqual(await at(),paused);await page.keyboard.up('KeyA');
  }else{
   const cdp=await page.context().newCDPSession(page);
   const b=await stick.boundingBox();assert(b&&b.y>=0&&b.y+b.height<=height,'touch stick in viewport '+mode);
   const x=b.x+b.width*.69,y=b.y+b.height*.29;
   const initial=await at();
   const buttons=await home.locator('.island-home-utility button').all();
   for(const button of buttons){
    const bounds=await button.boundingBox();
    assert(bounds&&bounds.x>=b.x+b.width,'stay clear of the pinned movement pad');
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   try{
    await stick.locator('xpath=self::*[@data-active="true"]').waitFor({timeout:5000});
    const floating=await stick.boundingBox();
    assert(floating&&Math.abs(floating.x+floating.width/2-x)<2&&Math.abs(floating.y+floating.height/2-y)<2,'stick centers on the starting touch');
    await page.waitForTimeout(100);
    assert.deepEqual(await at(),initial,'touch without a drag does not move');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+26,y:y-26,id:1}]});
    await page.waitForFunction(([x,z])=>{
     const pose=document.querySelector('.island-home')?.getAttribute('data-island-home-pose')?.split(',').map(Number);
     return pose&&pose[0]>x+.25&&pose[1]<z-.25;
    },initial,{timeout:7000});
   }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   await stick.locator('xpath=self::*[@data-active="false"]').waitFor({timeout:5000});
   // The stick zeros its vector synchronously; React may still paint the pose
   // already queued by the preceding frame. Read after two frames before
   // asserting that the settled pose stays strictly unchanged after release.
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const diagonal=await at();
   assert(diagonal[0]>initial[0]+.25&&diagonal[1]<initial[1]-.25,'touch diagonal moves along both axes '+diagonal);
   await page.waitForTimeout(120);assert.deepEqual(await at(),diagonal,'touch release stops movement');
  }
  assert.equal(await readEnergy(),before.energy);
  await build.click();
  const tile=home.locator('[data-home-tile="1,2"]');await tile.click();
  assert.equal(await home.locator('[data-home-tile]').count(),level?81:49);
  await home.locator('[data-home-place=lantern]').click();
  await home.locator('[data-island-home-placed="2"]').waitFor();
  assert.equal(await readEnergy(),before.energy-1);
  await page.screenshot({path:join(output,'tent-build-'+mode+'.png')});
  await home.getByRole('button',{name:'島へ出る',exact:true}).click();
  const field=page.locator('[data-island-position]');
  assert.equal(await field.getAttribute('data-island-position'),before.position);
  await door.click();
  assert.deepEqual(await at(),[3,level?8:6]);
  await build.click();await tile.locator('xpath=self::*[@data-home-tile-kind="lantern"]').waitFor();
  await home.getByRole('button',{name:'島へ出る',exact:true}).click();
  if(mode==='desktop'){
   await page.reload();await choose();await door.click();await build.click();
   await tile.locator('xpath=self::*[@data-home-tile-kind="lantern"]').waitFor();
  }
  await page.close();console.log('PASS '+mode+' real menu, controls, placement, return and saved furniture');
 }
 assert.deepEqual(errors,[]);
 console.log('Screenshots',output);
}finally{await browser?.close();await vite?.close();}
