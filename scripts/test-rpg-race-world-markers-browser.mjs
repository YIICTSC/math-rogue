import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const dir=await mkdtemp('race-world-markers-fixture-');
let browser,server;
try{
  const entry=join(dir,'entry.ts');
  await writeFile(entry,`
import * as THREE from 'three';
import {RaceWorldMarkers,describeRaceWorldMarkers} from '/src/rpg/createMode2/RaceWorldMarkers';
const scene=new THREE.Scene();scene.background=new THREE.Color('#365964');
const camera=new THREE.PerspectiveCamera(48,960/560,.1,300);
camera.position.set(1,7,11);
camera.lookAt(0,1.2,0);
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,560);
document.body.append(renderer.domElement);
const source=[
  {id:'start',kind:'spawn',at:{x:-4,y:0,z:1}},
  {id:'cp-a',kind:'checkpoint',at:{x:-1.4,y:.28,z:0}},
  {id:'cp-b',kind:'checkpoint',at:{x:1.3,y:.54,z:-.5}},
  {id:'finish',kind:'goal',at:{x:4,y:.81,z:-1.4}},
] as const;
const markerView=new RaceWorldMarkers(scene);
markerView.setCourse(source);
source.forEach(({at},i)=>{
  const pad=new THREE.Mesh(new THREE.BoxGeometry(1.85,.54,1.75),new THREE.MeshBasicMaterial({color:['#436e72','#497076','#40616c','#385e63'][i]}));
  pad.position.set(at.x,at.y-.27,at.z);scene.add(pad);
});
const badges=()=>markerView.group.children.filter(o=>o instanceof THREE.Sprite) as THREE.Sprite[];
const draw=()=>renderer.render(scene,camera);
const sceneState=()=>({
  legend:describeRaceWorldMarkers(source).map(v=>[v.badge,v.kind]),
  badgeLabels:badges().map(sprite=>sprite.userData.badge),
  badgeScale:badges().map(sprite=>sprite.scale.x),
  badgesDepth:badges().every(sprite=>sprite.material.depthTest&&!sprite.material.depthWrite),
  meshCounts:markerView.group.children.filter(o=>o instanceof THREE.InstancedMesh).map(o=>o.count),
  noShadows:markerView.group.children.every(o=>!o.castShadow&&!o.receiveShadow),
  colorsAtLabels:badges().map(sprite=>{
    const projected=sprite.position.clone().project(camera);
    const gl=renderer.getContext();
    const ix=Math.round((projected.x+1)*480),iy=Math.round((projected.y+1)*280);
    const rgba=new Uint8Array(4);gl.readPixels(ix,iy,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    return [...rgba];
  }),
  drawCalls:renderer.info.render.calls,
});
draw();
Object.assign(window,{qaRaceMarker:{
  sceneState, finish:(n:number)=>{markerView.setProgress(n);draw();return sceneState();},
  refresh:()=>{
    let released=0;
    for(const sprite of badges())sprite.material.map!.addEventListener('dispose',()=>released++);
    const current=badges();
    markerView.setCourse(source);
    const unchanged=current.every((item,index)=>item===badges()[index]);
    markerView.setCourse([]);
    draw();
    return {unchanged,released,counts:sceneState().meshCounts};
  },
  destroy:()=>{
    let disposed=0;
    for(const child of markerView.group.children){
      if(child instanceof THREE.InstancedMesh) {
        child.geometry.addEventListener('dispose',()=>disposed++);
        (child.material as THREE.Material).addEventListener('dispose',()=>disposed++);
      }
    }
    markerView.dispose();markerView.dispose();draw();
    return {disposed,detached:markerView.group.parent===null};
  },
}});
`);
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:'tmp/vite-race-world-markers',
    optimizeDeps:{noDiscovery:true,include:['three']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'markers-fixture',configureServer(vite){
      vite.middlewares.use('/__markers',(_,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(`<!doctype html><style>body{margin:0}</style><script type="module" src="/${entry}"></script>`);
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:960,height:560}});
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__markers');
  await page.waitForFunction(()=>window.qaRaceMarker);
  const initial=await page.evaluate(()=>window.qaRaceMarker.sceneState());
  if(process.env.QA_OUTPUT){await mkdir(process.env.QA_OUTPUT,{recursive:true});await page.screenshot({path:join(process.env.QA_OUTPUT,'race-marker-initial.png')});}
  assert.deepEqual(initial.legend,[['S','spawn'],['1','checkpoint'],['2','checkpoint'],['G','goal']]);
  assert.deepEqual(initial.badgeLabels,['S','1','2','G']);
  assert.deepEqual(initial.meshCounts,[4,1,2,1,1]);
  assert(initial.badgesDepth&&initial.noShadows);
  assert(initial.drawCalls<=13,'only five instance batches, four sprite badges, and four fixture platforms');
  // Each label's projected center must differ from the sky, including antialiased glyph edges.
  assert(initial.colorsAtLabels.every(([r,g,b,a])=>a===255&&Math.hypot(r-54,g-89,b-100)>15),JSON.stringify(initial.colorsAtLabels));
  const progressed=await page.evaluate(()=>window.qaRaceMarker.finish(1));
  assert(progressed.badgeScale[1]<initial.badgeScale[1]&&progressed.badgeScale[2]>initial.badgeScale[2]);
  const output=process.env.QA_OUTPUT;
  if(output){await mkdir(output,{recursive:true});await page.screenshot({path:join(output,'race-marker-meshes.png')});}
  const refresh=await page.evaluate(()=>window.qaRaceMarker.refresh());
  assert.deepEqual(refresh,{unchanged:true,released:4,counts:[0,0,0,0,0]});
  assert.deepEqual(await page.evaluate(()=>window.qaRaceMarker.destroy()),{disposed:10,detached:true});
  assert.deepEqual(errors,[]);
  console.log('PASS: visible S / 1 / 2 / G badges, three marker shapes, progress, five instanced batches, and GPU disposal.');
} finally {
  await browser?.close();await server?.close();await rm(dir,{recursive:true,force:true});
}
