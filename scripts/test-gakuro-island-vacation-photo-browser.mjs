import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-vacation-photo-'));await mkdir(output,{recursive:true});
const path='/vacation-photo';
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'vacation-photo',configureServer(v){
  v.middlewares.use(path,async(req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await v.transformIndexHtml(req.originalUrl,
   '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island-studio-environment.tsx"></script>'));});
 }}]});
let browser;
try{
 await server.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1030,height:775},hasTouch:true}),url='http://127.0.0.1:'+server.httpServer.address().port+path;
 const canvas=page.locator('[data-studio-render="3d"] canvas'),take=page.locator('[data-vacation-photo-take]'),preview=page.locator('[data-vacation-photo-preview]');
 const png=()=>preview.locator('img').evaluate(async(el)=>{
  const bytes=new Uint8Array(await (await fetch(el.src)).arrayBuffer()),view=new DataView(bytes.buffer);
  return {signature:[...bytes.slice(0,8)],width:view.getUint32(16),height:view.getUint32(20),url:el.src};
 });
 const capture=async(mode)=>{
  await take.tap();await page.locator('[data-vacation-photo-preview="'+mode+'"] img').waitFor();
  const info=await png();
  assert.deepEqual(info.signature,[137,80,78,71,13,10,26,10]);
  assert(info.width>0&&info.height>0&&Math.max(info.width,info.height)<=1280&&info.width*info.height<=1280*960);
  return info;
 };
 await page.goto(url+'?snow');await canvas.waitFor();const storageBefore=await page.evaluate(()=>Object.entries(localStorage).sort());
 const room=await capture('3d');
 await preview.screenshot({path:join(output,'villa-souvenir-interior-preview.png')});
 let download=page.waitForEvent('download');await preview.locator('[data-vacation-photo-download]').tap();
 assert.match((await download).suggestedFilename(),/-interior\.png$/);
 await page.getByRole('button',{name:'庭を見る',exact:true}).tap();
 await preview.getByText('別荘の室内 · 3D',{exact:true}).waitFor();
 assert.equal((await png()).url,room.url,'existing photo should keep the original room');
 await preview.getByRole('button',{name:'写真を閉じる',exact:true}).tap();await preview.waitFor({state:'detached'});
 const garden=await capture('3d');assert.notEqual(garden.url,room.url);
 await preview.getByText('別荘の庭 · 3D',{exact:true}).waitFor();
 await preview.screenshot({path:join(output,'villa-souvenir-garden-preview.png')});
 assert.deepEqual(await page.evaluate(()=>Object.entries(localStorage).sort()),storageBefore);
 await page.setViewportSize({width:390,height:844});await page.goto(url+'?reload&low');
 await page.locator('[data-studio-render="2d"] svg').waitFor();await capture('2d');
 download=page.waitForEvent('download');await preview.locator('[data-vacation-photo-download]').tap();
 assert.match((await download).suggestedFilename(),/-interior\.png$/);
 await preview.screenshot({path:join(output,'villa-souvenir-mobile-preview.png')});
 await page.locator('[data-studio-render]').evaluate(el=>el.removeAttribute('data-studio-render'));await take.tap();
 await page.getByRole('status').getByText(/撮影できませんでした/).waitFor();
 console.log('PASS actual 3D interior and garden photo, PNG preview/download, touch lightweight PNG, no save mutation, and unavailable renderer.');
}finally{await browser?.close();await server.close();}
