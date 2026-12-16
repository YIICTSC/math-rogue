import type {IslandReward} from './islandActionFeedback';
import {IslandRewardBubble,IslandSvgReward} from './IslandRewardBubble';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {createClothesMesh} from './islandClothesMesh';
import {createSalonMesh} from './islandSalonMesh';
import type {Look} from './islandClothesData';
import type {HairLook} from './islandSalonData';
import {SCARVES,type Scarf} from './islandTailorData';
import {islandAppearanceScale,islandScarfHeight} from './islandHeroes';
import {isIslandGarmentLook} from './islandGarmentLook';
import {createIslandIndoorAvatar} from './islandIndoorAvatar';
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {IslandPoint} from './engine';
import type {FarmPlot} from './farm';
import {CROP_CATALOG} from './farmCatalog';
import {createFarmMarkerFactory} from './islandFarmModels3d';
import {GREENHOUSE_ENTRY,GREENHOUSE_SIZE} from './islandGreenhouseData';

type Props={reward?:IslandReward;avatar:unknown;wear?:Scarf;look?:Look;lookPattern?:string;hair?:HairLook;lang:0|1|2;position:IslandPoint;plots:readonly FarmPlot[];guideOpen?:boolean;label:string;lowQuality:boolean};
export function IslandGreenhouseView(props:Props){
 const host=useRef<HTMLDivElement>(null),view=useRef<((p:Props)=>void)|null>(null);
 const rewardPosition=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false),current=useRef(props);current.current=props;
 useEffect(()=>{
  const el=host.current;if(!el||props.lowQuality)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}catch{return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.domElement.setAttribute('aria-hidden','true');
  renderer.setClearColor('#d9eee2');el.appendChild(renderer.domElement);
  const scene=new T.Scene(),room=new T.Group(),beds=new T.Group(),avatar=new T.Group(),keeper=new T.Group();scene.add(room,beds,avatar,keeper);
  const rewardVector=new T.Vector3();
  const camera=new T.OrthographicCamera(-5,5,3,-3,.1,35);
  // Keep both keyboard axes aligned with the overhead floor plan.
  camera.position.set(3,8.9,11.6);camera.lookAt(3,.28,2.6);
  scene.add(new T.HemisphereLight('#fff7e4','#789694',2.25));
  const light=new T.DirectionalLight('#fff6d7',1.8);light.position.set(5,10,7);scene.add(light);
  const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();
  const own=<G extends T.BufferGeometry>(g:G)=>{geos.add(g);return g;};
  const paint=<M extends T.Material>(m:M)=>{mats.add(m);return m;};
  const box=own(new RoundedBoxGeometry(1,1,1,1,.11)),sphere=own(new T.SphereGeometry(.5,12,8)),colors=new Map<string,T.Material>();
  const mount=(parent:T.Object3D,g:T.BufferGeometry,color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
   const material=colors.get(color)??paint(new T.MeshLambertMaterial({color}));colors.set(color,material);
   const mesh=new T.Mesh(g,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);
  };
  const tile=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>mount(room,box,c,x,y,z,w,h,d);
  const {width,height}=GREENHOUSE_SIZE;
  tile('#749d91',3,-.13,2.5,width+.18,.24,height+.20);
  for(let z=0;z<height;z++)for(let x=0;x<width;x++)tile((x+z)%2?'#eee5cc':'#dce6cd',x,-.028,z,.978,.055,.978);
  tile('#4d866b',GREENHOUSE_ENTRY.x,.018,GREENHOUSE_ENTRY.z,.84,.042,.77);
  // Low front edge, taller glazed side/rear walls keep every bed in view.
  for(const x of [-.45,6.45]){
   tile('#6b9a87',x,.16,2.4,.13,.35,5.85);
   for(const z of [-.35,1.1,2.55,4.0,5.42])tile('#6caa93',x,.72,z,.105,1.48,.104);
   tile('#a7d8c5',x,1.36,2.48,.084,.113,5.88);
   tile('#bde0d2',x,.78,2.5,.045,.96,5.57);
  }
  tile('#79a38d',3,.15,-.46,7,.3,.16);
  tile('#b4dacc',3,.85,-.46,6.95,1.14,.05);
  for(const x of [-.46,1.25,3,4.75,6.46])tile('#649d88',x,.78,-.44,.105,1.57,.12);
  tile('#80b7a1',3,1.48,-.41,7.04,.126,.12);
  for(const x of [0,1,2,4,5,6])tile('#b89d74',x,.056,5.45,.97,.13,.13);
  for(const x of [2.55,3.45])tile('#6c9d87',x,.36,5.39,.12,.75,.13);
  mount(avatar,sphere,'#327c6b',0,.22,0,.44,.43,.39);
  mount(avatar,sphere,'#efba98',0,.49,0,.42,.46,.40);
  mount(avatar,sphere,'#4b4144',0,.65,-.04,.46,.17,.42);
  keeper.position.set(2.96,0,-.18);
  mount(keeper,sphere,'#a39b4d',0,.25,0,.41,.47,.36);
  mount(keeper,sphere,'#e4b18e',0,.55,.03,.37,.38,.35);
  mount(keeper,sphere,'#503d34',0,.66,-.02,.45,.24,.38);
  mount(keeper,box,'#bd996d',.24,.52,.12,.15,.21,.055);
  const native=new T.Group();while(avatar.children.length)native.add(avatar.children[0]);avatar.add(native);
  const outfit=createClothesMesh(),salon=createSalonMesh(),extras=new T.Group();
  const scarf=new T.Group(),fabric=paint(new T.MeshLambertMaterial({color:'#aa5367'}));
  const band=new T.Mesh(own(new T.CylinderGeometry(.5,.5,1,12)),fabric),tail=new T.Mesh(own(new T.ConeGeometry(.5,1,8)),fabric);
  band.position.y=.765;band.scale.set(.41,.085,.37);
  tail.position.set(.053,.625,.181);tail.scale.set(.225,.23,.075);tail.rotation.z=Math.PI+.17;
  scarf.add(band,tail);extras.add(outfit.root,salon.root,scarf);extras.scale.setScalar(1.05/1.19);avatar.add(extras);
  const crops=createFarmMarkerFactory(own,paint,false);
  let previous:readonly FarmPlot[]|undefined,loss=false,lastW=0,lastH=0,lastMove=performance.now();
  const draw=()=>{
   if(loss)return;
   const w=el.clientWidth,h=el.clientHeight;if(w<1||h<1)return;
   if(w!==lastW||h!==lastH){
    lastW=w;lastH=h;
    const ratio=w/h,halfH=Math.max(3.60,4.2/ratio);
    camera.top=halfH;camera.bottom=-halfH;camera.left=-halfH*ratio;camera.right=halfH*ratio;camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
   }
   const {look,lookPattern,hair,wear,guideOpen}=current.current,usable=hero.style!=='portrait';
   keeper.visible=guideOpen;
   const height=hero.modelHeight,has=hero.style==='model';
   hero.setPreviewAppearance(look,hair,lookPattern);
   // The regular hero uses the same garment mask and hair replacement as outdoors.
   // Keep the existing accessories only for native / unloaded models or removable looks.
   const shaped=has&&isIslandGarmentLook(look)?hero.root.getObjectByName('IslandOutfit:'+look):undefined;
   outfit.show(usable&&!shaped?look:undefined,usable?lookPattern:undefined);outfit.root.scale.setScalar(has?islandAppearanceScale(height):1.01);
   salon.show(usable&&!hero.salonApplied?hair:undefined);salon.root.scale.setScalar(has?islandAppearanceScale(height):.86);
   scarf.position.y=has?islandScarfHeight(height):.66;
   scarf.visible=usable&&Boolean(wear);if(wear)fabric.color.set(SCARVES[wear].tone);
   el.dataset.roomLook=outfit.root.visible||shaped?(look??'none'):'none';
   el.dataset.roomGarmentRender=shaped?'model':outfit.root.visible?'accessory':'none';
   el.dataset.roomHair=(salon.root.visible||hero.salonApplied)&&hair?hair.shape+'-'+hair.tone:'none';
   el.dataset.roomSalonRender=hero.salonApplied&&hair?'model':salon.root.visible?'accessory':'none';
   el.dataset.roomHairStyle=hair&&(hero.salonApplied||salon.root.visible)?hair.style??'original':'original';
   el.dataset.roomWear=scarf.visible?(wear??'none'):'none';
   renderer.render(scene,camera);
   const bubble=rewardPosition.current;
   if(bubble){
    rewardVector.set(avatar.position.x,1.35,avatar.position.z).project(camera);
    bubble.style.transform=`translate3d(${(rewardVector.x+1)*w/2}px,${(1-rewardVector.y)*h/2}px,0)`;
    bubble.style.visibility='visible';
   }
  };
  const hero=createIslandIndoorAvatar(()=>{
   native.visible=hero.style!=='model'&&hero.style!=='portrait';
   el.dataset.islandRoomAvatarStyle=hero.style;
   draw();
  },{height:1.05});
  avatar.add(hero.root);
  view.current=({position,plots,avatar:chosen})=>{
   hero.set(chosen);
   const dx=position.x-avatar.position.x,dz=position.z-avatar.position.z;
   const now=performance.now(),moving=!!avatar.userData.placed&&dx*dx+dz*dz>.00009;
   if(moving)avatar.rotation.y=Math.atan2(dx,dz);
   hero.update((now-lastMove)/1000,moving,matchMedia('(prefers-reduced-motion: reduce)').matches);lastMove=now;
   avatar.position.set(position.x,0,position.z);avatar.userData.placed=true;
   if(plots!==previous){
    previous=plots;beds.clear();
    for(const plot of plots){
     const {marker}=crops.create(plot);marker.position.set(plot.x,0,plot.z);beds.add(marker);
    }
   }
   draw();
  };
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(draw):null;resize?.observe(el);
  const lost=(event:Event)=>{event.preventDefault();loss=true;setReady(false);};
  renderer.domElement.addEventListener('webglcontextlost',lost);setReady(true);
  return()=>{
   resize?.disconnect();view.current=null;renderer.domElement.removeEventListener('webglcontextlost',lost);
   hero.dispose();outfit.dispose();salon.dispose();delete el.dataset.islandRoomAvatarStyle;delete el.dataset.roomGarmentRender;delete el.dataset.roomSalonRender;delete el.dataset.roomHairStyle;
   crops.dispose();for(const g of geos)g.dispose();for(const m of mats)m.dispose();
   scene.clear();renderer.domElement.remove();renderer.dispose();setReady(false);
  };
 },[props.lowQuality]);
 useEffect(()=>{if(ready)view.current?.(props);},[props,ready]);
 const webgl=ready&&!props.lowQuality;
 return <div className="island-greenhouse-scene" data-greenhouse-renderer={webgl?'webgl':'2d'} data-greenhouse-keeper={props.guideOpen?'present':'away'} role="img" aria-label={props.label} data-island-room-avatar={String(props.avatar??"islander")}>
  <div className="island-greenhouse-webgl" ref={host} aria-hidden="true" hidden={!webgl}/>
  {!webgl&&<svg viewBox="-0.6 -0.6 7.2 6.2" aria-hidden="true">
   <rect width="7.18" height="6.18" x="-.59" y="-.59" rx=".23" fill="#77a895"/>
   {Array.from({length:42},(_,i)=><rect key={i} x={i%7-.48} y={Math.floor(i/7)-.48} width=".96" height=".96" rx=".09" fill={i%2?'#ede5cd':'#dce6cf'}/>)}
   <rect x="2.57" y="4.59" width=".86" height=".76" rx=".14" fill="#63a584"/>
   {props.plots.map(p=><g key={p.id}><rect x={p.x-.4} y={p.z-.39} width=".8" height=".78" rx=".12" fill={p.wet?'#8b6656':'#bd906a'}/>
    {[-.19,0,.19].map(dx=><path key={dx} d={'M'+(p.x+dx)+' '+(p.z-.29)+' v.58'} stroke="#f4c69d" strokeOpacity=".45" strokeWidth=".047"/>)}
    {p.crop&&<circle cx={p.x} cy={p.z} r={p.stage==='ripe'?.26:p.stage==='sprout'?.16:.075}
     fill={p.stage==='ripe'?CROP_CATALOG[p.crop].color:p.stage==='sprout'?'#5a9e69':'#ffe5a5'}/>}
   </g>)}
   {props.guideOpen&&<g transform="translate(2.96,-.10)"><ellipse cx="0" cy=".13" rx=".22" ry=".13" fill="#a39b4d"/><circle r=".12" fill="#e4b18e"/><path d="M-.13 0a.13.13 0 0 1 .26 0" fill="#503d34"/></g>}
   <IslandIndoorMarker avatar={props.avatar} lang={props.lang} x={props.position.x} z={props.position.z} scale={.034}/>
   {props.reward&&<IslandSvgReward reward={props.reward} x={props.position.x} y={Math.max(.12,props.position.z-.48)} scale={.031}/>}
  </svg>}
  {webgl&&props.reward&&<div className="gi-reward-anchor" key={props.reward.id} ref={rewardPosition}><IslandRewardBubble reward={props.reward}/></div>}
 </div>;
}
