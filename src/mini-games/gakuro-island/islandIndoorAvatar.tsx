import {useState} from 'react';
import * as T from 'three';
import {ProtagonistModel} from '../../three/protagonistModel';
import {assetUrl} from '../../utils/assetPaths';
import {islandAvatar,islandHeroName,type IslandAvatar} from './islandHeroes';

export type IndoorAvatarStyle='native'|'loading'|'model'|'portrait'|'unavailable';

export function islandIndoorPortraitUrl(id:unknown){
 const avatar=islandAvatar(id);
 return avatar==='islander'?undefined:assetUrl('models/protagonists/'+avatar+'.png');
}

/** Same RPG/sports asset as the outdoor player. Portrait fallback is local to this scene. */
export function createIslandIndoorAvatar(onChange:()=>void,{height=.94}:{height?:number}={}){
 const root=new T.Group(),hero=new ProtagonistModel();
 const material=new T.SpriteMaterial({transparent:true,depthWrite:false,alphaTest:.02});
 const portrait=new T.Sprite(material);
 root.add(hero.root,portrait);hero.root.visible=false;portrait.visible=false;
 let avatar:IslandAvatar='islander',style:IndoorAvatarStyle='native',request=0,disposed=false;
 let modelPending=false,portraitPending=false,texture:T.Texture|undefined;
 const clearPicture=()=>{texture?.dispose();texture=undefined;material.map=null;material.needsUpdate=true;};
 const refresh=()=>{
  hero.root.visible=avatar!=='islander'&&hero.ready;
  portrait.visible=avatar!=='islander'&&!hero.root.visible&&Boolean(texture);
  style=avatar==='islander'?'native':hero.root.visible?'model':portrait.visible?'portrait':modelPending||portraitPending?'loading':'unavailable';
  onChange();
 };
 return {
  root,
  get style(){return style;},
  set(value:unknown){
   const next=islandAvatar(value);
   if(disposed||avatar===next)return;
   avatar=next;const ticket=++request;
   clearPicture();hero.root.position.set(0,0,0);hero.root.scale.setScalar(1);
   modelPending=portraitPending=next!=='islander';
   const valid=()=>!disposed&&request===ticket;
   void hero.set(next==='islander'?undefined:next).then(()=>{
    if(!valid())return;
    modelPending=false;
    if(hero.ready){
     hero.root.updateMatrixWorld(true);
     const box=new T.Box3().setFromObject(hero.root);
     // Box includes the room's translated/rotated avatar root; height is translation invariant.
     const size=box.max.y-box.min.y;
     const factor=Number.isFinite(size)&&size>.0001?height/size:1;
     hero.root.scale.setScalar(factor);
     if(Number.isFinite(box.min.y))hero.root.position.y=(root.getWorldPosition(new T.Vector3()).y-box.min.y)*factor;
    }
    refresh();
   });
   const src=islandIndoorPortraitUrl(next);
   if(src){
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
    img.src=src;
   }
   refresh();
  },
  update(dt:number,moving=false,reduced=false){hero.update(dt,moving?'Walk':'Idle',reduced);},
  dispose(){if(disposed)return;disposed=true;++request;hero.dispose();clearPicture();material.dispose();root.clear();},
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
