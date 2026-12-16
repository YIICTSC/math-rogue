import {createIslandResidentBodyBatch} from './islandResidentBodies3d';
import {createIslandActorShadowBatch} from './islandActorShadows3d';
import {islandHeroBodyBounds} from './islandHeroBounds';
import {createSalonMesh} from './islandSalonMesh';
import {createIslandHeroStyling} from './islandHeroStyling';
import {isIslandGarmentLook} from './islandGarmentLook';
import {createClothesMesh} from './islandClothesMesh';
import {SCARVES} from './islandTailorData';
import {makeIslandWaterfall} from './islandWaterfall3d';
import {createIslandSeasonalPickupView} from './islandSeasonalPickupVisual3d';
import {createIslandDesignFlag3d,islandDesignFlagAnchor} from './islandDesignFlagVisual';
import {ISLAND_FISHING_CAST_DURATION} from '../../three/protagonistFishingAnimation';
import {ProtagonistModel} from '../../three/protagonistModel';
import {ISLAND_PROTAGONIST_SCALE,islandAppearanceScale,islandScarfHeight,islandAvatar,type IslandAvatar} from './islandHeroes';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {disposeFossilModel,fossilModelPath} from './IslandFossilPreview';
import {createIslandModelFactory,islandHash} from './islandSceneModels';
import {createIslandTerrain,isWater,makeIslandWater,tileHeight,tileLookup} from './islandTerrain3d';
import {makeIslandFieldStationView} from './islandFieldStationView';
import {createIslandHomeExterior} from './islandHomeExterior';
import {createFarmMarkerFactory} from './islandFarmModels3d';
import {createOutdoorFixturesView} from './islandOutdoorScene3d';
import {islandSurfaceElevation} from './islandHighlandRamp';
import {createIslandHighlandGeometry} from './islandHighlandGeometry3d';
import {createIslandPondGeometry,ISLAND_POND_WATER_Y} from './islandPondGeometry3d';
import {attachIslandBridgeRamps} from './islandBridgeRamps3d';
import {createPathPatternGeometry} from './islandPathGeometry3d';
import {pathInlayCanvas} from './islandPathInlayCanvas';
import {pathRotation,patternStyles} from './islandPathPatterns';
import {islandSceneLodgeCenter,islandSceneVisitorTile,type IslandSceneConditions,type IslandSceneEntity,type IslandScenePoint,type IslandSceneProps} from './islandSceneTypes';

interface Stamp extends IslandScenePoint {heading?:number;size?:number;y?:number;id?:string}
const PAINTS={
  early:['#f5ceaf','#8fc7ca','#579fac','#f8d1a1','#ffdbad'],
  midday:['#d9f2e8','#82cad0','#549eae','#fff4d2','#fff1ce'],
  evening:['#f3c5ab','#a9b8ce','#5f8ea8','#f8c59f','#ffd19a'],
  night:['#566b97','#5389a3','#336c8f','#a8b9e3','#d6cce8'],
  cloudy:['#ccdcdd','#8cbbc2','#568fa5','#e0e8dc','#e4e6d5'],
  rain:['#afbdc2','#80adb3','#528fa2','#dde5de','#e4ecea'],
  snow:['#d0e2e9','#92bace','#6091a8','#e9f1f2','#ebf0ed'],
  nightRain:['#586d8a','#647f96','#375d78','#bbc7d6','#b9d1d1'],
} as const;
const wraps=(current:number,target:number)=>Math.atan2(Math.sin(target-current),Math.cos(target-current));
const paletteColors=new Map(Object.values(PAINTS).map(p=>[p,p.map(c=>new T.Color(c))] as const));
const lightFor=({hour,weather}:IslandSceneConditions)=>{
  const dark=hour<5||hour>=20, raining=/rain|storm|雨/.test(weather),snowing=/snow|雪/.test(weather);
  if(dark)return raining||snowing?PAINTS.nightRain:PAINTS.night;
  if(raining)return PAINTS.rain;
  if(snowing)return PAINTS.snow;
  if(/cloud|雲|曇/.test(weather))return PAINTS.cloudy;
  return hour<8?PAINTS.early:hour>=16?PAINTS.evening:PAINTS.midday;
};
export function islandViewExtent(aspect:number,low:boolean) {
  // Tall phones retain a useful amount of land without tiny human figures.
  const h=aspect<.8?Math.max(10.2,6.6/aspect):aspect>1.7?9.4:10.7;
  return h*(low?1.025:1);
}
const labelText=(value:string|undefined)=>String(value??'').trim().slice(0,36);

// The outdoor field keeps at most one paused renderer per quality in this
// document. Rebuilding Three on the same native context would recreate its
// default textures and re-upload shared GLTF maps on every return to the island.
// A lease never contains a scene, per-scene listeners, or a running frame loop.
type IdleIslandRenderer={renderer:T.WebGLRenderer;stopWatching:()=>void};
const idleIslandRenderers=new Map<boolean,IdleIslandRenderer>();
if(typeof window!=='undefined')window.addEventListener('pagehide',event=>{
  // A BFCache page retains this document: reuse the same bounded leases on return.
  if(event.persisted)return;
  for(const idle of idleIslandRenderers.values()){
    idle.stopWatching();idle.renderer.dispose();
  }
  idleIslandRenderers.clear();
});
const parkIslandRenderer=(low:boolean,renderer:T.WebGLRenderer)=>{
  const canvas=renderer.domElement;
  const stopWatching=()=>canvas.removeEventListener('webglcontextlost',invalidate);
  const invalidate=()=>{
    stopWatching();
    if(idleIslandRenderers.get(low)?.renderer===renderer)idleIslandRenderers.delete(low);
    renderer.dispose();
  };
  canvas.addEventListener('webglcontextlost',invalidate,{once:true});
  idleIslandRenderers.set(low,{renderer,stopWatching});
};
const clearCanvasSceneMarkers=(canvas:HTMLCanvasElement)=>{
  delete canvas.dataset.islandChannelWebgl;delete canvas.dataset.islandWaterfallWebgl;
};

export function createIslandScene3d(host:HTMLDivElement,labelHost:HTMLDivElement, initial:IslandSceneProps,read:()=>IslandSceneProps,
  onLost:()=>void, rewardAnchor?:()=>HTMLElement|null, fieldWork?:(now:number,blocked:boolean)=>number|undefined) {
  const {world,conditions}=initial, low=Boolean(initial.lowQuality), get=tileLookup(world);
  const entry=idleIslandRenderers.get(low);idleIslandRenderers.delete(low);
  entry?.stopWatching();const parked=entry?.renderer;
  const reusable=parked&&!parked.getContext().isContextLost()?parked:undefined;
  if(parked&&!reusable)parked.dispose();
  const renderer=reusable??new T.WebGLRenderer({antialias:!low,alpha:false,powerPreference:'low-power'});
  if(reusable)renderer.resetState();
  clearCanvasSceneMarkers(renderer.domElement);
  renderer.domElement.className='gi-scene-canvas';
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,low?1:1.55));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.NoToneMapping;
  host.appendChild(renderer.domElement);
  const scene=new T.Scene();
  const sky=new T.Color(PAINTS.midday[0]);
  scene.background=sky;
  scene.fog=new T.Fog(sky,25,64);
  const camera=new T.OrthographicCamera(-7,7,5.5,-5.5,.1,90);
  const lights=new T.HemisphereLight('#fff3db','#9fc3a8',2.09);
  const sun=new T.DirectionalLight('#fff1ce',1.68);sun.position.set(-7,17,9);
  scene.add(lights,sun);
  const modelFactory=createIslandModelFactory(low);
  const geometries=new Set<T.BufferGeometry>(), materials=new Set<T.Material>();
  const own=<G extends T.BufferGeometry>(g:G)=>{geometries.add(g);return g;};
  const paint=<M extends T.Material>(m:M)=>{materials.add(m);return m;};
  const surface=paint(new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0}));
  const matte=paint(new T.MeshLambertMaterial({vertexColors:true}));
  const foamMat=paint(new T.MeshBasicMaterial({color:'#e4f2d8',transparent:true,opacity:.64,depthWrite:false,side:T.DoubleSide}));
  const shadowMat=paint(new T.MeshBasicMaterial({color:'#3f5950',transparent:true,depthWrite:false,opacity:.18,side:T.DoubleSide}));
  const vegetationMat=low?matte:surface;
  const land=createIslandTerrain(world,conditions.season,low);
  const ground=new T.Mesh(own(land.geometry),surface), foam=new T.Mesh(own(land.foam),foamMat);
  foam.renderOrder=1;scene.add(ground,foam);
  const seaMaterial=paint(makeIslandWater(low));
  const sea=new T.Mesh(own(new T.PlaneGeometry(world.width+110,world.height+110)),seaMaterial);
  sea.rotation.x=-Math.PI/2;
  sea.position.set((world.width-1)/2,ISLAND_POND_WATER_Y,(world.height-1)/2);scene.add(sea);
  // The world already contains the cut banks. Add a shallow turquoise tint
  // only to those water squares, not the natural river or sea surface.
  const channel=initial.channel?.filter(p=>get(p.x,p.z)==='river')??[];
  if(channel.length){
    const tint=paint(new T.MeshBasicMaterial({color:'#39aca5',transparent:true,opacity:.24,depthWrite:false}));
    const patch=own(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2));
    for(const p of channel){
      const mesh=new T.Mesh(patch,tint);mesh.position.set(p.x,ISLAND_POND_WATER_Y+.005,p.z);mesh.renderOrder=2;scene.add(mesh);
    }
    renderer.domElement.dataset.islandChannelWebgl=String(channel.length);
  }


  let pondReference:IslandSceneProps['ponds'],pondKey='',pondMesh:T.Mesh|undefined;
  const clearPond=()=>{
    if(pondMesh){scene.remove(pondMesh);pondMesh.geometry.dispose();pondMesh=undefined;}
    delete host.dataset.islandPondTriangles;
  };
  const syncPonds=(ponds:IslandSceneProps['ponds'])=>{
    if(ponds===pondReference)return;
    pondReference=ponds;
    const key=ponds?.slice(0,6).map(p=>p.x+','+p.z).sort().join(';')??'';
    if(key===pondKey)return;
    pondKey=key;clearPond();
    if(!ponds?.length)return;
    // A display error must not tear down the walking scene or its existing water proxy.
    try{
      const geometry=createIslandPondGeometry(world,ponds,conditions.season,low);
      if(!geometry)return;
      pondMesh=new T.Mesh(geometry,surface);scene.add(pondMesh);
      host.dataset.islandPondTriangles=String(geometry.getAttribute('position').count/3);
    }catch{/* Leave the unchanged river-proxy tile visible. */}
  };
  syncPonds(initial.ponds);
  const waterfall=initial.waterfall&&channel.some(p=>p.x===initial.waterfall!.x&&p.z===initial.waterfall!.z)?
    makeIslandWaterfall(initial.waterfall,ISLAND_POND_WATER_Y,low,own,paint):undefined;
  if(waterfall&&initial.waterfall){
    scene.add(waterfall.group);
    const {x,z,dx,dz}=initial.waterfall;renderer.domElement.dataset.islandWaterfallWebgl=[x,z,dx,dz].join(',');
  }
  const reducedMotion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):undefined;
  const reduceWaterMotion=Boolean(reducedMotion?.matches);
  let highlandMesh:T.Mesh|undefined,highlandReference:IslandSceneProps['highlands'],rampReference:IslandSceneProps['highlandRamp'],highlandKey='';
  const clearHighlands=()=>{
    if(highlandMesh){scene.remove(highlandMesh);highlandMesh.geometry.dispose();highlandMesh=undefined;}
    delete host.dataset.islandHighlandRamp;delete host.dataset.islandHighlandAccessStyle;delete host.dataset.islandHighlandTiles;delete host.dataset.islandHighlandDraws;delete host.dataset.islandHighlandWalls;
  };
  const syncHighlands=(items:IslandSceneProps['highlands'],ramp:IslandSceneProps['highlandRamp'])=>{
    if(highlandReference===items&&rampReference===ramp)return;
    highlandReference=items;rampReference=ramp;
    const cells=items?.map(p=>p.x+','+p.z).sort().join(';')??'';
    const key=cells&&ramp?cells+'|'+[ramp.x,ramp.z,ramp.dx,ramp.dz,ramp.style??'slope'].join(','):cells;
    if(key===highlandKey)return;highlandKey=key;clearHighlands();
    if(!items?.length)return;
    try{
      const g=createIslandHighlandGeometry(world,items,conditions.season,low,ramp);
      if(!g)return;
      highlandMesh=new T.Mesh(g,surface);scene.add(highlandMesh);
      host.dataset.islandHighlandTiles=String(g.userData.highlandTiles);
      host.dataset.islandHighlandWalls=String(g.userData.highlandWallEdges);
      host.dataset.islandHighlandDraws='1';
      if(ramp&&g.userData.highlandRamp){
       host.dataset.islandHighlandRamp=[ramp.x,ramp.z,ramp.dx,ramp.dz].join(',');
       host.dataset.islandHighlandAccessStyle=ramp.style??'slope';
      }
    }catch{/* Leave unmodified base terrain if the optional decoration cannot be generated. */}
  };
  syncHighlands(initial.highlands,initial.highlandRamp);
  let outdoorView:ReturnType<typeof createOutdoorFixturesView>|undefined;
  const syncOutdoor=(items:IslandSceneProps['outdoorFixtures'])=>{
    if(!outdoorView&&items?.length)outdoorView=createOutdoorFixturesView(scene,host,world,low);
    outdoorView?.update(items);
  };
  syncOutdoor(initial.outdoorFixtures);

  const shadowGeo=own(new T.CircleGeometry(1,low?10:16));shadowGeo.rotateX(-Math.PI/2);
  const actorShadows=createIslandActorShadowBatch(scene,shadowGeo,shadowMat);
  const markerGeo=own(new T.RingGeometry(.32,.41,low?16:34));markerGeo.rotateX(-Math.PI/2);
  const markerMat=paint(new T.MeshBasicMaterial({color:'#ffe992',transparent:true,opacity:.97,side:T.DoubleSide}));
  const marker=new T.Mesh(markerGeo,markerMat);marker.renderOrder=3;scene.add(marker);
  const scarfVisual=new T.Group(),scarfCloth=paint(new T.MeshStandardMaterial({color:'#287b92',roughness:.94}));
  const scarfTrim=paint(new T.MeshStandardMaterial({color:'#f9e0a2',roughness:.93}));
  const collar=new T.Mesh(own(new T.TorusGeometry(.205,.048,6,low?11:20).rotateX(Math.PI/2)),scarfCloth);
  collar.scale.z=.86;
  const hem=new T.Mesh(own(new T.TorusGeometry(.203,.018,5,low?11:20).rotateX(Math.PI/2)),scarfTrim);
  hem.position.y=.043;hem.scale.z=.86;
  const knot=new T.Mesh(own(new T.ConeGeometry(.123,.23,3)),scarfCloth);
  knot.position.set(.062,-.094,.199);knot.rotation.z=Math.PI+.2;
  scarfVisual.add(collar,hem,knot);scarfVisual.visible=false;scene.add(scarfVisual);
  const salon=createSalonMesh();scene.add(salon.root);
  const outfit=createClothesMesh();scene.add(outfit.root);
  const fishing=new T.Group();
  const rod=new T.Mesh(own(new T.CylinderGeometry(.014,.047,1.17,7).translate(0,.51,0)),paint(new T.MeshBasicMaterial({color:'#d6a35c'})));
  const rodGrip=new T.Mesh(own(new T.CylinderGeometry(.047,.049,.17,7)),paint(new T.MeshBasicMaterial({color:'#583730'})));
  rod.add(rodGrip);rod.visible=false;fishing.add(rod);
  const rodHand=new T.Vector3(),rodDirection=new T.Vector3(),rodTip=new T.Vector3(),rodUp=new T.Vector3(0,1,0);
  let fishingPose:{x:number;z:number;at:number;avatar:IslandAvatar}|undefined;
  let fishingHeading:number|undefined;
  const bobber=new T.Mesh(own(new T.SphereGeometry(.112,10,7)),paint(new T.MeshBasicMaterial({color:'#ef6857'})));
  bobber.scale.y=1.3;
  const bobberCap=new T.Mesh(own(new T.SphereGeometry(.076,8,6)),paint(new T.MeshBasicMaterial({color:'#fff6db'})));
  bobberCap.position.y=.085;bobber.add(bobberCap);
  const ripple=new T.Mesh(own(new T.RingGeometry(.25,.31,18).rotateX(-Math.PI/2)),paint(new T.MeshBasicMaterial({color:'#fff4be',side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.9})));
  const linePoints=new T.BufferAttribute(new Float32Array(9),3);linePoints.setUsage(T.DynamicDrawUsage);
  const lineGeometry=own(new T.BufferGeometry().setAttribute('position',linePoints));
  const lineMesh=new T.Line(lineGeometry,paint(new T.LineBasicMaterial({color:'#fff7d6',transparent:true,opacity:.85})));
  lineMesh.frustumCulled=false;fishing.add(bobber,ripple,lineMesh);fishing.visible=false;scene.add(fishing);
  const bug=new T.Group(),bugColor=paint(new T.MeshBasicMaterial({color:'#e4a45d'}));
  const bugBody=new T.Mesh(own(new T.SphereGeometry(.16,10,8)),bugColor);bugBody.scale.set(.75,1,.85);
  const eyeGeo=own(new T.SphereGeometry(.018,6,5)),eyeMat=paint(new T.MeshBasicMaterial({color:'#2a4544'}));
  for(const x of [-.045,.045]){const eye=new T.Mesh(eyeGeo,eyeMat);eye.position.set(x,.044,.119);bugBody.add(eye);}
  const wingGeo=own(new T.SphereGeometry(.16,9,6));
  const leftWing=new T.Mesh(wingGeo,bugColor),rightWing=new T.Mesh(wingGeo,bugColor);
  leftWing.scale.set(1,.25,.72);rightWing.scale.copy(leftWing.scale);
  leftWing.position.x=-.12;rightWing.position.x=.12;
  const bugRing=new T.Mesh(own(new T.RingGeometry(.27,.33,16).rotateX(-Math.PI/2)),paint(new T.MeshBasicMaterial({color:'#fff5bd',side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false})));
  bugRing.position.y=-.20;bug.add(bugBody,leftWing,rightWing,bugRing);bug.visible=false;scene.add(bug);
  const seaRingGeo=own(new T.RingGeometry(.19,.23,12).rotateX(-Math.PI/2));
  const seaFoamMat=paint(new T.MeshBasicMaterial({color:'#d3fff1',side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.95}));
  const diveMarkers=new T.InstancedMesh(seaRingGeo,seaFoamMat,64);
  const staticInstances:T.InstancedMesh[]=[diveMarkers];
  diveMarkers.frustumCulled=false;diveMarkers.count=0;scene.add(diveMarkers);
  const seaActive=new T.Mesh(seaRingGeo,seaFoamMat);seaActive.visible=false;scene.add(seaActive);
  const transform=new T.Object3D();
  const write=(mesh:T.InstancedMesh,i:number,point:Stamp,hidden=false)=>{
    const scale=hidden?0:(point.size??1);
    transform.position.set(point.x,point.y??tileHeight(get(Math.round(point.x),Math.round(point.z))),point.z);
    transform.rotation.set(0,point.heading??0,0);
    transform.scale.setScalar(scale);transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix);
  };
  const availableModels=new Map<string,T.BufferGeometry>();
  const geom=(key:string,make:()=>T.BufferGeometry)=>{
    const cached=availableModels.get(key);
    if(cached)return cached;
    const result=own(make());availableModels.set(key,result);return result;
  };
  const stamps=new Map<string,{geometry:T.BufferGeometry;points:Stamp[];material:T.Material}>();
  const place=(key:string,make:()=>T.BufferGeometry,point:Stamp,material:T.Material=vegetationMat)=>{
    const entry=stamps.get(key);
    if(entry){entry.points.push(point);return;}
    stamps.set(key,{geometry:geom(key,make),points:[point],material});
  };
  const shadows:Stamp[]=[];
  const occupied=new Set(world.entities.map(e=>e.x+':'+e.z));
  const drawEntity=(entity:IslandSceneEntity)=>{
    const {id,x,z,kind}=entity, variation=islandHash(id), variant=Math.floor(variation*4);
    const at={x,z,heading:(variation-.5)*.56,size:.85+variation*.26};
    const tree=kind==='tree', block=kind==='shop'||kind==='hall'||kind==='house', facility=kind==='facility';
    if(tree)place('tree:'+variant,()=>modelFactory.tree(variant,conditions.season),at);
    else if(kind==='flower'){
      if(entity.item==='shell')place('shell',()=>modelFactory.shell(),{...at,id,heading:variation*6.28});
      else place('flower:'+variant,()=>modelFactory.flower(variant),{...at,id,heading:variation*6.28});
    }else if(kind==='rock')place('rock:'+variant%2,()=>modelFactory.rock(variant%2),{...at,heading:variation*6.28});
    else if(block)place(kind,()=>modelFactory.structure(kind),{...at,heading:variation*.14-.08,size:1});
    else if(facility)place(id,()=>modelFactory.facility(id),{...at,heading:0,size:1});
    else if(kind==='dock')place(kind,()=>modelFactory.plank(true),{...at,heading:0,size:1.04,y:.06});
    if(tree||block||facility||kind==='rock')shadows.push({x:x+.16,z:z-.045,size:tree?.43:block?.63:.25,y:tileHeight(get(x,z))+.005});
  };
  world.entities.forEach(drawEntity);
  for(const tile of world.tiles){
    const {x,z,terrain}=tile;
    if(terrain==='bridge'){
      const horizontal=Number(isWater(get(x,z-1)))+Number(isWater(get(x,z+1)))>
        Number(isWater(get(x-1,z)))+Number(isWater(get(x+1,z)));
      const axis=initial.bridgeAxes?.[x+','+z];
      place('bridge',()=>modelFactory.plank(),{x,z,heading:(axis?axis==='x':horizontal)?Math.PI/2:0,size:1,y:.056});
    }else if(terrain==='grass'&&!occupied.has(x+':'+z)){
      const value=islandHash('sprout:'+x+':'+z);
      if(value>.86)place('sprout',()=>modelFactory.sprout(),{x:x+.25*(value-.5),z:z-.13,heading:value*6.28,size:.74+value*.34});
      if(value<.014&&islandHash('nook:'+x+':'+z)>.70)place('nook',()=>modelFactory.nook(),{x:x-.27,z:z+.18,size:.68});
    }
  }
  const collections:{mesh:T.InstancedMesh;points:Stamp[]}[]=[];
  for(const batch of stamps.values()){
    const mesh=new T.InstancedMesh(batch.geometry,batch.material,batch.points.length);staticInstances.push(mesh);
    for(const [i,point] of batch.points.entries())write(mesh,i,point);
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
    if(batch.points.some(point=>point.id))collections.push({mesh,points:batch.points});
  }
  if(shadows.length){
    const mesh=new T.InstancedMesh(shadowGeo,shadowMat,shadows.length);staticInstances.push(mesh);
    shadows.forEach((point,i)=>write(mesh,i,point));
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
  }
  const geometryCloud=geom('cloud',()=>modelFactory.cloud()), cloudPaint=paint(new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.77}));
  const clouds=Array.from({length:low?4:7},(_,i)=>{
    const cloud=new T.Mesh(geometryCloud,cloudPaint);
    cloud.scale.setScalar(.8+islandHash('cloud:'+i)*1.5);
    cloud.position.set(i*9-world.width*.3,3.5+i*.32,-5-(i%3)*6);
    scene.add(cloud);return {cloud,x:cloud.position.x};
  });
  const droplets=low?35:80;
  const rainSeeds=Array.from({length:droplets},(_,i)=>({
    x:islandHash('rainx'+i)*20-10,z:islandHash('rainz'+i)*20-10,phase:islandHash('rainy'+i)*9,
  }));
  const rainData=new Float32Array(droplets*6), rainGeo=own(new T.BufferGeometry());
  const rainPosition=new T.BufferAttribute(rainData,3);rainPosition.setUsage(T.DynamicDrawUsage);rainGeo.setAttribute('position',rainPosition);
  const rain=new T.LineSegments(rainGeo,paint(new T.LineBasicMaterial({color:'#d2e8e7',transparent:true,opacity:.35})));
  rain.frustumCulled=false;rain.visible=false;scene.add(rain);

  const spawn=initial.state.position;
  const tracking=new T.Vector3(spawn.x,.1,spawn.z);
  const focus=new T.Vector3(), target=new T.Vector3(), vector=new T.Vector3();
  let viewW=1,viewH=1,lastDraw=0,frame=0,disposed=false,sizeDirty=true;const origin=performance.now();let bakedStats=false,previousGathered:unknown=null,previousDay=-1;
  const paintColors=PAINTS.midday.map(c=>new T.Color(c));
  const home=createIslandHomeExterior(low);scene.add(home.root);
  const fieldStations={board:makeIslandFieldStationView('board',own,paint),mail:makeIslandFieldStationView('mail',own,paint)};
  scene.add(fieldStations.board,fieldStations.mail);
  const paths=new T.Group();scene.add(paths);
  const pathPlate=own(new T.BoxGeometry(.90,.024,.90));
  const pathPaint={stone:paint(new T.MeshLambertMaterial({color:'#7a858b'})),wood:paint(new T.MeshLambertMaterial({color:'#755037'}))};
  const pathDetail={stone:own(new T.BoxGeometry(.412,.015,.412)),wood:own(new T.BoxGeometry(.845,.015,.186))};
  const pathShades={
   stone:['#a4adb1','#bec4c6','#aeb7ba','#939fa6'],wood:['#b98054','#c59162','#b88255','#a9744e'],
  } as const;
  const detailColor=new T.Color(),paintedPathDetail=paint(new T.MeshLambertMaterial({color:'#ffffff'}));
  const pathCursor=new T.Mesh(pathPlate,paint(new T.MeshBasicMaterial({color:'#278a66',opacity:.56,transparent:true,depthWrite:false})));pathCursor.visible=false;scene.add(pathCursor);
  let livePaths:IslandSceneProps['laidPaths'],pathInstances:T.InstancedMesh[]=[];
  let inlayMaterials: {material:T.MeshLambertMaterial;texture:T.CanvasTexture}[]=[];
  const pathInlayPlane=own(new T.PlaneGeometry(.90,.90).rotateX(-Math.PI/2));
  const clearPaths=()=>{
   for(const model of pathInstances){paths.remove(model);model.dispose();}
   for(const {material,texture} of inlayMaterials){material.dispose();texture.dispose();}
   pathInstances=[];inlayMaterials=[];
  };
  const pathTransform=new T.Matrix4();
  const patternMaterial=paint(new T.MeshLambertMaterial({vertexColors:true}));
  const patternGeometry={brick:own(createPathPatternGeometry('brick',low)),dirt:own(createPathPatternGeometry('dirt',low)),seaglass:own(createPathPatternGeometry('seaglass',low)),sproutMosaic:own(createPathPatternGeometry('sproutMosaic',low))};
  const syncPaths=(layout:IslandSceneProps['laidPaths'],cursor:IslandSceneProps['pathCursor'])=>{
   if(livePaths!==layout){
    livePaths=layout;clearPaths();
    for(const style of ['stone','wood'] as const){
     const tiles=layout?.filter(path=>path.style===style)??[];if(!tiles.length)continue;
     const model=new T.InstancedMesh(pathPlate,pathPaint[style],tiles.length);
     const details=new T.InstancedMesh(pathDetail[style],paintedPathDetail,tiles.length*4);
     for(const [i,p] of tiles.entries()){
      const height=tileHeight(get(p.x,p.z));
      model.setMatrixAt(i,pathTransform.makeTranslation(p.x,height+.017,p.z));
      for(let j=0;j<4;j++){
       const x=style==='stone'?p.x+(j%2===0?-.215:.215):p.x;
       const z=style==='stone'?p.z+(j<2?-.215:.215):p.z+(j-1.5)*.211;
       details.setMatrixAt(i*4+j,pathTransform.makeTranslation(x,height+.032,z));
       details.setColorAt(i*4+j,detailColor.set(pathShades[style][j]));
      }
     }
     model.computeBoundingSphere();details.computeBoundingSphere();pathInstances.push(model,details);paths.add(model,details);
    }
    for(const style of patternStyles){
     const tiles=layout?.filter(path=>path.style===style)??[];if(!tiles.length)continue;
     const model=new T.InstancedMesh(patternGeometry[style],patternMaterial,tiles.length);
     for(const [i,p] of tiles.entries()){
      pathTransform.makeRotationY(pathRotation(style,p.x,p.z)).setPosition(p.x,tileHeight(get(p.x,p.z)),p.z);
      model.setMatrixAt(i,pathTransform);
     }
     model.computeBoundingSphere();pathInstances.push(model);paths.add(model);
    }
    const designGroups=new Map<string,NonNullable<IslandSceneProps['laidPaths']>[number][]>();
    for(const p of layout??[]){
     if(!p.design)continue;
     let tiles=designGroups.get(p.design);
     if(!tiles){tiles=[];designGroups.set(p.design,tiles);}
     tiles.push(p);
    }
    for(const [pixels,tiles] of designGroups){
     const canvas=pathInlayCanvas(pixels);if(!canvas)continue;
     const texture=new T.CanvasTexture(canvas);
     texture.colorSpace=T.SRGBColorSpace;
     texture.magFilter=texture.minFilter=T.NearestFilter;
     texture.generateMipmaps=false;
     const material=new T.MeshLambertMaterial({map:texture,alphaTest:.35});
     const model=new T.InstancedMesh(pathInlayPlane,material,tiles.length);
     for(const [i,p] of tiles.entries())model.setMatrixAt(i,pathTransform.makeTranslation(p.x,tileHeight(get(p.x,p.z))+.044,p.z));
     model.computeBoundingSphere();pathInstances.push(model);inlayMaterials.push({material,texture});paths.add(model);
    }
    if(inlayMaterials.length)host.dataset.islandPathInlays=String(inlayMaterials.length);
    else delete host.dataset.islandPathInlays;
    host.dataset.islandPathDrawBatches=String(pathInstances.length);
    host.dataset.islandLaidPaths=String(layout?.length??0);
   }
   pathCursor.visible=Boolean(cursor);
   if(cursor){pathCursor.position.set(cursor.x,tileHeight(get(cursor.x,cursor.z))+.047,cursor.z);pathCursor.material.color.set(cursor.valid?'#278a66':'#b9584c');}
   if(cursor)host.dataset.islandPathCursor=cursor.x+','+cursor.z;else if(host.dataset.islandPathCursor)delete host.dataset.islandPathCursor;
  };
  const farmLayer=new T.Group();scene.add(farmLayer);
  const farmMarkers=createFarmMarkerFactory(g=>own(g),m=>paint(m),!low);
  let lastFarm:IslandSceneProps['farmPlots'],lastFarmRevision=-1;
  const syncFarm=(plots:IslandSceneProps['farmPlots'])=>{
    if(lastFarm===plots&&lastFarmRevision===farmMarkers.revision)return;
    lastFarm=plots;lastFarmRevision=farmMarkers.revision;farmLayer.clear();
    let loaded=0;
    for(const p of plots??[]){
      const {marker,hasModel}=farmMarkers.create(p);
      marker.position.set(p.x,tileHeight(get(p.x,p.z))+.014,p.z);farmLayer.add(marker);
      if(hasModel)loaded++;
    }
    host.dataset.islandFarmPlots=String(plots?.length??0);
    host.dataset.islandFarmModels=String(loaded);
  };
  const fossilLayer=new T.Group();scene.add(fossilLayer);
  const fossilPlate=own(new T.CylinderGeometry(.35,.38,.065,10));
  const fossilPlatePaint=paint(new T.MeshLambertMaterial({color:'#ad6b49'}));
  const fossilCrack=own(new T.BoxGeometry(.36,.021,.056));
  const fossilCrackPaint=paint(new T.MeshBasicMaterial({color:'#4d3222'}));
  let fossilStamp:T.Object3D|null=null,fossilKey='',fossilLoading=false;
  const syncFossils=(sites:IslandSceneProps['fossilSites'])=>{
    const key=(sites??[]).map(x=>x.id).join('|')+(fossilStamp?':model':':fallback');
    if(key===fossilKey)return;
    fossilKey=key;fossilLayer.clear();
    for(const s of sites??[]){
      const marker=fossilStamp?fossilStamp.clone(true):new T.Group();
      if(!fossilStamp){
        const plate=new T.Mesh(fossilPlate,fossilPlatePaint);plate.position.y=.032;marker.add(plate);
        for(const angle of [-.60,.68]){const crack=new T.Mesh(fossilCrack,fossilCrackPaint);crack.position.y=.071;crack.rotation.y=angle;marker.add(crack);}
      }
      marker.position.set(s.x,tileHeight(get(s.x,s.z))+.014,s.z);fossilLayer.add(marker);
    }
    if(!fossilLoading&&sites?.length){
      fossilLoading=true;
      new GLTFLoader().load(fossilModelPath('dig-marker'),result=>{
        if(disposed){disposeFossilModel(result.scene);return;}fossilStamp=result.scene;
        host.dataset.islandFossilMarkers='glb';
      },undefined,()=>{if(!disposed)host.dataset.islandFossilMarkers='fallback';});
    }
  };

  function face(actor:{mesh:T.Mesh;heading:number;goal:number},heading:number,dt:number){
    actor.goal=heading;actor.heading+=Math.min(1,dt*12)*wraps(actor.heading,heading);actor.mesh.rotation.y=actor.heading;
  }
  interface VisualActor {
    mesh:T.Mesh;shade:T.Vector3;label:HTMLSpanElement; kind:string;
    x:number;z:number;dstX:number;dstZ:number;heading:number;goal:number;groundY?:number;walking?:boolean;labelHeight?:number;
  }
  function createActor(key:string,kind:string,position:IslandScenePoint,name:string):VisualActor {
    const variant=kind==='player'?3:Math.floor(islandHash(key)*5);
    const mesh=new T.Mesh(geom('actor:'+kind+':'+variant,()=>modelFactory.actor(kind,variant)),surface);
    if(kind==='player')mesh.scale.setScalar(1.04);else mesh.scale.setScalar(.90+variant*.018);
    const shade=new T.Vector3();
    const label=document.createElement('span');label.className='gi-scene-name';label.dataset.actor=kind==='player'?'player':'resident';
    if(kind!=='player'){label.dataset.islandResidentActor=key;label.dataset.islandResidentKind=kind;}
    label.textContent=labelText(name);label.hidden=!label.textContent;labelHost.appendChild(label);
    if(kind==='player')scene.add(mesh);
    return {mesh,shade,label,kind,x:position.x,z:position.z,dstX:position.x,dstZ:position.z,heading:.28,goal:.28};
  }
  function updateActor(actor:VisualActor,position:IslandScenePoint,name:string,dt:number,clock:number,bob=1,direct=false,surface?:Pick<IslandSceneProps,'highlands'|'highlandRamp'>){
    const x=position.x,z=position.z;
    if(actor.dstX!==x||actor.dstZ!==z){
      actor.goal=Math.atan2(x-actor.dstX,z-actor.dstZ);
      actor.dstX=x;actor.dstZ=z;
    }
    const distance=Math.hypot(x-actor.x,z-actor.z), ease=Math.min(1,dt*12.5);
    if(direct||distance>7){actor.x=x;actor.z=z;}
    else {actor.x+=ease*(x-actor.x);actor.z+=ease*(z-actor.z);}
    const walking=distance>(direct?.003:.075);actor.walking=walking;
    const y=tileHeight(get(Math.round(actor.x),Math.round(actor.z)))+(get(Math.round(actor.x),Math.round(actor.z))==='bridge'?.22:0)+
      (surface?.highlandRamp?islandSurfaceElevation({raisedTerrain:surface.highlands,highlandRamp:surface.highlandRamp},{x:actor.x,z:actor.z}):0);
    actor.groundY=y;
    actor.mesh.position.set(actor.x,y+(walking?Math.abs(Math.sin(clock*14))*.067*bob:Math.sin(clock*2.6+actor.x)*.017),actor.z);
    face(actor,actor.goal,dt);
    actor.shade.set(actor.x+.05,y+.006,actor.z);
    const text=labelText(name);
    if(actor.label.textContent!==text)actor.label.textContent=text;
    vector.set(actor.x,actor.mesh.position.y+(actor.labelHeight??(actor.kind==='rabbit'?1.33:1.12)),actor.z).project(camera);
    actor.label.hidden=!text||Math.abs(vector.x)>1.01||Math.abs(vector.y)>1.03;
    if(!actor.label.hidden)actor.label.style.transform='translate3d('+((vector.x+1)*viewW/2).toFixed(1)+'px,'+((1-vector.y)*viewH/2).toFixed(1)+'px,0) translate(-50%,-100%)';
  }
  const player=createActor('player','player',spawn,initial.state.playerName??'');
  const hero=new ProtagonistModel(),styling=createIslandHeroStyling(hero),heroSize=new T.Vector3(),heroBounds=new T.Box3();
  hero.root.scale.setScalar(ISLAND_PROTAGONIST_SCALE);scene.add(hero.root);
  let heroId:IslandAvatar='islander',readyId:IslandAvatar='islander';
  hero.root.visible=false;
  const residents=new Map<string,VisualActor>();
  const residentBodies=createIslandResidentBodyBatch(scene,surface);
  const aim=new T.Vector3(5.8,9.8,10.8), conversationAim=new T.Vector3(5.8,4.2,10.8);
  let conversationBlend=0, conversationId:string|undefined, speechX=spawn.x,speechZ=spawn.z,speechY=0;
  function resize(){
    if(disposed)return;
    const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight);
    if(width===viewW&&height===viewH)return;
    viewW=width;viewH=height;sizeDirty=true;
    renderer.setSize(width,height,false);
    const aspect=width/height, h=islandViewExtent(aspect,low);
    camera.left=-h*aspect/2;camera.right=h*aspect/2;camera.top=h/2;camera.bottom=-h/2;
    camera.updateProjectionMatrix();
  }
  const observation=typeof ResizeObserver==='function'?new ResizeObserver(resize):undefined;
  observation?.observe(host);window.addEventListener('resize',resize);resize();
  const ray=new T.Raycaster(), ndc=new T.Vector2(), plane=new T.Plane(new T.Vector3(0,1,0),-.075), pick=new T.Vector3();
  let down:{x:number;z:number;id:number}|undefined;
  const pointerDown=(event:PointerEvent)=>{if(event.isPrimary&&(event.pointerType!=='mouse'||event.button===0))down={x:event.clientX,z:event.clientY,id:event.pointerId};};
  const pointerUp=(event:PointerEvent)=>{
    const before=down;down=undefined;
    const select=read().onTileSelect;
    if(!before||!select||event.pointerId!==before.id||Math.hypot(event.clientX-before.x,event.clientY-before.z)>9)return;
    const bounds=renderer.domElement.getBoundingClientRect();
    ndc.set((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2);
    ray.setFromCamera(ndc,camera);
    if(!ray.ray.intersectPlane(plane,pick))return;
    const x=Math.round(pick.x), z=Math.round(pick.z);
    if(x>=0&&z>=0&&x<world.width&&z<world.height)select(x,z);
  };
  const pointerCancel=()=>{down=undefined;};
  let contextLost=false;
  const lost=(event:Event)=>{contextLost=true;event.preventDefault();cancelAnimationFrame(frame);onLost();};
  renderer.domElement.addEventListener('pointerdown',pointerDown);
  renderer.domElement.addEventListener('pointerup',pointerUp);
  renderer.domElement.addEventListener('pointercancel',pointerCancel);
  renderer.domElement.addEventListener('pointerleave',pointerCancel);
  renderer.domElement.addEventListener('webglcontextlost',lost);

  type LodgeVisual=ReturnType<typeof import('./islandLodgeWorldVisual').createIslandLodgeWorldVisual>;
  let lodgeVisual:LodgeVisual|undefined,lodgeLayer:T.Group|undefined,lodgeLoading=false,lodgeImportFailed=false;
  // Construction supplies flat surveyed grass; asset Y=0 is relative to that surface.
  const lodgeGroundY=tileHeight('grass')+.002;
  const lodgeFrustum=new T.Frustum(),lodgeProjection=new T.Matrix4(),lodgeBox=new T.Box3();
  const hideLodge=()=>{
    lodgeVisual?.update(null,{visible:false,quality:low?'low':'normal'});
    delete host.dataset.islandLodgeVisual;
    delete host.dataset.islandLodgeCenter;
  };
  const lodgeOnscreen=(props:IslandSceneProps)=>{
    const center=islandSceneLodgeCenter(world,props.builtLodgeOrigin);
    if(!center||document.hidden||props.paused||!host.clientWidth||!host.clientHeight)return undefined;
    lodgeBox.min.set(center.x-1.5,lodgeGroundY,center.z-1);
    lodgeBox.max.set(center.x+1.5,lodgeGroundY+1.9,center.z+1);
    lodgeProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    lodgeFrustum.setFromProjectionMatrix(lodgeProjection);
    return lodgeFrustum.intersectsBox(lodgeBox)?center:undefined;
  };
  const reflectLodge=()=>{
    if(lodgeVisual?.root.visible)host.dataset.islandLodgeVisual=lodgeVisual.status().building;
  };
  const syncLodge=(props:IslandSceneProps)=>{
    const center=lodgeOnscreen(props),origin=props.builtLodgeOrigin;
    if(!center||!origin){hideLodge();return;}
    if(!lodgeVisual){
      if(lodgeLoading||lodgeImportFailed)return;
      lodgeLoading=true;
      // Avoid even requesting the renderer chunk for omitted, hidden or out-of-view sites.
      void import('./islandLodgeWorldVisual').then(({createIslandLodgeWorldVisual})=>{
        lodgeLoading=false;
        if(disposed||!lodgeOnscreen(read()))return;
        lodgeVisual=createIslandLodgeWorldVisual({onChange:reflectLodge});
        lodgeLayer=new T.Group();
        lodgeLayer.position.y=lodgeGroundY;
        lodgeLayer.add(lodgeVisual.root);scene.add(lodgeLayer);
        syncLodge(read());
      }).catch(()=>{lodgeLoading=false;lodgeImportFailed=true;});
      return;
    }
    lodgeVisual.update({origin,facing:'south'},{visible:true,quality:low?'low':'normal'});
    host.dataset.islandLodgeCenter=center.x+','+center.z;
    reflectLodge();
  };
  const lodgeVisibility=()=>{if(document.hidden)hideLodge();};
  document.addEventListener('visibilitychange',lodgeVisibility);

  let visitorParent:T.Group|undefined;
  let visitorView:ReturnType<typeof import('./islandVisitorVisual3d')['createIslandVisitorView']>|undefined;
  let visitorModule:typeof import('./islandVisitorVisual3d')|undefined,visitorLoading=false;
  const dropVisitors=()=>{
    visitorView?.dispose();visitorView=undefined;visitorParent?.removeFromParent();visitorParent=undefined;
    delete host.dataset.islandVisitors;
    read().onVisitorPresented?.(null);
  };
  function syncVisitors(props:IslandSceneProps,dt:number){
    if(!props.getVisitorPoses){
      dropVisitors();return;
    }
    const poses=props.getVisitorPoses();
    if(!visitorView&&poses.length){
      if(visitorModule){
        visitorParent=new T.Group();scene.add(visitorParent);
        visitorView=visitorModule.createIslandVisitorView(visitorParent,{lowQuality:low,groundY:(x,z)=>{
          const current=read(),tile=islandSceneVisitorTile(world,current.ponds,x,z);
          if(!tile)return;
          return tileHeight(tile)+(tile==='bridge'?.22:0)+
            islandSurfaceElevation({raisedTerrain:current.highlands,highlandRamp:current.highlandRamp},{x,z});
        }});
      }else if(!visitorLoading){
        visitorLoading=true;
        void import('./islandVisitorVisual3d').then(module=>{if(!disposed)visitorModule=module;}).catch(()=>{});
      }
    }
    if(!visitorView){props.onVisitorPresented?.(null);return;}
    props.onVisitorPresented?.(visitorView.update(poses,dt));
    const count=visitorParent?.children[0]?.children.length??0;
    if(count){
      if(host.dataset.islandVisitors!==String(count))host.dataset.islandVisitors=String(count);
    }else if(host.dataset.islandVisitors!==undefined)delete host.dataset.islandVisitors;
  }

  const flagAnchor=islandDesignFlagAnchor(world);
  let flagVisual:ReturnType<typeof createIslandDesignFlag3d>|undefined;
  let lastFlagPixels:string|undefined;
  const dropFlag=()=>{
    if(flagVisual){scene.remove(flagVisual.root);flagVisual.dispose();flagVisual=undefined;}
    delete host.dataset.islandDesignFlag3d;
  };
  const syncFlag=(pixels:string|undefined)=>{
    if(lastFlagPixels===pixels)return;
    lastFlagPixels=pixels;
    if(!pixels||!flagAnchor){dropFlag();return;}
    try{
      if(!flagVisual){
        flagVisual=createIslandDesignFlag3d();
        flagVisual.root.position.set(flagAnchor.x,tileHeight(get(flagAnchor.x,flagAnchor.z)),flagAnchor.z);
        scene.add(flagVisual.root);
      }
      flagVisual.setPixels(pixels);
      if(flagVisual.root.visible)host.dataset.islandDesignFlag3d='posted';
      else delete host.dataset.islandDesignFlag3d;
    }catch{dropFlag();}
  };

  function run(now:number){
    if(disposed)return;
    frame=requestAnimationFrame(run);
    const props=read();
    if(document.hidden||props.paused||props.quietBackdrop){
      fieldWork?.(now,true);delete host.dataset.islandHeroFieldMotion;
    }
    if(document.hidden||props.paused){if(lodgeVisual?.root.visible)hideLodge();return;}
    const speaker=props.conversationResident&&props.residents.find(p=>p.id===props.conversationResident)||undefined;
    const mode=speaker?'conversation':props.quietBackdrop?'backdrop':'active';
    const speechChanged=conversationId!==speaker?.id||Boolean(speaker&&(speaker.x!==speechX||speaker.z!==speechZ));
    const switched=host.dataset.islandFrameMode!==mode;
    // A static rendered backdrop is sufficient here. Redraw once if the
    // canvas changes size, and immediately when active play resumes.
    if(!switched&&!sizeDirty&&!speechChanged&&(mode==='backdrop'||mode==='conversation'&&conversationBlend>=1||now-lastDraw<(low?32:15)))return;
    conversationId=speaker?.id;
    if(switched)host.dataset.islandFrameMode=mode;
    resize();sizeDirty=false;
    const dt=Math.min(.07,Math.max(.001,(now-(lastDraw||now-16))/1000)),clock=(now-origin)/1000;
    lastDraw=now;
    const pos=props.state.position;
    syncFlag(props.islandFlagPixels);
    if(props.getVisitorPoses||visitorView)syncVisitors(props,dt);
    syncSeasonal(props);
    const seasonal=seasonalView.displayed();
    const stamp=seasonal.models+','+seasonal.shapes;
    if(host.dataset.islandSeasonalDrawn!==stamp)host.dataset.islandSeasonalDrawn=stamp;
    syncFossils(props.fossilSites);syncFarm(props.farmPlots);syncPaths(props.laidPaths,props.pathCursor);syncPonds(props.ponds);syncOutdoor(props.outdoorFixtures);syncHighlands(props.highlands,props.highlandRamp);
    target.set(pos.x,.10,pos.z);
    if(target.distanceTo(tracking)>8)tracking.copy(target);
    else tracking.lerp(target,Math.min(1,dt*7.4));
    const speechGoal=speaker?1:0;
    conversationBlend=reducedMotion?.matches?speechGoal:Math.max(0,Math.min(1,conversationBlend+(speaker?1:-1)*dt*4.2));
    if(speaker){
      speechX=speaker.x;speechZ=speaker.z;
      speechY=tileHeight(get(speechX,speechZ))+islandSurfaceElevation({raisedTerrain:props.highlands??[],highlandRamp:props.highlandRamp},speaker);
    }
    const amount=conversationBlend*conversationBlend*(3-2*conversationBlend);
    // In short landscape the dialogue sheet occupies the lower half of the field.
    const compactSpeech=viewW>viewH?T.MathUtils.clamp((400-viewH)/80,0,1):0;
    const zoom=1+amount*((viewW/viewH<1?3.6:3.3)-1);
    if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix();}
    if(conversationBlend===1&&speaker)host.dataset.islandConversationZoom=zoom.toFixed(1);
    else if(!speaker)delete host.dataset.islandConversationZoom;
    focus.set(tracking.x+(speechX-tracking.x)*amount,.42+(speechY+.18-.36*compactSpeech-.42)*amount,tracking.z+(speechZ-tracking.z)*amount);
    camera.position.copy(aim).lerp(conversationAim,amount).add(focus);
    camera.lookAt(focus);camera.updateMatrixWorld();
    if(props.builtLodgeOrigin||lodgeVisual?.root.visible)syncLodge(props);
    const selected=islandAvatar(props.state.avatar);
    if(selected!==heroId){
      heroId=selected;readyId='islander';player.labelHeight=undefined;
      delete host.dataset.islandHeroReady;delete host.dataset.islandHeroHeight;
      styling.detach();void hero.set(selected==='islander'?undefined:selected);
    }
    const showHero=selected!=='islander'&&hero.ready;
    if(showHero&&readyId!==selected){
      hero.root.updateMatrixWorld(true);
      islandHeroBodyBounds(hero.root,heroBounds).getSize(heroSize);
      player.labelHeight=Math.max(1.12,Math.min(2.6,heroSize.y+.17));
      readyId=selected;host.dataset.islandHeroReady=selected;host.dataset.islandHeroHeight=heroSize.y.toFixed(3);
    }
    updateActor(player,pos,props.state.playerName??'',dt,clock,1,props.continuousMovement,props);
    const ocean=props.oceanDive;
    // Residents and the protagonist can share a tile; suppress the nearby
    // protagonist's display layers only for the portrait, not their game state.
    const foregroundPlayer=Boolean(speaker&&Math.hypot(player.x-speaker.x,player.z-speaker.z)<=1.6);
    player.mesh.visible=!foregroundPlayer&&!showHero&&!ocean?.submerged;
    hero.root.visible=!foregroundPlayer&&showHero&&!ocean?.submerged;
    if(ocean)player.mesh.position.y-=.38;
    if(foregroundPlayer||ocean?.submerged)player.label.hidden=true;
    const reward=rewardAnchor?.();
    if(reward){
      vector.set(player.x,player.mesh.position.y+(ocean?.submerged ? .88 : (player.labelHeight??1.12)+.27),player.z).project(camera);
      reward.style.transform='translate3d('+((vector.x+1)*viewW/2).toFixed(1)+'px,'+((1-vector.y)*viewH/2).toFixed(1)+'px,0)';
      reward.style.visibility=Math.abs(vector.x)>.96||Math.abs(vector.y)>.91?'hidden':'visible';
    }
    const floating=props.fishingFloat;
    const animatedFishing=Boolean(floating&&showHero&&!ocean&&!player.walking&&!props.quietBackdrop&&!reducedMotion?.matches);
    if(animatedFishing&&floating){
      if(!fishingPose||fishingPose.x!==floating.x||fishingPose.z!==floating.z||fishingPose.avatar!==selected){
        fishingPose={x:floating.x,z:floating.z,at:now,avatar:selected};
      }
    }else fishingPose=undefined;
    const work=fieldWork?.(now,!showHero||Boolean(ocean||player.walking||props.quietBackdrop||reducedMotion?.matches||fishingPose));
    if(showHero){
      hero.root.position.set(player.x,(player.groundY??0)-(ocean ? .41 : 0),player.z);
      // Only the drawn hero turns toward the float; movement still uses player.heading.
      if(fishingPose){
        const dx=fishingPose.x-player.x,dz=fishingPose.z-player.z;
        const toward=Math.hypot(dx,dz)>.01?Math.atan2(dx,dz):player.heading;
        fishingHeading??=player.heading;
        fishingHeading+=wraps(fishingHeading,toward)*Math.min(1,dt*16);
      }else if(fishingHeading!==undefined){
        const remaining=wraps(fishingHeading,player.heading);
        if(player.walking||reducedMotion?.matches||Math.abs(remaining)<.015)fishingHeading=undefined;
        else fishingHeading+=remaining*Math.min(1,dt*18);
      }
      hero.root.rotation.y=fishingHeading??player.heading;
      hero.update(dt,fishingPose?'FishingCast':work?'Mine':player.walking?'Walk':'Idle',false,fishingPose?.at??work);
    }
    if(work){
      if(host.dataset.islandHeroFieldMotion!==String(work))host.dataset.islandHeroFieldMotion=String(work);
    }else delete host.dataset.islandHeroFieldMotion;
    const scarf=props.state.wardrobe?.wear;
    scarfVisual.visible=Boolean(scarf&&!foregroundPlayer&&!ocean?.submerged);
    if(scarfVisual.visible&&scarf){
      host.dataset.islandScarfMesh=scarf;
      const variant=SCARVES[scarf];
      scarfCloth.color.set(variant.tone);scarfTrim.color.set(variant.trim);
      scarfVisual.position.set(player.x,(player.groundY??0)+(showHero?islandScarfHeight(heroSize.y):.66)-(ocean ? .4 : 0),player.z);
      scarfVisual.rotation.y=player.heading;
    }else delete host.dataset.islandScarfMesh;
    const look=foregroundPlayer||ocean?.submerged?undefined:props.state.clothesWardrobe?.wear,wearable=props.wearableDesigns;
    const umbrella=Boolean(wearable?.umbrellaOpen&&!foregroundPlayer&&!ocean?.submerged);
    const garment=look?wearable?.patterns[look]:undefined;
    const hair=foregroundPlayer||ocean?.submerged?undefined:props.state.salonStyle?.look;
    styling.show(look,hair,garment);
    outfit.show(isIslandGarmentLook(look)?undefined:look,garment,umbrella,umbrella?wearable?.patterns.umbrella:undefined);
    if(look)host.dataset.islandLookMesh=look;else delete host.dataset.islandLookMesh;
    if(umbrella)host.dataset.islandUmbrellaMesh=wearable?.patterns.umbrella?'patterned':'plain';else delete host.dataset.islandUmbrellaMesh;
    if(outfit.root.visible){
      outfit.root.position.set(player.x,(player.groundY??0)-(ocean ? .4 : 0),player.z);
      outfit.root.rotation.y=player.heading;
      outfit.root.scale.setScalar(showHero?islandAppearanceScale(heroSize.y):1.01);
    }
    salon.show(styling.salonApplied?undefined:hair);
    if((salon.root.visible||styling.salonApplied)&&hair){
      host.dataset.islandHairMesh=hair.shape+'-'+hair.tone;
      salon.root.position.set(player.x,(player.groundY??0)-(ocean ? .4 : 0),player.z);
      salon.root.rotation.y=player.heading;
      salon.root.scale.setScalar(showHero?islandAppearanceScale(heroSize.y):.86);
    }else delete host.dataset.islandHairMesh;
    marker.visible=!foregroundPlayer;
    marker.position.set(player.x,ocean?-.115:player.shade.y+.009,player.z);markerMat.opacity=.89;
    diveMarkers.count=Math.min(diveMarkers.instanceMatrix.count,ocean?.spots.length??0);
    for(let i=0;i<diveMarkers.count;i++){
      const at=ocean!.spots[i],w=1+.22*Math.sin(clock*6+i);
      transform.position.set(at.x,-.112,at.z);transform.rotation.set(0,0,0);transform.scale.setScalar(w);transform.updateMatrix();
      diveMarkers.setMatrixAt(i,transform.matrix);
    }
    if(diveMarkers.count)diveMarkers.instanceMatrix.needsUpdate=true;
    seaActive.visible=Boolean(ocean?.submerged);
    if(ocean?.submerged){seaActive.position.set(player.x,-.108,player.z);seaActive.scale.setScalar(2.4+.3*Math.sin(clock*7));}
    const bugHere=props.nearbyBug;bug.visible=Boolean(bugHere);
    if(bugHere){
      const {x,z,color,winged}=bugHere;
      bug.position.set(x+.29,tileHeight(get(x,z))+.24+(winged?.20+.10*Math.sin(clock*4):.027*Math.sin(clock*6)),z+.22);
      if(bug.userData.color!==color){bugColor.color.set(color);bug.userData.color=color;}
      leftWing.visible=rightWing.visible=winged;leftWing.rotation.z=.62*Math.sin(clock*13);rightWing.rotation.z=-leftWing.rotation.z;
    }
    fishing.visible=Boolean(floating);
    rod.visible=false;
    let fishingPoseLabel:'casting'|'waiting'|undefined;
    if(floating){
      const {x,z,biting}=floating,h=biting?-.17+Math.sin(clock*21)*.036:-.039+Math.sin(clock*6)*.024;
      bobber.position.set(x,h,z);
      ripple.visible=biting;ripple.position.set(x,-.115,z);ripple.scale.setScalar(.91+Math.sin(clock*16)*.16);
      const castTime=fishingPose?hero.fishingHandWorld(rodHand):undefined;
      if(castTime!==undefined){
        // Aim toward the existing real bobber without rotating the avatar or altering input.
        const pitch=castTime<.18?T.MathUtils.lerp(.85,2.2,castTime/.18)
          :castTime<.33?T.MathUtils.lerp(2.2,.37,(castTime-.18)/.15)
          :T.MathUtils.lerp(.37,.27,T.MathUtils.clamp((castTime-.33)/.27,0,1));
        rodDirection.set(x-rodHand.x,0,z-rodHand.z);
        if(rodDirection.lengthSq()<.0001)rodDirection.set(Math.sin(player.heading),0,Math.cos(player.heading));
        rodDirection.normalize().multiplyScalar(Math.cos(pitch));rodDirection.y=Math.sin(pitch);
        rod.position.copy(rodHand);rod.quaternion.setFromUnitVectors(rodUp,rodDirection);rod.visible=true;
        rodTip.copy(rodHand).addScaledVector(rodDirection,1.095);
        fishingPoseLabel=castTime>=ISLAND_FISHING_CAST_DURATION?'waiting':'casting';
      }else rodTip.set(player.x,player.mesh.position.y+.61,player.z);
      linePoints.setXYZ(0,rodTip.x,rodTip.y,rodTip.z);
      linePoints.setXYZ(1,(x+rodTip.x)/2,.28,(z+rodTip.z)/2);linePoints.setXYZ(2,x,h+.035,z);linePoints.needsUpdate=true;
    }
    if(fishingPoseLabel){
      if(host.dataset.islandHeroFishingPose!==fishingPoseLabel)host.dataset.islandHeroFishingPose=fishingPoseLabel;
    }else if(host.dataset.islandHeroFishingPose)delete host.dataset.islandHeroFishingPose;
    const active=new Set<string>();
    let nearSpeaker:string|undefined, nearDistance=1.72;
    for(const resident of props.residents){
      const distance=Math.hypot(resident.x-pos.x,resident.z-pos.z);
      if(distance<nearDistance){nearDistance=distance;nearSpeaker=resident.id;}
    }
    for(const resident of props.residents){
      active.add(resident.id);
      let actor=residents.get(resident.id);
      if(!actor||actor.kind!==resident.kind){
        if(actor)actor.label.remove();
        residentBodies.invalidate();
        actor=createActor(resident.id,resident.kind,resident,resident.name);
        residents.set(resident.id,actor);
      }
      updateActor(actor,resident,resident.name,dt,clock,.48);
      if(speaker?.id===resident.id)actor.mesh.rotation.y=Math.atan2(camera.position.x-actor.x,camera.position.z-actor.z);
      if(resident.id!==nearSpeaker||speaker)actor.label.hidden=true;
      actor.mesh.visible=!speaker||speaker.id===resident.id;
    }
    for(const [id,actor] of residents)if(!active.has(id)){actor.label.remove();residents.delete(id);residentBodies.invalidate();}
    for(const id of ['board','mail'] as const){
      const point=props.fieldStations?.find(station=>station.id===id),model=fieldStations[id];
      model.visible=Boolean(point);
      if(point)model.position.set(point.x,tileHeight(get(point.x,point.z))+.018,point.z);
    }
    const homeSite=props.homeSite;
    home.update(homeSite,homeSite?tileHeight(get(homeSite.x,homeSite.z))+.016:0,player,residents.values());
    const homeStatus=home.status();
    if(homeStatus&&host.dataset.islandHomeExterior!==homeStatus)host.dataset.islandHomeExterior=homeStatus;
    else if(!homeStatus)delete host.dataset.islandHomeExterior;
    const gathered=props.state.gathered;
    if(gathered!==previousGathered||previousDay!==props.conditions.day){
      previousGathered=gathered;previousDay=props.conditions.day;
      const collected=gathered&&typeof gathered==='object'?gathered as Record<string,unknown>:{};
      for(const {mesh,points} of collections){
        points.forEach((point,i)=>write(mesh,i,point,Boolean(point.id&&Object.hasOwn(collected,point.id)&&
          (Number(collected[point.id])===props.conditions.day||collected[point.id]===true))));
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
    const palette=lightFor(props.conditions);
    const colors=paletteColors.get(palette)!;
    for(let i=0;i<colors.length;i++)paintColors[i].lerp(colors[i],Math.min(1,dt*2.7));
    sky.copy(paintColors[0]);(scene.fog as T.Fog).color.copy(sky);
    seaMaterial.uniforms.sea.value.copy(paintColors[1]);seaMaterial.uniforms.deep.value.copy(paintColors[2]);
    seaMaterial.uniforms.glint.value.copy(paintColors[3]);seaMaterial.uniforms.clock.value=clock;
    waterfall?.update(reduceWaterMotion?0:clock);
    lights.color.copy(paintColors[3]);sun.color.copy(paintColors[4]);
    const dark=palette===PAINTS.night||palette===PAINTS.nightRain;
    const raining=/rain|storm|雨/.test(props.conditions.weather),snowing=/snow|雪/.test(props.conditions.weather);
    lights.intensity=T.MathUtils.lerp(lights.intensity,dark?1.39:2.09,dt*2.4);
    sun.intensity=T.MathUtils.lerp(sun.intensity,dark?.72:raining||snowing||palette===PAINTS.cloudy?1.09:1.68,dt*2.4);
    for(const {cloud,x} of clouds)cloud.position.x=x+Math.sin(clock*.075+x)*1.8;
    rain.visible=raining||snowing;
    if(rain.visible){
      for(let i=0;i<droplets;i++){
        const seed=rainSeeds[i],x=tracking.x+seed.x,z=tracking.z+seed.z,phase=(clock*(snowing?.70:2.3)+seed.phase)%9;
        const gust=snowing?Math.sin(phase+seed.x)*.28:phase*.09;
        const shift=i*6;
        rainData[shift]=x+gust;rainData[shift+1]=9-phase;rainData[shift+2]=z;
        rainData[shift+3]=x+gust+(snowing?.025:.12);rainData[shift+4]=9-phase+(snowing?.04:.37);rainData[shift+5]=z+.028;
      }
      rainPosition.needsUpdate=true;
    }
    actorShadows.begin(camera,residents.size+1);
    if(!foregroundPlayer)actorShadows.add(player.shade);
    const visibleResidents=speaker?Array.from(residents.entries()).filter(([id])=>id===speaker.id).map(([,actor])=>actor):Array.from(residents.values());
    for(const actor of visibleResidents)actorShadows.add(actor.shade);
    actorShadows.finish();
    residentBodies.update(camera,()=>Array.from(residents.values(),actor=>actor.mesh));
    renderer.render(scene,camera);
    if(!bakedStats){host.dataset.islandDrawCalls=String(renderer.info.render.calls);bakedStats=true;}
  }
  const seasonalView=createIslandSeasonalPickupView(scene,{lowQuality:low,groundY:(x,z)=>{
    const tile=get(x,z);
    return tile==='grass'?tileHeight(tile):undefined;
  }});
  seasonalView.update(initial.seasonalPickups??[]);
  let seasonalReference=initial.seasonalPickups;
  const syncSeasonal=(props:IslandSceneProps)=>{
    if(seasonalReference===props.seasonalPickups)return;
    seasonalReference=props.seasonalPickups;seasonalView.update(seasonalReference??[]);
  };
  const disposeBridgeRamps=attachIslandBridgeRamps(scene,host,initial.bridgeAxes,get,low);
  frame=requestAnimationFrame(run);
  return ()=> {
    if(disposed)return;
    disposed=true;cancelAnimationFrame(frame);observation?.disconnect();window.removeEventListener('resize',resize);
    fieldWork?.(performance.now(),true);delete host.dataset.islandHeroFieldMotion;delete host.dataset.islandHeroFishingPose;
    document.removeEventListener('visibilitychange',lodgeVisibility);lodgeVisual?.dispose();lodgeVisual=undefined;lodgeLayer?.removeFromParent();lodgeLayer=undefined;hideLodge();
    renderer.domElement.removeEventListener('pointerdown',pointerDown);
    renderer.domElement.removeEventListener('pointerup',pointerUp);
    renderer.domElement.removeEventListener('pointercancel',pointerCancel);
    renderer.domElement.removeEventListener('pointerleave',pointerCancel);
    renderer.domElement.removeEventListener('webglcontextlost',lost);
    styling.dispose();hero.dispose();delete host.dataset.islandHeroReady;delete host.dataset.islandHeroHeight;
    if(fossilStamp)disposeFossilModel(fossilStamp);delete host.dataset.islandFossilMarkers;
    dropFlag();dropVisitors();seasonalView.dispose();delete host.dataset.islandSeasonalDrawn;outdoorView?.dispose();clearHighlands();clearPond();disposeBridgeRamps();home.dispose();delete host.dataset.islandHomeExterior;
    // Instanced attributes are owned by the mesh, not by its shared geometry.
    for(const mesh of staticInstances)mesh.dispose();
    farmMarkers.dispose();modelFactory.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
    clearPaths();delete host.dataset.islandLaidPaths;delete host.dataset.islandPathCursor;delete host.dataset.islandPathInlays;
    residentBodies.dispose();actorShadows.dispose();salon.dispose();delete host.dataset.islandHairMesh;outfit.dispose();delete host.dataset.islandLookMesh;delete host.dataset.islandUmbrellaMesh;scene.clear();
    renderer.renderLists.dispose();
    const canvas=renderer.domElement;
    clearCanvasSceneMarkers(canvas);canvas.remove();labelHost.replaceChildren();
    if(!contextLost&&!idleIslandRenderers.has(low)&&!renderer.getContext().isContextLost()){
      // Only a 1×1 inactive drawing buffer is needed until the next scene sizes it.
      renderer.setSize(1,1,false);
      parkIslandRenderer(low,renderer);
    }else renderer.dispose();
    // Never force synchronous loss on a context here; that can block the input
    // event while the browser's software renderer is draining old commands.
    delete host.dataset.islandFrameMode;delete host.dataset.islandDrawCalls;delete host.dataset.islandFarmPlots;delete host.dataset.islandFarmModels;
  };
}
