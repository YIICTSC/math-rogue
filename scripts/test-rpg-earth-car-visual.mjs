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
  const {createRoadCarGeometry}=await import('/src/rpg/earthWorld/roadCarGeometry.ts');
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
  window.renderRoadCarStudio=rear=>{
   camera.position.set(rear?-1.45:1.53,.98,rear?1.63:-1.56);
   camera.lookAt(0,.256,0);
   renderer.render(scene,camera);
  };
  window.renderRoadCarStudio(false);
  return {min:geometry.boundingBox.min.toArray(),max:geometry.boundingBox.max.toArray(),
   attributes:Object.keys(geometry.attributes).sort(),triangles:geometry.attributes.position.count/3,
   groups:geometry.groups.length,colors:new Set(Array.from(geometry.attributes.color.array)).size};
 });
 assert(build.min[0]>=-.501&&build.max[0]<=.501);
 assert(build.min[2]>=-.501&&build.max[2]<=.501);
 assert(Math.abs(build.min[1])<.0001&&build.max[1]<.7);
 assert(build.triangles>=500&&build.triangles<=3000);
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
 console.log('PASS: original Earth car mesh: bounds, complexity, WebGL nose/tail, live RPG practice place/board/exit/stow + 2D/3D',JSON.stringify(build));
}finally{
 await browser?.close();
 await server?.close();
}
