import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {chromium,devices} from 'playwright';
import sharp from 'sharp';
import {replayEarthRange} from './fixtures/earth-stream-replay.mjs';
const out=process.env.QA_OUTPUT??'tmp/earth-street-live',entry='/__earth_photoreal_live';
await mkdir(out,{recursive:true});
let server,browser;
try{
 server=await createServer({appType:'custom',cacheDir:out+'/vite',logLevel:'error',
  optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','peerjs','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null,...(process.env.EARTH_QA_FS_ALLOW?{fs:{allow:[process.cwd(),process.env.EARTH_QA_FS_ALLOW]}}:{})},plugins:[{name:'live-photoreal-qa',configureServer(s){
   s.middlewares.use(entry,async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(req.originalUrl||req.url,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-photoreal-live.tsx"></script>'));});
  }}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}:undefined});
 const url='http://127.0.0.1:'+server.httpServer.address().port+entry;
 const mobile=process.env.EARTH_PHOTO_MOBILE==='1',fixtureMode=process.env.EARTH_PHOTO_FIXTURE==='1';
 const ctx=await browser.newContext(mobile?{...devices['iPhone 13'],deviceScaleFactor:1,defaultBrowserType:undefined}:{viewport:{width:1360,height:880}});
 const page=await ctx.newPage(),errors=[],glErrors=[],requests=new Set();let externalPhotos=0,imageRequests=0;let fixtureSearch=0;
 page.on('request',r=>{if(/api\.kartaview\.org|commons\.wikimedia\.org\/w\/api\.php/.test(r.url()))externalPhotos++;if(r.url().includes('storage13.openstreetcam.org'))imageRequests++;});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/THREE.WebGLProgram|GL_INVALID|Shader Error/.test(m.text()))glErrors.push(m.text());});
 page.on('response',r=>{if(r.ok()&&/cyberjapandata\.gsi\.go\.jp\/xyz\/seamlessphoto/.test(r.url()))requests.add(fixtureMode?'fixture aerial tile':'real GSI aerial imagery');if(r.ok()&&/cyberjapandata\.gsi\.go\.jp\/xyz\/.*_png/.test(r.url()))requests.add(fixtureMode?'fixture elevation tile':'real GSI elevation');if(r.status()===206&&r.url().includes('download.versatiles.org/osm-vector/'))requests.add('real streamed OSM');});
 const fixtureDem=await sharp({create:{width:256,height:256,channels:3,background:{r:0,g:15,b:60}}}).png().toBuffer();
 const fixturePhoto=await sharp({create:{width:256,height:256,channels:3,background:{r:115,g:131,b:91}}}).jpeg().toBuffer();
 const realTileCache=process.env.EARTH_PHOTO_TILE_CACHE;
 if(realTileCache)await mkdir(realTileCache,{recursive:true});
 const pending=new Map();
 await page.route('**/*',async r=>{
  const u=r.request().url();if(fixtureMode&&u.includes('download.versatiles.org/osm-vector/'))return replayEarthRange(r);
  if(fixtureMode&&u.includes('api.kartaview.org/2.0/photo/')){
   const q=new URL(u).searchParams;const lat=Number(q.get('lat')),lng=Number(q.get('lng'));fixtureSearch++;
   const data=[0,1].map((v)=>({id:String(991+v),lat,lng:lng+.00001*v,sequenceId:'123',sequenceIndex:String(v),visibility:'public',status:'active',autoImgProcessingStatus:'FINISHED',autoImgProcessingResult:'BLURRED',fileurlTh:'https://storage13.openstreetcam.org/files/photo/fixture-'+v+'.jpg',heading:'91',username:'CI-fixture-only'}));
   return r.fulfill({json:{status:{apiCode:600},result:{data}},headers:{'access-control-allow-origin':'*'}});
  }
  if(fixtureMode&&u.includes('storage13.openstreetcam.org/files/photo/fixture-'))return r.fulfill({body:fixturePhoto,contentType:'image/jpeg',headers:{'access-control-allow-origin':'*'}});if(/\.(ogg|mp3|wav|m4a)(\?|$)/i.test(u))return r.abort();
  // Optional test transport only: replay the unmodified upstream tile bytes
  // in environments where browser network access fails but HTTPS CLI works.
  // No fabricated map, DEM or satellite images; source URL and SHA are recorded.
  if(fixtureMode&&u.startsWith('https://cyberjapandata.gsi.go.jp/xyz/')){
   const photo=u.endsWith('.jpg');return r.fulfill({body:photo?fixturePhoto:fixtureDem,contentType:photo?'image/jpeg':'image/png',headers:{'access-control-allow-origin':'*'}});
  }
  if(realTileCache&&/^https:\/\/cyberjapandata\.gsi\.go\.jp\/xyz\/[a-z0-9_]+\/\d+\/\d+\/\d+\.(png|jpg|txt)$/i.test(u)){
   const name=createHash('sha256').update(u).digest('hex'),file=realTileCache+'/'+name;
   if(!pending.has(u))pending.set(u,(async()=>{
    let bytes;try{bytes=await readFile(file);}catch{
     const {stdout}=await promisify(execFile)('curl',['-fsS','--max-time','20','--max-filesize','2000000',u],{encoding:'buffer',maxBuffer:2100000});
     bytes=stdout;await writeFile(file,bytes);await writeFile(file+'.json',JSON.stringify({url:u,sha256:createHash('sha256').update(bytes).digest('hex')}));
    }return bytes;
   })());
   try{const body=await pending.get(u);return r.fulfill({body,contentType:u.endsWith('.jpg')?'image/jpeg':u.endsWith('.png')?'image/png':'text/plain',headers:{'access-control-allow-origin':'*'}});}
   catch{return r.fulfill({status:404,body:''});}
  }
  return r.continue();
 });
 const bundled=[],vectorRequests=[];page.on('request',r=>{if(/\/earth-world\/(?:kanto-v1|street-v1)\//.test(r.url()))bundled.push(r.url());if(r.url().includes('download.versatiles.org/osm-vector/'))vectorRequests.push(r.url());});
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'フォトリアル',exact:true}).click({timeout:60000});
 if(process.env.EARTH_PHOTO_DEMO)await page.getByRole('button',{name:process.env.EARTH_PHOTO_DEMO,exact:true}).click();
 await page.screenshot({path:out+'/menu.png'});assert.deepEqual(vectorRequests,[],'No vector downloads before area generation');assert.deepEqual(bundled,[]);
 await page.getByRole('button',{name:'開始地点を生成',exact:true}).click();
 const begin=page.getByRole('button',{name:'ゲームを始める',exact:true}).or(page.getByRole('button',{name:'近くの安全な地点でゲームを始める',exact:true}));
 await begin.waitFor({timeout:120000}).catch(async e=>{console.log('FAILED TO PREPARE',await page.locator('body').innerText(),errors,[...requests]);await page.screenshot({path:out+'/prepare-failed.png'});throw e;});
 const terrain=await page.locator('.earth-atlas-data[role="status"]').innerText();console.log(fixtureMode?'FIXTURE TERRAIN':'LIVE TERRAIN',terrain);
 assert.match(terrain,/標高取得 ([\d,]+) \/ \1\s/);assert.match(terrain,/開始地点の地物を生成/);
 await begin.click();
 const scene=page.getByTestId('rpg-world-3d');await scene.waitFor({timeout:90000});
 await page.waitForFunction(()=>{const d=document.querySelector('[data-testid="rpg-world-3d"]')?.dataset;return d?.artStyle==='earth-photoreal'&&Number(d.earthMeshes)>=16&&Number(d.earthExactBuildingCells)>30&&Number(d.earthPhotoTiles)>=8&&Number(d.earthFrames)>10;},{},{timeout:120000});
 const get=()=>scene.evaluate(e=>({style:e.dataset.artStyle,meshes:+e.dataset.earthMeshes,faces:+e.dataset.earthFaces,buildingCells:+e.dataset.earthExactBuildingCells,photoTiles:+e.dataset.earthPhotoTiles,frames:+e.dataset.earthFrames,renderStats:e.dataset.renderStats,position:document.documentElement.dataset.photoLocation}));
 await page.waitForFunction(isNarita=>Number(document.querySelector('[data-testid="rpg-world-3d"]')?.dataset.earthStreetDetails)>0&&(!isNarita||Number(document.querySelector('[data-testid="rpg-world-3d"]')?.dataset.earthStreetMapped)>0),process.env.EARTH_PHOTO_DEMO==='成田駅',{timeout:60000}).catch(async e=>{console.log('STREET DIAGNOSTIC',await scene.evaluate(e=>({...e.dataset})),await get());await page.screenshot({path:out+'/street-diagnostic.png'});throw e;});
 const detail=await scene.evaluate(e=>({count:+e.dataset.earthStreetDetails,mapped:+e.dataset.earthStreetMapped,names:e.dataset.earthStreetNames}));
 const before=await get();console.log('LIVE SCENE',before,[...requests]);assert(requests.has(fixtureMode?'fixture aerial tile':'real GSI aerial imagery')&&requests.has(fixtureMode?'fixture elevation tile':'real GSI elevation')&&requests.has('real streamed OSM'));
 await page.screenshot({path:out+'/street.png',timeout:30000});
 const button=page.getByRole('button',{name:'📷 周辺の実写・地物',exact:true});await button.click();
 const modal=page.getByRole('dialog',{name:'実際の風景と地物',exact:true});await modal.waitFor();
 assert.equal(await modal.locator('img').count(),0);assert.equal(externalPhotos,0);assert.equal(imageRequests,0);
 await modal.getByRole('button',{name:'現地写真を検索',exact:true}).click();
 await page.waitForFunction(()=>{const i=document.querySelector('.earth-street-overlay img');return i?.complete&&i?.naturalWidth>0;},{},{timeout:30000});
 const image=await modal.locator('figure').getAttribute('data-earth-street-photo');
 const text=await modal.innerText();assert.match(text,/OpenStreetMap contributors/);assert.match(text,/CC BY/);assert.match(text,/位置情報付き実写|道路からの実写/);assert(externalPhotos>=1);if(fixtureMode)assert.equal(fixtureSearch,1);
 const bounds=()=>modal.evaluate(e=>{const b=e.getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,w:innerWidth,h:innerHeight};});let r=await bounds();assert(r.left>=0&&r.top>=0&&r.right<=r.w&&r.bottom<=r.h);
 await page.screenshot({path:out+'/real-photo.png',timeout:30000});await modal.getByRole('button',{name:'→',exact:true}).click();await page.waitForFunction(()=>{const i=document.querySelector('.earth-street-overlay img');return i?.complete&&i?.naturalWidth>0;});
 assert.notEqual(await modal.locator('figure').getAttribute('data-earth-street-photo'),image);assert(externalPhotos>=1);
 await modal.getByRole('button',{name:'閉じる',exact:true}).click();await modal.waitFor({state:'hidden'});
 // Actual game camera controls and walking, not an injected camera/model.
 if(!mobile){
  for(const key of ['d','s','a','w']){await page.keyboard.down(key);await page.waitForTimeout(900);await page.keyboard.up(key);const q=JSON.parse((await get()).position),o=JSON.parse(before.position);if(Math.hypot(q.x-o.x,q.z-o.z)>.1)break;}
 }
 else {const stick=page.locator('.rpg-movement-controls');await stick.waitFor();const box=await stick.boundingBox();await page.touchscreen.tap(box.x+box.width*.5,box.y+box.height*.25);}
 const after=await get();const from=JSON.parse(before.position),to=JSON.parse(after.position);assert(Math.hypot(to.x-from.x,to.z-from.z)>.05,'Real player movement');
 await page.screenshot({path:out+'/walk.png',timeout:30000});
 await page.getByRole('button',{name:'2D / 3D',exact:true}).click();
 await scene.waitFor({state:'hidden',timeout:30000});await page.getByRole('button',{name:'2D / 3D',exact:true}).click();
 await scene.waitFor({timeout:30000});
 await page.waitForFunction(()=>Number(document.querySelector('[data-testid="rpg-world-3d"]')?.dataset.earthExactBuildingCells)>30,{},{timeout:60000});
 if(mobile){await page.setViewportSize({width:844,height:390});await page.screenshot({path:out+'/landscape.png',timeout:30000});await button.click();await modal.waitFor();assert.equal(await modal.locator('img').count(),0);r=await bounds();assert(r.left>=0&&r.top>=0&&r.right<=r.w&&r.bottom<=r.h);await page.screenshot({path:out+'/landscape-photo.png',timeout:30000});await modal.getByRole('button',{name:'閉じる',exact:true}).click();}
 assert.deepEqual(errors,[]);assert.deepEqual(glErrors,[]);assert.deepEqual(bundled,[]);
 await writeFile(out+'/receipt.json',JSON.stringify({terrain,requests:[...requests],detail,image,before,after,externalPhotos,errors,glErrors},null,2));
 console.log('PASS actual Earth World menu, '+(fixtureMode?'deterministic tile fixture + real streamed OSM':'live terrain/imagery/OSM')+', photoreal triangles, walk and 2D/3D switch',mobile?'mobile':'desktop');
}finally{await browser?.close();await server?.close();}
