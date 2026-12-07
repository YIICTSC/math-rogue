import {resumeAfterPathLesson} from './fixtures/island-path-lesson-state.mjs';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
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
 const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,locale:'ja-JP'});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(40000);
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 const button=(name)=>page.getByRole('button',{name,exact:true});
 await page.goto(url);
 const card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 
 const chooseIsland=async()=>{
   await card.click();
   await page.locator('[data-island-problem-entry]').getByRole('heading',{name:'モード選択'}).waitFor();
   const entry=page.locator('[data-island-problem-entry]');
   await entry.getByRole('button',{name:'計算',exact:true}).click();
   await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
   await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
 };
 await card.waitFor();await chooseIsland();
 await button('設定').tap();await page.getByRole('checkbox',{name:'軽い画質にする'}).uncheck();await button('閉じる').tap();
 await button('はじめから').click();await page.getByRole('group',{name:'島候補'}).getByRole('button').nth(1).click();
 await page.getByLabel('島の名前').fill('こみち島');await button('島へ出発').click();
 const field=page.locator('[data-island-phase=field]');await field.waitFor();
 await resumeAfterPathLesson(page, chooseIsland);
 const notes=async()=>{
   await button('アイランドノート').click();
   await button('島の記録').click();
   return page.getByRole('region',{name:'島の暮らしメモ'});
 };
 const region=await notes();
 await region.waitFor();
 assert.equal(await region.locator('[data-island-checkup=paths]').textContent(),'0');
 assert.equal(await region.locator('[data-island-checkup=farming]').textContent(),'0 / 6');
 const count=(id)=>region.locator('[data-island-checkup='+id+']').textContent();
 for(const id of ['bridges','ponds','highlands','ramps'])assert.equal(await count(id),'0');
 assert.equal(await region.locator('[data-island-landscape-idea][data-has-example=false]').count(),3);
 assert.equal(await count('landscape'),'0');assert.equal(await count('outdoor-types'),'0');
 await region.getByText(/地図の「屋外設備」から/).waitFor();
 const back=button('戻る');
 await region.locator('[data-island-checkup=home]').scrollIntoViewIfNeeded();
 const visibleBack=async(locator)=>assert(await locator.evaluate((b)=>{
   const r=b.getBoundingClientRect();
   return r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 }));
 await visibleBack(back);await back.tap();
 const point=await page.evaluate(async()=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),p=await import('/src/mini-games/gakuro-island/islandPaths.ts');
   const s=e.readIslandSave(localStorage.getItem(e.ISLAND_SAVE_KEY));const {x,z}=s.position;
   return [[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:x+dx,z:z+dz})).find(q=>p.previewIslandPath(s,q,'dirt').code==='placeable');
 });
 assert(point,'spawn start has a paintable target within reach');
 await button('島の地図').click();await page.locator('[data-open-island-paths]').click();
 const editor=page.getByRole('dialog',{name:'道づくり'});
 await editor.locator('[data-path-tool=dirt]').click();
 await editor.locator(`[data-path-target="${point.x},${point.z}"]`).click();
 await editor.locator('[data-path-confirm]').click();
 await page.locator('[data-island-laid-paths="1"]').waitFor();
 await button('閉じる').click();
 await notes();
 assert.equal(await region.locator('[data-island-checkup=paths]').textContent(),'1');
 await page.screenshot({path:join(output,'island-checkup-phone.png')});
 await page.setViewportSize({width:844,height:390});
 const sheet=page.getByRole('dialog',{name:'島の記録'});
 const bounds=await sheet.boundingBox();assert(bounds&&bounds.x>=0&&bounds.x+bounds.width<=844&&bounds.y>=0&&bounds.y+bounds.height<=390);
 assert(await sheet.evaluate(el=>el.scrollHeight>el.clientHeight));
 const home=region.locator('[data-island-checkup=home]');await home.scrollIntoViewIfNeeded();
 assert.equal(await home.textContent(),'0');await visibleBack(back);
 await page.screenshot({path:join(output,'island-checkup-landscape.png')});
 const established=await page.evaluate(async()=>{
   const e=await import('/src/mini-games/gakuro-island/engine.ts'),o=await import('/src/mini-games/gakuro-island/islandOutdoorEdit.ts');
   const seed='bridge-save-6',initial=e.createIsland({seed,name:'こもれび島',playerName:'旅人',mode:'play'});
   const world=e.getIsland(seed),dirs=[[0,-1],[1,0],[0,1],[-1,0]];
   const base={...initial,energy:20,inventory:{...initial.inventory,wood:10,stone:10}};
   for(const center of world.tiles){
     if(!e.canWalk(world,center))continue;
     const work={...base,position:{x:center.x,z:center.z}};
     for(const [a,[ax,az]] of dirs.entries()){
       const lamp={x:center.x+ax,z:center.z+az};
       const placed=o.applyIslandOutdoorEdit(work,{kind:'place',point:lamp,fixture:'outdoor-lantern'});
       if(placed.code!=='placed')continue;
       for(const [b,[bx,bz]] of dirs.entries()){
         if(b===a)continue;
         const bench={x:center.x+bx,z:center.z+bz};
         if(o.applyIslandOutdoorEdit(placed.state,{kind:'place',point:bench,fixture:'outdoor-bench'}).code==='placed')
           return {save:e.writeIslandSave(placed.state),direction:b};
       }
     }
   }
   return null;
 });
 assert(established);
 for(const spec of [
  {lang:'ja',arithmetic:'計算',addition:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,continued:/つづきから/,book:'アイランドノート',record:'島の記録',region:'島の暮らしメモ',landscape:'屋外に置いた設備',types:'屋外の種類',back:'戻る',map:'島の地図'},
  {lang:'en',arithmetic:'Math',addition:/Math G1: Addition and Subtraction/i,start:/Start with These Settings/i,continued:/Continue/,book:'Island notebook',record:'Island records',region:'Island life snapshot',landscape:'Fixtures placed outdoors',types:'Outdoor types',back:'Back',map:'Island map'},
  {lang:'hi',arithmetic:'けいさん',addition:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,continued:/つづきから/,book:'アイランドノート',record:'しまの きろく',region:'しまの くらしメモ',landscape:'そとに おいた どうぐ',types:'そとの しゅるい',back:'もどる',map:'しまの ちず'},
 ]){
   const locale=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,locale:spec.lang==='en'?'en-US':'ja-JP'});
   try {
     locale.on('pageerror',e=>errors.push(e.message));
     locale.setDefaultTimeout(40000);
     await locale.addInitScript(save=>{
       localStorage.setItem('gakuro-island-save-v1',save);
       localStorage.setItem('learning-rogue:gakuro-island:quality:v2','low');
     },established.save);
     await locale.goto(url+'?lang='+spec.lang,{waitUntil:'commit'});
     const find=name=>locale.getByRole('button',{name,exact:typeof name==='string'});
     await locale.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
     const entry=locale.locator('[data-island-problem-entry]');
     await entry.getByRole('button',{name:spec.arithmetic,exact:true}).click();
     await entry.getByRole('button',{name:spec.addition}).first().click();
     await entry.getByRole('button',{name:spec.start}).click();
     await find(spec.continued).click();
     const notes=async()=>{
       await find(spec.book).click();await find(spec.record).click();
       return locale.getByRole('region',{name:spec.region});
     };
     const snapshot=await notes();
     await snapshot.getByText(spec.landscape,{exact:true}).waitFor();
     assert.match(await snapshot.textContent(),new RegExp(spec.types));
     assert.equal(await snapshot.locator('[data-island-checkup=landscape]').textContent(),'1');
     assert.equal(await snapshot.locator('[data-island-checkup=outdoor-types]').textContent(),'1');
     await visibleBack(find(spec.back));await find(spec.back).tap();
     await find(spec.map).click();await locale.locator('[data-open-island-outdoor]').click();
     await locale.locator('[data-outdoor-tile="'+established.direction+'"]').click();
     await locale.locator('[data-outdoor-tool=outdoor-bench]').click();
     await locale.locator('[data-outdoor-confirm]').click();
     await locale.locator('.island-sheet > header button').click();
     await notes();
     assert.equal(await snapshot.locator('[data-island-checkup=landscape]').textContent(),'2');
     assert.equal(await snapshot.locator('[data-island-checkup=outdoor-types]').textContent(),'2');
     await snapshot.locator('[data-island-checkup=home]').scrollIntoViewIfNeeded();
     await visibleBack(find(spec.back));
     await locale.screenshot({path:join(output,'island-checkup-'+spec.lang+'.png')});
     await find(spec.back).tap();
     await locale.locator('[data-island-phase=field]').waitFor();
   }finally{await locale.close();}
 }
 assert.deepEqual(errors,[]);console.log('PASS notebook: live path and bench changes, outdoor diversity, localized sticky Back and real entry (JA 320/844, EN/HI 390): '+output);
}finally{await browser?.close();await vite?.close();}
