import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const out=process.env.QA_OUTPUT??await mkdtemp(join(tmpdir(),'rpg-bucket-'));
await mkdir(out,{recursive:true});
const route='/__bucket_hotbar';
const vite=await createServer({publicDir:false,appType:'custom',cacheDir:join(out,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'bucket-hotbar',configureServer(s){
  s.middlewares.use(route,async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end(await s.transformIndexHtml(route,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-bucket-hotbar.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+route;
 for(const mode of ['create','earth','explore']){
  const touch=mode!=='create',page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1200,height:800},hasTouch:touch,isMobile:touch});
  page.on('pageerror',e=>console.error(e));
  const activate=loc=>touch?loc.tap():loc.click();
  const visible=()=>page.locator('[data-bucket-action]:visible').evaluateAll(items=>items.map(b=>b.dataset.bucketAction));
  await page.goto(url+'?mode='+mode);
  const dock=page.locator('.rpg-voxel-dock'),slot=dock.locator('.rpg-voxel-slots button');
  await dock.waitFor();
  assert.deepEqual(await visible(),[],'non-bucket even when all buckets are owned');
  if(!await slot.first().isVisible())await activate(page.getByRole('button',{name:'素材・建築ツール'}));
  for(const [i,item,expected] of [[0,'バケツ','scoop'],[1,'水入りバケツ','water'],[2,'溶岩入りバケツ','lava']]){
   await activate(slot.nth(i));
   await activate(dock.getByRole('button',{name:'建築工房',exact:true}));
   const workshop=page.getByRole('dialog',{name:'建築工房'});
   await activate(workshop.getByRole('button',{name:item,exact:true}));
   await activate(workshop.getByRole('button',{name:'登録',exact:true}));
   await workshop.waitFor({state:'hidden'});
   assert.deepEqual(await visible(),mode==='explore'?[expected]:item==='バケツ'?['scoop','water','lava']:['water','lava']);
   if(i===0){
    if(touch)await activate(page.getByRole('button',{name:'素材・建築ツール'}));
    await page.screenshot({path:join(out,`${mode}-bucket.png`)});
    const buttons=await page.locator('[data-bucket-action]:visible').all();
    for(const b of buttons){const box=await b.boundingBox(),v=page.viewportSize();
     assert(box&&box.height>=40&&box.x>=0&&box.y>=0&&box.x+box.width<=v.width+1&&box.y+box.height<=v.height+1);}
    if(touch)await activate(page.getByRole('button',{name:'素材・建築ツール'}));
   }
  }
  await activate(slot.nth(3));
  assert.deepEqual(await visible(),[]);
  await page.reload();
  await dock.waitFor();
  assert.deepEqual(await visible(),mode==='explore'?['scoop']:['scoop','water','lava'],'bucket slot persists after reload');
  console.log('PASS real 3D workshop and shortcut',mode);
  await page.close();
 }
}finally{await browser?.close();await vite.close();}
