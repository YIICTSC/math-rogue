import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'rpg-block-thumbnails-'));
await mkdir(output,{recursive:true});
const png='images/rpg/workshop/block-atlas-v1.webp';
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rpg-block-atlas-browser',configureServer(s){
   s.middlewares.use((req,res,next)=>{const path=(req.url||'').split('?')[0];
    if(path!=='/workshop'&&path!=='/scene')return next();
    const component=path==='/scene'?'voxel-workshop':'compact-workshop';
    res.setHeader('Content-Type','text/html');
    res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/'+component+'.tsx"></script>');
   });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const origin='http://127.0.0.1:'+vite.httpServer.address().port;
 const open=async(page,path,seen)=>{
  if(seen)page.on('request',r=>{if(r.url().endsWith(png))seen.push(r.url());});
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});
 };
 if(!process.env.ATLAS_SCENE_ONLY){
  for(const [width,height,touch] of [[1366,768,false],[390,844,true],[844,390,true],[320,568,true]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch});p.setDefaultTimeout(30000);
   const errors=[],seen=[];p.on('pageerror',e=>errors.push(e.message));
   const act=loc=>touch?loc.tap():loc.click();
   await open(p,'/workshop',seen);
   const panel=p.getByRole('dialog',{name:'建築工房'}),list=panel.locator('.voxel-material-grid');
   const cell=b=>list.locator('[data-material="'+b+'"]');
   await cell('birch_stairs').locator('[data-block-thumbnail]').waitFor();
   const total=await p.evaluate(()=>window.workshopQA.materials);
   assert(total>=200);assert.equal(await list.locator('[data-material]').first().getAttribute('data-material'),'wood');assert.equal(await list.locator('[data-block-thumbnail]').count(),total);
   const box=await cell('birch_stairs').boundingBox();assert(box&&box.width>=42&&box.height>=42);
   const realArt=await cell('birch_stairs').locator('[data-block-thumbnail] img').evaluate(el=>({
    url:el.currentSrc,size:el.naturalWidth,xy:[el.style.left,el.style.top].join(':'),
   }));
   assert(realArt.url.endsWith('block-atlas-v1.webp'));assert.equal(realArt.size,1152);assert.equal(seen.length,1);
   const diff=await cell('birchplank').locator('[data-block-thumbnail] img').evaluate(el=>[el.style.left,el.style.top].join(':'));
   assert.notEqual(realArt.xy,diff);
   await act(cell('birch_stairs'));await panel.locator('.voxel-selection [data-block-thumbnail="birch_stairs"]').waitFor();
   assert.match(await panel.locator('.voxel-selection h3').innerText(),/白樺/);
   await act(panel.getByRole('button',{name:'詳細を閉じる'}));
   const find=panel.getByRole('textbox',{name:'素材を検索'});
   await find.fill('白樺');assert((await list.locator('[data-material]').count())<total);
   assert(await cell('birch_stairs').isVisible());await find.fill('');
   assert.equal(await list.locator('[data-material]').count(),total);
   const shape=await panel.evaluate(el=>({
    left:el.scrollWidth,width:el.clientWidth,
    grid:el.querySelector('.voxel-inventory-list').clientHeight,slot:el.querySelector('.voxel-slot').getBoundingClientRect().height,
   }));assert(shape.left<=shape.width+1&&shape.grid>=shape.slot*2,JSON.stringify(shape));
   if(process.env.ATLAS_CAPTURE&&width===1366)await p.screenshot({path:join(output,'rpg-block-thumbnails-desktop.png'),timeout:8000,animations:'disabled'});
   if(process.env.ATLAS_CAPTURE&&width===390)await p.screenshot({path:join(output,'rpg-block-thumbnails-touch.png'),timeout:8000,animations:'disabled'});
   await act(cell('birch_stairs'));await act(panel.getByRole('button',{name:'登録',exact:true}));
   assert.equal(await p.evaluate(()=>window.workshopQA.chosen),'birch_stairs');assert.deepEqual(errors,[]);
   await p.close();console.log('PASS',width,height,'full atlas',total,'single request, search, item detail and register');
  }
  const p=await browser.newPage();
  await p.route('**/block-atlas-v1.webp',route=>route.abort());await open(p,'/workshop');
  await p.locator('[data-material="birch_stairs"] [data-item-art=stairs]').waitFor();
  await p.locator('[data-material="birch_stairs"]').click();await p.getByRole('button',{name:'登録',exact:true}).click();
  assert.equal(await p.evaluate(()=>window.workshopQA.chosen),'birch_stairs');await p.close();
  console.log('PASS: unavailable atlas falls back to original shape art, with working selection.');
 }
 if(process.env.ATLAS_SCENE_ONLY||process.env.ATLAS_SCENE){
  const page=await browser.newPage({viewport:{width:1366,height:768}});page.setDefaultTimeout(45000);
  await open(page,'/scene');
  const action=page.locator('.rpg-voxel-palette-button');
  await action.waitFor({state:'attached'}); // Desktop shows the workshop and hotbar directly.
  if(await action.isVisible()){
   await action.locator('[data-block-thumbnail]').waitFor();
   if(await action.getAttribute('aria-expanded')!=='true')await action.click();
  }
  await page.locator('.rpg-voxel-slots [data-block-thumbnail]').first().waitFor();
  await page.getByRole('button',{name:'建築工房',exact:true}).click();
  const panel=page.getByRole('dialog',{name:'建築工房'});await panel.locator('[data-material="birch_stairs"] [data-block-thumbnail]').waitFor();
  if(process.env.ATLAS_SCENE_CAPTURE)await page.screenshot({path:join(output,'rpg-online-block-atlas.png'),timeout:8000,animations:'disabled'}).catch(e=>console.warn(e.message));
  await panel.locator('[data-material="birch_stairs"]').click();
  await panel.getByRole('button',{name:'登録',exact:true}).click();
  await page.locator('.rpg-voxel-slots [data-block-thumbnail="birch_stairs"]').waitFor();
  console.log('PASS: actual 3D construction palette, workshop, and hotbar after assignment.');
 }
}finally{await browser?.close();await vite?.close();}
