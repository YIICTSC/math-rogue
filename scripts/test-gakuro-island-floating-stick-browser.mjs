import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-floating-stick-'));
await mkdir(output,{recursive:true});
const time=+new Date(2026,11,5,11);
const cases=[
 {lang:'ja',width:390,height:844,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-floating-stick',configureServer(server){server.middlewares.use('/island-test',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const spec of cases){
  if(process.env.FLOATING_CASE&&spec.lang!==process.env.FLOATING_CASE)continue;
  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},hasTouch:true,locale:'ja-JP'});
  try{
   await context.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...rest){return type.startsWith('webgl')?null:getContext.call(this,type,...rest);};
   });
   const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(24000);
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const direction=await page.evaluate(async time=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const state=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた'},time);
    const world=e.getIslandForState(state),door=e.islandFacilityDoor(world,'facility-museum');
    if(!door)throw Error('No museum entrance');
    state.position=door;state.energy=17;
    const directions=[[0,1],[1,0],[-1,0],[0,-1]];
    const dir=directions.find(([x,z])=>e.canStepIslandSurface(state,door,{x:door.x+x,z:door.z+z}));
    if(!dir)throw Error('No path from museum entrance');
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
    return dir;
   },time);
   const tap=locator=>locator.tap();
   await tap(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const picker=page.locator('[data-island-problem-entry]');
   await tap(picker.getByRole('button',{name:spec.math,exact:true}));
   await tap(picker.getByRole('button',{name:spec.unit}).first());
   await tap(picker.getByRole('button',{name:spec.start}));
   await tap(page.getByRole('button',{name:spec.resume}));
   const field=page.locator('[data-island-phase=field]');
   const outdoor=field.locator('.island-bottom [data-island-stick-floating=true]');
   await outdoor.waitFor();
   const position=(locator,key)=>locator.getAttribute(key).then(value=>value.split(',').map(Number));
   const points=(type,x,y,id=7)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id}]});
   const near=(a,b,t=.04)=>a.every((n,i)=>Math.abs(n-b[i])<t);
   const box=async pad=>{
    const b=await pad.boundingBox();
    assert(b,'joystick has a bounding box');return b;
   };
   const center=async pad=>{const b=await box(pad);return [b.x+b.width/2,b.y+b.height/2];};
   const offset=async pad=>{
    const b=await box(pad),rule='button,a,input,select,textarea,label,summary,[role=button]';
    return page.evaluate(({b,rule})=>{
     for(const dx of [1.24,1.34,1.12])for(const dy of [1.25,1.43,.96]){
      const x=Math.round(b.x+b.width*dx),y=Math.round(b.y+b.height-b.height*dy);
      if(!document.elementFromPoint(x,y)?.closest(rule))return [x,y];
     }
     throw Error('Could not find an unclaimed point in the move zone');
    },{b,rule});
   };
   const start=async(pad,location)=>{
    await points('touchStart',...location);
    await pad.and(page.locator('[data-active=true]')).waitFor();
    assert(near(await center(pad),location,1),'stick is centered at the exact first contact');
   };
   const stop=async(pad,type='touchEnd')=>{
    await points(type);
    await pad.and(page.locator('[data-active=false]')).waitFor();
   };
   const waitMovement=(locator,key,before,[dx,dz])=>page.waitForFunction(({locator,key,before,dx,dz})=>{
    const raw=document.querySelector(locator)?.getAttribute(key);if(!raw)return false;
    const [x,z]=raw.split(',').map(Number);
    return (x-before[0])*dx+(z-before[1])*dz>.28;
   },{locator,key,before,dx,dz},{timeout:9500});

   const resting=await box(outdoor);
   assert(resting.x>=9&&resting.x<=12&&Math.abs(resting.y+resting.height-(spec.height-10))<2,'outdoor default dock and safe margin');
   const fieldKey='data-island-pose',fieldPos=await position(field,fieldKey);
   let at=await offset(outdoor);
   await start(outdoor,at);
   await page.waitForTimeout(170);assert(near(await position(field,fieldKey),fieldPos),'finger down alone never starts walking outside');
   await stop(outdoor);
   assert(near(await center(outdoor),[resting.x+resting.width/2,resting.y+resting.height/2],1));

   const enter=page.locator('[data-island-facility-entry=facility-museum]');
   await tap(enter);
   const museum=page.locator('[data-island-museum]'),room=page.locator('[data-island-interior=museum]');
   const indoor=room.locator('[data-island-stick-floating=true]');
   await museum.waitFor();await indoor.waitFor();
   const dock=await box(indoor);
   assert(near([dock.x,dock.y,dock.width,dock.height],[resting.x,resting.y,resting.width,resting.height],1),'museum dock '+JSON.stringify(dock)+' outdoor '+JSON.stringify(resting));
   const museumKey='data-museum-position',museumPos=await position(museum,museumKey);
   const screenshot=async label=>{
    const image=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    await writeFile(join(output,'island-floating-stick-'+spec.lang+'-'+label+'.png'),Buffer.from(image.data,'base64'));
   };
   await screenshot('rest');
   at=await offset(indoor);await start(indoor,at);
   await page.waitForTimeout(170);assert(near(await position(museum,museumKey),museumPos),'finger down alone never starts walking inside');
   await screenshot('floating');
   await points('touchMove',at[0],at[1]-34);
   await waitMovement('[data-island-museum]',museumKey,museumPos,[0,-1]);
   await stop(indoor,'touchCancel');
   const halted=await position(museum,museumKey);await page.waitForTimeout(190);
   assert(near(await position(museum,museumKey),halted),'native touch cancellation stops walking');
   assert(near(await center(indoor),[dock.x+dock.width/2,dock.y+dock.height/2],1));
   await points('touchStart',spec.width-35,Math.round(spec.height*.4));
   await points('touchMove',spec.width-40,Math.round(spec.height*.4)-20);
   assert.equal(await indoor.getAttribute('data-active'),'false','outside the movement corner a touch does not grab the pad');
   await points('touchEnd');
   // An actual button may overlap the reserved corner. It must stay clickable.
   await room.evaluate((node,[x,y])=>{
    const b=document.createElement('button');b.textContent='QA tap';b.dataset.testCornerButton='';
    b.style.cssText='position:fixed;left:'+x+'px;top:'+y+'px;z-index:1';
    b.onclick=()=>{b.dataset.clicked='yes';};node.append(b);
   },await offset(indoor));
   const action=room.locator('[data-test-corner-button]');await tap(action);
   assert.equal(await action.getAttribute('data-clicked'),'yes');
   assert.equal(await indoor.getAttribute('data-active'),'false');
   await action.evaluate(node=>node.remove());
   at=await offset(indoor);await start(indoor,at);
   await room.locator('.island-museum-toolbar > button').first().focus();
   await page.keyboard.press('Enter');
   const study=page.locator('[data-island-study]');
   await study.waitFor();
   assert.equal(await indoor.getAttribute('aria-disabled'),'true');
   assert.equal(await indoor.getAttribute('data-active'),'false','opening the study modal clears the held input');
   await points('touchEnd');
   await tap(study.locator('header button').first());
   await study.waitFor({state:'detached'});
   assert(near(await position(museum,museumKey),halted),'closing the modal does not restore held input');
   await page.keyboard.down('KeyW');
   try{await waitMovement('[data-island-museum]',museumKey,halted,[0,-1]);}
   finally{await page.keyboard.up('KeyW');}
   await tap(room.locator(':scope > header button').first());
   await room.waitFor({state:'detached'});
   await enter.waitFor();assert(near(await position(field,fieldKey),fieldPos),'real museum exit is unaffected');
   const afterExit=await position(field,fieldKey);
   at=await offset(outdoor);await start(outdoor,at);
   await points('touchMove',at[0]+direction[0]*34,at[1]+direction[1]*34);
   await waitMovement('[data-island-phase=field]',fieldKey,afterExit,direction);
   await stop(outdoor);
   const stopped=await position(field,fieldKey);await page.waitForTimeout(170);
   assert(near(await position(field,fieldKey),stopped),'touch release stops field movement');
   assert.deepEqual(errors,[]);
   console.log('PASS',spec.width+'×'+spec.height,'same safe dock, exact first touch/neutral hold, touch drag/cancel/release, overlapping button, modal reset and keyboard');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
