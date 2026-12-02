// CHROMIUM_PATH=/usr/bin/chromium node scripts/test-island-museum-assets-wave3.mjs [screenshot.png]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

const dir='public/models/gakuro-island/museum';
const ids=['museum-skeleton-display','museum-label-lectern','museum-aquarium-module','museum-insect-vitrine'];
const data=new Map(await Promise.all(ids.map(async id=>[id,await readFile(join(dir,id+'.glb'))])));
for(const [id,b] of data){
  assert.equal(b.toString('ascii',0,4),'glTF');
  assert.equal(b.readUInt32LE(4),2);
  assert.equal(b.readUInt32LE(8),b.length);
  assert(b.length<=144*1024,id+' exceeds 144 KiB');
  const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert(!j.images?.length&&!j.buffers.some(x=>x.uri)&&!j.extensionsRequired?.length);
  assert.equal(j.scenes[j.scene].nodes.length,1);
  assert.equal(j.nodes[j.scenes[j.scene].nodes[0]].name,id);
  console.log(id,b.length,createHash('sha256').update(b).digest('hex'));
}
assert([...data.values()].reduce((n,b)=>n+b.length,0)<=380*1024,'asset wave exceeds 380 KiB');
const html=`<!doctype html><meta charset=utf-8><style>
body{margin:0;background:#f5ead5;font:600 16px system-ui;color:#392f40}h1{text-align:center;margin:22px 0 0;font-size:29px}
#items{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;max-width:1160px;margin:8px auto 16px}article{text-align:center;background:#fdf5e5;border:1px solid #e1cdb2;border-radius:16px;overflow:hidden}canvas{width:100%;height:auto;display:block}header{padding:0 0 13px}small{display:block;margin-top:3px;font-size:11px;color:#75616d}
</style><h1>学ロアイランド ／ 博物館の 3D素材</h1><main id=items></main>
<script type=importmap>{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type=module>
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const labels=['大型の骨格展示','説明札スタンド','水族館の水槽','昆虫の展示ケース'];
const ids=${JSON.stringify(ids)};
const loader=new GLTFLoader();
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(238,210);
renderer.setClearColor(0xfdf5e5);
renderer.outputColorSpace=T.SRGBColorSpace;
const all=[];
for(const [i,id] of ids.entries()){
  const gltf=await loader.loadAsync('/models/'+id+'.glb');
  const b=new T.Box3().setFromObject(gltf.scene,true);
  let triangles=0, meshed=0;
  gltf.scene.traverse(o=>{if(o.isMesh){meshed++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
  const sockets={},layers={};
  gltf.scene.traverse(o=>{
    if(o.name.startsWith('socket_'))sockets[o.name]={position:o.getWorldPosition(new T.Vector3()).toArray(),angle:new T.Euler().setFromQuaternion(o.getWorldQuaternion(new T.Quaternion())).x};
    if(o.name.startsWith('layer_'))layers[o.name]={mesh:o.isMesh,transparent:o.material?.transparent,opacity:o.material?.opacity};
  });
  all.push({id,min:b.min.toArray(),size:b.getSize(new T.Vector3()).toArray(),triangles,meshed,sockets,layers});
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-.56,.56,.50,-.50,.01,20);
  camera.zoom=i===1?1.55:i===3?.98:.57;camera.updateProjectionMatrix();
  camera.position.set(i===0?.53:1.1,i===0?1.3:1.8,2.65);
  camera.lookAt(0,b.getCenter(new T.Vector3()).y,0);
  scene.add(new T.HemisphereLight(0xfff5e4,0xb6998d,2.35));
  const sun=new T.DirectionalLight(0xfff4df,2.1);sun.position.set(-3,5,2);scene.add(sun);
  scene.add(gltf.scene);
  renderer.render(scene,camera);
  const canvas=document.createElement('canvas');canvas.width=238;canvas.height=210;
  canvas.getContext('2d').drawImage(renderer.domElement,0,0);
  const pixel=canvas.getContext('2d').getImageData(0,0,238,210).data;
  const visible=p=>Array.from({length:238*210},(_,j)=>j*4).filter(j=>Math.abs(p[j]-p[0])+Math.abs(p[j+1]-p[1])+Math.abs(p[j+2]-p[2])>35).length;
  all.at(-1).drawn=visible(pixel);
  if(Object.keys(layers).length) {
    for(const name of Object.keys(layers))gltf.scene.getObjectByName(name).visible=false;
    renderer.render(scene,camera);
    const gl=renderer.getContext();
    const fallback=new Uint8Array(238*210*4);
    gl.readPixels(0,0,238,210,gl.RGBA,gl.UNSIGNED_BYTE,fallback);
    const shared=(238*210*4)-4;
    let pixelsChanged=0;
    for(let j=0;j<shared;j+=4){
      const row=(j/4/238)|0, col=(j/4)%238, q=((209-row)*238+col)*4;
      if(Math.abs(pixel[j]-fallback[q])+Math.abs(pixel[j+1]-fallback[q+1])+Math.abs(pixel[j+2]-fallback[q+2])>30)pixelsChanged++;
    }
    all.at(-1).fallbackDrawn=visible(fallback);
    all.at(-1).layerPixelsChanged=pixelsChanged;
  }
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
    assert(item.size.every(x=>x>0)&&item.size[0]<=2&&item.size[1]<=1.15&&item.size[2]<=1,item.id+' documented footprint');
    assert(item.triangles>0&&item.triangles<=5700,item.id+' triangle budget');
    assert(item.meshed>0&&item.meshed<=5,item.id+' mesh/draw budget');
    assert(item.drawn>=850,item.id+' produced a visible render');
  }
  assert.deepEqual(result.map(x=>x.id),ids);
  const sockets={
    'museum-skeleton-display':{socket_skeleton_label:[.56,.174,.258],socket_skeleton_focus:[.07,.734,0]},
    'museum-label-lectern':{socket_label_content:[0,.348,.033]},
    'museum-aquarium-module':{socket_aquarium_swim_center:[0,.555,0],socket_aquarium_label:[0,.245,.355]},
    'museum-insect-vitrine':{socket_vitrine_specimen:[0,.387,-.027],socket_vitrine_label:[.236,.355,.25]},
  };
  const layerExpected={
    'museum-aquarium-module':{layer_aquarium_glass:.18,layer_aquarium_water:.30},
    'museum-insect-vitrine':{layer_vitrine_glass:.17},
  };
  for(const item of result){
    const expected=sockets[item.id];
    assert.deepEqual(Object.keys(item.sockets).sort(),Object.keys(expected).sort());
    for(const [name,pos] of Object.entries(expected)){
      const actual=item.sockets[name];
      assert(actual.position.every((x,i)=>Math.abs(x-pos[i])<.0001),name+' Three.js position');
      assert(Math.abs(actual.angle-(name==='socket_label_content'?.44:0))<.0001,name+' Three.js inclination');
    }
    const layers=layerExpected[item.id]??{};
    assert.deepEqual(Object.keys(item.layers).sort(),Object.keys(layers).sort());
    for(const [name,alpha] of Object.entries(layers)){
      const actual=item.layers[name];
      assert(actual.mesh&&actual.transparent&&Math.abs(actual.opacity-alpha)<.0001,name+' removable transparent mesh');
    }
    if(Object.keys(layers).length){
      assert(item.fallbackDrawn>850,item.id+' still renders with alpha layers disabled');
      assert(item.layerPixelsChanged>180,item.id+' disabling alpha changes render');
    }
  }
  assert.deepEqual(errors,[]);
  if(process.argv[2])await page.screenshot({path:process.argv[2]});
  console.log(JSON.stringify(result,null,2));
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
