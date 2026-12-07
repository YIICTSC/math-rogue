import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const out=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-civic-browser-'));
await mkdir(out,{recursive:true});
const id='magic-minato';
const assets=process.env.ISLAND_HERO_ASSETS??'public/models/protagonists';
const [glb,png]=await Promise.all(['glb','png'].map(ext=>readFile(join(assets,id+'.'+ext))));
assert.equal(glb.subarray(0,4).toString(),'glTF');
assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
const facilities={'facility-museum':'museum','facility-greenhouse':'greenhouse','facility-bakery':'bakery','facility-lunch':'lunch','facility-bank':'bank','facility-post':'post','facility-cafe':'cafe'};
const target={museum:'.island-museum',greenhouse:'[data-island-greenhouse]',bakery:'[data-island-bakery]',lunch:'[data-island-lunch]',bank:'[data-bank-balance]',post:'[data-post-unread]',cafe:'[data-island-cafe]'};
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-civic-qa',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const host='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const specs=[
  {name:'main',seed:'sunrise-mile',lang:'ja',w:1200,h:760,low:false,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,map:'島の地図',guide:'工作台を開く',from:'shore'},
  {name:'mobile',seed:'clover-shores',lang:'en',w:390,h:844,low:true,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,map:'Island map',from:'museum'},
  {name:'hiragana',seed:'ribbon-river',lang:'hi',w:844,h:390,low:true,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,map:'しまの ちず',from:'museum'},
  {name:'legend',seed:'ribbon-river',lang:'ja',w:1200,h:760,low:false,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,map:'島の地図',guide:'工作台を開く',from:'hall'},
  {name:'presets',seed:'ribbon-river',lang:'ja',w:1200,h:760,low:false,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,map:'島の地図',guide:'工作台を開く',from:'hall'},
 ];
 for(const q of specs){
  if(process.env.CIVIC_CASE&&q.name!==process.env.CIVIC_CASE)continue;
  const context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:q.touch,locale:q.lang==='en'?'en-US':'ja-JP'});
  try{
   const page=await context.newPage(),errors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
   if(q.low)await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).startsWith("webgl")?null:original.call(this,type,...args);};});
   await page.route('**/models/protagonists/'+id+'.*',route=>{const ext=new URL(route.request().url()).pathname.split('.').at(-1);return ['png','glb'].includes(ext)?route.fulfill({contentType:ext==='png'?'image/png':'model/gltf-binary',body:ext==='png'?png:glb}):route.continue();});
   const act=loc=>q.touch?loc.tap():loc.click();
   const time=new Date(2026,11,5,11).valueOf();await page.clock.setFixedTime(time);
   await page.goto(host+'?lang='+q.lang,{waitUntil:'domcontentloaded'});
   const data=await page.evaluate(async({id,time,q,ids})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({mode:'real',name:'こもれび島',playerName:'旅人',seed:q.seed,avatar:id},time),w=e.getIslandForState(s);
    const doors=Object.fromEntries(ids.map(id=>[id,e.islandFacilityDoor(w,id)]));
    const hall=w.entities.find(it=>it.id==='hall'),old=w.civicCauseway[0];
    const snap=(x,z)=>({x,z}),at=(p)=>p.x+','+p.z;
    s.position=q.from==='hall'?w.tiles.find(t=>e.canWalk(w,t)&&Math.abs(t.x-hall.x)+Math.abs(t.z-hall.z)===1):
     q.from==='museum'?doors['facility-museum']:snap(old.x-1,old.z);
    if(!s.position||!e.canWalk(w,s.position))throw Error('Start is not walkable');
    s.inventory['fossil-ammonite']=1;s.coins=180;
    const keys=[['ArrowRight',1,0],['ArrowLeft',-1,0],['ArrowUp',0,-1],['ArrowDown',0,1]];
    const route=(a,b)=>{
     const todo=[{p:a,keys:[]}], seen=new Set([at(a)]);
     for(let i=0;i<todo.length;i++){
      const n=todo[i];if(at(n.p)===at(b))return n.keys;
      for(const [key,dx,dz] of keys){const p=snap(n.p.x+dx,n.p.z+dz);if(!seen.has(at(p))&&e.canWalk(w,p)){seen.add(at(p));todo.push({p,keys:[...n.keys,[key,at(p)]]});}}
     }
     throw Error('Unreachable door');
    };
    let prev=s.position;const routes=ids.map(id=>{const result=route(prev,doors[id]);prev=doors[id];return result;});
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',q.low?'low':'normal');
    return {doors,routes,key:e.ISLAND_SAVE_KEY,width:w.width,energy:s.energy};
   },{id,time,q:{seed:q.seed,from:q.from,low:q.low},ids:Object.keys(facilities)});
   assert(data.width>33);
   await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
   const picker=page.locator('[data-island-problem-entry]');
   await act(picker.getByRole('button',{name:q.math,exact:true}));await act(picker.getByRole('button',{name:q.unit}).first());
   if(process.env.CIVIC_LAYOUT_DEBUG){
    console.log(await page.evaluate(()=>['.island-problem-entry','.main-mode-selection-screen','.main-mode-selection-screen > .relative.z-10','.mode-selection-layout','.mode-category-list','.mode-selection-units','.mode-selection-summary','.mode-selection-summary > button'].map(sel=>{const e=document.querySelector(sel),r=e.getBoundingClientRect(),s=getComputedStyle(e);return [sel,r.x,r.y,r.width,r.height,s.overflow,s.display,s.gridTemplateColumns,s.gridColumn,s.order,s.position,innerWidth,innerHeight];})));
   }
   await act(picker.getByRole('button',{name:q.start}));
   if(q.name==='presets'){
    await act(page.getByRole('button',{name:'はじめから',exact:true}));
    const presets=page.getByRole('group',{name:'島候補'});
    assert.equal(await presets.locator('[data-island-shop-gap="3"]').count(),3);
    for(const name of ['あさひ湾','クローバー浜']){
     const choice=presets.getByRole('button',{name:new RegExp(name)});await act(choice);
     assert.equal(await choice.getAttribute('aria-pressed'),'true');
    }
    assert.deepEqual(errors,[]);console.log('PASS all three real preset previews show the same 3-tile hall/shop separation');
    await page.screenshot({path:join(out,'island-preset-shop-spacing.png')});
    continue;
   }
   await act(page.getByRole('button',{name:q.resume}));
   await page.locator('[data-island-phase=field]').waitFor();
   if(q.from==='hall'){
    assert.equal(await page.locator('[data-island-facility-entry]').count(),0);
    await act(page.getByRole('button',{name:q.guide,exact:true}));
    await act(page.locator('[data-island-service=construction]'));
    await act(page.locator('[data-island-facility-map]'));
    assert.equal(await page.locator('[data-island-facility-marker]').count(),17);
    assert.equal(await page.locator('[data-island-interior]').count(),0);
    await page.screenshot({path:join(out,'island-east-district-map.png')});
    assert.deepEqual(errors,[]);console.log('PASS hall district guide, seventeen markers, no remote room entrance');continue;
   }
   const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,data.key);
   const cases=q.from==='museum'?Object.entries(facilities).slice(0,1):Object.entries(facilities);
   for(const [index,[fid,panel]] of cases.entries()){
    if(index===0&&q.from==='shore'){
     assert.equal(await page.locator('[data-island-facility-entry]').count(),0);
     assert(data.routes[index].length>=5);
    }
    for(const [key,cell] of data.routes[index]){
     await page.keyboard.press(key);
     await page.waitForFunction(cell=>document.querySelector('[data-island-phase=field]')?.getAttribute('data-island-position')===cell,cell,{timeout:4500});
    }
    await act(page.locator('[data-island-facility-entry='+fid+']'));
    const dialog=page.locator('[data-island-interior='+panel+']');
    await dialog.locator(target[panel]).first().waitFor();
    const b=await dialog.boundingBox();assert(b&&b.width>=q.w-2&&b.height>=q.h-2,'full-window interior');
    await dialog.locator('[data-island-indoor-portrait='+id+']').first().waitFor();
    if(panel==='museum'){
     if(q.low)await dialog.locator('.island-museum-map [data-island-room-avatar='+id+'] image').waitFor();
     else await dialog.locator('[data-island-room-avatar='+id+'][data-island-room-avatar-style=model]').waitFor();
     await act(dialog.getByRole('button',{name:q.lang==='ja'?'寄贈カウンター':q.lang==='hi'?'きぞう カウンター':'Donation desk',exact:true}));
     await act(dialog.locator('[data-museum-donate=fossil-ammonite]'));
     const after=await saved();assert.equal(after.fossilDonations['fossil-ammonite'],true);
     assert.equal(after.inventory['fossil-ammonite'],0);
     if(q.name==='mobile'||q.name==='hiragana'){
      await act(dialog.getByRole('button',{name:q.lang==='hi'?'てんじしつに もどる':'Back to gallery',exact:true}));
      const stick=dialog.locator('.island-museum-floor .island-stick');
      const bounds=await stick.boundingBox();
      if(!(bounds&&bounds.y>=0&&bounds.y+bounds.height<=q.h)){
       console.log('Museum layout debug',bounds,await page.evaluate(()=>['.island-interior-sheet','.island-interior-sheet>header','.island-museum-rooms','.island-museum-toolbar','.island-museum-room'].map(sel=>{const e=document.querySelector(sel),r=e?.getBoundingClientRect();return [sel,r?.top,r?.height,e?.scrollTop,getComputedStyle(e).height,innerHeight];})));
       await page.screenshot({path:join(out,'museum-viewport-diagnostic.png')});
      }
      assert(bounds&&bounds.y>=0&&bounds.y+bounds.height<=q.h,'mobile stick is fully visible');
      const cdp=await context.newCDPSession(page);
      const before=await dialog.locator('[data-museum-position]').getAttribute('data-museum-position');
      const x=bounds.x+bounds.width*.5,y=bounds.y+bounds.height*.25;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-25,id:1}]});
      try{await page.waitForFunction(old=>document.querySelector('[data-museum-position]')?.getAttribute('data-museum-position')!==old,before);}
      finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
      await page.screenshot({path:join(out,'island-museum-fullscreen-'+q.name+'.png')});
     }
    }
    if(panel==='bank'){
     await dialog.locator('[data-bank-amount]').fill('7');
     await act(dialog.locator('[data-bank-review]'));
     await act(dialog.locator('[data-bank-confirm]'));
     assert.equal((await saved()).bank.balance,7);assert.equal((await saved()).coins,173);
    }
    if(q.name==='main'&&(panel==='cafe'||panel==='lunch'||panel==='bakery'))await dialog.locator('[data-island-room-avatar='+id+'] image').waitFor();
    const exit=dialog.locator(':scope > header > button');
    await act(exit);
    const door=data.doors[fid],field=page.locator('[data-island-phase=field]');
    assert.equal(await field.getAttribute('data-island-position'),door.x+','+door.z);
    assert.equal(await dialog.count(),0);
   }
   assert.equal((await saved()).avatar,id);assert.equal((await saved()).energy,data.energy-1);assert.deepEqual(errors,[]);
   console.log('PASS',q.name,q.seed,cases.length,'real entrances, full-window UI, selected actor, donation and outside return');
   if(q.name==='main')await page.screenshot({path:join(out,'island-civic-buildings.png')});
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
