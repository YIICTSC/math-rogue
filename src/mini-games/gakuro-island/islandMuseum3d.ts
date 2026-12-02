import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {disposeFossilModel,fossilModelPath} from './IslandFossilPreview';
import {assetUrl} from '../../utils/assetPaths';
import {EXHIBIT_INFO,MUSEUM_ROOM_STATIONS,type ExhibitId,type MuseumRoom} from './museumHabitatLayouts';
import {buildSmallSpecimen} from './museumHabitatModels';
import type {IslandPoint} from './engine';

const seaModels=new Set<ExhibitId>(['manilaClam','scallop','seaStar']);
// Filled aquarium's sand reaches .344 after installation; old anchors sit under its rim.
const AQUARIUM_FLOOR=.345, AQUARIUM_MAX_CENTER=.47;

export function createIslandMuseum3d(host:HTMLDivElement,donations:ReadonlySet<ExhibitId>,read:()=>IslandPoint,onFallback:()=>void,kind:MuseumRoom='fossil',low=true){
 const stations=MUSEUM_ROOM_STATIONS[kind];
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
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
 for(const s of stations){
  box('#f5e0ba',s.span*2+.4,.035,1.42,s.x,.017,s.z,.014);
  box(s.ids.some(id=>donations.has(id))?'#386d59':'#897b6b',.42,.057,.16,s.x,.063,s.z+.62);
 }
 let ended=false,frame=0,dirty=true;const loaded:T.Object3D[]=[];
 const fallbackPlinths=stations.map(s=>box(kind==='fossil'?'#a77c62':'#649b93',Math.max(.68,s.span*1.7),.38,.68,s.x,.23,s.z,.08));
 const player=new T.Group();room.add(player);
 const bodyGeo=new T.SphereGeometry(.21,14,10);geos.add(bodyGeo);
 const body=new T.Mesh(bodyGeo,materials('#31857b'));body.scale.set(1,1.18,.83);body.position.y=.32;player.add(body);
 const headGeo=new T.SphereGeometry(.18,14,10);geos.add(headGeo);
 const head=new T.Mesh(headGeo,materials('#f1c48f'));head.position.y=.65;player.add(head);
 const cap=new T.Mesh(headGeo,materials('#394b4c'));cap.scale.set(1.14,.55,1.12);cap.position.y=.76;player.add(cap);
 const loader=new GLTFLoader();
 const seaRequests=new AbortController();
 let replacementCount=0;
 host.dataset.islandSeaSpecimenModels='0';
 const loadSeaModel=async(id:ExhibitId)=>{
  const response=await fetch(assetUrl('models/gakuro-island/museum/sea-life/'+id+'.glb'),{signal:seaRequests.signal});
  if(!response.ok)throw Error('Sea exhibit unavailable');
  const {scene}=await loader.parseAsync(await response.arrayBuffer(),'');
  if(ended){disposeFossilModel(scene);return null;}
  return scene;
 };
 const fetchModel=async(id:string,museum=false)=>{
  const {scene}=await loader.loadAsync(museum?assetUrl('models/gakuro-island/museum/'+id+'.glb'):fossilModelPath(id));
  if(ended){disposeFossilModel(scene);return null;}
  loaded.push(scene);return scene;
 };
 let count=0;host.dataset.islandMuseumModels='0';host.dataset.museumFixtures='fallback';
 const swimmers:{root:T.Group;wings:T.Group[];x:number;y:number;z:number;seed:number}[]=[];
 void (async()=>{
  const model=kind==='fossil'?'museum-small-plinth':kind==='insect'?'museum-insect-vitrine':'museum-aquarium-module';
  const furniture=await fetchModel(model,kind!=='fossil').catch(()=>null);
  if(ended)return;
  if(furniture&&low)for(const layer of ['layer_aquarium_glass','layer_aquarium_water','layer_vitrine_glass']){
   const mesh=furniture.getObjectByName(layer);if(mesh)mesh.visible=false;
  }
  if(furniture){
   for(const [i,s] of stations.entries()){
    const stand=furniture.clone(true);stand.position.set(s.x,.037,s.z);room.add(stand);fallbackPlinths[i].visible=false;
   }
   host.dataset.museumFixtures='glb';dirty=true;
  }
  if(kind==='fossil'){
   await Promise.all(stations.filter(s=>donations.has(s.ids[0])).map(async s=>{
    const specimen=await fetchModel(s.ids[0]).catch(()=>null);if(!specimen||ended)return;
    const size=new T.Box3().setFromObject(specimen).getSize(new T.Vector3());
    specimen.scale.setScalar(Math.min(1,.57/Math.max(size.x,size.z,.001)));
    specimen.position.set(s.x,furniture?.isObject3D ? .453 : .42,s.z-.015);
    room.add(specimen);dirty=true;host.dataset.islandMuseumModels=String(++count);
   }));
  }else{
   for(const s of stations)s.ids.forEach((id,i)=>{
    if(!donations.has(id))return;
    const specimen=buildSmallSpecimen(id,kind,EXHIBIT_INFO[id].color,g=>{geos.add(g);return g;},materials);
    const x=s.x+(i-(s.ids.length-1)/2)*(kind==='insect'?.24:.36),y=kind==='fish'?.56+(i%2)*.08:kind==='insect'?.42:.23;
    const z=s.z+(i%2===0?-.064:.086);
    specimen.root.position.set(x,y,z);room.add(specimen.root);
    const animate=kind==='fish'||(kind==='insect'&&specimen.wings.length>0);
    if(kind==='sea'&&furniture&&!low&&seaModels.has(id)){
     const localX=T.MathUtils.clamp(x-s.x,-AQUARIUM_MAX_CENTER,AQUARIUM_MAX_CENTER);
     const displayX=s.x+localX;
     specimen.root.position.set(displayX,AQUARIUM_FLOOR,z);
     void loadSeaModel(id).then(model=>{
      if(!model)return;
      if(ended){disposeFossilModel(model);return;}
      model.position.set(displayX,AQUARIUM_FLOOR,z);
      loaded.push(model);
      room.remove(specimen.root);
      room.add(model);
      host.dataset.islandSeaSpecimenModels=String(++replacementCount);
      dirty=true;
     }).catch(()=>{/* Existing handmade specimen stays visible if transport or decode fails. */});
    }
    if(animate)swimmers.push({...specimen,x,y,z,seed:i+.7*s.x});
    host.dataset.islandMuseumModels=String(++count);dirty=true;
   });
  }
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
   const p=read(),animate=swimmers.length>0&&!reduced;
   if(!dirty&&!animate&&p.x===player.position.x&&p.z===player.position.z)return;
   if(animate)for(const fish of swimmers){
    const t=now/1200+fish.seed;
    if(kind==='fish'){
     fish.root.position.x=fish.x+Math.sin(t)*.11;
     fish.root.position.z=fish.z+.06*Math.cos(t);
     fish.root.rotation.y=Math.cos(t)>.01?-.31:Math.PI-.31;
    }else fish.wings.forEach((w,j)=>{w.rotation.z=(j===0?-1:1)*(.14+.32*Math.sin(t*7));});
   }
   dirty=false;player.position.set(p.x,0,p.z);
   renderer.render(room,camera);
 };
 frame=requestAnimationFrame(loop);
 return ()=>{
  ended=true;seaRequests.abort();cancelAnimationFrame(frame);observer?.disconnect();renderer.domElement.removeEventListener('webglcontextlost',lost);
  for(const model of loaded)disposeFossilModel(model);
  for(const g of geos)g.dispose();for(const m of mats.values())m.dispose();
  delete host.dataset.islandMuseumModels;delete host.dataset.islandSeaSpecimenModels;delete host.dataset.museumFixtures;room.clear();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
 };
}
