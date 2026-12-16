import {Box3} from 'three';
import {ProtagonistModel} from '../../src/three/protagonistModel';

Object.assign(window,{verifyAvatar:async(id:string)=>{
 const avatar=new ProtagonistModel();
 const bounds=()=>{avatar.root.updateMatrixWorld(true);const b=new Box3().setFromObject(avatar.root,true);return {min:b.min.y,max:b.max.y,height:b.max.y-b.min.y};};
 await avatar.set(id);if(!avatar.ready)throw new Error(id+' unavailable');
 const authored=bounds();avatar.root.position.y=42;
 avatar.setStandingHeight(1.78);
 const lifeSize=bounds();avatar.setStandingHeight(undefined);const reset=bounds();avatar.dispose();
 return {authored,lifeSize,reset};
}});
