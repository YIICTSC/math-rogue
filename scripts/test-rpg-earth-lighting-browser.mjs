import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const output=process.env.QA_OUTPUT;
if(output)await mkdir(output,{recursive:true});
let vite,browser;
try{
 vite=await createServer({cacheDir:'tmp/vite-earth-lighting',publicDir:false,appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'earth-lighting-qa',configureServer(server){
  server.middlewares.use('/__earth_lighting',async(req,res)=>{
   const pixels=req.url?.startsWith('/pixels');
   res.setHeader('Content-Type','text/html');
   res.end(await server.transformIndexHtml('/__earth_lighting','<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><div id="root"></div>'+
     (pixels?'':'<script type="module" src="/scripts/fixtures/earth-drive-controls.tsx"></script>')));
  });
 }}]});
 await vite.listen();
 const root='http://127.0.0.1:'+vite.httpServer.address().port+'/__earth_lighting';
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1200,height:760},locale:'ja-JP'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
 await page.goto(root+'/pixels');
 const data=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js');
  const {EarthNightLighting,nearbyEarthEmitters}=await import('/src/rpg/earthWorld/earthNightLighting.ts');
  const {makeEarthProject}=await import('/src/rpg/earthWorld/atlas.ts');
  const {createEarthWorld}=await import('/src/rpg/earthWorld/atlasWorld.ts');
  const {generateEarthChunk,EarthCover}=await import('/src/rpg/earthWorld/atlasChunk.ts');
  const {EarthChunks,attachEarthChunks}=await import('/src/rpg/earthWorld/atlasRuntime.ts');
  const project={...makeEarthProject('Night QA',{lat:35.72,lon:140.34}),designVersion:1};
  const w=createEarthWorld(project,undefined,Date.now()), chunks=new EarthChunks(project);
  const source={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
  const chunk=await generateEarthChunk(project,0,0,source,[],'ready',async()=>42);
  const x=14,z=5,y=45,i=z*16+x;chunk.cover[i]=EarthCover.footpath;chunk.deck[i]=42;
  chunks.put(chunk);attachEarthChunks(w,chunks);
  const edit=(key,block)=>{w.voxels.edits[key]=block;w.voxels.revision++;};
  const focus={x:9,y:42,z:8},car={x:6,y:42,z:8,heading:1};
  const natural=nearbyEarthEmitters(w,focus), authored=natural.filter(e=>e.x===x&&e.y===y&&e.z===z);
  edit('14,45,5','lantern');
  const dedup=nearbyEarthEmitters(w,focus).filter(e=>e.x===x&&e.y===y&&e.z===z);
  edit('14,45,5',null);
  const removed=nearbyEarthEmitters(w,focus).filter(e=>e.x===x&&e.y===y&&e.z===z);
  edit('10,42,12','luminous_tile');
  const placed=nearbyEarthEmitters(w,focus);
  const scene=new T.Scene();scene.background=new T.Color('#17232e');
  scene.add(new T.HemisphereLight('#d5edff','#6b7457',.52));
  const material=new T.MeshLambertMaterial({color:'#737e83'});
  const ground=new T.Mesh(new T.PlaneGeometry(30,30),material);
  ground.rotation.x=-Math.PI/2;ground.position.set(8,42,8);scene.add(ground);
  const camera=new T.OrthographicCamera(-13,13,9,-9,.01,100);
  camera.position.set(8,70,8);camera.up.set(0,0,-1);camera.lookAt(8,42,8);camera.updateMatrixWorld();
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});renderer.setSize(1040,720);
  document.body.append(renderer.domElement);
  const target=new T.WebGLRenderTarget(1040,720), lights=new EarthNightLighting(scene,false);
  const pixel=(u,v)=>{
   const p=new T.Vector3(u,42,v).project(camera);
   const rgba=new Uint8Array(4);
   renderer.readRenderTargetPixels(target,Math.floor((p.x*.5+.5)*1040),Math.floor((p.y*.5+.5)*720),1,1,rgba);
   return rgba.slice(0,3).reduce((a,b)=>a+b,0);
  };
  const measure=(night,dark,pose)=>{
   const active=lights.update(w,night,dark,false,pose);
   renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);
   return {active,front:pixel(10,8),rear:pixel(2,8),south:pixel(6,12),street:pixel(14,5),placed:pixel(11.75,12.5)};
  };
  edit('10,42,12',null);lights.refresh(w,focus);
  const dark=measure(true,false),beam=measure(true,false,car),turn=measure(true,false,{...car,heading:2}),day=measure(false,false,car);
  delete w.voxels.edits['14,45,5'];w.voxels.revision++;
  lights.refresh(w,focus);const street=measure(true,false);
  edit('10,42,12','luminous_tile');lights.refresh(w,focus);
  const mixed=measure(true,false,car), darkMaterials=measure(false,true);
  renderer.render(scene,camera);
  const low=new EarthNightLighting(new T.Group(),true);low.refresh(w,focus);
  const lowCount=low.update(w,true,false,false).lamps;
  const dryDefault=low.update({...w,earthProject:undefined},true,true,false,car);
  const underwater=low.update(w,true,true,true,car);
  low.dispose();
  return {natural:authored.length,dedup:dedup.length,removed:removed.length,placed:placed.some(e=>e.x===10&&e.z===12),
   dark,beam,turn,day,street,mixed,darkMaterials,lowCount,dryDefault,underwater};
 });
 assert.equal(data.natural,1);
 assert.equal(data.dedup,1);
 assert.equal(data.removed,0);
 assert.equal(data.placed,true);
 assert(data.beam.front>=data.dark.front+18,JSON.stringify(data));
 assert(data.beam.rear<=data.dark.rear+3,JSON.stringify(data));
 assert(data.turn.south>=data.dark.south+18&&data.turn.front<=data.dark.front+3,JSON.stringify(data));
 assert.deepEqual(data.day,data.dark);
 assert(data.street.street>=data.dark.street+12,JSON.stringify(data));
 assert(data.darkMaterials.placed>=data.dark.placed+12,JSON.stringify(data));
 assert.equal(data.lowCount,1);
 assert.deepEqual(data.dryDefault,{headlight:false,lamps:0});
 assert.deepEqual(data.underwater,{headlight:false,lamps:0});
 if(output)await page.screenshot({path:output+'/earth-lighting-pixels.png'});
 console.log('PASS actual WebGL samples',JSON.stringify(data));

 await page.goto(root+'/game');
 await page.waitForFunction(()=>window.driveRoom?.world?.started);
 const canvas=page.locator('canvas[data-testid="rpg-world-3d"]');
 await canvas.waitFor();
 const click=name=>page.getByRole('button',{name,exact:true}).click();
 await click('自動車を出す');await click('自動車に乗る');
 const setPhase=async elapsed=>page.evaluate(async t=>{
  const {townOf}=await import('/src/rpg/town/model.ts');const w=window.driveRoom.world;
  townOf(w).elapsed=t;window.driveRoom.emit();
 },elapsed);
 const has=(headlight,lamps)=>page.waitForFunction(([headlight,lamps])=>{
  const d=document.querySelector('canvas[data-testid="rpg-world-3d"]')?.dataset;
  return d?.earthHeadlights===headlight&&d?.earthLocalLights===String(lamps);
 },[headlight,lamps],{timeout:18000}).catch(async error=>{
   const diag=await canvas.evaluate(el=>({...el.dataset}));
   throw Object.assign(error,{lightDiagnostics:diag,wanted:{headlight,lamps}});
 });
 await setPhase(0);await has('off',0);
 await setPhase(140);await has('on',0);
 await page.evaluate(()=>{
  const w=window.driveRoom.world;w.voxels.edits['8,42,7']='luminous_tile';w.voxels.revision++;window.driveRoom.emit();
 });
 await has('on',1);
 if(output)await page.screenshot({path:output+'/earth-lighting-night-drive.png'});
 await page.evaluate(()=>{
  const w=window.driveRoom.world;w.voxels.edits['8,42,7']=null;w.voxels.revision++;window.driveRoom.emit();
 });
 await has('on',0);
 // Verify both features together through the mounted RPG screen, not just in the light sandbox.
 const speedometer=page.getByTestId('earth-road-speed');
 assert.equal(await speedometer.getAttribute('data-speed-kmh'),'0');
 await page.keyboard.down('w');
 try{
  await page.waitForFunction(()=>{
   const speed=document.querySelector('[data-testid=earth-road-speed]')?.getAttribute('data-speed-kmh');
   return Number(speed)>=45&&document.querySelector('canvas[data-testid=rpg-world-3d]')?.dataset.earthHeadlights==='on';
  },null,{timeout:12000});
  if(output)await page.screenshot({path:output+'/earth-lighting-night-speed.png'});
 }finally{await page.keyboard.up('w');}
 await page.keyboard.down('Space');
 try{await page.waitForFunction(()=>document.querySelector('[data-testid=earth-road-speed]')?.getAttribute('data-speed-kmh')==='0',null,{timeout:8000});}
 finally{await page.keyboard.up('Space');}
 await click('自動車を降りる');await has('off',0);
 assert.equal(await speedometer.count(),0);
 await setPhase(0);await has('off',0);
 assert.deepEqual(errors,[]);
 console.log('PASS RPG Online Earth entry: deploy, board, world night, edit and remove emitter, dismount, daytime.');
}finally{await browser?.close();await vite?.close();}
