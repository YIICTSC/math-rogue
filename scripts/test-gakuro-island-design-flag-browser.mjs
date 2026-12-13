import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const work=await mkdtemp(join(tmpdir(),'island-design-flag-'));
const shots=process.env.ISLAND_FLAG_SHOTS;
if(shots)await mkdir(shots,{recursive:true});
const titleURL='/island-flag-test',key='gakuro-island-save-v1',first='2026-07-01T11:00:00+09:00';
const cases=[
 {lang:'ja',width:1280,height:800,subject:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,fallback:false},
 {lang:'en',width:390,height:844,subject:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,fallback:true},
 {lang:'hi',width:844,height:390,subject:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,fallback:true},
];
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(work,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-flag-launcher',configureServer(server){
    server.middlewares.use(titleURL,async(_req,res)=>{
     res.setHeader('Content-Type','text/html');
     res.end(await server.transformIndexHtml(titleURL,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
    });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port;
 for(const s of cases.filter(s=>!process.env.ISLAND_FLAG_CASE||process.env.ISLAND_FLAG_CASE.split(',').includes(s.lang))){
  const touch=s.lang!=='ja';
  const context=await browser.newContext({viewport:{width:s.width,height:s.height},hasTouch:touch,locale:s.lang==='en'?'en-US':'ja-JP',timezoneId:'Asia/Tokyo'});
  await context.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(80000);
  await page.addInitScript(({fallback})=>{
   const get=HTMLCanvasElement.prototype.getContext;
   if(fallback)HTMLCanvasElement.prototype.getContext=function(name,...args){
    if(/^webgl/.test(name))return null;
    return get.call(this,name,...args);
   };
   const write=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
   Storage.prototype.setItem=function(key,text){
    if(window.failIslandFlag&&key===window.islandFlagKey)throw new DOMException('test capacity','QuotaExceededError');
    return write.call(this,key,text);
   };
   Storage.prototype.removeItem=function(key){
    if(window.failIslandFlag&&key===window.islandFlagKey)throw new DOMException('test capacity','QuotaExceededError');
    return remove.call(this,key);
   };
  },{fallback:s.fallback});
  await page.clock.setFixedTime(new Date(first));
  await page.goto(url+titleURL+'?lang='+s.lang,{waitUntil:'commit'});
  const card=page.locator('[data-mini-game-id=GAKURO_ISLAND]');
  try{await card.waitFor();}catch(e){
   console.error('Launcher did not appear',errors,await page.locator('body').innerText().catch(()=>''));throw e;
  }
  const example=await page.evaluate(async({key,first,low})=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts');
   const now=new Date(first).getTime(),base=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた'},now);
   const world=e.getIsland(base.seed),at=world.entities.find(p=>p.kind==='hall');
   const candidates=world.tiles.filter(p=>e.canWalk(world,p)&&Math.abs(at.x-p.x)+Math.abs(at.z-p.z)===1);
   const p=candidates.find(p=>p.x===at.x&&p.z>at.z)??candidates[0];
   if(!p)throw Error('No walkable tile at the hall');
   const st={...base,position:{x:p.x,z:p.z},coins:19,energy:13};
   localStorage.setItem(key,e.writeIslandSave(st));
   if(low) localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');return {x:at.x,z:at.z};
  },{key,first,low:process.env.ISLAND_FLAG_LOW==='1'});
  const hit=locator=>touch?locator.tap():locator.click();
  const enter=async()=>{
   await hit(card);
   const chooser=page.locator('[data-island-problem-entry]');
   await hit(chooser.getByRole('button',{name:s.subject,exact:true}));
   await hit(chooser.getByRole('button',{name:s.unit}).first());
   await hit(chooser.getByRole('button',{name:s.start}));
   await hit(page.getByRole('button',{name:s.resume}).first());
   await page.locator('[data-island-phase=field]').waitFor();
   await page.locator('[data-island-renderer="'+(s.fallback?'2d':'webgl')+'"]').waitFor();
  };
  const entry=page.locator('[data-island-design-open]');
  const editor=page.locator('[data-island-design]');
  const controls=token=>editor.locator('[data-island-design-'+token+']');
  const flag=page.locator(s.fallback?'[data-island-design-flag-2d=posted]':'[data-island-design-flag3d=posted]');
  const open=async()=>{
   if(!await entry.isVisible())await hit(page.getByRole('button',{name:/アイランドノート|Island notebook/}).first());
   await hit(entry);await editor.waitFor();
  };
  const leave=async()=>{
   await hit(controls('close'));
   await editor.waitFor({state:'detached'});
   await hit(page.locator('.island-sheet>header>button').first());
  };
  const snapshot=()=>page.evaluate(k=>{
   const x=JSON.parse(localStorage.getItem(k)).state;
   return {...x,clockMinutes:null};
  },key);
  await enter();
  // Opening the ordinary notebook is trusted field input and records day 1.
  // Let that independent save finish before asserting the editor never
  // changes any of the normal saved fields.
  await hit(page.getByRole('button',{name:/アイランドノート|Island notebook/}).first());
  await page.waitForFunction(k=>{
   const entry=JSON.parse(localStorage.getItem(k))?.state?.residentProgression;
   return entry?.playedDays===1&&entry.lastPlayedDay===1;
  },key,{timeout:12000});
  const original=await snapshot();
  assert.equal(await flag.count(),0);
  await open();
  const paint=async(x,z,palette)=>{
   if(palette!==undefined)await hit(editor.locator('[data-island-design-color="'+palette+'"]'));
   const grid=controls('grid');await grid.scrollIntoViewIfNeeded();
   const b=await grid.boundingBox();
   assert(b&&b.width>40);
   const a=b.x+(x+.5)*b.width/32,c=b.y+(z+.5)*b.height/32;
   if(touch)await page.touchscreen.tap(a,c);else await page.mouse.click(a,c);
  };
  if(s.lang==='ja'){
   const grid=controls('grid'),coord=async(x,z)=>{const b=await grid.boundingBox();return [b.x+(x+.5)*b.width/32,b.y+(z+.5)*b.height/32];};
   const line=async(x,z,xx,zz)=>{
    await page.mouse.move(...await coord(x,z));await page.mouse.down();
    await page.mouse.move(...await coord(xx,zz),{steps:2});await page.mouse.up();
   };
   for(const [palette,lines] of [[5,[[2,24,29,24],[3,26,28,26],[4,28,27,28]]],[4,[[15,8,15,24],[8,17,15,22],[15,21,23,16]]],[3,[[9,8,21,8],[11,10,19,10],[13,12,17,12]]],[7,[[13,6,18,6],[14,7,17,7]]]]){
    await hit(editor.locator('[data-island-design-color="'+palette+'"]'));
    for(const l of lines)await line(...l);
   }
  }else for(let i=10;i<21;i++)await paint(i,14,i===10?1:undefined);
  const apply=controls('flag-apply'),remove=controls('flag-remove'),save=controls('save');
  const file=()=>page.evaluate(async k=>{
   const d=await import('/src/mini-games/gakuro-island/islandDesignFlagData.ts');
   const identity=JSON.parse(localStorage.getItem(k)).state;
   const key=d.islandDesignFlagKey(identity);window.islandFlagKey=key;
   return {key,raw:localStorage.getItem(key),pixels:d.loadIslandDesignFlag(localStorage,identity).pixels};
  },key);
  assert.equal((await file()).pixels,null);
  await hit(save);
  await controls('status=saved').waitFor();
  await hit(apply);
  const posted=await file();
  assert.equal(posted.pixels?.length,1024);assert.notEqual(posted.pixels,null);
  await leave();
  try{await flag.waitFor({timeout:14000});}catch(error){
   console.error('FLAG_DEBUG',await page.evaluate(()=>({mode:document.querySelector('[data-island-scene]')?.getAttribute('data-island-renderer'),host:document.querySelector('.gi-scene-host')?.outerHTML.slice(0,1300),dialog:[...document.querySelectorAll('[role=dialog]')].map(x=>x.getAttribute('aria-label')),flags:[...document.querySelectorAll('[data-island-design-flag-2d],[data-island-design-flag3d]')].map(el=>el.outerHTML.slice(0,200))})),errors);
   if(shots)await page.screenshot({path:join(shots,'hall-debug-'+s.lang+'.png')});
   throw error;
  }
  if(shots){
   const scene=page.locator('[data-island-scene]');
   await page.waitForTimeout(200);
   await scene.screenshot({path:join(shots,'island-hall-flag-'+s.lang+'.png')});
  }
  await open();
  await paint(14,17,6);
  assert.deepEqual(await file(),posted,'unsaved edit must not replace flag');
  await hit(save);
  assert.deepEqual(await file(),posted,'saving editor must not replace flag');
  await page.evaluate(()=>window.failIslandFlag=true);
  await hit(apply);
  assert.deepEqual(await file(),posted,'failed reapply must preserve exact old flag');
  await page.evaluate(()=>window.failIslandFlag=false);
  await hit(apply);
  const changed=await file();assert.notEqual(changed.pixels,posted.pixels);
  await leave();
  await page.reload({waitUntil:'commit'});await enter();await flag.waitFor();
  assert.deepEqual(await file(),changed);
  await open();
  await page.evaluate(()=>window.failIslandFlag=true);
  await hit(remove);
  assert.deepEqual(await file(),changed,'failed removal must preserve the last valid flag');
  await page.evaluate(()=>window.failIslandFlag=false);
  await hit(remove);
  assert.equal((await file()).pixels,null);
  await leave();await flag.waitFor({state:'detached'});
  assert.deepEqual(await snapshot(),original,'normal island save fields must not be changed');
  assert.deepEqual(errors,[]);assert(Number.isInteger(example.x));
  await context.close();
  console.log('PASS real launcher and hall flag',s.lang,s.width,s.height,s.fallback?'fallback 2D':'WebGL','save→explicit flag, edits not posted, failure preservation, reload and removal');
 }
}finally{await browser?.close();await vite?.close();await rm(work,{recursive:true,force:true});}
