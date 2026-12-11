import assert from 'node:assert/strict';
import {routeCivicHero} from './fixtures/island-civic-room-proof.mjs';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-vacation-photo-'));await mkdir(output,{recursive:true});
const path='/vacation-hero';
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'vacation-hero',configureServer(v){
  v.middlewares.use(path,async(req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await v.transformIndexHtml(req.originalUrl,
   '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island-studio-environment.tsx"></script>'));});
 }}]});
let browser;
try{
 await server.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1060,height:775},hasTouch:true}),url='http://127.0.0.1:'+server.httpServer.address().port+path;
 const high='high-school-warrior',magic='magic-minato',seen=new Set();
 page.on('request',r=>{const match=r.url().match(/\/models\/protagonists\/([^/]+)\.glb/);if(match)seen.add(match[1]);});
 await routeCivicHero(page,high);await routeCivicHero(page,magic);
 const view=page.locator('[data-studio-render]'),camera=page.locator('[data-studio-avatar-camera]');
 const preview=page.locator('[data-vacation-photo-preview]');
 async function png(source){
  await page.locator('[data-vacation-photo-take]').tap();
  await page.locator('[data-vacation-photo-preview="'+source+'"] img').waitFor();
  const info=await preview.locator('img').evaluate(async el=>{
   const b=new Uint8Array(await (await fetch(el.src)).arrayBuffer());return {signature:[...b.slice(0,8)],size:b.length};
  });
  assert.deepEqual(info.signature,[137,80,78,71,13,10,26,10]);assert(info.size>512);
 }
 await page.goto(url+'?snow&hero='+high);
 await page.evaluate(async()=>{
  const {captureStudioScene}=await import('/src/mini-games/gakuro-island/islandStudioCapture.ts');
  const original=document.createElement('canvas');original.width=2;original.height=1;
  const originalContext=original.getContext('2d');originalContext.fillStyle='#ff0000';originalContext.fillRect(0,0,2,1);
  const body=document.createElement('div');body.style.cssText='position:absolute;left:-2000px;top:0;width:128px;height:96px';
  body.innerHTML='<div data-studio-render="2d"><svg class="island-studio-flat" width="128" height="96" viewBox="0 0 32 24"><rect width="32" height="24" fill="#0000ff"/><g transform="translate(1 0)"><title>HERO</title><image x="12" y="10" width="8" height="12" preserveAspectRatio="xMidYMax meet"/></g></svg></div>';
  body.querySelector('image').setAttribute('href',original.toDataURL('image/png'));document.body.append(body);
  try{
   const photo=await captureStudioScene(body);
   if(!photo||photo.source!=='2d')throw Error('No composited lightweight portrait PNG');
   const bitmap=await createImageBitmap(photo.blob);
   try{
    if(bitmap.width!==128||bitmap.height!==96)throw Error('Unexpected canvas resolution');
    const inspect=document.createElement('canvas');inspect.width=128;inspect.height=96;
    const ctx=inspect.getContext('2d');ctx.drawImage(bitmap,0,0);
    const rgb=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data.slice(0,3)).join();
    if(rgb(67,79)!=='255,0,0'||rgb(67,56)!=='0,0,255'||rgb(49,79)!=='0,0,255')throw Error('The portrait did not preserve alignment, offset, and size.');
   }finally{bitmap.close();}
   const unsafe=body.cloneNode(true);unsafe.querySelector('image').setAttribute('href','https://example.invalid/forbidden.png');
   if(await captureStudioScene(unsafe))throw Error('External portrait was not rejected');
  }finally{body.remove();}
 });
 await page.locator('[data-studio-avatar="'+high+'"][data-studio-avatar-render="model"]').waitFor();
 assert(seen.has(high));await camera.tap();
 assert.equal(await view.getAttribute('data-studio-camera'),'hero');
 await view.screenshot({path:join(output,'villa-high-school-actual-glb.png')});
 await page.getByRole('button',{name:'庭を見る',exact:true}).tap();
 await page.locator('[data-studio-avatar="'+high+'"][data-studio-avatar-render="model"]').waitFor();
 await png('3d');
 await preview.screenshot({path:join(output,'villa-garden-hero-photo.png')});
 await page.goto(url+'?clinic&hero='+magic);
 await page.locator('[data-studio-avatar="'+magic+'"][data-studio-avatar-render="model"]').waitFor();
 assert(seen.has(magic));await camera.tap();
 await view.screenshot({path:join(output,'clinic-magic-actual-glb.png')});
 await page.route('**/models/protagonists/'+high+'.glb*',route=>route.fulfill({status:404,body:'missing GLB'}));
 await page.goto(url+'?reload&hero='+high);
 await page.locator('[data-studio-avatar="'+high+'"][data-studio-avatar-render="portrait"]').waitFor();
 await png('3d');
 await page.setViewportSize({width:390,height:844});
 await page.goto(url+'?reload&low&hero='+high);
 const flat=page.locator('[data-studio-flat-avatar="'+high+'"]');
 await flat.and(page.locator('[data-studio-flat-avatar-render="portrait"]')).waitFor();
 assert.match(await flat.locator('image').getAttribute('href'),/^data:image\/png;base64,iVBORw0KGgo/);
 await png('2d');await preview.screenshot({path:join(output,'villa-same-hero-lightweight-photo.png')});
 await page.route('**/models/protagonists/'+high+'.png*',route=>route.fulfill({status:404,body:'missing portrait'}));
 await page.goto(url+'?reload&low&hero='+high);
 await flat.and(page.locator('[data-studio-flat-avatar-render="named-marker"]')).waitFor();
 assert(await flat.locator('title').textContent());await png('2d');
 console.log('PASS named high-school and magic GLBs, camera, garden photo, same-ID fallback for missing GLB, and lightweight portrait/missing-image PNG.');
}finally{await browser?.close();await server.close();}
