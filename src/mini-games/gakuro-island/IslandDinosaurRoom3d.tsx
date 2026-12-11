import {useEffect,useRef,useState,type ReactNode} from 'react';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {IslandPoint,IslandState} from './engine';
import {createIslandIndoorAvatar} from './islandIndoorAvatar';
import {islandAppearanceScale,islandScarfHeight,islandAvatar} from './islandHeroes';
import {createClothesMesh} from './islandClothesMesh';
import {createSalonMesh} from './islandSalonMesh';
import {SCARVES} from './islandTailorData';
import {DINO_DEPTH,DINO_ENTRY,DINO_PODIUMS,DINO_TABLE,DINO_WIDTH} from './museumDinosaurActions';
import {createDinoModel} from './museumDinosaur3d';
import type {DinosaurId} from './museumDinosaurData';

type Props={point:IslandPoint;state:IslandState;active?:DinosaurId;
  restored:readonly DinosaurId[];observed:readonly DinosaurId[];lowQuality?:boolean;label:string;fallback:ReactNode};

/** Pack the existing close-up anatomy by shared material/geometry for a small draw budget.
 * The models are exactly the same original teaching models as the detail viewer. */
function displaySkeleton(id:DinosaurId){
 const model=createDinoModel(id),batches:T.InstancedMesh[]=[];
 const packed=new T.Group(),groups=new Map<string,{mesh:T.Mesh;matrices:T.Matrix4[]}>();
 model.root.updateMatrixWorld(true);
 model.root.traverse(o=>{
  if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;
  const key=o.geometry.uuid+'|'+o.material.uuid;
  const entry=groups.get(key)??{mesh:o,matrices:[]};
  entry.matrices.push(o.matrixWorld.clone());groups.set(key,entry);
 });
 for(const {mesh,matrices} of groups.values()){
  const batch=new T.InstancedMesh(mesh.geometry,mesh.material,matrices.length);
  matrices.forEach((value,i)=>batch.setMatrixAt(i,value));batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();
  packed.add(batch);batches.push(batch);
 }
 const bounds=new T.Box3().setFromObject(model.root),size=bounds.getSize(new T.Vector3());
 packed.scale.setScalar(1.52/Math.max(.01,size.x));
 return {packed,dispose(){for(const b of batches)b.dispose();model.dispose();packed.clear();}};
}

/** Visual-only cutaway. State, floor collisions and museum actions are still owned by the original room. */
export function IslandDinosaurRoom3d(props:Props){
 const samples=useRef(props),host=useRef<HTMLDivElement>(null),wake=useRef<()=>void>(undefined);
 const [shown,setShown]=useState(false);
 samples.current=props;
 const {lowQuality,label,fallback}=props;
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({alpha:false,antialias:!lowQuality,powerPreference:'low-power'});}catch{return;}
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');el.append(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lowQuality?1:1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),room=new T.Group(),player=new T.Group();
  scene.background=new T.Color('#294752');scene.add(room,player,new T.HemisphereLight('#fff0cf','#9e826d',2));
  const light=new T.DirectionalLight('#fff1d2',2.25);light.position.set(-3,10,7);scene.add(light);
  const camera=new T.OrthographicCamera(-5,5,4,-4,.1,70);
  const cube=new RoundedBoxGeometry(1,1,1,1,.10),round=new T.CylinderGeometry(.5,.5,1,lowQuality?10:16);
  const sphere=new T.SphereGeometry(.5,lowQuality?8:12,lowQuality?6:8);
  const materials=new Map<string,T.MeshLambertMaterial>();
  function paint(color:string){
   let mat=materials.get(color);if(!mat){mat=new T.MeshLambertMaterial({color});materials.set(color,mat);}return mat;
  }
  function piece(parent:T.Group,g:T.BufferGeometry,color:string,x:number,y:number,z:number,w:number,h:number,d:number){
   const mesh=new T.Mesh(g,paint(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  const box=(color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>piece(room,cube,color,x,y,z,w,h,d);
  const mid=(DINO_WIDTH-1)/2,depth=(DINO_DEPTH-1)/2;
  box('#123540',mid,-.16,depth,DINO_WIDTH+.15,.28,DINO_DEPTH+.11);
  for(let z=0;z<DINO_DEPTH;z++)for(let x=0;x<DINO_WIDTH;x++){
   const route=z===2||x===DINO_ENTRY.x&&z>=DINO_TABLE.z+1;
   box(route?(x+z)%2?'#527c77':'#5b8a83':(x+z)%2?'#b3a88a':'#c5b99a',x,-.035,z,.978,.082,.978);
  }
  // Muted rear wall and low cutaway skirting keep every walkable tile in view.
  box('#385f64',mid,.75,-.535,DINO_WIDTH+.08,1.52,.14);
  box('#244650',mid,.12,-.445,DINO_WIDTH+.08,.24,.10);
  box('#76978b',mid,1.52,-.52,DINO_WIDTH+.13,.11,.22);
  for(const x of [-.53,DINO_WIDTH-.47])box('#365966',x,.12,depth,.14,.24,DINO_DEPTH);
  for(let x=0;x<DINO_WIDTH;x++)if(x!==DINO_ENTRY.x)box('#244650',x,.105,DINO_DEPTH-.473,.97,.21,.13);
  for(const x of [DINO_ENTRY.x-.43,DINO_ENTRY.x+.43])box('#69918d',x,.41,DINO_DEPTH-.42,.10,.82,.12);
  box('#d5b875',DINO_ENTRY.x,.035,DINO_DEPTH-.52,.71,.045,.13);
  for(const x of [1,3,5,7]){
   box('#263c47',x,1.00,-.431,1.24,.63,.078);
   box('#9bb5a4',x,1.26,-.37,1.07,.05,.075);
   box('#6d9488',x,.88,-.381,.59,.11,.054);
  }
  // A low restoration workbench with a padded specimen tray, book and small lamp.
  const {x:bx,z:bz}=DINO_TABLE;
  box('#6d4937',bx,.31,bz,.89,.60,.81);box('#bb8e5b',bx,.63,bz,.97,.115,.88);
  box('#486064',bx-.18,.71,bz+.04,.38,.04,.37);box('#e4cca1',bx-.22,.749,bz+.04,.16,.035,.22);
  box('#ede4c3',bx+.19,.71,bz+.10,.28,.045,.27);
  box('#555c52',bx+.27,.76,bz-.24,.055,.215,.06);
  piece(room,round,'#bbaf77',bx+.27,.889,bz-.24,.20,.103,.20);
  const displays=DINO_PODIUMS.map(spot=>{
   box('#38525a',spot.x,.22,spot.z,1.58,.46,.91);
   box('#597674',spot.x,.49,spot.z,1.68,.135,.99);
   const labelPlate=box('#b7a683',spot.x,.36,spot.z+.473,.54,.142,.035);
   const crate=box('#8e7b5d',spot.x,.67,spot.z,.63,.25,.46);
   const marker=piece(room,round,'#8ad19a',spot.x+.55,.60,spot.z+.338,.12,.075,.12);
   const dino=displaySkeleton(spot.id);
   dino.packed.position.set(spot.x,.567,spot.z);dino.packed.rotation.y=.07;
   room.add(dino.packed);return {id:spot.id,dino,labelPlate,crate,marker};
  });
  const shadow=piece(room,round,'#7e796b',0,.015,0,.57,.025,.44);
  const defaultHero=new T.Group();player.add(defaultHero);
  piece(defaultHero,sphere,'#3d6868',0,.28,0,.44,.54,.36);
  piece(defaultHero,sphere,'#e9b690',0,.69,0,.48,.52,.44);
  piece(defaultHero,sphere,'#55403d',0,.87,-.03,.49,.24,.45);
  const avatar=createIslandIndoorAvatar(requestFrame,{height:1.12});player.add(avatar.root);
  const clothes=createClothesMesh(),salon=createSalonMesh();player.add(clothes.root,salon.root);
  const scarfMaterial=new T.MeshLambertMaterial({color:'#aa5367'}),scarf=new T.Mesh(round,scarfMaterial);
  scarf.position.set(0,.718,.028);scarf.scale.set(.43,.071,.35);player.add(scarf);
  let frame=0,sizing='',last=0,movingUntil=0,mounted=true,lost=false,previous:IslandPoint|undefined,heading=Math.PI;
  function requestFrame(){if(mounted&&!lost&&!frame)frame=requestAnimationFrame(draw);}
  function draw(now:number){
   frame=0;if(!mounted||lost)return;
   const {point,state,active,restored,observed}=samples.current;
   const w=Math.max(1,el!.clientWidth),h=Math.max(1,el!.clientHeight),aspect=w/h,nextSize=w+'x'+h;
   if(nextSize!==sizing){
    sizing=nextSize;renderer.setSize(w,h,false);
    const halfWidth=Math.max(5.15,aspect*3.42),halfHeight=halfWidth/aspect;
    camera.left=-halfWidth;camera.right=halfWidth;camera.top=halfHeight;camera.bottom=-halfHeight;
    camera.position.set(mid+1.10,9.60,13.75);camera.lookAt(mid,.36,depth);camera.updateProjectionMatrix();
   }
   if(previous){
    const dx=point.x-previous.x,dz=point.z-previous.z;
    if(dx*dx+dz*dz>1e-5){heading=Math.atan2(dx,dz);movingUntil=now+115;}
   }
   previous=point;player.position.set(point.x,0,point.z);player.rotation.y=heading;shadow.position.set(point.x,.014,point.z);
   const id=islandAvatar(state.avatar);
   avatar.set(id);avatar.update(last?Math.min(.04,(now-last)/1000):0,now<movingUntil,Boolean(lowQuality));last=now;
   defaultHero.visible=avatar.style!=='model'&&avatar.style!=='portrait';
   const wear=state.wardrobe?.wear,look=state.clothesWardrobe?.wear,hair=state.salonStyle?.look;
   const heroHeight=avatar.modelHeight,hasModel=avatar.style==='model';
   clothes.root.scale.setScalar(hasModel?islandAppearanceScale(heroHeight):1.01);
   salon.root.scale.setScalar(hasModel?islandAppearanceScale(heroHeight):.86);
   scarf.position.y=hasModel?islandScarfHeight(heroHeight):.66;
   scarf.visible=Boolean(wear)&&avatar.style!=='portrait';
   if(wear)scarfMaterial.color.set(SCARVES[wear].tone);
   clothes.show(avatar.style==='portrait'?undefined:look);
   salon.show(avatar.style==='portrait'?undefined:hair);
   let mask=0,noted=0;
   displays.forEach(({id,dino,crate,marker,labelPlate},i)=>{
    const available=restored.includes(id);dino.packed.visible=available;crate.visible=!available;
    marker.visible=observed.includes(id);labelPlate.material=paint(active===id?'#e3bc67':available?'#a8bd9b':'#b7a683');
    if(available)mask|=1<<i;if(marker.visible)noted|=1<<i;
   });
   renderer.render(scene,camera);el!.dataset.roomHero=id;el!.dataset.roomHeroRender=avatar.style;
   el!.dataset.dinoRoomRestored=String(mask);el!.dataset.dinoRoomObserved=String(noted);
   el!.dataset.dinoRoomTriangles=String(renderer.info.render.triangles);
   el!.dataset.dinoRoomCalls=String(renderer.info.render.calls);
   el!.dataset.dinoRoomPose=point.x.toFixed(3)+','+point.z.toFixed(3);
   if(now<movingUntil)requestFrame();
  }
  wake.current=requestFrame;
  const ro=new ResizeObserver(requestFrame);ro.observe(el);
  const onLost=(event:Event)=>{event.preventDefault();lost=true;setShown(false);};
  const onRestored=()=>{lost=false;sizing='';setShown(true);requestFrame();};
  canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);
  setShown(true);requestFrame();
  return ()=>{
   mounted=false;wake.current=undefined;ro.disconnect();cancelAnimationFrame(frame);
   canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);
   avatar.dispose();clothes.dispose();salon.dispose();scarfMaterial.dispose();
   for(const d of displays)d.dino.dispose();for(const g of [cube,round,sphere])g.dispose();for(const m of materials.values())m.dispose();
   scene.clear();renderer.dispose();renderer.forceContextLoss();canvas.remove();setShown(false);
  };
 },[lowQuality]);
 useEffect(()=>wake.current?.(),[props.point,props.state.avatar,props.state.wardrobe,props.state.clothesWardrobe,props.state.salonStyle,props.active,props.restored,props.observed,shown]);
 return <div className="island-dino-room" data-dino-room-renderer={shown?'webgl':'map'}>
  <div className="island-dino-room-canvas" ref={host} hidden={!shown} role={shown?'img':undefined} aria-label={shown?label:undefined}/>
  {!shown&&fallback}
 </div>;
}
