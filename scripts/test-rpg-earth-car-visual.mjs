import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const root='/__earth_car_visual';
const output=process.env.CAR_VISUAL_OUTPUT??'tmp/earth-car-visual';
await fs.mkdir(output,{recursive:true});
let browser,server;
try {
 server=await createServer({cacheDir:'tmp/vite-earth-car-visual',publicDir:false,appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','peerjs','three','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'road-car-visual-test',configureServer(s){
   s.middlewares.use(root+'/game',async(req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(root+'/game','<!doctype html><meta charset="utf-8"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-drive-controls.tsx"></script>'));
   });
   s.middlewares.use(root+'/studio',(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#192231}</style>');
   });
  }}]});
 await server.listen();
 const url='http://127.0.0.1:'+server.httpServer.address().port+root;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1040,height:680},locale:'ja-JP'});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(45000);
 await page.goto(url+'/studio',{waitUntil:'domcontentloaded'});
 const build=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js');
  const {createRoadCarGeometry,roadCarWheelPositions}=await import('/src/rpg/earthWorld/roadCarGeometry.ts');
  const {EARTH_COUPE_DIMENSIONS:dimensions}=await import('/src/rpg/earthWorld/roadVehicleDimensions.ts');
  const {adventureAvatar}=await import('/src/rpg/adventureStyle.ts');
  const geometry=createRoadCarGeometry();
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderer.setClearColor('#263446');
  renderer.shadowMap.enabled=true;
  document.body.append(renderer.domElement);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(34,window.innerWidth/window.innerHeight,.01,12);
  scene.add(new T.HemisphereLight(0xf9f4ec,0x758aa1,2));
  const key=new T.DirectionalLight(0xffeecd,2.25);
  key.position.set(-2,4,-3);key.castShadow=true;scene.add(key);
  const rim=new T.DirectionalLight(0xa7d4ff,1.8);rim.position.set(3,1.6,3);scene.add(rim);
  const ground=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({color:'#263446',roughness:.9}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.14}));
  mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  const human=adventureAvatar(2);
  human.root.position.set(-1.45,0,.23);human.root.rotation.y=-Math.PI*.85;
  human.update(0,0,false,true);scene.add(human.root);
  window.renderRoadCarStudio=rear=>{
   human.root.position.set(rear?-1.59:1.69,0,rear?.15:-.45);
   human.root.rotation.y=rear?-Math.PI*.85:Math.PI*.79;
   camera.position.set(rear?-4.25:3.85,2.4,rear?4.7:-5.8);
   camera.lookAt(-.35,.67,0);
   renderer.render(scene,camera);
  };
  window.renderRoadCarStudio(false);
  return {min:geometry.boundingBox.min.toArray(),max:geometry.boundingBox.max.toArray(),
   attributes:Object.keys(geometry.attributes).sort(),triangles:geometry.attributes.position.count/3,
   groups:geometry.groups.length,humanHeight:new T.Box3().setFromObject(human.root).max.y,dimensions,axles:[...new Set(roadCarWheelPositions().map(x=>x[2]))],colors:new Set(Array.from(geometry.attributes.color.array)).size};
 });
 const size=build.max.map((x,i)=>x-build.min[i]),near=(x,y)=>Math.abs(x-y)<.002;
 assert(near(size[0],1.74)&&near(size[1],1.395)&&near(size[2],4.08),JSON.stringify(build));
 assert(near(build.min[1],0),'Tires rest exactly on the road');
 assert(near(build.axles[1]-build.axles[0],2.435),'The two axles use a real wheelbase');
 assert(build.humanHeight>1.7&&build.humanHeight<1.9&&size[1]<build.humanHeight,'Same-scale production avatar is taller than coupé roof');
 assert(build.triangles>=600&&build.triangles<=3500);
 assert(build.colors>=25);
 assert.equal(build.groups,0,'No per-material draw-call fanout');
 assert.deepEqual(build.attributes,['color','normal','position']);
 await page.screenshot({path:output+'/studio-front.png'});
 await page.evaluate(()=>window.renderRoadCarStudio(true));
 await page.screenshot({path:output+'/studio-rear.png'});

 await page.goto(url+'/game',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.driveRoom?.world?.started);
 const canvas=page.locator('canvas[data-testid="rpg-world-3d"]');
 await canvas.waitFor();
 await page.getByRole('button',{name:'自動車を出す',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('canvas[data-testid="rpg-world-3d"]')?.dataset.earthRoadCar==='true');
 await page.waitForTimeout(400);
 await page.screenshot({path:output+'/earth-parked-human.png'});
 const visual=await page.evaluate(async()=>{
   const {RoadCarModel}=await import('/src/rpg/earthWorld/roadCarRendering.ts');
   const {roadCarParkedStand}=await import('/src/rpg/earthWorld/roadCarModel.ts');
   const T=await import('/node_modules/three/build/three.module.js');
   const w=window.driveRoom.world,c=w.roadVehicle,scene=new T.Scene(),mounted=new RoadCarModel(scene);
   const actor=w.players.local,pos={...actor.position3D},before={...c};
   const stand=roadCarParkedStand(w,actor.id,pos);
   const result=[];
   for(const [quality,scale] of [['standard','standard'],['light','real']]){
    const source={...w,earthProject:{...w.earthProject,quality,scale}};
    // The real scene remains attached to w; this loop checks the shared
    // metric model itself cannot depend on a scale or quality multiplier.
    const loaded=(await import('/src/rpg/earthWorld/atlasRuntime.ts'));
    loaded.attachEarthChunks(source,loaded.activeEarthChunks(w));
    mounted.update(source,c,1000,false);
    const car=scene.getObjectByName('earth-road-car');
    const b=new T.Box3().setFromObject(car);
    result.push([b.min.y,b.max.y,car.scale.toArray(),car.children.length]);
   }
   const yaw=(c.yaw??c.heading)*Math.PI/2;
   c.x+=.4*Math.sin(yaw);c.z-=.4*Math.cos(yaw);
   mounted.update(w,c,1040,false);
   const wheel=scene.getObjectByName('road-wheel-0'),roll=wheel.rotation.x;
   c.x+=.4*Math.sin(yaw);c.z-=.4*Math.cos(yaw);
   mounted.update(w,c,1080,true);const reduced=wheel.rotation.x;
   Object.assign(c,before);mounted.dispose();
   return {stand,sourceUnchanged:JSON.stringify(actor.position3D)===JSON.stringify(pos),result,roll,reduced};
 });
 assert(visual.stand&&visual.sourceUnchanged,'Render-only stance stands beside existing board anchor');
 for(const [floor,roof,scale,children] of visual.result){
  assert(Math.abs(floor-42)<.002&&Math.abs(roof-43.395)<.002);
  assert.deepEqual(scale,[1,1,1]);assert.equal(children,5,'One body plus four shared wheels');
 }
 assert(visual.roll<-.5&&visual.reduced===visual.roll,'Rolling wheels stop animating for reduced motion');
 await page.getByRole('button',{name:'自動車に乗る',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('canvas[data-testid="rpg-world-3d"]')?.dataset.earthRoadCar==='true');
 await page.screenshot({path:output+'/earth-driving.png'});
 await page.getByRole('button',{name:'自動車を降りる',exact:true}).click();
 await page.getByRole('button',{name:'自動車をしまう',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('canvas[data-testid="rpg-world-3d"]')?.dataset.earthRoadCar==='false');
 await page.getByRole('button',{name:'2D / 3D',exact:true}).click();
 const map=page.locator('canvas.rpg-canvas[data-dimension="earth"]');
 await map.waitFor();
 await page.getByRole('button',{name:'自動車を出す',exact:true}).click();
 await page.waitForFunction(()=>!!window.driveRoom?.world?.roadVehicle);
 await page.screenshot({path:output+'/earth-2d.png'});
 await page.getByRole('button',{name:'2D / 3D',exact:true}).click();
 await canvas.waitFor();
 await page.waitForFunction(()=>document.querySelector('canvas[data-testid="rpg-world-3d"]')?.dataset.earthRoadCar==='true');
 assert.deepEqual(errors,[]);
 console.log('PASS: real-scale white Earth coupe: bounds, complexity, WebGL nose/tail, live RPG practice place/board/exit/stow + 2D/3D',JSON.stringify(build));
}finally{
 await browser?.close();
 await server?.close();
}
