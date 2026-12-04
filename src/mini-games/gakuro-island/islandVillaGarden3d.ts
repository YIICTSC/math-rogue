import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';
import {VILLA_GARDEN_APPROACH,VILLA_GARDEN_FIXTURES,VILLA_GARDEN_GATE,VILLA_GARDEN_SIZE,type VillaGardenSession} from './islandVillaGardenState';

function releaseModel(root:T.Object3D){
 const geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
 root.traverse(node=>{
  if(!(node instanceof T.Mesh))return;
  geometry.add(node.geometry);
  for(const material of Array.isArray(node.material)?node.material:[node.material])materials.add(material);
 });
 geometry.forEach(value=>value.dispose());materials.forEach(value=>value.dispose());
 root.removeFromParent();
}

/** Read-only playable garden view. It never receives inventory or writes game state. */
export function createVillaGarden3d(host:HTMLDivElement,read:()=>VillaGardenSession,ready:()=>void,failed:()=>void){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 const screen=renderer.domElement;screen.setAttribute('aria-hidden','true');host.append(screen);
 const scene=new T.Scene();scene.background=new T.Color('#dce9ca');
 const camera=new T.OrthographicCamera(-3.9,3.9,3.9,-3.9,.1,40);
 camera.position.set(4.6,8,10);camera.lookAt(2,.07,2);
 scene.add(new T.HemisphereLight('#fff1cc','#dfedcf',2.3));
 const sun=new T.DirectionalLight('#fff0cb',1.45);sun.position.set(-4,7,4);scene.add(sun);

 const geometry=new Set<T.BufferGeometry>(),materials=new Map<string,T.Material>();
 const box=new T.BoxGeometry(1,1,1),round=new T.SphereGeometry(1,12,8);geometry.add(box);geometry.add(round);
 function object(parent:T.Group|T.Scene,key:string,x:number,y:number,z:number,w:number,h:number,d:number,shape=box as T.BufferGeometry){
  let material=materials.get(key);
  if(!material){material=new T.MeshLambertMaterial({color:key});materials.set(key,material);}
  const mesh=new T.Mesh(shape,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
 }
 for(let z=0;z<VILLA_GARDEN_SIZE;z++)for(let x=0;x<VILLA_GARDEN_SIZE;x++){
  const path=x===2&&z>=3||x===1&&(z===2||z===3);
  object(scene,path?'#dcc397':(x+z)%2===0?'#abd18f':'#b7d496',x,-.055,z,.99,.11,.99);
 }
 const gate=VILLA_GARDEN_GATE,step=VILLA_GARDEN_APPROACH;
 object(scene,'#b78255',gate.x,.20,gate.z+.41,.79,.40,.09);
 for(const x of [gate.x-.41,gate.x+.41])object(scene,'#8b5d43',x,.28,gate.z+.41,.11,.56,.16);
 const pin=object(scene,'#936740',step.x,.007,step.z,.52,.014,.52,round);
 const mover=new T.Group(),body=new T.Group(),legs=new T.Group(),book=new T.Group();
 mover.add(body,legs,book);scene.add(mover);
 object(body,'#43858b',0,.32,0,.17,.20,.137,round);object(body,'#ca9067',0,.58,.02,.164,.161,.152,round);
 object(body,'#714634',0,.68,.018,.162,.094,.152,round);
 for(const x of [-.055,.055])object(body,'#3d3229',x,.60,.159,.019,.024,.013,round);
 for(const x of [-.08,.08])object(legs,'#4d6862',x,.095,.043,.057,.09,.075,round);
 object(book,'#a65e48',0,.27,.235,.29,.035,.20).rotation.x=-.22;
 object(book,'#fff4d4',0,.294,.231,.255,.020,.172).rotation.x=-.22;
 object(book,'#ceaa7d',0,.306,.23,.009,.014,.165).rotation.x=-.22;

 const controller=new AbortController(),loaded=new Set<T.Object3D>();
 let disposed=false,available=false,last=read().position,heading=0;
 const render=()=>{
  if(disposed||!available)return;
  const state=read(),seated=state.mode!=='walking';
  const dx=state.position.x-last.x,dz=state.position.z-last.z;
  if(dx||dz)heading=Math.atan2(dx,dz);
  last=state.position;
  mover.position.set(seated?VILLA_GARDEN_FIXTURES.bench.x:last.x,seated?.18:0,seated?VILLA_GARDEN_FIXTURES.bench.z+.034:last.z);
  mover.rotation.y=seated?0:heading;
  body.position.y=seated?.018:0;
  legs.position.set(0,seated?.12:0,seated?.19:0);legs.scale.y=seated?.54:1;
  book.visible=state.mode==='reading';pin.visible=!seated;
  renderer.render(scene,camera);
  host.dataset.villaGardenPose=state.mode;
 };
 const resize=()=>{
  if(disposed)return;
  const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),aspect=w/h;
  const half=3.55;camera.left=-half*Math.max(1,aspect);camera.right=-camera.left;
  camera.top=half*Math.max(1,1/aspect);camera.bottom=-camera.top;camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(w,h,false);render();
 };
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):undefined;observer?.observe(host);
 screen.addEventListener('webglcontextlost',failed);
 resize();
 const loader=new GLTFLoader();
 Promise.all(Object.values(VILLA_GARDEN_FIXTURES).map(async fixture=>{
  const result=await fetch(assetUrl(fixture.asset),{signal:controller.signal});
  if(!result.ok)throw new Error('Villa garden model unavailable');
  const bytes=await result.arrayBuffer();if(controller.signal.aborted)return;
  const model=(await loader.parseAsync(bytes,'')).scene;
  if(disposed){releaseModel(model);return;}
  loaded.add(model);model.position.set(fixture.x,0,fixture.z);model.scale.setScalar(fixture.scale);scene.add(model);
 })).then(()=>{
  if(disposed)return;
  available=true;resize();ready();
 }).catch(()=>{if(!disposed)failed();});
 return {render,dispose(){
  if(disposed)return;
  disposed=true;controller.abort();observer?.disconnect();
  screen.removeEventListener('webglcontextlost',failed);
  for(const model of loaded)releaseModel(model);
  for(const item of geometry)item.dispose();for(const item of materials.values())item.dispose();
  scene.clear();renderer.dispose();renderer.forceContextLoss();screen.remove();delete host.dataset.villaGardenPose;
 }};
}
