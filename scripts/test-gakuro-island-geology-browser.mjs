import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {disableCivicWebgl,routeCivicHero} from './fixtures/island-civic-room-proof.mjs';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;

try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';
 const langs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'料理もコインも変えていません'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'Meals and coins are unchanged'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'りょうりも コインも そのままです'},
 ];
 for(const spec of langs){
  if(process.env.GEOLOGY_CASE&&spec.lang!==process.env.GEOLOGY_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  await disableCivicWebgl(context);
  const fallback=process.env.CIVIC_FALLBACK==='1';
  const page=await context.newPage(),errors=[];
  if(process.env.ISLAND_HERO_ASSETS)await routeCivicHero(page,'magic-minato');
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=(loc, options)=>spec.lang==='ja'?loc.click(options):loc.tap(options);
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(async({key,time,lang})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),g=await import('/src/mini-games/gakuro-island/museumGeologyActions.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',avatar:'magic-minato',mode:'real'},time);
    const w=e.getIslandForState(s),p=e.islandFacilityDoor(w,'facility-museum');
    s.position={x:p.x,z:p.z};s.coins=40;s.energy=17;s.inventory.stone=6;
    s.geology={version:1,specimens:{pebble:'held',sand:'held'}};
    const step=[['ArrowRight',1,0],['ArrowLeft',-1,0],['ArrowDown',0,1],['ArrowUp',0,-1]],id=p=>p.x+','+p.z;
    const q=[[s.position,[]]],seen=new Set([id(s.position)]);
    let forward;
    for(const [position,trace]of q){
     if(g.geologyFieldChoices({...s,position}).includes('angular')){forward=trace;break;}
     for(const [a,dx,dz]of step){
      const n={x:position.x+dx,z:position.z+dz},f=id(n);
      if(!seen.has(f)&&e.canStepIslandSurface(s,position,n)){seen.add(f);q.push([n,[...trace,[a,f,id(position)]]]);}
     }
    }
    if(!forward?.length)throw Error('No reachable rock fixture');
    const opposite={ArrowRight:'ArrowLeft',ArrowLeft:'ArrowRight',ArrowUp:'ArrowDown',ArrowDown:'ArrowUp'};
    const reverse=forward.slice().reverse().map(([a,_,prior])=>[opposite[a],prior]);
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',lang==='ja'?'normal':'low');
    return {start:s.position,forward,reverse};
   },{key,time,lang:spec.lang});
   const gallery=page.locator('[data-island-geology]');
   const enterGallery=async()=>{
    await act(page.locator('[data-island-facility-entry=facility-museum]'));
    // Leaving the hall starts a fresh WebGL scene. Allow a software WebGL
    // runner the same startup budget as the other museum exhibits.
    await act(page.locator('[data-museum-geology-open]'),{timeout:45000});
    await gallery.waitFor();
   };
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));

   };
   const cell=(x,z)=>page.locator('[data-geology-pos="'+x+','+z+'"]');
   async function center(x,z){
    await page.waitForFunction(({x,z})=>{
     const xy=document.querySelector('[data-geology-pose]')?.getAttribute('data-geology-pose')?.split(',').map(Number);
     return xy&&Math.abs(xy[0]-x)<.16&&Math.abs(xy[1]-z)<.16;
    },{x,z},{timeout:10000});
    await cell(x,z).waitFor();
   }
   async function move(x,z,dx,dz,key){
    if(spec.lang==='ja'){
     await page.keyboard.down(key);try{await center(x,z);}finally{await page.keyboard.up(key);}
    }else{
     const stick=gallery.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
     const box=await stick.boundingBox(),sx=box.x+box.width/2,sy=box.y+box.height/2,cdp=await context.newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+dx*26,y:sy+dz*26,id:1}]});
     try{await center(x,z);}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    }
   }
   const walk=async path=>{for(const [a,id]of path){await page.keyboard.press(a);await page.locator('[data-island-position="'+id+'"]').waitFor();}};
   await open();await walk(fixture.forward);
   await act(page.locator('[data-geology-field=angular]'));
   assert.equal((await payload()).geology.specimens.angular,'held');assert.equal((await payload()).energy,16);
   assert.equal(await page.locator('[data-geology-field=angular]').count(),0);
   await walk(fixture.reverse);await enterGallery();
   const room=gallery.locator('[data-store-room=geology]');
   await room.and(gallery.locator('[data-store-renderer='+(fallback?'map':'webgl')+']')).waitFor();
   if(fallback)await room.locator('[data-island-room-avatar=magic-minato]').waitFor();
   else{
    await room.locator('[data-room-hero=magic-minato][data-geology-specimens="0"]').waitFor();
    if(process.env.ISLAND_HERO_ASSETS)await room.locator('[data-room-hero-render=model]').waitFor();
   }
   assert.equal(await gallery.locator('[data-geology-donate]').count(),0);
   await move(3,2,0,-1,'KeyW');
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreGeologyQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.geology.specimens.angular==='displayed')throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(gallery.locator('[data-geology-donate=angular]'));
    await gallery.getByRole('status').filter({hasText:'標本は手元に残っています'}).waitFor();
    assert.equal((await payload()).geology.specimens.angular,'held');await page.evaluate(()=>window.restoreGeologyQA());
   }
   for(const id of ['angular','pebble','sand'])await act(gallery.locator('[data-geology-donate='+id+']'));
   await gallery.locator('[data-geology-count="3"]').waitFor();
   if(!fallback)await room.locator('[data-geology-specimens="7"]').waitFor();
   await move(2,2,-1,0,'KeyA');await act(gallery.locator('[data-geology-inspect=angular]'));
   if(spec.lang==='ja'&&!fallback)await gallery.locator('[data-geology-model=webgl] canvas').waitFor();
   else await gallery.locator('[data-geology-model=illustrated]').waitFor();
   await act(gallery.locator('[data-geology-turn]'));assert.equal(await gallery.locator('[data-geology-turn]').getAttribute('aria-pressed'),'true');
   await act(gallery.locator('[data-geology-compare]'));assert.equal(await gallery.locator('.island-geology-compare figure').count(),2);
   await gallery.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'geology-comparison-'+spec.lang+'.png')});
   await move(4,2,1,0,'KeyD');await move(4,4,0,1,'KeyS');
   await act(gallery.locator('[data-geology-layer-toggle]'));await gallery.locator('[data-geology-layers=settled]').waitFor();
   if(!fallback)await room.locator('[data-geology-display=settled]').waitFor();
   assert.equal((await payload()).energy,16);assert.equal((await payload()).coins,40);assert.equal((await payload()).inventory.stone,6);
   await open();await enterGallery();await gallery.locator('[data-geology-count="3"]').waitFor();
   if(!fallback)await room.locator('[data-geology-specimens="7"][data-geology-display=mixed]').waitFor();
   assert.deepEqual((await payload()).position,fixture.start);
   assert.deepEqual(errors,[]);
   console.log('PASS geology '+spec.lang+' '+spec.width+'×'+spec.height+': walk and find field sample, donate at desk, compare shapes, sediment model, persistent gallery.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
