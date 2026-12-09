import {islandHeroBodyBounds} from './islandHeroBounds';
import {useState} from 'react';
import * as T from 'three';
import {ProtagonistModel} from '../../three/protagonistModel';
import {assetUrl} from '../../utils/assetPaths';
import type {IslandState} from './engine';
import {createClothesMesh} from './islandClothesMesh';
import {createSalonMesh} from './islandSalonMesh';
import {createIslandHeroStyling} from './islandHeroStyling';
import {isIslandGarmentLook} from './islandGarmentLook';
import type {HairLook} from './islandSalonData';
import {SCARVES} from './islandTailorData';
import {loadWearableDesigns} from './islandWearableDesignData';
import {islandAppearanceScale,islandScarfHeight,ISLAND_PROTAGONIST_SCALE,islandAvatar,islandHeroName,type IslandAvatar} from './islandHeroes';

export type IndoorAppearanceOwner=Pick<IslandState,'mode'|'seed'|'createdAt'|'wardrobe'|'clothesWardrobe'|'salonStyle'>;

function createAttachments(root:T.Group,units:number){
 const outfit=createClothesMesh(),salon=createSalonMesh(),scarf=new T.Group();
 const collar=new T.TorusGeometry(.205,.048,6,14).rotateX(Math.PI/2);
 const hem=new T.TorusGeometry(.203,.018,5,14).rotateX(Math.PI/2);
 const knot=new T.ConeGeometry(.123,.23,3);
 const cloth=new T.MeshStandardMaterial({roughness:.94}),trim=new T.MeshStandardMaterial({roughness:.93});
 const band=new T.Mesh(collar,cloth),edge=new T.Mesh(hem,trim),tail=new T.Mesh(knot,cloth);
 band.scale.z=edge.scale.z=.86;edge.position.y=.043;tail.position.set(.062,-.094,.199);tail.rotation.z=Math.PI+.2;
 scarf.add(band,edge,tail);root.add(outfit.root,salon.root,scarf);
 let identity:IndoorAppearanceOwner|undefined,pattern:string|undefined;
 return {
  show(owner:IndoorAppearanceOwner|undefined,style:IndoorAvatarStyle,modelHeight:number,hairStyled:boolean){
   const hair=owner?.salonStyle?.look,look=owner?.clothesWardrobe?.wear,wear=owner?.wardrobe?.wear;
   if(identity!==owner){
    identity=owner;
    try{pattern=owner&&look?loadWearableDesigns(window.localStorage,owner).designs.patterns[look]:undefined;}catch{pattern=undefined;}
   }
   const body=style!=='portrait',hasModel=style==='model';
   const scale=hasModel?islandAppearanceScale(modelHeight/units):1;
   outfit.show(body&&!isIslandGarmentLook(look)?look:undefined,body?pattern:undefined);outfit.root.scale.setScalar(units*(hasModel?scale:1.01));
   salon.show(body&&!hairStyled?hair:undefined);salon.root.scale.setScalar(units*(hasModel?scale:.86));
   scarf.visible=body&&!!wear;scarf.scale.setScalar(units);scarf.position.y=units*(hasModel?islandScarfHeight(modelHeight/units):.66);
   if(wear){cloth.color.set(SCARVES[wear].tone);trim.color.set(SCARVES[wear].trim);}
  },
  dispose(){outfit.dispose();salon.dispose();collar.dispose();hem.dispose();knot.dispose();cloth.dispose();trim.dispose();},
 };
}

export type IndoorAvatarStyle='native'|'loading'|'model'|'portrait'|'unavailable';

export function islandIndoorPortraitUrl(id:unknown){
 const avatar=islandAvatar(id);
 return avatar==='islander'?undefined:assetUrl('models/protagonists/'+avatar+'.png');
}

/** Same RPG/sports asset as the outdoor player. Portrait fallback is local to this scene. */
export function createIslandIndoorAvatar(onChange:()=>void,{height=.94,fitModel=false,units=1}:{height?:number;fitModel?:boolean;units?:number}={}){
 const root=new T.Group(),hero=new ProtagonistModel(),styling=createIslandHeroStyling(hero);
 const material=new T.SpriteMaterial({transparent:true,depthWrite:false,alphaTest:.02});
 const portrait=new T.Sprite(material);
 root.add(hero.root,portrait);hero.root.visible=false;portrait.visible=false;
 let avatar:IslandAvatar='islander',style:IndoorAvatarStyle='native',request=0,disposed=false;
 let modelPending=false,portraitPending=false,texture:T.Texture|undefined,modelHeight=0;
 const box=new T.Box3();
 let owner:IndoorAppearanceOwner|undefined,accessories:ReturnType<typeof createAttachments>|undefined;
 const clearPicture=()=>{texture?.dispose();texture=undefined;material.map=null;material.needsUpdate=true;};
 const refresh=()=>{
  hero.root.visible=avatar!=='islander'&&hero.ready;
  portrait.visible=avatar!=='islander'&&!hero.root.visible&&Boolean(texture);
  style=avatar==='islander'?'native':hero.root.visible?'model':portrait.visible?'portrait':modelPending||portraitPending?'loading':'unavailable';
  accessories?.show(owner,style,modelHeight,styling.salonApplied);
  onChange();
 };
 return {
  root,
  get style(){return style;},
  get modelHeight(){return modelHeight;},
  setOwner(next:IndoorAppearanceOwner|undefined){
   if(disposed||next===owner)return;
   owner=next;
   const look=next?.clothesWardrobe?.wear;
   let pattern:string|undefined;
   try{pattern=next&&look?loadWearableDesigns(window.localStorage,next).designs.patterns[look]:undefined;}catch{}
   styling.show(look,next?.salonStyle?.look,pattern);
   if(next)accessories??=createAttachments(root,units);
   accessories?.show(owner,style,modelHeight,styling.salonApplied);
  },
  setPreviewAppearance(look?:string,hair?:HairLook,pattern?:string){styling.show(look,hair,pattern);},
  get salonApplied(){return styling.salonApplied;},
  set(value:unknown){
   const next=islandAvatar(value);
   if(disposed||avatar===next)return;
   avatar=next;styling.detach();const ticket=++request;
   clearPicture();modelHeight=0;hero.root.position.set(0,0,0);hero.root.scale.setScalar(fitModel?1:ISLAND_PROTAGONIST_SCALE*units);
   modelPending=next!=='islander';portraitPending=false;
   const valid=()=>!disposed&&request===ticket;
   void hero.set(next==='islander'?undefined:next).then(()=>{
    if(!valid())return;
    modelPending=false;
    if(hero.ready){
     root.updateWorldMatrix(true,false);
     hero.root.updateMatrixWorld(true);
     islandHeroBodyBounds(hero.root,box);
     // The walkable rooms intentionally use the map transform; travel tokens are the only miniature.
     const size=box.max.y-box.min.y;
     modelHeight=Number.isFinite(size)&&size>.0001?size:0;
     if(fitModel&&modelHeight){
      const factor=height/modelHeight;
      hero.root.scale.setScalar(factor);modelHeight=height;
      if(Number.isFinite(box.min.y))hero.root.position.y=(root.getWorldPosition(new T.Vector3()).y-box.min.y)*factor;
     }
     refresh();return;
    }
    const src=islandIndoorPortraitUrl(next);
    if(!src){refresh();return;}
    portraitPending=true;
    const img=new Image();img.crossOrigin='anonymous';
    img.onload=()=>{
     if(!valid())return;
     portraitPending=false;const aspect=img.naturalWidth/Math.max(1,img.naturalHeight);
     texture=new T.Texture(img);texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
     material.map=texture;material.needsUpdate=true;
     const w=Math.min(height*.85,height*aspect),h=Math.min(height,w/Math.max(.08,aspect));
     portrait.scale.set(w,h,1);portrait.position.y=h/2+.02;
     refresh();
    };
    img.onerror=()=>{if(valid()){portraitPending=false;refresh();}};
    img.src=src;refresh();
   });
   refresh();
  },
  update(dt:number,moving=false,reduced=false){hero.update(dt,moving?'Walk':'Idle',reduced);},
  dispose(){if(disposed)return;disposed=true;++request;styling.dispose();hero.dispose();accessories?.dispose();clearPicture();material.dispose();root.clear();},
 };
}

export function IslandIndoorPortrait({avatar:raw,lang,className}:{avatar:unknown;lang:0|1|2;className?:string}){
 const avatar=islandAvatar(raw),[failed,setFailed]=useState<IslandAvatar>();
 if(avatar==='islander')return <span className={className} aria-hidden="true">●</span>;
 const name=islandHeroName(avatar,lang),src=islandIndoorPortraitUrl(avatar);
 return <span className={className} title={name} data-island-indoor-portrait={avatar} data-portrait-mode={failed===avatar?'label':'portrait'}>
  {failed===avatar?<span aria-label={name}>{[...name][0]}</span>:<img src={src} alt={name} draggable={false} onError={()=>setFailed(avatar)}/>}
 </span>;
}
