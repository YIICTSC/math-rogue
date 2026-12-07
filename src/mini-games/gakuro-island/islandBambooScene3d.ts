import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';
import {createIslandModelFactory,islandHash} from './islandSceneModels';
import {createIslandTerrain,makeIslandWater,tileHeight} from './islandTerrain3d';
import type {IslandPoint} from './engine';
import type {BambooMap} from './islandBambooExpedition';

type Visual={position:IslandPoint;gathered:ReadonlySet<string>};
export type BambooSceneView={update:(value:Visual)=>void;dispose:()=>void};
const modelPath='models/gakuro-island/travel/';
const waterY=-.131;
const shoreType=(tile:BambooMap['tiles'][number])=>tile==='walkway'?'bridge':tile;
const gltf=new GLTFLoader();

function disposeModel(model:T.Object3D){
 const g=new Set<T.BufferGeometry>(),m=new Set<T.Material>();
 model.traverse(part=>{if(part instanceof T.Mesh){g.add(part.geometry);for(const mat of Array.isArray(part.material)?part.material:[part.material])m.add(mat);}});
 for(const geometry of g)geometry.dispose();
 for(const material of m)material.dispose();
}
async function readModel(name:string,signal:AbortSignal){
 const req=await fetch(assetUrl(modelPath+name+'.glb'),{signal});
 if(!req.ok)throw Error('Island display asset unavailable');
 const {scene}=await gltf.parseAsync(await req.arrayBuffer(),'');
 if(signal.aborted){disposeModel(scene);throw Error('Island display closed');}
 return scene;
}
export async function createBambooScene(host:HTMLDivElement,map:BambooMap,onFallback:()=>void,signal:AbortSignal,rewardAnchor?:()=>HTMLElement|null):Promise<BambooSceneView>{
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.4,window.devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color('#78c4c7');
 const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>(),models:T.Object3D[]=[];
 const G=<TGeometry extends T.BufferGeometry>(value:TGeometry)=>{geos.add(value);return value;};
 const M=<TMaterial extends T.Material>(value:TMaterial)=>{mats.add(value);return value;};
 let ended=false,frame=0,observer:ResizeObserver|undefined,stands:T.InstancedMesh|undefined,stumps:T.InstancedMesh|undefined,patches:T.InstancedMesh|undefined;
 const pierLoad=new AbortController();
 const lost=(e:Event)=>{e.preventDefault();dispose();onFallback();};
 const dispose=()=>{
  if(ended)return;ended=true;
  pierLoad.abort();delete host.dataset.bambooPier;
  signal.removeEventListener('abort',dispose);cancelAnimationFrame(frame);observer?.disconnect();
  renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.remove();
  stands?.dispose();stumps?.dispose();patches?.dispose();
  for(const model of models)disposeModel(model);
  for(const g of geos)g.dispose();for(const m of mats)m.dispose();
  scene.clear();renderer.dispose();renderer.forceContextLoss();
 };
 signal.addEventListener('abort',dispose,{once:true});
 try{
  const [boat,bamboo]=await Promise.allSettled([readModel('island-travel-ferry',signal),readModel('island-travel-bamboo-clump',signal)]);
  if(ended){for(const r of [boat,bamboo])if(r.status==='fulfilled')disposeModel(r.value);throw Error('Island display closed');}
  for(const r of [boat,bamboo])if(r.status==='fulfilled')models.push(r.value);
  if(boat.status!=='fulfilled'||bamboo.status!=='fulfilled')throw Error('Island display asset unavailable');
  let bambooMesh:T.Mesh|undefined;
  bamboo.value.traverse(child=>{if(child instanceof T.Mesh)bambooMesh=child;});
  if(!bambooMesh||Array.isArray(bambooMesh.material))throw Error('Bamboo model has no instancing mesh');
  const terrain=createIslandTerrain({width:map.width,height:map.height,spawn:map.dock,entities:[],tiles:map.tiles.map((tile,i)=>({x:i%map.width,z:Math.floor(i/map.width),terrain:shoreType(tile)}))},'spring',false);
  const terrainMaterial=M(new T.MeshStandardMaterial({vertexColors:true,roughness:.93}));
  scene.add(new T.Mesh(G(terrain.geometry),terrainMaterial));
  const foam=new T.Mesh(G(terrain.foam),M(new T.MeshBasicMaterial({color:'#e1f2db',transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide})));
  foam.renderOrder=1;scene.add(foam);
  const sea=new T.Mesh(G(new T.PlaneGeometry(map.width+40,map.height+40)),M(makeIslandWater(true)));
  sea.rotation.x=-Math.PI/2;sea.position.set(map.dock.x,waterY,map.height/2);scene.add(sea);
  const factory=createIslandModelFactory(true),deckG=G(factory.plank()),dockG=G(factory.plank(true));factory.dispose();
  const pierDecks:T.Mesh[]=[];
  map.tiles.forEach((tile,i)=>{
   if(tile!=='walkway')return;
   const x=i%map.width,z=Math.floor(i/map.width),deck=new T.Mesh(x===map.dock.x&&z===map.dock.z?dockG:deckG,terrainMaterial);
   deck.position.set(x,.056,z);scene.add(deck);
   if(x===map.dock.x&&(z===map.dock.z-1||z===map.dock.z))pierDecks.push(deck);
  });
  const vessel=boat.value,waterline=vessel.getObjectByName('socket_ferry_waterline')?.position.y??.096;
  vessel.position.set(map.dock.x+.20,waterY-waterline,Math.min(map.height-1,map.dock.z+.72));
  vessel.rotation.y=Math.PI*.5;scene.add(vessel);
  const sun=new T.DirectionalLight('#fff0d4',2.25);sun.position.set(-5,9,5);scene.add(sun,new T.HemisphereLight('#f9ffe9','#819770',1.85));
  stands=new T.InstancedMesh(bambooMesh.geometry,bambooMesh.material,map.harvests.length);
  stands.frustumCulled=false;scene.add(stands);
  stumps=new T.InstancedMesh(G(new T.CylinderGeometry(.22,.25,.14,8)),M(new T.MeshStandardMaterial({color:'#b58b5e'})),map.harvests.length);
  stumps.frustumCulled=false;scene.add(stumps);
  const circle=G(new T.CircleGeometry(.43,12));circle.rotateX(-Math.PI/2);
  patches=new T.InstancedMesh(circle,M(new T.MeshBasicMaterial({color:'#ffffff'})),map.harvests.length);
  patches.frustumCulled=false;
  const patchPosition=new T.Matrix4();
  for(const [i,site] of map.harvests.entries()){
   const {x,z}=site.at;patches.setMatrixAt(i,patchPosition.makeTranslation(x,tileHeight(shoreType(map.tiles[z*map.width+x]??'grass'))+.005,z));
  }
  patches.instanceMatrix.needsUpdate=true;scene.add(patches);
  const token=new T.Group();scene.add(token);
  const sphere=G(new T.SphereGeometry(.5,10,6));
  const part=(w:number,h:number,d:number,y:number,color:string)=>{
   const piece=new T.Mesh(sphere,M(new T.MeshStandardMaterial({color})));
   piece.scale.set(w,h,d);piece.position.y=y;token.add(piece);
  };
  part(.69,.11,.69,.045,'#fff6d6');part(.40,.45,.38,.26,'#236e8a');part(.39,.36,.39,.56,'#f5c59a');part(.44,.21,.46,.74,'#2a596d');
  const camera=new T.OrthographicCamera(-9,9,7,-7,.1,80),center=new T.Vector3((map.width-1)/2,0,(map.height-1)/2);
  camera.position.copy(center).add(new T.Vector3(5.8,9.8,10.8));camera.lookAt(center);camera.updateMatrixWorld();
  let maxX=0,maxY=0;
  for(const x of [.75,map.width-1.75])for(const z of [-.25,map.height-.37])for(const y of [0,1.18]){
   const p=new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
   maxX=Math.max(maxX,Math.abs(p.x));maxY=Math.max(maxY,Math.abs(p.y));
  }
  const rewardVector=new T.Vector3();
  const draw=()=>{
   frame=0;if(ended)return;
   const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),ratio=w/h;
   const u=Math.max(maxX+.25,(maxY+.24)*ratio),v=u/ratio;
   camera.left=-u;camera.right=u;camera.bottom=-v;camera.top=v;camera.updateProjectionMatrix();
   renderer.setSize(w,h,false);renderer.render(scene,camera);
   const reward=rewardAnchor?.();
   if(reward){
    rewardVector.set(token.position.x,token.position.y+1.02,token.position.z).project(camera);
    reward.style.transform=`translate3d(${(rewardVector.x+1)*w/2}px,${(1-rewardVector.y)*h/2}px,0)`;
    reward.style.visibility='visible';
   }
   host.dataset.bambooDrawCalls=String(renderer.info.render.calls);
  };
  const schedule=()=>{if(!ended&&!frame)frame=requestAnimationFrame(draw);};
  if(pierDecks.length===2){
   host.dataset.bambooPier='planks';
   // Optional scenery must never block the island or change its walk/return tiles.
   void readModel('island-travel-south-pier',pierLoad.signal).then(model=>{
    const mesh=model.getObjectByName('pier_wood_mesh');
    if(ended||!(mesh instanceof T.Mesh)){disposeModel(model);return;}
    // Both tiles share the original geometry/material; only the GLB owns them.
    const replacements=pierDecks.map(deck=>{
     const copy=mesh.clone(false);
     copy.position.set(deck.position.x,.062,deck.position.z);
     return copy;
    });
    models.push(model);
    scene.add(...replacements);
    for(const deck of pierDecks)deck.visible=false;
    host.dataset.bambooPier='model';
    schedule();
   }).catch(()=>{/* Keep the original planks on unavailable/invalid/aborted art. */});
  }
  observer=new ResizeObserver(schedule);
  renderer.domElement.addEventListener('webglcontextlost',lost);host.append(renderer.domElement);observer.observe(host);
  let lastHarvest='';
  const matrix=new T.Matrix4(),rot=new T.Quaternion(),origin=new T.Vector3(),scale=new T.Vector3(),up=new T.Vector3(0,1,0);
  const stemVisual=stands,stumpVisual=stumps,baseVisual=patches;
  const liveSpot=new T.Color('#c6d991'),cutSpot=new T.Color('#e5c492');
  return {
   update({position,gathered}){
    if(ended)return;
    const point=map.tiles[Math.round(position.z)*map.width+Math.round(position.x)];
    token.position.set(position.x,point==='walkway'?.226:tileHeight(shoreType(point??'sea')),position.z);
    const changed=map.harvests.map(site=>gathered.has(site.id)?'1':'0').join('');
    if(changed!==lastHarvest){
     lastHarvest=changed;
     let grown=0,cut=0;
     for(const [i,site] of map.harvests.entries()){
      const picked=gathered.has(site.id);baseVisual.setColorAt(i,picked?cutSpot:liveSpot);
      const {x,z}=site.at;
      const y=tileHeight(shoreType(map.tiles[z*map.width+x]??'grass'));
      if(picked){stumpVisual.setMatrixAt(cut++,matrix.makeTranslation(x,y+.07,z));continue;}
      const s=.92+.10*islandHash(site.id);
      rot.setFromAxisAngle(up,islandHash(site.id+':angle')*Math.PI*2);origin.set(x,y,z);scale.setScalar(s);
      stemVisual.setMatrixAt(grown++,matrix.compose(origin,rot,scale));
     }
     stemVisual.count=grown;stumpVisual.count=cut;stemVisual.instanceMatrix.needsUpdate=stumpVisual.instanceMatrix.needsUpdate=true;
     if(baseVisual.instanceColor)baseVisual.instanceColor.needsUpdate=true;
     host.dataset.bambooStocks=String(grown);host.dataset.bambooCut=String(cut);
    }
    schedule();
   },
   dispose(){delete host.dataset.bambooStocks;delete host.dataset.bambooCut;delete host.dataset.bambooDrawCalls;dispose();},
  };
 }catch(error){dispose();throw error;}
}
