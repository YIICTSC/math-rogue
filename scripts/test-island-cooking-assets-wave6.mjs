// CHROMIUM_PATH=/usr/bin/chromium node scripts/test-island-cooking-assets-wave6.mjs [screenshot.png]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

const dir='public/models/gakuro-island/cooking';
const ids=['dish-tomato-salad','dish-carrot-soup','dish-watermelon-sorbet','island-kitchen-station'];
const data=new Map(await Promise.all(ids.map(async id=>[id,await readFile(join(dir,id+'.glb'))])));
for(const [id,b] of data){
  assert.equal(b.toString('ascii',0,4),'glTF');
  assert.equal(b.readUInt32LE(4),2);
  assert.equal(b.readUInt32LE(8),b.length);
  assert(b.length<=72*1024,id+' exceeds 72 KiB');
  const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert(!j.images?.length&&!j.buffers.some(x=>x.uri)&&!j.extensionsRequired?.length);
  assert.equal(j.scenes[j.scene].nodes.length,1);
  assert.equal(j.nodes[j.scenes[j.scene].nodes[0]].name,id);
  console.log(id,b.length,createHash('sha256').update(b).digest('hex'));
}
assert([...data.values()].reduce((n,b)=>n+b.length,0)<=208*1024,'asset wave exceeds 208 KiB');
const html=`<!doctype html><meta charset=utf-8><style>
body{margin:0;background:#f5ead5;font:600 16px system-ui;color:#392f40}h1{text-align:center;margin:22px 0 0;font-size:29px}
#items{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;max-width:1160px;margin:8px auto 16px}article{text-align:center;background:#fdf5e5;border:1px solid #e1cdb2;border-radius:16px;overflow:hidden}canvas{width:100%;height:auto;display:block}header{padding:0 0 13px}small{display:block;margin-top:3px;font-size:11px;color:#75616d}
</style><h1>学ロアイランド ／ 料理の 3D素材</h1><main id=items></main>
<script type=importmap>{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type=module>
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const labels=['トマトサラダ','ニンジンスープ','スイカシャーベット','島の調理台（盛りつけ例）'];
const ids=${JSON.stringify(ids)};
const loader=new GLTFLoader();
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(238,187);
renderer.setClearColor(0xfdf5e5);
renderer.outputColorSpace=T.SRGBColorSpace;
const all=[];
for(const [i,id] of ids.entries()){
  const gltf=await loader.loadAsync('/models/'+id+'.glb');
  const b=new T.Box3().setFromObject(gltf.scene,true);
  let triangles=0, meshed=0;
  gltf.scene.traverse(o=>{if(o.isMesh){meshed++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
  const sockets={},materials=new Set();
  gltf.scene.traverse(o=>{
    if(o.name.startsWith('socket_'))sockets[o.name]=o.getWorldPosition(new T.Vector3()).toArray();
    if(o.isMesh)materials.add(o.material.name);
  });
  all.push({id,min:b.min.toArray(),size:b.getSize(new T.Vector3()).toArray(),triangles,meshed,sockets,materials:[...materials]});
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-.56,.56,.50,-.50,.01,20);
  camera.zoom=i===3?.93:i===1?1.62:i===2?1.61:1.52;camera.updateProjectionMatrix();
  camera.position.set(.88,i===3?2.04:2.85,3.3);
  camera.lookAt(0,b.getCenter(new T.Vector3()).y,0);
  scene.add(new T.HemisphereLight(0xfff5e4,0xb6998d,2.35));
  const sun=new T.DirectionalLight(0xfff4df,2.1);sun.position.set(-3,5,2);scene.add(sun);
  scene.add(gltf.scene);
  if(id==='island-kitchen-station'){
    const socket=gltf.scene.getObjectByName('socket_kitchen_plate');
    const dock=(await loader.loadAsync('/models/dish-tomato-salad.glb')).scene;
    dock.scale.setScalar(.68);socket.add(dock);dock.updateWorldMatrix(true,true);
    const positioned=new T.Box3().setFromObject(dock,true);
    const p=socket.getWorldPosition(new T.Vector3());
    all.at(-1).plateFits=Math.abs(positioned.min.y-p.y)<.002
      && positioned.min.x>=p.x-.167&&positioned.max.x<=p.x+.167
      && positioned.min.z>=p.z-.177&&positioned.max.z<=p.z+.177;
  }
  renderer.render(scene,camera);
  const canvas=document.createElement('canvas');canvas.width=238;canvas.height=187;
  canvas.getContext('2d').drawImage(renderer.domElement,0,0);
  const pixel=canvas.getContext('2d').getImageData(0,0,238,187).data;
  all.at(-1).drawn=Array.from({length:238*187},(_,j)=>j*4).filter(j=>Math.abs(pixel[j]-pixel[0])+Math.abs(pixel[j+1]-pixel[1])+Math.abs(pixel[j+2]-pixel[2])>35).length;
  // Check that each silhouette remains distinct at game-like thumbnail scale.
  camera.zoom*=.37;camera.updateProjectionMatrix();renderer.render(scene,camera);
  const gl=renderer.getContext(),small=new Uint8Array(238*187*4);
  gl.readPixels(0,0,238,187,gl.RGBA,gl.UNSIGNED_BYTE,small);
  all.at(-1).miniDrawn=Array.from({length:238*187},(_,j)=>j*4).filter(j=>Math.abs(small[j]-small[0])+Math.abs(small[j+1]-small[1])+Math.abs(small[j+2]-small[2])>35).length;
  const panel=document.createElement('article');
  const label=document.createElement('header');label.textContent=labels[i];
  const detail=document.createElement('small');detail.textContent=id; label.append(detail);
  panel.append(canvas,label);document.getElementById('items').append(panel);
}
renderer.dispose();
window.result=all;
</script>`;
const threeRoot=new URL('../node_modules/three/',import.meta.url);
const server=createServer(async(req,res)=>{
  try{
    const path=req.url;
    if(path==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return;}
    if(path.startsWith('/models/')){
      const id=path.slice('/models/'.length,-4);const glb=data.get(id);
      if(glb){res.setHeader('Content-Type','model/gltf-binary');res.end(glb);return;}
    }
    if(/^\/three\/(?:build|examples\/jsm)\/[\w\-./]+\.js$/.test(path)&&!path.includes('..')){
      res.setHeader('Content-Type','application/javascript');res.end(await readFile(new URL(path.slice('/three/'.length),threeRoot)));return;
    }
    res.writeHead(404).end();
  }catch{res.writeHead(500).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1200,height:380}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>!!window.result,{},{timeout:25_000}).catch(e=>{throw new Error(errors.join('; ')||e.message);});
  const result=await page.evaluate(()=>window.result);
  for(const item of result){
    assert(item.min[1]>=-.001&&item.min[1]<.045,item.id+' ground pivot');
    assert(item.size.every(x=>x>0)&&item.size[0]<=.87&&item.size[1]<=.71&&item.size[2]<=.67,item.id+' documented footprint');
    assert(item.triangles>0&&item.triangles<=2400,item.id+' triangle budget');
    assert(item.meshed>0&&item.meshed<=5,item.id+' mesh/draw budget');
    assert(item.drawn>=850,item.id+' produced a visible render');
  }
  assert.deepEqual(result.map(x=>x.id),ids);
  const expected={socket_kitchen_cook:[-.199,.668,-.039],socket_kitchen_plate:[.215,.6525,-.026]};
  for(const item of result){
    const sockets=item.id==='island-kitchen-station'?expected:{};
    assert.deepEqual(Object.keys(item.sockets).sort(),Object.keys(sockets).sort());
    for(const [name,pos] of Object.entries(sockets)){
      assert(item.sockets[name].every((x,i)=>Math.abs(x-pos[i])<.0001),name+' docking socket');
    }
    assert(item.miniDrawn>160,item.id+' silhouette visible at reduced size');
    if(item.id.startsWith('dish-'))assert(item.size[0]<=.47&&item.size[1]<=.31&&item.size[2]<=.47,item.id+' tabletop footprint');
  }
  assert(result[0].materials.includes('Ripe tomato skin'));
  assert(result[1].materials.includes('Silky carrot orange'));
  assert(result[2].materials.includes('Watermelon sorbet pink'));
  assert(result[3].plateFits,'Scaled dish rests on the actual serving pad and fits both horizontal dimensions');
  assert.deepEqual(errors,[]);
  if(process.argv[2])await page.screenshot({path:process.argv[2]});
  console.log(JSON.stringify(result,null,2));
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
