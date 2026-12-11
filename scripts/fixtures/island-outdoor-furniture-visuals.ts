import * as T from 'three';
import {createOutdoorFurnitureVisual3d} from '../../src/mini-games/gakuro-island/islandOutdoorFurnitureVisual3d';
import {drawOutdoorFurniture2d,sanitizeOutdoorFurnitureVisuals} from '../../src/mini-games/gakuro-island/islandOutdoorFurnitureVisual';
import type {OutdoorFurnitureVisual as Item} from '../../src/mini-games/gakuro-island/islandOutdoorFurnitureVisual';
const params=new URLSearchParams(location.search),low=params.has('low'),two=params.has('2d');
const host=document.getElementById('view')!,width=host.clientWidth,height=host.clientHeight;
const items:Item[]=Array.from({length:13},(_,i)=>({
 x:i%4-2,z:Math.floor(i/4)-1,fixture:i%2?'outdoor-lantern':'outdoor-bench',rotation:i%3===0?1:0,...(i%3===1?{lit:true as const}:{}),
}));
let show:(items:Item[])=>void,close:()=>void;
if(two){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;host.append(canvas);
 const ctx=canvas.getContext('2d')!;
 show=items=>{
  const valid=sanitizeOutdoorFurnitureVisuals(items);
  ctx.fillStyle='#729970';ctx.fillRect(0,0,width,height);
  const unit=52,left=width/2,top=height/2;
  for(const p of valid)drawOutdoorFurniture2d(ctx,p,left,top,unit);
  host.dataset.items=String(valid.length);
 };
 close=()=>host.replaceChildren();
}else{
 const renderer=new T.WebGLRenderer({antialias:!low});renderer.setSize(width,height,false);host.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color('#344548');
 const aspect=width/height;const scale=height/52;
 const camera=new T.OrthographicCamera(-scale*aspect*.5,scale*aspect*.5,scale*.5,-scale*.5,.1,90);
 camera.position.set(5.8,9.8,10.8);camera.lookAt(0,0,0);
 const sun=new T.DirectionalLight('#fff2ce',1.4);sun.position.set(-7,17,9);
 scene.add(sun,new T.HemisphereLight('#d9f4ec','#80918b',1.52));
 const base=new T.BoxGeometry(6,.12,5),grass=new T.MeshLambertMaterial({color:'#729970'});
 const turf=new T.Mesh(base,grass);turf.position.set(-.3,-.06,0);scene.add(turf);
 const view=createOutdoorFurnitureVisual3d(scene,{lowQuality:low,surfaceY:()=>0});
 show=view.update;
 let frameId=0;
 const frame=()=>{
  renderer.render(scene,camera);
  const parts=scene.getObjectByName('island-outdoor-furniture-visuals')?.children??[];
  Object.assign(host.dataset,{
   draws:renderer.info.render.calls-1,triangles:renderer.info.render.triangles-12,
   models:parts.filter(p=>p.name.includes('-model')).length,
   lampOn:parts.find(p=>p.name.endsWith('-lit')) instanceof T.InstancedMesh?(parts.find(p=>p.name.endsWith('-lit')) as T.InstancedMesh).count:0,
   lampOff:parts.find(p=>p.name.endsWith('-unlit')) instanceof T.InstancedMesh?(parts.find(p=>p.name.endsWith('-unlit')) as T.InstancedMesh).count:0,
  });
  frameId=requestAnimationFrame(frame);
 };
 frame();
 close=()=>{
  cancelAnimationFrame(frameId);view.dispose();
  host.dataset.clear=String(!scene.getObjectByName('island-outdoor-furniture-visuals'));
  renderer.dispose();base.dispose();grass.dispose();host.replaceChildren();
 };
}
for(const [label,cmd] of Object.entries({
 '12設備':()=>show(items),'全消灯':()=>show(items.map(({lit:_,...p})=>p)),
 'ベンチのみ':()=>show(items.filter(p=>p.fixture==='outdoor-bench').slice(0,6)),
 '表示を外す':()=>show([]),'閉じる':close,
})){
 const b=document.createElement('button');b.textContent=label;b.onclick=cmd;document.getElementById('controls')!.append(b);
}
