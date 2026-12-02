import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {disposeFossilModel,fossilModelPath} from './IslandFossilPreview';
import {MUSEUM_SLOTS} from './museumLayout';
import type {FossilId} from './fossilCatalog';
import type {IslandPoint} from './engine';

export function createIslandMuseum3d(host:HTMLDivElement,donations:ReadonlySet<FossilId>,read:()=>IslandPoint,onFallback:()=>void){
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.35,window.devicePixelRatio||1));renderer.domElement.setAttribute('aria-hidden','true');host.append(renderer.domElement);
 const room=new T.Scene();room.background=new T.Color('#dcece7');
 const camera=new T.OrthographicCamera(-6,6,6,-6,.1,70);camera.position.set(10,14,16);camera.lookAt(4,0,3.65);
 const light=new T.DirectionalLight('#fff1df',2.2);light.position.set(-4,9,8);room.add(light,new T.HemisphereLight('#fffcf0','#8ba9a1',2));
 const geos=new Set<T.BufferGeometry>(),mats=new Map<string,T.MeshStandardMaterial>();
 const materials=(color:string)=>{let m=mats.get(color);if(!m){m=new T.MeshStandardMaterial({color,roughness:.88});mats.set(color,m);}return m;};
 const box=(color:string,w:number,h:number,d:number,x:number,y:number,z:number,r=.06)=>{
  const g=new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/3,h/3,d/3));geos.add(g);
  const mesh=new T.Mesh(g,materials(color));mesh.position.set(x,y,z);room.add(mesh);return mesh;
 };
 box('#b88662',8.6,.28,7.1,4,-.19,3.5,.1);
 for(let i=0;i<8;i++)box(i%2?'#efd2a6':'#edc89e',8.45,.10,.866,4,-.047,.45+i*.874,.02);
 box('#6ba38e',2.1,.033,4.65,4,.012,4,.016);
 box('#faf1d9',8.6,1.8,.18,4,.88,.02);
 box('#dfb686',8.62,.16,.23,4,.09,.13);
 box('#b1d7c9',.18,1.02,7,.02,.51,3.52);
 for(const x of [1.18,2.42,5.58,6.82]){
  box('#c59563',.91,.89,.12,x,1.03,.14);
  box('#9ed0c5',.77,.74,.06,x,1.04,.225);
  box('#d2e8db',.033,.74,.03,x,1.04,.27,.01);
 }
 box('#426957',1.74,.38,.14,4,1.32,.18);
 for(const x of [1.05,6.95]){box('#d39665',.47,.34,.46,x,.165,5.95);box('#6d9c6c',.56,.55,.52,x,.53,5.95,.18);}
 for(const s of MUSEUM_SLOTS){
  box('#f5e0ba',1.37,.035,1.37,s.x,.017,s.z,.014);
  box(donations.has(s.id)?'#386d59':'#897b6b',.42,.057,.16,s.x,.063,s.z+.62);
 }
 let ended=false,frame=0,dirty=true;const loaded:T.Object3D[]=[];
 const fallbackPlinths=MUSEUM_SLOTS.map(s=>box('#a77c62',.68,.38,.68,s.x,.23,s.z,.08));
 const player=new T.Group();room.add(player);
 const bodyGeo=new T.SphereGeometry(.21,14,10);geos.add(bodyGeo);
 const body=new T.Mesh(bodyGeo,materials('#31857b'));body.scale.set(1,1.18,.83);body.position.y=.32;player.add(body);
 const headGeo=new T.SphereGeometry(.18,14,10);geos.add(headGeo);
 const head=new T.Mesh(headGeo,materials('#f1c48f'));head.position.y=.65;player.add(head);
 const cap=new T.Mesh(headGeo,materials('#394b4c'));cap.scale.set(1.14,.55,1.12);cap.position.y=.76;player.add(cap);
 const loader=new GLTFLoader();
 const fetchModel=async(id:string)=>{
  const {scene}=await loader.loadAsync(fossilModelPath(id));
  if(ended){disposeFossilModel(scene);return null;}
  loaded.push(scene);return scene;
 };
 let count=0;host.dataset.islandMuseumModels='0';
 void (async()=>{
  const plinth=await fetchModel('museum-small-plinth').catch(()=>null);
  if(ended)return;
  if(plinth)for(const [i,s] of MUSEUM_SLOTS.entries()){
   const stand=plinth.clone(true);stand.position.set(s.x,.037,s.z);room.add(stand);fallbackPlinths[i].visible=false;dirty=true;
  }
  await Promise.all(MUSEUM_SLOTS.filter(s=>donations.has(s.id)).map(async s=>{
   const specimen=await fetchModel(s.id).catch(()=>null);if(!specimen||ended)return;
   const size=new T.Box3().setFromObject(specimen).getSize(new T.Vector3());
   specimen.scale.setScalar(Math.min(1,.57/Math.max(size.x,size.z,.001)));
   specimen.position.set(s.x,(plinth?.isObject3D ? .453 : .42),s.z-.015);
   room.add(specimen);dirty=true;host.dataset.islandMuseumModels=String(++count);
  }));
 })();
 const resize=()=>{
   const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
   const aspect=w/h,span=Math.max(5,5.15/aspect);
   camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();
   renderer.setSize(w,h,false);dirty=true;
 };
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;observer?.observe(host);resize();
 const lost=(e:Event)=>{e.preventDefault();onFallback();};renderer.domElement.addEventListener('webglcontextlost',lost);
 let prev=0;
 const loop=(now:number)=>{
   if(ended)return;frame=requestAnimationFrame(loop);
   if(document.hidden||now-prev<28)return;prev=now;
   const p=read();if(!dirty&&p.x===player.position.x&&p.z===player.position.z)return;
   dirty=false;player.position.set(p.x,0,p.z);
   renderer.render(room,camera);
 };
 frame=requestAnimationFrame(loop);
 return ()=>{
  ended=true;cancelAnimationFrame(frame);observer?.disconnect();renderer.domElement.removeEventListener('webglcontextlost',lost);
  for(const model of loaded)disposeFossilModel(model);
  for(const g of geos)g.dispose();for(const m of mats.values())m.dispose();
  delete host.dataset.islandMuseumModels;room.clear();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
 };
}
