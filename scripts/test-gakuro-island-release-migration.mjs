import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {walkToIslandFacility} from './fixtures/island-civic-walk.mjs';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-release-migration-'));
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
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-release-migration',configureServer(s){
  s.middlewares.use('/island-test',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));});
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const hero='magic-minato',root=process.env.ISLAND_HERO_ASSETS??'public/models/protagonists';
 const [portrait,model]=await Promise.all(['png','glb'].map(ext=>readFile(join(root,hero+'.'+ext))));
 assert.equal(portrait.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(model.subarray(0,4).toString(),'glTF');
 const oldQuality='learning-rogue:gakuro-island:quality',selectedQuality=oldQuality+':v2';
 for(const q of [{seed:'sunrise-mile',legacy:false},{seed:'clover-shores',legacy:false},{seed:'sunrise-mile',legacy:true}]){
  const context=await browser.newContext({locale:'ja-JP',viewport:{width:1200,height:760}});
  let page;const errors=[];
  try{
   page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
   await page.route('**/models/protagonists/'+hero+'.*',route=>{
    const ext=new URL(route.request().url()).pathname.split('.').at(-1);
    if(ext==='png'||ext==='glb')return route.fulfill({contentType:ext==='png'?'image/png':'model/gltf-binary',body:ext==='png'?portrait:model});
    return route.continue();
   });
   await page.clock.setFixedTime(time);await page.goto(url+'?lang=ja',{waitUntil:'domcontentloaded'});
   const fixture=await page.evaluate(async({key,time,q,hero,oldQuality})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:q.seed,mode:'real',name:'こもれび島',playerName:'波音',avatar:hero},time);
    const w=e.getIslandForState({...s,shopLayout:'legacy',campusSite:'deferred',parkSite:'deferred'});
    const oldShop=w.entities.find(x=>x.id==='shop'),h=w.entities.find(x=>x.id==='hall');
    s.position=w.tiles.find(t=>Math.abs(t.x-h.x)+Math.abs(t.z-h.z)===1&&e.canWalk(w,t));
    s.inventory.apple=4;s.coins=128;s.energy=17;
    if(q.legacy){
     const path=w.tiles.find(p=>p.x<30&&!e.islandPathTileIssue(w,p));if(!path)throw Error('No permitted legacy path tile');
     s.customPaths[path.x+','+path.z]='stone';
    }
    const d=JSON.parse(e.writeIslandSave(s));delete d.state.shopLayout;delete d.state.campusSite;delete d.state.parkSite;
    const raw=JSON.stringify(d);localStorage.setItem(key,raw);localStorage.setItem(oldQuality,'low');
    return {raw,oldShop:{x:oldShop.x,z:oldShop.z},paths:s.customPaths};
   },{key,time,q,hero,oldQuality});
   const button=name=>page.getByRole('button',{name,exact:true});
   const begin=async()=>{
    await page.locator('[data-mini-game-id=GAKURO_ISLAND]').click();
    const pick=page.locator('[data-island-problem-entry]');
    await pick.getByRole('button',{name:'計算',exact:true}).click();
    await pick.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
    await pick.getByRole('button',{name:/この条件で開始/}).click();
   };
   const controls=()=>[page.getByRole('checkbox',{name:'軽い画質にする',exact:true}),page.getByRole('checkbox',{name:'音楽と効果音',exact:true})];
   const raw=()=>page.evaluate(k=>localStorage.getItem(k),key);
   await begin();await button('設定').click();const [low,sound]=controls();assert.equal(await low.isChecked(),false);assert.equal(await sound.isChecked(),true);
   assert.equal(await raw(),fixture.raw);await button('閉じる').click();
   await page.getByRole('button',{name:/つづきから/}).click();
   const measurement=await page.evaluate(async({key})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),raw=localStorage.getItem(key);
    const s=e.readIslandSave(raw),world=e.getIslandForState(s);
    const hall=world.entities.find(x=>x.id==='hall'),shop=world.entities.find(x=>x.id==='shop');
    return {shop:{x:shop.x,z:shop.z},gap:Math.abs(hall.x-shop.x)+Math.abs(hall.z-shop.z),paths:s.customPaths,door:e.islandFacilityDoor(world,'facility-museum')};
   },{key});
   if(q.legacy){assert.deepEqual(measurement.shop,fixture.oldShop);assert.deepEqual(measurement.paths,fixture.paths);}
   else{assert.equal(measurement.gap,3);assert.notDeepEqual(measurement.shop,fixture.oldShop);}
   await walkToIslandFacility(page,'facility-museum');
   const entry=page.locator('[data-island-facility-entry=facility-museum]');await entry.click();
   const room=page.locator('[data-island-interior=museum]'),r=await room.boundingBox();
   assert(r&&r.width>=1198&&r.height>=758);
   await room.locator('[data-island-room-avatar='+hero+'][data-island-room-avatar-style=model]').waitFor();
   await room.locator('[data-island-indoor-portrait='+hero+'] img').evaluate(img=>img.decode());
   await room.locator(':scope > header > button').click();await entry.waitFor();
   const field=page.locator('[data-island-phase=field]');
   assert.equal(await field.getAttribute('data-island-position'),measurement.door.x+','+measurement.door.z);
   await button('アイランドノート').click();await button('設定').click();assert.equal(await sound.isChecked(),true);
   await low.click();assert.equal(await low.isChecked(),true);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),selectedQuality),'low');
   await page.reload({waitUntil:'domcontentloaded'});await begin();await button('設定').click();
   assert.equal(await low.isChecked(),true);assert.equal(await sound.isChecked(),true);
   const written=JSON.parse(await raw()).state;
   assert.equal(written.avatar,hero);assert.equal(written.coins,128);assert.equal(written.energy,17);assert.equal(written.inventory.apple,4);
   assert.deepEqual(written.customPaths,fixture.paths);assert.deepEqual(written.position,measurement.door);assert.deepEqual(errors,[]);
   console.log('PASS',q.seed,q.legacy?'protected authored shop and path':'three-tile shop spacing','old lightweight save; new defaults, normal entry, real walk, fullscreen Minato, same door, retained manual choice and inventory');
  }catch(e){console.log('FAIL',q,errors,e);throw e;}
  finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
