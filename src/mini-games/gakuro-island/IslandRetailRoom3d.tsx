import type {IslandVisitorVisualPose} from './islandVisitorVisual';
import {civicStaff} from './IslandCivicSeason';
import {SEED_SHOP_KEEPER} from './islandSeedShopData';
import {ORCHARD_KEEPER} from './IslandOrchardGuide';
import {createSalonMesh} from './islandSalonMesh';
import type {HairLook} from './islandSalonData';
import {createClothesMesh} from './islandClothesMesh';
import type {Look} from './islandClothesData';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {IslandPoint,IslandState} from './engine';
import {useWearableDesign} from './useIslandWearableDesign';
import {wearableAppearance} from './islandWearableDesignData';
import {createIslandIndoorAvatar} from './islandIndoorAvatar';
import {isIslandGarmentLook} from './islandGarmentLook';
import {islandAppearanceScale,islandScarfHeight,islandAvatar} from './islandHeroes';
import {RETAIL_STANDS} from './islandRetailActions';
import {SCARVES,type Scarf} from './islandTailorData';
import {RESORT_MOOD_IDS,RESORT_MOODS} from "./islandResortData";
import {buildCivicRoom,type CivicRoom} from './islandCivicRoomMeshes';
import {buildFlowerRoom,type FlowerRoomPot} from './islandFlowerRoomMeshes';
import {buildOrchardRoom,type OrchardPlot} from './islandOrchardRoomMeshes';
import type {IslandReward} from './islandActionFeedback';
import {IslandRewardBubble} from './IslandRewardBubble';
import {PLANT_GALLERY_DESK,PLANT_GALLERY_ENTRY,PLANT_GALLERY_PEDESTALS,PLANT_GALLERY_SIZE} from './museumPlantGalleryLayout';
import {GEOLOGY,GEOLOGY_CASES,GEOLOGY_DESK,GEOLOGY_ENTRY,GEOLOGY_IDS,GEOLOGY_MODEL} from './museumGeologyData';
import {ART_CURATOR,ART_ENTRY,ART_FRAMES} from './museumArtActions';
import {createPlantSpecimen} from './islandPlantSpecimens';
import {buildHistoryRoom} from './islandHistoryRoomMeshes';
import './islandRetailRoom3d.css';

type Kind='tailor'|'furniture'|'market'|'garden'|'orchard'|'plantGallery'|'geology'|'artGallery'|'history'|CivicRoom;
type OutingMarker=Readonly<{point:IslandPoint;color:string;kind:"picnic"|"walk"|"music";step:number}>;
type Props={owner?:Pick<IslandState,'mode'|'seed'|'createdAt'|'clothesWardrobe'|'salonStyle'>;hotelVisitor?:IslandVisitorVisualPose;orchard?:readonly OrchardPlot[];reward?:IslandReward;outing?:OutingMarker;kind:Kind;point:IslandPoint;avatar:unknown;wear?:Scarf;look?:Look;lookPattern?:string;umbrella?:boolean;umbrellaPattern?:string;hair?:HairLook;active:number; staffVisible?:boolean; progress?:number; artwork?:readonly string[]; flowers?:readonly FlowerRoomPot[];label:string;lowQuality?:boolean;fallback:ReactNode};
const paint={
 history:{floor:['#eadbc5','#e4d0b5'],wall:'#e0bea0',base:'#90705a',rug:'#c8b09a',window:'#9bb5a7'},
 artGallery:{floor:['#e9d9b9','#dfcba6'],wall:'#e6dac3',base:'#6e6650',rug:'#b9856c',window:'#e4ece1'},
 geology:{floor:['#e3d9c1','#d8cab0'],wall:'#aab4a6',base:'#677972',rug:'#b6c3a4',window:'#d9e5db'},
 plantGallery:{floor:['#efe5cf','#e5d7ba'],wall:'#a8c7b7',base:'#547769',rug:'#9ebb96',window:'#d5e9e0'},
 guideHall:{floor:['#edcf9e','#dfbb8b'],wall:'#88a996',base:'#537c70',rug:'#a7b98b',window:'#c6e0db'},
 windHall:{floor:['#e5c399','#ddba92'],wall:'#b5869a',base:'#765169',rug:'#ad6176',window:'#ecccbd'},
 park:{floor:['#a9c886','#bbd598'],wall:'#a9c886',base:'#72a185',rug:'#dec58e',window:'#dcebc4'},
 bakery:{floor:['#e0b787','#e8c69c'],wall:'#d3a48a',base:'#965f49',rug:'#c58966',window:'#c6ded0'},
 cafe:{floor:['#dcb889','#efce9c'],wall:'#d3b393',base:'#9d7750',rug:'#89a48a',window:'#c5dfce'},
 lunch:{floor:['#e2d5a8','#e9dfbd'],wall:'#b3c9aa',base:'#658b79',rug:'#8cb39a',window:'#d6e8d2'},
 bank:{floor:['#ecdeb8','#e6d9b8'],wall:'#a2baac',base:'#528273',rug:'#83a991',window:'#cce5d8'},
 post:{floor:['#f0d7b3','#e9cba8'],wall:'#e1b397',base:'#ac6657',rug:'#d9907c',window:'#cae1d6'},
 harbor:{floor:["#ddbd8f","#d1a77b"],wall:"#9dbab7",base:"#4a7a85",rug:"#6b9aa0",window:"#bfddd3"},
 salon:{floor:["#f2dec7","#e6c8bd"],wall:"#caaab9",base:"#896076",rug:"#c98999",window:"#bce1d3"},
 clothes:{floor:["#eacbb0","#d5af98"],wall:"#87a6a1",base:"#5c7f83",rug:"#d38c7c",window:"#c6e2d3"},
 resort:{floor:["#ead3a8","#e0bf90"],wall:"#75a49a",base:"#3c7468",rug:"#79afa0",window:"#a1d5d4"},
 supermarket:{floor:["#f4eddb","#e1e5cb"],wall:"#7ca796",base:"#355e59",rug:"#d8be66",window:"#aed6d4"},
 fair:{floor:["#f3dfb9","#f0ccb3"],wall:"#b55f72",base:"#603955",rug:"#d85064",window:"#cce0dd"},
 airport:{floor:['#e1e6e1','#e9e9df'],wall:'#789aad',base:'#416278',rug:'#a2bfc4',window:'#b0d9e4'},
 townHall:{floor:['#ded0a8','#e4d8b6'],wall:'#759887',base:'#4b6d67',rug:'#d88f6a',window:'#d9ebe9'},
 hotSpring:{floor:['#c3c7b5','#d0cebc'],wall:'#9c7256',base:'#5f5452',rug:'#648b88',window:'#d1e1da'},
 camp:{floor:['#b8c77a','#afbf73'],wall:'#93ab75',base:'#785e3e',rug:'#c1a373',window:'#d2ecd2'},
 seedShop:{floor:['#e7d6a9','#ecdfb7'],wall:'#b2c9a0',base:'#6b8a55',rug:'#97b479',window:'#d9eec9'},
 weatherLab:{floor:['#c1d6ce','#b5cfcf'],wall:'#8fb6be',base:'#476b7f',rug:'#6d9c9d',window:'#bcdae1'},
 cinema:{floor:['#66516a','#6d566c'],wall:'#554360',base:'#503951',rug:'#a8496c',window:'#625771'},
 orchard:{floor:['#a9c984','#bbd699'],wall:'#9ebc99',base:'#7eab8b',rug:'#e0c998',window:'#d6edce'},
 garden:{floor:['#e5d9ad','#e9dfb8'],wall:'#9ebc99',base:'#7eab8b',rug:'#9aad79',window:'#d6edce'},
 tailor:{floor:['#d7ac91','#e8c3a7'],wall:'#bd879a',base:'#8f5773',rug:'#b46383',window:'#bce9e2'},
 furniture:{floor:['#c29266','#dbac7f'],wall:'#c6ad89',base:'#92714e',rug:'#7e9d8c',window:'#c5e4d8'},
 market:{floor:['#d4ae79','#eac892'],wall:'#a9bd7d',base:'#698854',rug:'#819d63',window:'#c2e3d9'},
 school:{floor:['#ddb980','#e6c48f'],wall:'#aac4a5',base:'#648d75',rug:'#7d9b81',window:'#b4e2dd'},
 gym:{floor:['#d9a777','#e4b681'],wall:'#b5c3c7',base:'#587887',rug:'#a3554b',window:'#b5e0e5'},
 library:{floor:['#cfad84','#dcc09b'],wall:'#c6b18a',base:'#91734c',rug:'#678d78',window:'#bae1d4'},
 space:{floor:['#584e72','#5d5980'],wall:'#2c3b65',base:'#514d80',rug:'#597ca1',window:'#233557'},
 sky:{floor:['#536788','#617799'],wall:'#374e74',base:'#344667',rug:'#496b88',window:'#293c69'},
} as const;

const civicKind=(kind:Kind):kind is CivicRoom=>kind==='guideHall'||kind==='windHall'||kind==='park'||kind==='school'||kind==='gym'||kind==='library'||kind==='sky'||kind==='space'||kind==='cinema'||kind==='weatherLab'||kind==='seedShop'||kind==='camp'||kind==='hotSpring'||kind==='townHall'||kind==='airport'||kind==='fair'||kind==='supermarket'||kind==='resort'||kind==='clothes'||kind==='salon'||kind==='harbor'||kind==='bank'||kind==='post'||kind==='cafe'||kind==='lunch'||kind==='bakery';

export function IslandRetailRoom3d(props:Props){
 const {kind,lowQuality,label,fallback}=props;
 const designs=useWearableDesign(props.owner);
 const look=props.kind==='clothes'?props.look:(props.look??props.owner?.clothesWardrobe?.wear);
 const appearance=wearableAppearance(designs,look);
 const wearer={...props,look,lookPattern:props.kind==='clothes'?props.lookPattern:(props.lookPattern??appearance.pattern),
  hair:props.kind==='salon'?props.hair:(props.hair??props.owner?.salonStyle?.look),
  // Do not display an open umbrella indoors; preserve the clothes shop's intentional preview.
  umbrella:props.umbrella,umbrellaPattern:props.umbrellaPattern};
 const host=useRef<HTMLDivElement>(null),rewardAnchor=useRef<HTMLDivElement>(null),live=useRef(wearer),render=useRef<()=>void>(undefined);
 const [shown,setShown]=useState(false);live.current=wearer;
 useEffect(()=>{
  const el=host.current;if(!el)return;let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:!lowQuality,alpha:false,powerPreference:'low-power'});}catch{return;}
  renderer.domElement.setAttribute('aria-hidden','true');el.appendChild(renderer.domElement);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lowQuality?1:1.6));renderer.outputColorSpace=T.SRGBColorSpace;
  const theme=paint[kind], scene=new T.Scene(), room=new T.Group(), player=new T.Group();
  scene.background=new T.Color(kind==='garden'||kind==='orchard'||kind==='camp'||kind==='park'?'#dceacb':kind==='cinema'?'#4e415f':'#e4e9d9');scene.add(room,player,new T.HemisphereLight('#fff3da','#9b8c71',1.64));
  const light=new T.DirectionalLight('#fff0d3',1.85);light.position.set(-3,9,7);scene.add(light);
  const cam=new T.OrthographicCamera(-5,5,4,-4,.1,70);
  const cube=new RoundedBoxGeometry(1,1,1,1,.115),ball=new T.SphereGeometry(.5,lowQuality?8:14,lowQuality?6:10);
  const tube=new T.CylinderGeometry(.5,.5,1,lowQuality?8:14),cone=new T.ConeGeometry(.5,1,10);
  const mats=new Map<string,T.MeshLambertMaterial>();
  const get=(color:string)=>{let m=mats.get(color);if(!m){m=new T.MeshLambertMaterial({color});mats.set(color,m);}return m;};
  const mesh=(parent:T.Object3D,g:T.BufferGeometry,c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
   const o=new T.Mesh(g,get(c));o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
  };
  const box=(c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>mesh(room,cube,c,x,y,z,sx,sy,sz);
  const orb=(c:string,x:number,y:number,z:number,sx:number,sy=sx,sz=sx)=>mesh(room,ball,c,x,y,z,sx,sy,sz);
  const tip=(c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>mesh(room,cone,c,x,y,z,sx,sy,sz);
  const roll=(c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>mesh(room,tube,c,x,y,z,sx,sy,sz);
  const plantGallery=kind==='plantGallery',geology=kind==='geology',artGallery=kind==='artGallery', history=kind==='history';
  const campus=kind==='school'||kind==='gym'||kind==='windHall'||kind==='park'||plantGallery||artGallery, width=plantGallery?PLANT_GALLERY_SIZE.width:campus?9:7, mid=(width-1)/2;
  const garden=kind==='garden', orchard=kind==='orchard', civic=civicKind(kind), cutaway=civic||garden||orchard||plantGallery||geology||artGallery||history, deep=garden||orchard||plantGallery, depth=plantGallery?PLANT_GALLERY_SIZE.height:deep?7:6;
  box(kind==='sky'||kind==='space'||kind==='cinema'?'#53516c':'#dfd0a7',mid,-.15,(depth-1)/2,width+.16,.24,depth+.08);
  for(let z=0;z<depth;z++)for(let x=0;x<width;x++)box((kind==='park'&&(x===4&&z>1||z===3)||orchard&&(x===3||z===2||z===5)||plantGallery&&x===4||(geology||history)&&x===3||artGallery&&x===4)?theme.rug:garden&&x%2===1&&z%2===1?'#9bb780':theme.floor[(x+z)%2],x,-.043,z,.985,.085,.985);
  if(!deep&&!geology&&!artGallery&&!history&&kind!=='park'&&kind!=='camp'&&kind!=='resort'&&kind!=='harbor'){
  box(theme.wall,mid,.82,-.54,width+.12,1.68,.153);box(theme.wall,-.548,.79,2.5,.16,6*.25+.08,6.09);
  box(theme.base,mid,.188,-.449,width+.08,.34,.084);box(theme.base,-.45,.188,2.50,.09,.34,6.04);
  box(theme.base,mid,1.67,-.53,width+.19,.10,.20);
  for(const x of [1.20,width-2.20]){
   box('#f2dfb8',x,1.13,-.445,1.61,.85,.076);box(theme.window,x,1.13,-.399,1.40,.65,.037);
   box('#f7e5be',x,1.13,-.372,.07,.67,.050);box('#f5e4bc',x,.77,-.338,1.52,.07,.14);
  }
  for(let x=0;x<width;x++)if(x!==mid)box(theme.base,x,.066,5.47,.98,.17,.13);
  box(theme.rug,mid,.008,4.75,1.12,.032,1.27);
  box('#f4d995',mid,.026,5.26,.82,.015,.096);}
  const shopkeeper=new T.Group();room.add(shopkeeper);
  const staff=(x:number,z:number,apron:string)=>{
   const body=(g:T.BufferGeometry,c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>mesh(shopkeeper,g,c,x,y,z,sx,sy,sz);
   body(ball,'#654b3f',x,1.20,z,.50,.25,.42);body(ball,'#e9b894',x,1.05,z+.04,.50,.50,.44);
   body(ball,apron,x,.64,z,.49,.54,.42);
   for(const v of [-.096,.096])body(ball,'#67443e',x+v,1.048,z+.24,.041,.049,.021);
   body(cube,'#f4ddb0',x,.64,z+.194,.23,.20,.033);
  };
  const civicStaffSpot=kind==='orchard'?ORCHARD_KEEPER:kind==='seedShop'?SEED_SHOP_KEEPER:Object.hasOwn(civicStaff,kind)?civicStaff[kind as keyof typeof civicStaff]:undefined;
  if(civicStaffSpot)staff(civicStaffSpot.x,civicStaffSpot.z,civicStaffSpot.color);
  const stand=(x:number,z:number)=>{box(theme.base,x,.26,z,.90,.50,.88);box('#f4d4a3',x,.545,z,.99,.13,.96);};
  const mat=(x:number,z:number)=>box('#efcb73',x,.017,z,.92,.026,.92);
  const swatches=Object.values(SCARVES);
  const civicBatches:T.InstancedMesh[]=[];
  let civicUpdate:((active:number,progress:number)=>void)|undefined;
  let flowerUpdate:ReturnType<typeof buildFlowerRoom>|undefined;
  let orchardUpdate:ReturnType<typeof buildOrchardRoom>|undefined;
  const plantTokens:T.Mesh[]=[];
  const plantModels:T.Mesh[]=[];
  const plantMaterial=plantGallery?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):null;
  if(plantGallery){
   box(theme.wall,mid,.76,-.5,width,.15+1.45,.145);
   box(theme.base,-.5,.22,(depth-1)/2,.13,.45,depth);
   box(theme.base,width-.5,.22,(depth-1)/2,.13,.45,depth);
   for(const x of [1.4,4,6.6]){
    box('#f0e6c6',x,.91,-.405,1.65,.94,.085);
    box(theme.window,x,.91,-.35,1.48,.76,.045);
    box('#f0e6c6',x,.91,-.311,.06,.76,.055);
   }
   for(const x of [3.54,4.46])box(theme.base,x,.48,PLANT_GALLERY_ENTRY.z+.35,.12,.94,.13);
   box('#669177',PLANT_GALLERY_ENTRY.x,.013,PLANT_GALLERY_ENTRY.z,.85,.025,.66);
   const d=PLANT_GALLERY_DESK;
   box('#946b50',d.x,.29,d.z,.87,.56,.84);box('#f2d8a5',d.x,.59,d.z,.97,.13,.91);
   box('#fff1d3',d.x,.69,d.z,.50,.06,.42);
   for(const spot of PLANT_GALLERY_PEDESTALS){
    box(theme.base,spot.x,.25,spot.z,.83,.49,.83);
    box('#f3ddab',spot.x,.54,spot.z,.93,.12,.89);
    const model=new T.Mesh(createPlantSpecimen(spot.id,Boolean(lowQuality)),plantMaterial!);
    model.name='plant-specimen-'+spot.id;model.position.set(spot.x,.60,spot.z);model.visible=false;
    room.add(model);plantModels.push(model);
    plantTokens.push(box('#a59177',spot.x,.57,spot.z+.41,.39,.11,.08));
   }
  }
  const artPlane=artGallery?new T.PlaneGeometry(.84,.525):null;
  const artMaterials:T.MeshBasicMaterial[]=[],artTextures=new Map<number,T.Texture>(),artReady=new Set<number>(),artMarkers:T.Mesh[]=[];
  if(artGallery&&artPlane){
   box(theme.wall,mid,.82,-.52,width+.08,1.67,.15);
   box(theme.base,mid,.16,-.419,width+.03,.30,.06);
   box('#8c785f',mid,.019,ART_ENTRY.z,.99,.034,.55);
   staff(ART_CURATOR.x,ART_CURATOR.z-.25,'#657d76');
   box('#728577',ART_CURATOR.x,.31,ART_CURATOR.z,.90,.61,.88);
   box('#cfb699',ART_CURATOR.x,.64,ART_CURATOR.z,.98,.10,.97);
   for(const f of ART_FRAMES){
    box('#8e6a57',f.x,.25,f.z,.94,.49,.82);
    box('#d4b793',f.x,.54,f.z,.99,.11,.89);
    box('#665346',f.x,1.02,f.z-.22,1.09,.77,.10);
    box('#e7d3ac',f.x,1.02,f.z-.151,.96,.65,.06);
    const material=new T.MeshBasicMaterial({color:'#bbaa8e',toneMapped:false});
    const panel=new T.Mesh(artPlane,material);panel.position.set(f.x,1.02,f.z-.107);
    room.add(panel);artMaterials.push(material);
    const token=box('#b49f7e',f.x,.601,f.z+.26,.47,.032,.22);artMarkers.push(token);
   }
  }
  const rock=geology?new T.IcosahedronGeometry(.5,0):null;
  let paintGeology:((active:number,progress:number)=>void)|undefined;
  if(geology&&rock){
   const door=GEOLOGY_ENTRY;
   box(theme.wall,mid,.79,-.51,width+.08,1.61,.14);
   box(theme.base,-.51,.23,2.5,.13,.46,6);box(theme.base,width-.49,.23,2.5,.13,.46,6);
   for(const x of [1.3,5.1]){
    box('#fbebcb',x,1.11,-.418,1.25,.72,.08);box(theme.window,x,1.11,-.365,1.10,.57,.048);
    box('#fbebcb',x,1.11,-.328,.05,.57,.05);
   }
   box('#6b8e74',door.x,.014,door.z,.9,.026,.64);
   const {x:dx,z:dz}=GEOLOGY_DESK;
   box('#6c7e70',dx,.30,dz,.86,.59,.82);box('#e5c69d',dx,.62,dz,.96,.13,.91);
   box('#f1e4c8',dx,.70,dz+.03,.46,.06,.39);box('#a2b697',dx,.735,dz-.03,.39,.018,.06);
   const tokens:T.Mesh[]=[], exhibits:T.Group[]=[];
   for(const id of GEOLOGY_IDS){
    const {x,z}=GEOLOGY_CASES[id];
    box('#677b73',x,.29,z,.83,.57,.81);box('#e4d5b9',x,.61,z,.89,.12,.85);
    tokens.push(box('#998f77',x,.58,z+.434,.34,.106,.047));
    const collection=new T.Group();collection.name='geology-specimen-'+id;
    collection.position.set(x,.68,z);collection.visible=false;room.add(collection);exhibits.push(collection);
    if(id==='angular'){
     const specimen=mesh(collection,rock,GEOLOGY[id].color,0,.229,-.03,.64,.56,.49);specimen.rotation.set(.11,.23,.22);
     mesh(collection,rock,'#c3aa85',.245,.102,.13,.20,.22,.17).rotation.z=-.28;
    }else if(id==='pebble'){
     mesh(collection,ball,GEOLOGY[id].color,-.04,.15,0,.59,.38,.47).rotation.z=.16;
     mesh(collection,ball,'#b0bcb7',.23,.079,.15,.19,.16,.16);
    }else{
     mesh(collection,ball,'#ca9f63',0,.062,0,.68,.16,.54);
     for(let j=0;j<15;j++){
      const a=j*2.39996,r=.26*Math.sqrt((j+1)/15);
      const size=.033+j%3*.016;
      mesh(collection,ball,['#ead5a0','#aa7b48','#eedcae'][j%3],Math.cos(a)*r,.127-r*r*.25,Math.sin(a)*r*.8,size,size*.7,size);
     }
    }
   }
   const {x:lx,z:lz}=GEOLOGY_MODEL;
   const layerDisplay=new T.Group();layerDisplay.position.set(lx,.65,lz);room.add(layerDisplay);
   box('#9a7655',lx,.30,lz,.83,.58,.80);box('#e4bd86',lx,.61,lz,.9,.12,.86);
   mesh(layerDisplay,cube,'#97b7ad',0,.185,-.17,.65,.36,.055);
   for(const x of [-.32,.32])mesh(layerDisplay,cube,'#7b9c92',x,.179,0,.049,.355,.37);
   const coarse=mesh(layerDisplay,cube,'#9c9382',0,.05,.025,.60,.095,.31);
   const fine=mesh(layerDisplay,cube,'#d9b879',0,.133,.025,.60,.075,.31);
   const grains=Array.from({length:13},(_,i)=>{
    const x=(i%7-3)*.073,z=.085+(i%2)*.077, size=i%4===0?.075:.043;
    return mesh(layerDisplay,ball,i%4===0?'#7e8b83':'#e9d1a1',x,.094+(i*13%19)*.012,z,size,size,size);
   });
   paintGeology=(active,progress)=>{
    for(let i=0;i<exhibits.length;i++){
     exhibits[i].visible=Boolean(progress&(1<<i));
     tokens[i].material=get(i===active?'#f1cc7d':exhibits[i].visible?'#85a88b':'#998f77');
    }
    const settled=Boolean(progress&8);coarse.visible=fine.visible=settled;
    grains.forEach((grain,i)=>grain.position.y=settled?(i%4===0?.077:.174):.094+(i*13%19)*.012);
    el.dataset.geologySpecimens=String(progress&7);el.dataset.geologyDisplay=settled?'settled':'mixed';
   };
   // These token materials are updated individually; do not batch them.
   tokens.forEach(token=>{token.name='geology-live-marker';});
  }
  if(cutaway){
   const animated=new Set<T.Object3D>([...plantTokens,...plantModels,...artMarkers]);
   const shapes={box,orb,roll,tip,retain:(o:T.Object3D)=>{animated.add(o);},paint:(o:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>,color:string)=>{o.material=get(color);}};
   if(history)civicUpdate=buildHistoryRoom(shapes);else if(garden)flowerUpdate=buildFlowerRoom(shapes);else if(orchard)orchardUpdate=buildOrchardRoom(shapes);else if(civic)civicUpdate=buildCivicRoom(kind,shapes);
   const tiles=new Map<T.BufferGeometry,Map<T.Material,T.Mesh[]>>();
   for(const o of room.children){
    if(!(o instanceof T.Mesh)||animated.has(o)||o.name==='geology-live-marker'||Array.isArray(o.material))continue;
    const materials=tiles.get(o.geometry)??new Map<T.Material,T.Mesh[]>();tiles.set(o.geometry,materials);
    const group=materials.get(o.material)??[];materials.set(o.material,group);group.push(o);
   }
   for(const [geometry,materials] of tiles)for(const [material,objects] of materials){
    if(objects.length<2)continue;
    const batch=new T.InstancedMesh(geometry,material,objects.length);
    objects.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);room.remove(o);});
    civicBatches.push(batch);room.add(batch);
   }
  }
  else if(kind==='tailor'){
   staff(3,.82,'#a95276');
   box('#a46b7a',3,.37,2,2.20,.72,.90);box('#f2c299',3,.76,2,2.26,.14,.95);
   box('#744159',2.65,.88,1.95,.52,.17,.33);box('#b97385',2.54,1.02,1.92,.26,.18,.28);
   roll('#f4d580',2.54,1.16,1.92,.12,.14,.12);
   for(let i=0;i<3;i++){
    const x=1+2*i,c=swatches[i];
    stand(x,.44);box('#bd8068',x,.83,.45,.08,.52,.064);orb('#f8c197',x,1.13,.45,.20,.25,.19);
    mesh(room,cone,c.tone,x,.86,.47,.56,.46,.38).rotation.z=Math.PI;
    roll(c.trim,x,1.03,.48,.31,.065,.23);
    for(const [j,y] of [1.08,1.25,1.42].entries()){
     box(c.tone,x+(j-1)*.095,y,-.15,.65,.12,.26);box(c.trim,x+(j-1)*.095,y,-.017,.35,.043,.02);
    }
   }
   box('#dabb91',5.92,.78,.82,.06,1.39,.73);box('#bee6e1',5.88,.78,.82,.04,1.15,.55);
  }else{
   staff(3,.05,kind==='market'?'#6d9a62':'#8a684e');
   for(const [i,p] of RETAIL_STANDS.entries()){
    const {x,z}=p;stand(x,z);
    if(kind==='market'){
     box('#b07a55',x,.694,z,.76,.19,.63);
     for(const dx of [-.28,0,.28])box('#dca36d',x+dx,.75,z+.303,.23,.11,.042);
     const shades=[['#e6a744','#e67f4b','#efc657'],['#7ea956','#d7794d','#e48b53'],['#5d9860','#91b958','#55a276']][i];
     for(let j=0;j<8;j++){const dx=(j%4-.5*3)*.144,dz=j<4?-.16:.079;
      orb(shades[j%3],x+dx,.837+(j%3)*.04,z+dz,.185,.205,.185);orb('#73a657',x+dx,.938+(j%3)*.04,z+dz,.093,.038,.077);}
     for(const y of [.53,.83,1.08])box(theme.base,x,y,-.20,.94,.061,.45);
     for(let j=0;j<3;j++){roll(shades[j],x-.25+j*.25,.96,-.11,.18,.23,.18);}
    }else{
     const wood='#a16b49', top='#e9ba89';
     if(i===0){
      box(top,x,.69,z,.80,.14,.59);box('#7d9f85',x,.907,z-.20,.78,.35,.121);
      for(const dx of [-.30,.30])box(wood,x+dx,.613,z,.103,.16,.48);
     }else if(i===1){
      box(wood,x,.66,z,.80,.13,.76);box('#e7bd94',x,.76,z,.76,.12,.71);
      box('#8faca7',x,.865,z+.078,.71,.119,.46);box('#f9e0ba',x,.90,z-.24,.58,.08,.15);
     }else{
      for(const dx of [-.24,.24])for(const dz of [-.169,.169])box(wood,x+dx,.751,z+dz,.075,.33,.075);
      orb(top,x,.935,z,.73,.12,.60);orb('#fff1c7',x,.998,z,.28,.030,.27);
     }
    }
   }
  }
  const alert=cutaway?[]:kind==='tailor'?[mat(3,3)]:RETAIL_STANDS.map(({x,z})=>mat(x,z+1));for(const a of alert)a.visible=false;
  const shadow=orb('#b2916c',0,.022,0,.51,.036,.39);
  const local=new T.Group();player.add(local);
  mesh(local,ball,'#416a64',0,.25,0,.38,.50,.36);mesh(local,ball,'#dfac86',0,.67,0,.50,.53,.46);mesh(local,ball,'#53443d',0,.88,-.025,.48,.22,.47);
  const scarf=new T.Group(),cloth=new T.MeshLambertMaterial({color:'#aa5367'}),trim=new T.MeshLambertMaterial({color:'#e1ba95'});
  const band=new T.Mesh(tube,cloth);band.position.y=.765;band.scale.set(.41,.085,.37);scarf.add(band);
  const loose=new T.Mesh(cone,cloth);loose.scale.set(.225,.23,.075);loose.position.set(.053,.625,.181);loose.rotation.z=Math.PI+.17;scarf.add(loose);
  const fleck=new T.Mesh(ball,trim);fleck.scale.set(.041,.042,.020);fleck.position.set(.058,.657,.229);scarf.add(fleck);player.add(scarf);
  const legacyShop=kind==='tailor'||kind==='furniture'||kind==='market';
  const outfit=createClothesMesh(),salon=createSalonMesh();player.add(outfit.root,salon.root);
  // Keep the next stop independent of the room's usual props and interactions.
  const marker=new T.Group();
  const pad=mesh(marker,tube,'#fff0cf',0,.035,0,.82,.07,.82);
  const post=mesh(marker,cube,'#855f4f',0,.33,0,.09,.59,.09);
  const flag=mesh(marker,cube,'#fff0cf',.16,.60,0,.39,.27,.074);
  const chime=mesh(marker,tube,'#fff0cf',0,.39,0,.24,.30,.24);
  const basket=mesh(marker,cube,'#bd8355',0,.145,0,.43,.22,.34);
  marker.visible=false;if(kind==='windHall'||kind==='park')room.add(marker);
  const avatar=createIslandIndoorAvatar(()=>requestDraw(),{height:1.19});player.add(avatar.root);
  const anchorPoint=new T.Vector3();
  let frame=0,last=0,idleAt=0,movementTimer=0,rafMove=false,contextLost=false,mounted=true,previous:IslandPoint|undefined,heading=.42,lastSize='';
  let hotelVisitorLayer:ReturnType<typeof import('./islandVisitorVisual3d')['createIslandVisitorView']>|undefined;
  let hotelVisitorLoading=false;
  function requestDraw(){if(mounted&&!contextLost&&!frame)frame=requestAnimationFrame(draw);}
  function draw(now:number){
    frame=0;if(!mounted||contextLost)return;
    const {point,avatar:wanted,wear,look,lookPattern,umbrella,umbrellaPattern,hair,active,staffVisible=true,progress=0,artwork,flowers,outing,orchard:plots,reward}=live.current;
    const visitor=kind==='park'||kind==='cafe'?live.current.hotelVisitor:undefined;
    if(visitor&&!hotelVisitorLayer&&!hotelVisitorLoading){
     hotelVisitorLoading=true;void import('./islandVisitorVisual3d').then(m=>{
      if(mounted){hotelVisitorLayer=m.createIslandVisitorView(room,{lowQuality,groundY:()=>0});requestDraw();}
     }).catch(()=>{hotelVisitorLoading=false;});
    }
    if(hotelVisitorLayer){
     const shown=hotelVisitorLayer.update(visitor?[visitor]:[]);
     if(shown)el!.dataset.roomHotelGuest=shown.id;else delete el!.dataset.roomHotelGuest;
    }
    const width=Math.max(1,el!.clientWidth),height=Math.max(1,el!.clientHeight),ratio=width/height,tall=ratio<.9;
    const hw=tall?(campus?5.2:4.7):Math.max(campus?5.9:5.15,ratio*(deep?3.84:civic?3.13:3.25)),hh=hw/ratio;
    cam.left=-hw;cam.right=hw;cam.top=hh;cam.bottom=-hh;cam.position.set(mid+(cutaway?2.6:6.25),cutaway?8.7:9.2,plantGallery?14.65:deep?12.8:12);cam.lookAt(mid,cutaway?.43:.28,plantGallery?4.00:deep?3.00:2.29);cam.updateProjectionMatrix();
    const size=width+'x'+height;if(lastSize!==size){renderer.setSize(width,height,false);lastSize=size;}
    if(previous){const dx=point.x-previous.x,dz=point.z-previous.z;if(dx*dx+dz*dz>1e-5){heading=Math.atan2(dx,dz);idleAt=now+150;}}
    previous=point;rafMove=now<idleAt;player.position.set(point.x,0,point.z);player.rotation.y=(kind==='clothes'||kind==='salon')&&active===1?.44:heading;shadow.position.set(point.x,.018,point.z);
    const desired=islandAvatar(wanted);avatar.set(desired);avatar.update(last?Math.min(.033,(now-last)/1000):0,rafMove,lowQuality);last=now;
    local.visible=avatar.style!=='model'&&avatar.style!=='portrait';el!.dataset.roomHero=desired;el!.dataset.roomHeroRender=avatar.style;
    const modelHeight=avatar.modelHeight;
    const hasModel=avatar.style==='model',appearanceScale=hasModel?islandAppearanceScale(modelHeight):1;
    el!.dataset.roomHeroHeight=hasModel?modelHeight.toFixed(3):'';
    scarf.visible=!!wear&&avatar.style!=='portrait';
    scarf.position.y=hasModel?islandScarfHeight(modelHeight)-.765:-.105;
    if(wear){const c=SCARVES[wear];cloth.color.set(c.tone);trim.color.set(c.trim);}
    if(legacyShop||civicStaffSpot){shopkeeper.visible=staffVisible;el!.dataset.roomKeeper=staffVisible?'present':'away';}
    el!.dataset.roomWear=scarf.visible?(wear??'none'):'none';
    const body=avatar.style!=='portrait';
    avatar.setPreviewAppearance(look,hair,lookPattern);
    outfit.show(body&&!isIslandGarmentLook(look)?look:undefined,body?lookPattern:undefined,Boolean(umbrella),umbrellaPattern);
    outfit.root.scale.setScalar(hasModel?appearanceScale:1.01);
    el!.dataset.roomLook=body?(look??'none'):'none';el!.dataset.roomUmbrella=umbrella?'open':'closed';
    el!.dataset.roomLookPattern=body&&look&&lookPattern?'custom':'plain';
    salon.show(avatar.style==='portrait'||avatar.salonApplied?undefined:hair);
    salon.root.scale.setScalar(hasModel?appearanceScale:.86);
    el!.dataset.roomHair=(salon.root.visible||avatar.salonApplied)&&hair?hair.shape+'-'+hair.tone:'none';
    if(kind==='resort'&&scene.background instanceof T.Color)scene.background.set(RESORT_MOODS[RESORT_MOOD_IDS[progress]??'day'].sky);
    if(kind==='guideHall'||kind==='cafe'||kind==='lunch'||kind==='bakery'||kind==='windHall'||kind==='park')el!.dataset.roomDisplay=String(progress);
    if(plantGallery){
      const mask=progress&((1<<plantModels.length)-1);
      el!.dataset.plantSpecimens=String(mask);
      plantTokens.forEach((m,i)=>{
       const donated=Boolean(mask&(1<<i));plantModels[i].visible=donated;
       m.material=get(i===active?'#efcc6c':donated?'#6fa68a':'#a59177');
      });
     }
    if(artGallery){
     let visible=0,painted=0;
     artMaterials.forEach((material,i)=>{
      const hung=Boolean(progress&(1<<i));
      artMarkers[i].material=get(i===active?'#f2cd7d':hung?'#a0b496':'#b49f7e');
      if(hung)visible|=1<<i;
      const image=artwork?.[i];
      if(hung&&image&&!artTextures.has(i)){
       // Local SVG data only; no package, server, or external artwork lookup.
       const texture=new T.TextureLoader().load(image,t=>{
        if(!mounted){t.dispose();return;}
        artReady.add(i);requestDraw();
       },undefined,()=>{});
       texture.colorSpace=T.SRGBColorSpace;artTextures.set(i,texture);
      }
      const display=hung&&artReady.has(i)?artTextures.get(i)??null:null;
      if(display!==material.map){material.map=display;material.needsUpdate=true;}
      if(display)painted|=1<<i;
      material.color.set(hung?(display?'#ffffff':'#d1b38d'):'#bbaa8e');
     });
     el!.dataset.artHung=String(visible);el!.dataset.artPainted=String(painted);
    }
    paintGeology?.(active,progress);
    alert.forEach((m,i)=>m.visible=active===i);civicUpdate?.(active,progress);flowerUpdate?.(flowers,active);orchardUpdate?.(plots,active);
    if(orchard)el!.dataset.roomOrchard=(plots??[]).map(p=>p.stage).join(',');
    if(reward&&rewardAnchor.current){
     cam.updateMatrixWorld();anchorPoint.set(point.x,1.42,point.z).project(cam);
     rewardAnchor.current.style.left=(anchorPoint.x*.5+.5)*100+'%';
     rewardAnchor.current.style.top=(.5-anchorPoint.y*.5)*100+'%';
     rewardAnchor.current.style.visibility=Math.abs(anchorPoint.x)<=1&&Math.abs(anchorPoint.y)<=1?'visible':'hidden';
    }
    marker.visible=!!outing;
    if(outing){
     marker.position.set(outing.point.x,0,outing.point.z);pad.material=get(outing.color);flag.material=get(outing.color);
     flag.visible=post.visible=outing.kind!=='picnic'||outing.step===2;
     chime.visible=outing.kind==='music';chime.material=get(outing.color);
     basket.visible=outing.kind==='picnic'&&outing.step===1;
    }
    el!.dataset.roomOuting=outing?String(outing.step):'none';
    renderer.render(scene,cam);
    if(rafMove&&!lowQuality&&!movementTimer)movementTimer=window.setTimeout(()=>{movementTimer=0;requestDraw();},32);
  }
  render.current=requestDraw;const resize=new ResizeObserver(requestDraw);resize.observe(el);
  const lost=(e:Event)=>{e.preventDefault();contextLost=true;setShown(false);};
  const restore=()=>{contextLost=false;lastSize='';requestDraw();setShown(true);};
  renderer.domElement.addEventListener('webglcontextlost',lost);renderer.domElement.addEventListener('webglcontextrestored',restore);
  requestDraw();setShown(true);
  return()=>{mounted=false;render.current=undefined;resize.disconnect();cancelAnimationFrame(frame);clearTimeout(movementTimer);
   renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('webglcontextrestored',restore);
   hotelVisitorLayer?.dispose();salon?.dispose();outfit?.dispose();avatar.dispose();for(const batch of civicBatches)batch.dispose();for(const m of plantModels)m.geometry.dispose();plantMaterial?.dispose();rock?.dispose();artPlane?.dispose();for(const t of artTextures.values())t.dispose();for(const m of artMaterials)m.dispose();for(const g of [cube,ball,tube,cone])g.dispose();for(const m of mats.values())m.dispose();cloth.dispose();trim.dispose();
   // The canvas is leaving the page for good. dispose() frees Three.js objects
   // but does not release the canvas's WebGL context. Retire every room, not
   // only some venues, so repeated shop/guide visits don't wait on browser GC.
   scene.clear();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();setShown(false);};
 },[kind,lowQuality]);
 useEffect(()=>render.current?.(),[props.point,props.avatar,props.wear,wearer.look,wearer.lookPattern,props.umbrella,props.umbrellaPattern,wearer.hair,props.active,props.staffVisible,props.progress,props.artwork,props.flowers,props.outing,props.hotelVisitor,props.orchard,props.reward,shown]);
 return <div className="island-store-view" data-store-room={civicKind(kind)||kind==='garden'||kind==='orchard'?undefined:kind} data-civic-room={civicKind(kind)||kind==='garden'||kind==='orchard'?kind:undefined} data-store-renderer={shown?'webgl':'map'}>
  <div className="island-store-webgl" ref={host} aria-label={shown?label:undefined} role={shown?'img':undefined} hidden={!shown}/>
  {shown&&props.reward&&<div className="gi-reward-anchor" ref={rewardAnchor}><IslandRewardBubble key={props.reward.id} reward={props.reward}/></div>}
  {!shown&&fallback}
 </div>;
}
