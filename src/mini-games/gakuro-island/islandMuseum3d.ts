import {hasFossilShowcase} from './museumLayout';
import {museumExhibitFloor,museumExhibitZone} from './museumExhibitFloor';
import {fossilStandTiers,fossilShelfPose} from './islandFossilShelfTiers';
import {insectCaseScale} from './islandOriginalInsectModels';
import {mergeMuseumInsectParts} from './islandMuseumInsectBatch';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from './islandIndoorAvatar';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {disposeFossilModel,fossilModelPath} from './IslandFossilPreview';
import {assetUrl} from '../../utils/assetPaths';
import {EXHIBIT_INFO,INSECT_FLOWER_ANNEX,MUSEUM_ROOM_STATIONS,isSideFishBasin,museumObservationPlaqueX,museumSideFishGuide,type ExhibitId,type MuseumRoom} from './museumHabitatLayouts';
import {buildSmallSpecimen} from './museumHabitatModels';
import type {IslandPoint} from './engine';
import {AQUARIUM_FISH_SCALE,AQUARIUM_SAND_Y,habitatAnchor,habitatMove,habitatPose,type HabitatMove} from './museumHabitatMotion';
import type {HallStation} from './museumHabitatLayouts';

import {MUSEUM_GUIDE_MARKER} from './museumDailyTour';

const seaModels=new Set<ExhibitId>(['manilaClam','scallop','seaStar']);
// Filled aquarium's sand reaches .344 after installation; old anchors sit under its rim.
const AQUARIUM_MAX_CENTER=.47;

// One context per open museum, not one per gallery or donation.
export function createIslandMuseumRenderer(host:HTMLDivElement,onFallback:()=>void){
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.35,window.devicePixelRatio||1));renderer.domElement.setAttribute('aria-hidden','true');host.append(renderer.domElement);
 const lost=(e:Event)=>{e.preventDefault();onFallback();};renderer.domElement.addEventListener('webglcontextlost',lost);
 return {renderer,dispose(){
  renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
 }};
}
export function createIslandMuseum3d(host:HTMLDivElement,renderer:T.WebGLRenderer,donations:ReadonlySet<ExhibitId>,read:()=>IslandPoint,kind:MuseumRoom='fossil',low=true,avatar:unknown='islander',focus:()=>HallStation|null=()=>null,showGuide:()=>boolean=()=>false,owner?:IndoorAppearanceOwner,lang:0|1|2=0){
 const stations=MUSEUM_ROOM_STATIONS[kind],floor=museumExhibitFloor(kind),expanded=Boolean(floor.zones?.length);
 const left=floor.left??0,top=floor.top??0,w=floor.width,d=floor.depth,cx=left+w/2,cz=top+d/2+.15;
 const sideEye=expanded?8:6,frontEye=expanded?16:12.35,heightEye=expanded?18:14;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const room=new T.Scene();room.background=new T.Color('#dcece7');
 const camera=new T.OrthographicCamera(-6,6,6,-6,.1,70);camera.position.set(cx+sideEye,heightEye,cz+frontEye);camera.lookAt(cx,0,cz);
 // Fit the real floor corners in the unzoomed camera, never use the canvas pixel
 // width as a world-space distance. Keep the calculation independent of focus.
 camera.updateMatrixWorld();
 const corner=new T.Vector3();let fitWidth=0,fitHeight=0;
 if(expanded)for(const x of [left-.4,left+w+.4])for(const z of [top-.15,top+d+.2])for(const y of [0,1.8]){
   corner.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);
   fitWidth=Math.max(fitWidth,Math.abs(corner.x));
   fitHeight=Math.max(fitHeight,Math.abs(corner.y));
 }
 const light=new T.DirectionalLight('#fff1df',2.2);light.position.set(-4,9,8);room.add(light,new T.HemisphereLight('#fffcf0','#8ba9a1',2));
 const signMaterials=new Set<T.MeshBasicMaterial>(),textures=new Set<T.Texture>(),geos=new Set<T.BufferGeometry>(),mats=new Map<string,T.MeshStandardMaterial>();
 const aquariumSpecimenBatch=kind==='fish';
 const seaSpecimenBatch=kind==='sea';
 const specimenBatchMaterial=(kind==='insect'||aquariumSpecimenBatch||seaSpecimenBatch)?new T.MeshStandardMaterial({color:'#ffffff',roughness:.88,vertexColors:true}):null;
 const materials=(color:string)=>{let m=mats.get(color);if(!m){m=new T.MeshStandardMaterial({color,roughness:.88});mats.set(color,m);}return m;};
 const box=(color:string,w:number,h:number,d:number,x:number,y:number,z:number,r=.06)=>{
  const g=new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/3,h/3,d/3));geos.add(g);
  const mesh=new T.Mesh(g,materials(color));mesh.position.set(x,y,z);room.add(mesh);return mesh;
 };
 box('#b88662',w+.6,.28,d+.1,cx,-.19,top+d/2,.1);
 const floorRows=Math.ceil(d/.875),rowDepth=d/floorRows;
 for(let i=0;i<floorRows;i++)box(i%2?'#efd2a6':'#edc89e',w+.45,.10,rowDepth-.009,cx,-.047,top+(i+.5)*rowDepth,.02);
 if(kind==='insect'&&!expanded){
  const annex=INSECT_FLOWER_ANNEX;
  box('#b88662',annex.width,.28,annex.depth,annex.x,-.19,annex.z,.08);
  box('#efd2a6',annex.width,.10,annex.depth,annex.x,-.047,annex.z,.025);
 }
 if(expanded){
  for(const zone of floor.zones??[]){
   box(zone.color,zone.width,.029,zone.depth,zone.x+zone.width/2,.015,zone.z+zone.depth/2,.014);
   const sign=document.createElement('canvas');sign.width=512;sign.height=128;
   const ctx=sign.getContext('2d');if(!ctx)continue;
   ctx.fillStyle=zone.accent;ctx.fillRect(0,0,512,128);
   ctx.strokeStyle='#ffffe9';ctx.lineWidth=4;ctx.strokeRect(9,9,494,110);
   ctx.fillStyle='#fffdf1';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='bold 48px system-ui, sans-serif';ctx.fillText(zone.label[lang],256,64,470);
   const label=new T.CanvasTexture(sign);label.colorSpace=T.SRGBColorSpace;textures.add(label);
   const geo=new T.PlaneGeometry(Math.min(4.18,zone.width-.26),.78);geos.add(geo);
   const mat=new T.MeshBasicMaterial({map:label});signMaterials.add(mat);
   const plate=new T.Mesh(geo,mat);plate.rotation.x=-Math.PI/2;
   plate.position.set(zone.x+zone.width/2,.040,zone.z+.43);room.add(plate);
  }
  box('#6ba38e',2.02,.033,d-1.2,floor.entry.x,.020,top+d/2,.016);
  if(floor.crossAisle!==undefined)box('#88a78b',w-1.3,.034,.66,cx,.021,floor.crossAisle,.015);
  box('#eef6d7',1.15,.036,.18,floor.entry.x,.024,floor.entry.z+.48,.010);
 }else box('#6ba38e',2.1,.033,4.65,4,.012,4,.016);
 // The aquarium's rear cabinet ledge sits behind the existing walkable area.
 const rearLedge=kind==='fish'&&!expanded?1.03:0;
 if(rearLedge){
  box('#edc89e',8.45,.10,1.051,4,-.047,-.5015,.02);
  box('#edc89e',8.45,.10,.76,4,-.047,7.42,.02);
  for(const x of [-.73,8.73]){
   box('#b88662',1.42,.26,1.80,x,-.173,2.38,.08);
   box('#efd2a6',1.38,.08,1.74,x,-.035,2.38,.04);
  }
 }
 box('#faf1d9',w+.6,1.8,.18,cx,.88,top+.02-rearLedge);
 box('#dfb686',w+.62,.16,.23,cx,.09,top+.13-rearLedge);
 if(rearLedge){
  // Leave a sight line from the west approach to the side display.
  box('#b1d7c9',.18,1.02,2.42,.02,.51,.16);
  box('#b1d7c9',.18,1.02,3.90,.02,.51,5.08);
 }else box('#b1d7c9',.18,1.02,d,left+.02,.51,top+d/2+.02);
 for(const x of [left+1.18,left+2.42,left+w-2.42,left+w-1.18]){
  box('#c59563',.91,.89,.12,x,1.03,.14+top-rearLedge);
  box('#9ed0c5',.77,.74,.06,x,1.04,.225+top-rearLedge);
  box('#d2e8db',.033,.74,.03,x,1.04,.27+top-rearLedge,.01);
 }
 box('#426957',1.74,.38,.14,cx,1.32,.18+top-rearLedge);
 // With the expanded galleries, keep decorative planters clear of glass and cases.
 const planterZ=expanded?top+d-.44:kind==='sea'||kind==='fish'||kind==='insect'?6.64:5.95;
 for(const x of [left+1.05,left+w-1.05]){box('#d39665',.47,.34,.46,x,.165,planterZ);box('#6d9c6c',.56,.55,.52,x,.53,planterZ,.18);}
 for(const s of stations){
  // Entrance-edge aquariums face inward; keep mats and markers on the floor.
  const inward=kind==='fish'&&s.z>6.55,rear=kind==='fish'&&s.z<.7;
  if(kind==='fish'&&isSideFishBasin(s)){
   const guide=museumSideFishGuide(s);
   box(s.x<0?'#78a68e':'#7194a8',.42,.032,.32,guide.x,.022,guide.z,.04);
   box('#f5e0ba',1.38,.035,.86,s.x,.017,s.z,.014);
   box(s.ids.some(id=>donations.has(id))?'#386d59':'#897b6b',.16,.057,.42,s.x+(s.x<0?.80:-.80),.063,s.z);
   continue;
  }
  box('#f5e0ba',s.span*2+.4,.035,(inward||rear)?.76:1.42,s.x,.017,s.z-(inward?.05:rear?-.10:0),.014);
  box(s.ids.some(id=>donations.has(id))?(museumExhibitZone(floor,s.id)?.accent??'#386d59'):'#897b6b',.42,.057,.16,museumObservationPlaqueX(s),.063,s.z+(inward?-.62:.62));
 }
 let ended=false,frame=0,dirty=true;const loaded:T.Object3D[]=[];
 const fallbackPlinths=stations.map(s=>box(kind==='fossil'?'#a77c62':'#649b93',Math.max(.68,s.span*1.7),.30,.68,s.x,.186,s.z,.08));
 const player=new T.Group();room.add(player);
 const bodyGeo=new T.SphereGeometry(.21,14,10);geos.add(bodyGeo);
 const body=new T.Mesh(bodyGeo,materials('#31857b'));body.scale.set(1,1.18,.83);body.position.y=.32;player.add(body);
 const headGeo=new T.SphereGeometry(.18,14,10);geos.add(headGeo);
 const head=new T.Mesh(headGeo,materials('#f1c48f'));head.position.y=.65;player.add(head);
 const cap=new T.Mesh(headGeo,materials('#394b4c'));cap.scale.set(1.14,.55,1.12);cap.position.y=.76;player.add(cap);
 const guide=new T.Group();guide.position.set(MUSEUM_GUIDE_MARKER.x,0,MUSEUM_GUIDE_MARKER.z);room.add(guide);
 const marker=(color:string,shape:T.BufferGeometry,x:number,y:number,z:number)=>{
  const mesh=new T.Mesh(shape,materials(color));mesh.position.set(x,y,z);guide.add(mesh);return mesh;
 };
 marker('#397c83',bodyGeo,0,.30,0).scale.set(.9,1.12,.84);
 marker('#e2ad85',headGeo,0,.59,.02).scale.setScalar(.94);
 marker('#443751',headGeo,0,.68,-.016).scale.set(1.06,.55,1.08);
 guide.visible=showGuide();
 const native=new T.Group();while(player.children.length)native.add(player.children[0]);player.add(native);
 const hero=createIslandIndoorAvatar(()=>{
  native.visible=hero.style!=='model'&&hero.style!=='portrait';
  host.dataset.islandRoomAvatarStyle=hero.style;host.dataset.islandRoomAvatar=String(avatar??'islander');dirty=true;
 },{height:.95});
 player.add(hero.root);hero.setOwner(owner);hero.set(avatar);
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
 const specimens:(ReturnType<typeof buildSmallSpecimen>&{x:number;y:number;z:number;slot:number;move:HabitatMove})[]=[];
 // Cull only live fish and insects. Cases, signs and walking geometry remain
 // rendered. The independent specimen preview isn't part of these groups.
 const cullLive=kind==='fish'||kind==='insect';
 const museumPanel=host.closest<HTMLElement>('[data-museum-mode]');
 const liveCases=new Map<HallStation,T.Group>();
 if(cullLive)for(const station of stations){
  const group=new T.Group();liveCases.set(station,group);room.add(group);
 }
 const nearRadius=3.25,leaveRadius=3.48;
 let walkingCases=false;
 const updateLiveCases=(p:IslandPoint,watch:HallStation|null)=>{
  if(!cullLive)return;
  // Observation and panels are unculled. Hysteresis avoids repeated switches
  // when walking along the normal distance boundary.
  const walking=museumPanel?.dataset.museumMode==='walk'&&!watch;
  const visibleIds:string[]=[];
  for(const [s,g] of liveCases){
   const r=walkingCases&&g.visible?leaveRadius:nearRadius;
   const visible=!walking||(p.x-s.x)**2+(p.z-s.z)**2<=r*r;
   if(visible!==g.visible){g.visible=visible;dirty=true;}
   if(visible)visibleIds.push(s.id);
  }
  const vis=visibleIds.join(',');
  if(host.dataset.museumLiveCases!==vis)host.dataset.museumLiveCases=vis;
  walkingCases=walking;
 };
 const tally={swim:0,bottom:0,hover:0,flutter:0,perch:0,pulse:0,sway:0,still:0};
 const focusTarget=new T.Vector3();let focusAmount=0,focusX=cx,focusZ=cz,seconds=0;
 host.dataset.museumHabitatMotion='{}';
 const writeMotion=()=>{host.dataset.museumHabitatMotion=JSON.stringify(tally);dirty=true;};
 const poseAll=(fixed:boolean)=>{
   for(const a of specimens){
    if(a.root.parent?.visible===false)continue;
    const p=habitatPose(a.move,seconds,a.slot,fixed);
    a.root.position.set(a.x+p.dx,a.y+p.dy,a.z+p.dz);
    if(a.move==='swim'||a.move==='bottom'||a.move==='flutter'||a.move==='pulse')a.root.rotation.y=p.yaw+(a.move==='flutter'?-Math.PI/2:a.move==='pulse'?Math.PI/2:0);
    if(a.tail)a.tail.rotation.y=p.tail;
    if(a.move==='flutter')a.wings.forEach((w,j)=>{w.rotation.z=(j===0?-1:1)*p.wing;});
    if(a.move==='perch')a.wings.forEach((w,j)=>{w.rotation.z=(j===0?-1:1)*.23;w.scale.x=.62;});
    if(a.move==='pulse')a.root.scale.set(1/p.stretch,p.stretch,1/p.stretch);
    a.fronds.forEach((f,i)=>{f.rotation.z=p.sway*(.7+i*.19);});
   }
 };
 void (async()=>{
  const model=kind==='fossil'?'museum-small-plinth':kind==='insect'?'museum-insect-vitrine':'museum-aquarium-module';
  const furniture=await fetchModel(model,kind!=='fossil').catch(()=>null);
  if(ended)return;
  if(furniture&&!low){
   const water=furniture.getObjectByName('layer_aquarium_water');
   water?.traverse(obj=>{
    if(obj instanceof T.Mesh)for(const material of Array.isArray(obj.material)?obj.material:[obj.material]){
     if(material.transparent)material.opacity*=.55;
    }
   });
  }
  if(furniture&&low)for(const layer of ['layer_aquarium_glass','layer_aquarium_water','layer_vitrine_glass']){
   const mesh=furniture.getObjectByName(layer);if(mesh)mesh.visible=false;
  }
  if(furniture){
   for(const [i,s] of stations.entries()){
    const stand=furniture.clone(true);stand.position.set(s.x,.037,s.z);room.add(stand);fallbackPlinths[i].visible=false;
   }
   host.dataset.museumFixtures='glb';dirty=true;
  }
  if(kind==='fish'||kind==='sea'){
   for(const s of stations){
    const shelf=furniture?.isObject3D ? .345 : .337;
    for(const [i,x] of [-.46,.43].entries()){
     const kelp=kind==='sea'?'#7c8d83':'#6caa76';
     box(i?'#b0ac84':'#a0a080',.15,.06,.10,s.x+x,shelf+.02,s.z-.15);
     for(let n=0;n<3;n++){
      const stem=box(i?kelp:'#548a76',.027,.10+n*.045,.026,s.x+x+(n-1)*.033,shelf+.059+n*.021,s.z-.16,.01);
      stem.rotation.z=(n-1)*.24;
     }
    }
   }
  }
  if(kind==='insect'){
   for(const s of stations){
    const plant=s.id.startsWith('flowers');
    for(const dx of [-.215,.215]){
     const y=furniture?.isObject3D ? .427 : .337;
     if(plant){
      box('#5a9168',.025,.12,.027,s.x+dx,y+.05,s.z-.11);
      for(let i=0;i<4;i++)box('#d89094',.051,.024,.046,s.x+dx+Math.cos(i*Math.PI/2)*.025,y+.115,s.z-.11+Math.sin(i*Math.PI/2)*.026);
      box('#f2c87b',.039,.025,.037,s.x+dx,y+.12,s.z-.11);
     }else box(s.id.startsWith('trees')?'#795741':'#a7a295',.12,.067,.105,s.x+dx,y+.028,s.z-.09);
    }
   }
  }
  if(kind==='fossil'){
   const specimenBase=furniture?.isObject3D ? .453 : .42;
   for(const station of stations){
    const tiers=fossilStandTiers(station.ids.length,hasFossilShowcase(station.id));
    let feetY=furniture?.isObject3D ? .433 : .336;
    for(const tier of tiers){
     const deckY=specimenBase+tier.top-tier.thickness*.5;
     const supportHeight=deckY-tier.thickness*.5-feetY;
     box('#a77c62',tier.width,tier.thickness,tier.depth,station.x,deckY,station.z+tier.z,.009);
     for(const dx of [-tier.supportX,tier.supportX]){
      box('#987057',tier.supportWidth,supportHeight,tier.supportDepth,station.x+dx,feetY+supportHeight*.5,station.z+tier.z,.004);
     }
     feetY=specimenBase+tier.top;
    }
   }
   await Promise.all(stations.flatMap(s=>s.ids.map(async (id,index)=>{
    if(!donations.has(id))return;
    const specimen=await fetchModel(id).catch(()=>null);if(!specimen||ended)return;
    const size=new T.Box3().setFromObject(specimen).getSize(new T.Vector3());
    const pose=fossilShelfPose(s.ids.length,index,hasFossilShowcase(s.id));
    const sizeLimit=pose.uniformLimit===null ? .57/Math.max(size.x,size.z,.001)
      :pose.uniformLimit/Math.max(size.x,size.y,size.z,.001);
    specimen.scale.setScalar(Math.min(1,sizeLimit));
    specimen.position.set(s.x+pose.x,specimenBase+pose.y,s.z+pose.z);
    room.add(specimen);dirty=true;host.dataset.islandMuseumModels=String(++count);
   })));
  }else{
   for(const s of stations)s.ids.forEach((id,i)=>{
    if(!donations.has(id))return;
    // Keep the three special GLB replacements and all their fallbacks unchanged.
    const ownedBySpecimen=specimenBatchMaterial&&!(kind==='sea'&&seaModels.has(id))?new Set<T.BufferGeometry>():null;
    const specimen=buildSmallSpecimen(id,kind,EXHIBIT_INFO[id].color,g=>{geos.add(g);ownedBySpecimen?.add(g);return g;},materials);
    if(specimenBatchMaterial&&ownedBySpecimen){
     mergeMuseumInsectParts(specimen.root,new Set(mats.values()),specimenBatchMaterial,g=>{geos.add(g);});
     // The builder creates fresh resources per specimen. Release only its own
     // originals which no surviving (unbatched) part of this specimen uses.
     specimen.root.traverse(o=>{if(o instanceof T.Mesh)ownedBySpecimen.delete(o.geometry);});
     for(const g of ownedBySpecimen){geos.delete(g);g.dispose();}
    }
    const move=habitatMove(kind,id);
    // Real case planes put sand at .345 and the moss shelf at .424.
    const anchor=habitatAnchor(kind,move,s.ids.length,i,id),x=s.x+anchor.x,z=s.z+anchor.z;
    // Different shell/plant meshes have different local origins; rest on the sand without floating.
    const y=kind==='sea'&&move==='still'
     ? AQUARIUM_SAND_Y-new T.Box3().setFromObject(specimen.root,true).min.y : anchor.y;
    specimen.root.position.set(x,y,z);
    if(kind==='fish')specimen.root.scale.setScalar(AQUARIUM_FISH_SCALE);
    if(kind==='insect')specimen.root.scale.setScalar(insectCaseScale(s.ids.length,move==='flutter'));
    (liveCases.get(s)??room).add(specimen.root);
    if(kind==='sea'&&furniture&&!low&&seaModels.has(id)){
     const localX=T.MathUtils.clamp(x-s.x,-AQUARIUM_MAX_CENTER,AQUARIUM_MAX_CENTER);
     const displayX=s.x+localX;
     specimen.root.position.set(displayX,y,z);
     void loadSeaModel(id).then(model=>{
      if(!model)return;
      if(ended){disposeFossilModel(model);return;}
      model.position.set(displayX,AQUARIUM_SAND_Y,z);
      loaded.push(model);
      room.remove(specimen.root);
      room.add(model);
      host.dataset.islandSeaSpecimenModels=String(++replacementCount);
      dirty=true;
     }).catch(()=>{/* Existing handmade specimen stays visible if transport or decode fails. */});
    }
    if(move!=='still'){specimens.push({...specimen,x,y,z,slot:i,move});poseAll(reduced.matches);}
    tally[move]++;writeMotion();
    host.dataset.islandMuseumModels=String(++count);dirty=true;
   });
  }
 })();
 const resize=()=>{
   const viewportWidth=Math.max(1,host.clientWidth),viewportHeight=Math.max(1,host.clientHeight);
   const aspect=viewportWidth/viewportHeight,span=expanded?Math.max(fitHeight+.26,(fitWidth+.28)/aspect):Math.max(5,(kind==='insect'?5.72:5.15)/aspect);
   camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();
   renderer.setSize(viewportWidth,viewportHeight,false);host.dataset.museumCameraSpan=span.toFixed(2);dirty=true;
 };
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;observer?.observe(host);resize();
 const changeMotion=()=>{dirty=true;};reduced.addEventListener('change',changeMotion);
 let prev=0;
 const loop=(now:number)=>{
   if(ended)return;frame=requestAnimationFrame(loop);
   if(document.hidden||now-prev<28)return;const dt=Math.min(.065,(now-prev)/1000);prev=now;
   const p=read(),station=focus(),quiet=reduced.matches;
   updateLiveCases(p,station);
   const animate=!quiet&&specimens.some(s=>s.root.parent?.visible!==false);
   const targetZoom=station?1:0,following=focusAmount!==targetZoom||focusX!==(station?.x??cx)||focusZ!==(station?station.z+.22:cz);
   const lerp=(a:number,b:number)=>quiet||Math.abs(a-b)<.003?b:T.MathUtils.lerp(a,b,Math.min(1,dt*11));
   const shown=showGuide();if(guide.visible!==shown){guide.visible=shown;dirty=true;}
   const moving=p.x!==player.position.x||p.z!==player.position.z;
   if(!dirty&&!animate&&!moving&&!following&&(quiet||hero.style!=='model'))return;
   if(moving)hero.root.rotation.y=Math.atan2(p.x-player.position.x,p.z-player.position.z);
   hero.update(dt,moving,quiet);
   if(animate)seconds+=dt;
   poseAll(quiet);
   if(following){
    focusAmount=lerp(focusAmount,targetZoom);focusX=lerp(focusX,station?.x??cx);focusZ=lerp(focusZ,station?station.z+.22:cz);
    const amount=focusAmount,tx=cx+(focusX-cx)*amount,tz=cz+(focusZ-cz)*amount;
    focusTarget.set(tx,.48*amount,tz);
    camera.position.set(tx+sideEye*(1-.55*amount),heightEye*(1-.52*amount),tz+frontEye*(1-.4*amount));camera.lookAt(focusTarget);
    camera.zoom=1+amount*2;camera.updateProjectionMatrix();
    host.dataset.museumFocus=station?.id??'none';
   }
   dirty=false;player.position.set(p.x,0,p.z);
   renderer.render(room,camera);
   host.dataset.museumMotionState=quiet?'reduced':animate?'active':'still';
 };
 frame=requestAnimationFrame(loop);
 return ()=>{
  ended=true;reduced.removeEventListener('change',changeMotion);hero.dispose();delete host.dataset.islandRoomAvatarStyle;delete host.dataset.islandRoomAvatar;seaRequests.abort();cancelAnimationFrame(frame);observer?.disconnect();
  for(const model of loaded)disposeFossilModel(model);
  for(const t of textures)t.dispose();for(const m of signMaterials)m.dispose();for(const g of geos)g.dispose();for(const m of mats.values())m.dispose();specimenBatchMaterial?.dispose();
  delete host.dataset.museumCameraSpan;delete host.dataset.museumFocus;delete host.dataset.museumLiveCases;delete host.dataset.museumMotionState;delete host.dataset.museumHabitatMotion;delete host.dataset.islandMuseumModels;delete host.dataset.islandSeaSpecimenModels;delete host.dataset.museumFixtures;room.clear();renderer.renderLists.dispose();
 };
}
