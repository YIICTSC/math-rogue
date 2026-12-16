import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-design-browser-'));
await mkdir(output,{recursive:true});
const cases=[
 {lang:'ja',width:1280,height:800,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,design:'マイデザイン'},
 {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,design:'My Design'},
 {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,design:'まいでざいん'},
];
const route='/island-design-test',first='2026-07-01T11:00:00+09:00',islandKey='gakuro-island-save-v1';
const launcherOnly=process.env.DESIGN_QA_LAUNCHER_ONLY==='1';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-design-existing-launcher',configureServer(s){
   s.middlewares.use(route,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const origin='http://127.0.0.1:'+vite.httpServer.address().port;
 for(const spec of cases.filter(s=>!process.env.DESIGN_QA_LANG||process.env.DESIGN_QA_LANG.split(',').includes(s.lang))){
  const touch=spec.lang!=='ja',context=await browser.newContext({viewport:{width:spec.width,height:spec.height},hasTouch:touch,
   locale:spec.lang==='en'?'en-US':'ja-JP',timezoneId:'Asia/Tokyo'});
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
  await page.clock.setFixedTime(new Date(first));
  await page.goto(origin+route+'?lang='+spec.lang,{waitUntil:'commit'});
  const card=page.locator('[data-mini-game-id=GAKURO_ISLAND]'),hit=button=>touch?button.tap():button.click();
  await card.waitFor();
  const stock=await page.evaluate(async({islandKey,first})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const base={seed:'design-qa-island',name:'デザイン試験島',playerName:'旅人'};
   const real=e.createIsland({...base,mode:'real'},new Date(first).getTime());
   const play=e.createIsland({...base,mode:'play'},new Date(first).getTime());
   const alt=e.createIsland({...base,seed:'design-second-island',mode:'real'},new Date(first).getTime());
   for(const s of [real,play,alt]){s.energy=13;s.coins=29;s.inventory.wood=3;s.inventory.stone=2;}
   const stock={real:e.writeIslandSave(real),play:e.writeIslandSave(play),alt:e.writeIslandSave(alt)};
   localStorage.setItem(islandKey,stock.real);localStorage.setItem(islandKey+':play',stock.play);
   localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
   return stock;
  },{islandKey,first});
  await page.reload({waitUntil:'commit'});
  const field=page.locator('[data-island-phase=field]');
  const choose=async(mode='real')=>{
   await hit(card);
   const chooser=page.locator('[data-island-problem-entry]');
   await hit(chooser.getByRole('button',{name:spec.math,exact:true}));
   await hit(chooser.getByRole('button',{name:spec.unit}).first());
   await hit(chooser.getByRole('button',{name:spec.start}));
   const resume=mode==='real'?page.getByRole('button',{name:spec.resume}):page.getByRole('button',{name:/練習の島|れんしゅうの しま|Practice island/i});
   await hit(resume.first());await field.waitFor();
  };
  const invariants=async expected=>assert.deepEqual(await field.evaluate(el=>[el.dataset.islandPosition,Number(el.dataset.islandEnergy)]),expected);
  const snapshotIsland=()=>page.evaluate(key=>{
   const raw=localStorage.getItem(key),state=JSON.parse(raw).state;
   return Object.fromEntries(['position','energy','coins','inventory','produceParcel','lodgeConstruction','homeFurnishings','avatar'].map(k=>[k,state[k]??null]));
  },islandKey);
  await choose();
  const original=await snapshotIsland(),shown=[original.position.x+','+original.position.z,13];
  await invariants(shown);
  assert.equal(original.coins,29);assert.equal(original.inventory.wood,3);
  if(launcherOnly){
   if(process.env.QA_OUTPUT)await page.screenshot({path:join(output,'launcher-'+spec.lang+'.png')});
   assert.deepEqual(errors,[]);
   console.log('PASS baseline launcher '+spec.lang+' '+spec.width+'x'+spec.height+' no-editor baseline; real island/selection/save verified');
   await context.close();continue;
  }

  const editor=page.locator('[data-island-design]'),grid=editor.locator('[data-island-design-grid]');
  const button=part=>{const [attr,value]=part.split('=');return editor.locator('[data-island-design-'+attr+(value===undefined?'':'="'+value+'"')+']');};
  const open=async()=>{
   const launch=page.locator('[data-island-design-open]');
   if(!await launch.isVisible()){
    await hit(page.getByRole('button',{name:/アイランドノート|Island notebook/}).first());
   }
   await launch.waitFor();assert.match(await launch.innerText(),new RegExp(spec.design,'i'));
   await hit(launch);await editor.waitFor();await grid.waitFor();
   await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-island-design-grid'));
  };
  const point=async(x,y)=>{
   const b=await grid.boundingBox();assert(b&&b.width>40&&b.height>40);
   return {x:b.x+(x+.5)*b.width/32,y:b.y+(y+.5)*b.height/32};
  };
  const dot=async(x,y)=>{
   const p=await point(x,y);
   if(touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);
  };
  const drawSample=async()=>{
   await grid.scrollIntoViewIfNeeded();
   const stroke=async(x,y,xx,yy)=>{
    const a=await point(x,y),b=await point(xx,yy);
    if(touch){
     const steps=Math.max(Math.abs(x-xx),Math.abs(y-yy),1);
     for(let i=0;i<=steps;i++)await dot(Math.round(x+(xx-x)*i/steps),Math.round(y+(yy-y)*i/steps));
    }else{
     await page.mouse.move(a.x,a.y);await page.mouse.down();
     await page.mouse.move(b.x,b.y,{steps:5});await page.mouse.up();
    }
   };
   {
    const strokes=[
     [5,[[3,27,28,27],[5,29,26,29],[4,25,12,25],[18,25,28,25]]],
     [4,[[15,13,15,25],[15,23,10,19],[15,22,21,18],[11,20,8,20],[20,19,23,19]]],
     [1,[[10,9,20,9],[10,9,15,15],[20,9,15,15],[12,5,18,5]]],
     [2,[[12,10,18,10],[13,11,17,11],[14,12,16,12]]],
     [3,[[13,8,17,8],[15,7,15,10]]],
    ];
    for(const [palette,lines] of strokes){
     const tint=button('color='+palette);
     await hit(tint);await tint.and(page.locator('[aria-pressed=true]')).waitFor();
     const swatch=await tint.locator('span').evaluate(el=>getComputedStyle(el).backgroundColor);
     const rgb=swatch.match(/\d+/g).slice(0,3).map(Number);
     for(const line of lines)await stroke(...line);
     assert.equal(await readTile(...lines.at(-1).slice(2)),JSON.stringify([...rgb,255]),'sample stroke uses the selected color');
    }
   }
  };
  const readTile=(x,y)=>grid.evaluate((el,[x,y])=>{
   const c=el instanceof HTMLCanvasElement?el:el.querySelector('canvas');
   if(c){
    const ctx=c.getContext('2d'),d=ctx.getImageData(Math.floor((x+.5)*c.width/32),Math.floor((y+.5)*c.height/32),1,1).data;
    return JSON.stringify([...d]);
   }
   const item=el.querySelector('[data-island-design-cell="'+x+','+y+'"],[data-x="'+x+'"][data-y="'+y+'"]');
   if(!item)throw Error('No independent cell read for design grid');
   return item.getAttribute('data-color')??getComputedStyle(item).backgroundColor;
  },[x,y]);
  const status=code=>editor.locator('[data-island-design-status='+code+']');
  const storage=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('gakuro-island:my-design:v1:')).map(k=>[k,localStorage.getItem(k)])));
  await open();
  const x=10,y=9,empty=await readTile(x,y),keysBefore=await storage();
  await hit(button('color=1'));await hit(button('tool=pen'));await dot(x,y);
  const color1=await readTile(x,y);assert.notEqual(color1,empty);
  await hit(button('color=3'));await dot(x,y);
  const color3=await readTile(x,y);assert.notEqual(color3,color1);assert.notEqual(color3,empty);
  await hit(button('undo'));assert.equal(await readTile(x,y),color1);
  await hit(button('redo'));assert.equal(await readTile(x,y),color3);
  await hit(button('tool=eraser'));await dot(x,y);assert.equal(await readTile(x,y),empty);
  await hit(button('undo'));assert.equal(await readTile(x,y),color3);
  let keyboardPixel;
  if(spec.lang==='ja'){
   await hit(button('tool=pen'));await hit(button('color=2'));
   await grid.focus();
   const [cx,cy]=(await grid.getAttribute('data-island-design-cursor')).split(',').map(Number);
   const dx=cx<31?1:-1,dy=cy<31?1:-1;
   await page.keyboard.press(dx===1?'ArrowRight':'ArrowLeft');await page.keyboard.press(dy===1?'ArrowDown':'ArrowUp');
   keyboardPixel=[cx+dx,cy+dy];
   assert.equal(await grid.getAttribute('data-island-design-cursor'),keyboardPixel.join(','));
   const previous=await readTile(...keyboardPixel);
   await page.keyboard.press('Space');const painted=await readTile(...keyboardPixel);assert.notEqual(painted,previous);
   await page.keyboard.press('Control+z');assert.equal(await readTile(...keyboardPixel),previous);
   await page.keyboard.press('Control+Shift+z');assert.equal(await readTile(...keyboardPixel),painted);
  }
  await hit(button('save'));await status('saved').waitFor();
  await page.waitForFunction(before=>{
   return Object.keys(localStorage).some(k=>/design/i.test(k)&&localStorage.getItem(k)!==(before[k]??null));
  },keysBefore);
  const saved=await storage(),changed=Object.keys(saved).filter(k=>keysBefore[k]!==saved[k]);
  assert.equal(changed.length,1,'only the standalone design save may change');
  const designKey=changed[0],saveBody=JSON.parse(saved[designKey]);
  assert.equal(saveBody.version,1);assert.match(saveBody.pixels,/^[.0-7]{1024}$/);
  assert.equal(saveBody.pixels[y*32+x],'3');
  if(keyboardPixel)assert.equal(saveBody.pixels[keyboardPixel[1]*32+keyboardPixel[0]],'2');
  await page.evaluate(key=>{
   const write=Storage.prototype.setItem;
   window.qaRestoreDesignStorage=()=>{Storage.prototype.setItem=write;};
   Storage.prototype.setItem=function(k,value){if(k===key)throw new DOMException('QA quota','QuotaExceededError');return write.call(this,k,value);};
  },designKey);
  await hit(button('tool=eraser'));await dot(x,y);assert.equal(await readTile(x,y),empty);
  await hit(button('save'));await status('save-failed').waitFor();
  assert.equal((await storage())[designKey],saved[designKey]);
  assert.equal(await readTile(x,y),empty,'failed save preserves the editable draft');
  await page.evaluate(()=>window.qaRestoreDesignStorage());
  if(spec.lang==='ja'){
   await page.keyboard.press('Escape');await button('discard').waitFor();
   await page.keyboard.press('Escape');await button('discard').waitFor({state:'hidden'});
  }else{
   await hit(button('close'));await button('discard').waitFor();await hit(button('keep'));
  }
  await grid.waitFor();
  assert.equal(await readTile(x,y),empty);
  await hit(button('close'));await button('discard').waitFor();await hit(button('discard'));
  await editor.waitFor({state:'detached'});
  await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-island-design-open'));
  await invariants(shown);assert.deepEqual(await snapshotIsland(),original);
  await page.reload({waitUntil:'commit'});await choose();await open();
  assert.equal(await readTile(x,y),color3,'last valid image survives reload and failed save');
  if(process.env.QA_OUTPUT&&process.env.DESIGN_QA_ART==='1'&&spec.lang!=='hi'){
   await drawSample();
   assert.notEqual(await readTile(15,24),await readTile(2,24),'actual sample input added the stem');
   await page.screenshot({path:join(output,'design-'+spec.lang+'.png')});
   await hit(button('close'));await button('discard').waitFor();await hit(button('discard'));
  }else await hit(button('close'));
  await editor.waitFor({state:'detached'});
  assert.deepEqual(await snapshotIsland(),original);
  if(spec.lang==='ja'){
   await page.reload({waitUntil:'commit'});await choose('play');await open();
   assert.equal(await readTile(x,y),empty,'same seed and time in the free slot does not share canvas');
   await hit(button('close'));await editor.waitFor({state:'detached'});
   await page.goto(origin+route+'?lang='+spec.lang,{waitUntil:'commit'});await card.waitFor();
   await page.evaluate(({k,alt})=>localStorage.setItem(k,alt),{k:islandKey,alt:stock.alt});
   await page.reload({waitUntil:'commit'});await choose();await open();
   assert.equal(await readTile(x,y),empty,'other island in the same slot does not share canvas');
   assert.equal((await storage())[designKey],saved[designKey]);
   await hit(button('close'));await editor.waitFor({state:'detached'});
   const altKey=await page.evaluate(({k})=>{
    const {mode,seed,createdAt}=JSON.parse(localStorage.getItem(k)).state;
    const key='gakuro-island:my-design:v1:'+encodeURIComponent(JSON.stringify([mode,seed,createdAt]));
    localStorage.setItem(key,'broken QA');return key;
   },{k:islandKey});
   await open();await status('damaged').waitFor();assert.equal(await readTile(x,y),empty);
   await hit(button('close'));await editor.waitFor({state:'detached'});
   assert.equal((await storage())[altKey],'broken QA','malformed record is not silently overwritten');
   assert.equal((await storage())[designKey],saved[designKey]);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS My Design '+spec.lang+' '+spec.width+'x'+spec.height+': '+(touch?'native touch':'keyboard/mouse')+'; real launcher, two colors, undo/redo, erase, quota rejection+discard, reload, preserved island'+(spec.lang==='ja'?', slot and island isolation':''));
  await context.close();
 }
 console.log('Proof folder: '+output);
}finally{await browser?.close();await vite?.close();}
