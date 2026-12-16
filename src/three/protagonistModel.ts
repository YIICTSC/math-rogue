import * as T from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {assetUrl} from '../utils/assetPaths';
import {dressHero, avatarHero, type Sport} from './sportsWardrobe';
import type {KartAvatar} from '../mini-games/gakuro-kart/avatar';
import {isProtagonistId} from './protagonistCatalog';
import {protagonistFishingClip} from './protagonistFishingAnimation';
import {protagonistWorkClips} from './protagonistWorkAnimation';
import {applyCourseWarmupPose} from './protagonistCourseWarmup';
import {applyIslandGarment,disposeIslandGarment} from './islandGarmentParts';
import {isIslandGarmentLook,type IslandGarmentLook} from '../mini-games/gakuro-island/islandGarmentLook';
type ProtagonistMotion='Idle'|'Walk'|'Jump'|'Attack'|'Mine'|'Build'|'FishingCast';
const cache=new Map<string,Promise<GLTF>>();
const loadIsland=(id:string)=>load('wardrobe/'+id).catch(()=>load(id));
function load(id:string){let promise=cache.get(id);if(!promise){promise=new GLTFLoader().loadAsync(assetUrl(id.startsWith('wardrobe/')?`models/sports-wardrobe/${id.slice(9)}.glb`:`models/protagonists/${id}.glb`));cache.set(id,promise);if(cache.size>8)cache.delete(cache.keys().next().value!);promise.catch(()=>cache.delete(id));}return promise;}
export const prepareProtagonistModel=(id:unknown):Promise<void>=>isProtagonistId(id)?load(id).then(()=>undefined):Promise.resolve();
/** Each instance owns its skin, geometry and materials; scene disposal cannot invalidate another player. */
export class ProtagonistModel {
 readonly root=new T.Group();private model?:T.Group;private rests=new Map<string,T.Quaternion>();private mixer?:T.AnimationMixer;private action?:T.AnimationAction;private clips:T.AnimationClip[]=[];private request=0;private id?:string;private disposed=false;private elapsed=0;
 private lookKey='';private look?:KartAvatar;private sport?:Sport;private hair?:ProtagonistModel;private hairOnly=false;private gestureAt?:number;
 private pending:Promise<void>=Promise.resolve();
 private courseWarmup?:number;
 private readonly metricBody=new T.Group();
 private standingHeight?:number;
 private restBounds?:T.Box3;
 private islandStyling=false;
 private islandGarment?:IslandGarmentLook;
 private islandGarmentPattern?:string;
 private islandAppearanceDecorator?:(model:T.Object3D)=>void;
 constructor(readonly seated=false){this.root.name='LearningRogueProtagonist';this.root.add(this.metricBody);}
 /** Opt in only for Island avatars; normal RPG/sports/other games retain their original assets. */
 enableIslandStyling(){this.islandStyling=true;}
 setIslandGarment(look?:string,pattern?:string){
  const next=isIslandGarmentLook(look)?look:undefined;
  if(next===this.islandGarment&&pattern===this.islandGarmentPattern)return;
  this.islandGarment=next;this.islandGarmentPattern=pattern;this.refreshIslandAppearance();
 }
 setIslandAppearanceDecorator(fn?: (model:T.Object3D)=>void){this.islandAppearanceDecorator=fn;this.refreshIslandAppearance();}
 private refreshIslandAppearance(){
  if(!this.islandStyling||!this.model||!this.id?.startsWith('island/'))return;
  applyIslandGarment(this.model,this.islandGarment,this.islandGarmentPattern);
  this.islandAppearanceDecorator?.(this.model);
 }
 setAvatar(avatar:KartAvatar,sport?:Sport){
  const key=JSON.stringify([avatar,sport]);if(key===this.lookKey)return this.pending;this.lookKey=key;
  this.look=avatar;this.sport=sport;
  const base=avatarHero(avatar),wardrobe=!!base&&(!!sport||!!avatar.customBase);
  let pending=this.setInternal(base,false,wardrobe);
  if(this.model&&wardrobe)dressHero(this.model,avatar,sport,this.hairOnly);
  if(avatar.customBase&&avatar.customHair&&!this.hairOnly){
   this.hair??=new ProtagonistModel(this.seated);this.hair.hairOnly=true;this.root.add(this.hair.root);
   this.hair.setCourseWarmup(this.courseWarmup);
   pending=Promise.all([pending,this.hair.setAvatar({...avatar,customBase:avatar.customHair,customHair:undefined},sport)]).then(()=>undefined);
  }else if(this.hair){this.hair.dispose();this.root.remove(this.hair.root);this.hair=undefined;}
  return pending;
 }
 set(id:unknown,transformed=false){this.lookKey='';this.look=undefined;return this.setInternal(id,transformed,false);}
 private setInternal(id:unknown,transformed=false,wardrobe=false){const base=isProtagonistId(id)?id:undefined;const next=base?(wardrobe?'wardrobe/':this.islandStyling?'island/':'')+base+(transformed&&base.startsWith('magic-')?'-transformed':''):undefined;if(this.id===next)return this.pending;this.id=next;const request=++this.request;this.clear();this.root.userData.protagonist=base||'';if(!next)return this.pending=Promise.resolve();
  return this.pending=(next.startsWith('island/')?loadIsland(next.slice(7)):load(next)).then(gltf=>{if(this.disposed||request!==this.request)return;const model=clone(gltf.scene) as T.Group;
   model.traverse(o=>{if(o instanceof T.Mesh){o.geometry=o.geometry.clone();o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();o.castShadow=true;o.receiveShadow=true;}});
   // Physics owns vertical displacement. Keep the visual jump pose, without doubling the jump height.
   this.clips=gltf.animations.map(c=>new T.AnimationClip(c.name,c.duration,c.tracks.filter(t=>!t.name.endsWith('root.position')).map(t=>t.clone())));
   model.traverse(o=>{if(o instanceof T.Bone)this.rests.set(o.name,o.quaternion.clone());});this.model=model;if(wardrobe&&this.look)dressHero(model,this.look,this.sport,this.hairOnly);this.metricBody.add(model);this.refreshIslandAppearance();this.fitStandingHeight();this.mixer=new T.AnimationMixer(model);this.root.userData.ready=true;if(this.courseWarmup===undefined)this.update(0);else this.applyCourseWarmup(this.courseWarmup);}).catch(()=>{if(request===this.request)this.root.userData.failed=true;});
 }
 /** Only Earth Life-size mode requests calibration. Measure once in the
  * authored bind pose, keeping the root at the player's feet. */
 setStandingHeight(height:number|undefined){
  if(this.seated||height===this.standingHeight)return;
  this.standingHeight=height;this.fitStandingHeight();
 }
 private fitStandingHeight(){
  this.metricBody.scale.setScalar(1);this.metricBody.position.y=0;
  if(!this.model||!this.standingHeight)return;
  if(!this.restBounds){
   const standing=clone(this.model);
   standing.updateMatrixWorld(true);
   this.restBounds=new T.Box3().setFromObject(standing,true);
  }
  const bounds=this.restBounds;
  const height=bounds.max.y-bounds.min.y;
  if(!Number.isFinite(height)||height<.1||height>20)return;
  const ratio=this.standingHeight/height;
  this.metricBody.scale.setScalar(ratio);this.metricBody.position.y=-bounds.min.y*ratio;
 }
 get ready(){return !!this.model;}
 update(dt:number,motion:ProtagonistMotion='Idle',reduced=false,gestureAt?:number){
  this.hair?.update(dt,motion,reduced,gestureAt);
  if(!this.model||!this.mixer||this.courseWarmup!==undefined)return;
  const work=motion==='Mine'||motion==='Build';
  if(work&&!this.clips.some(c=>c.name===motion))this.clips.push(...protagonistWorkClips(this.rests));
  const fishing=motion==='FishingCast';
  if(fishing&&!this.clips.some(c=>c.name===motion))this.clips.push(protagonistFishingClip(this.rests));
  const oneShot=work||fishing;
  const clip=this.clips.find(c=>c.name===(this.seated?'Idle':motion));
  if(clip&&(this.action?.getClip()!==clip||oneShot&&this.gestureAt!==gestureAt)){
   const next=this.mixer.clipAction(clip);
   next.reset().setLoop(oneShot?T.LoopOnce:T.LoopRepeat,oneShot?1:Infinity);
   next.clampWhenFinished=oneShot;
   next.play();
   if(this.action&&this.action!==next)this.action.crossFadeTo(next,work?.06:.12,false);
   this.action=next;
   this.gestureAt=gestureAt;
  }
  this.elapsed+=Math.max(0,Math.min(dt,.1));if(reduced)this.mixer.setTime(0);else this.mixer.update(Math.max(0,Math.min(dt,.1)));
  if(this.seated){this.model.scale.setScalar(1.3);this.model.position.set(0,.1,-.1);this.pose('thigh.L',-.95);this.pose('thigh.R',-.95);this.pose('shin.L',1.25);this.pose('shin.R',1.25);this.pose('upper_arm.L',-.8);this.pose('upper_arm.R',-.8);this.pose('forearm.L',-.4);this.pose('forearm.R',-.4);}
 }
 /** Suspend normal clips for the opening shot, or release the pose before normal movement resumes. */
 setCourseWarmup(elapsed:number|undefined){
  const next=elapsed!==undefined&&Number.isFinite(elapsed)&&!this.seated?Math.max(0,elapsed):undefined;
  const previous=this.courseWarmup;
  if(next===previous)return;
  this.courseWarmup=next;
  this.hair?.setCourseWarmup(next);
  if(previous===undefined){
   // Deactivate bindings once, so Jump/Walk/work blends cannot overwrite the cutscene.
   this.mixer?.stopAllAction();
   this.action=undefined;
   this.gestureAt=undefined;
   this.restoreRestRotations();
  }
  if(next!==undefined)this.applyCourseWarmup(next);
  else this.restoreRestRotations();
 }
 private restoreRestRotations(){
  this.model?.traverse(node=>{if(node instanceof T.Bone){const rest=this.rests.get(node.name);if(rest)node.quaternion.copy(rest);}});
 }
 private applyCourseWarmup(seconds:number){
  if(this.model)applyCourseWarmupPose(seconds,(name,x,z,y)=>this.poseOwnBone(name,x,z,y));
 }
 pose(name:string,x:number,z=0,y=0){this.hair?.pose(name,x,z,y);this.poseOwnBone(name,x,z,y);}
 private poseOwnBone(name:string,x:number,z=0,y=0){const bone=this.model?.getObjectByName(T.PropertyBinding.sanitizeNodeName(name));if(bone){const rest=this.rests.get(bone.name);if(rest)bone.quaternion.copy(rest).multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));}}
 fishingHandWorld(out:T.Vector3):number|undefined{
  if(this.action?.getClip().name!=='FishingCast')return;
  const forearm=this.model?.getObjectByName('forearmR');
  if(!forearm)return;
  forearm.localToWorld(out.set(0,.22,0));
  return this.action.time;
 }
 grip(target:T.Object3D){if(!this.model||!target.parent)return;const points=['forearmL','forearmR'].map(name=>{const bone=this.model!.getObjectByName(name);return bone?bone.localToWorld(new T.Vector3(0,.24,0)):undefined;});if(points[0]&&points[1]){target.parent.updateWorldMatrix(true,false);target.position.copy(target.parent.worldToLocal(points[0].add(points[1]).multiplyScalar(.5)));}}
 private clear(){if(this.model){disposeIslandGarment(this.model);this.mixer?.stopAllAction();this.mixer?.uncacheRoot(this.model);this.model.traverse(o=>{if(o instanceof T.SkinnedMesh)o.skeleton.dispose();if(o instanceof T.Mesh){o.geometry.dispose();for(const m of [o.material].flat())m.dispose();}});this.metricBody.remove(this.model);}this.restBounds=undefined;this.metricBody.scale.setScalar(1);this.metricBody.position.y=0;this.rests.clear();this.model=undefined;this.mixer=undefined;this.action=undefined;this.root.userData.ready=false;this.root.userData.failed=false;}
 dispose(){this.hair?.dispose();this.hair=undefined;this.disposed=true;this.courseWarmup=undefined;++this.request;this.clear();}
}
/** Update and dispose nested mini-game avatars through their owning scene. */
export function updateProtagonists(root:T.Object3D,dt:number){root.traverse(o=>{const hero=o.userData.protagonistModel as ProtagonistModel|undefined;if(hero){const previous=o.userData.protagonistPosition as T.Vector3|undefined;const moving=previous&&previous.distanceToSquared(o.position)>.000001;hero.update(dt,moving?'Walk':'Idle');o.userData.protagonistPosition??=new T.Vector3();o.userData.protagonistPosition.copy(o.position);o.userData.protagonistUpdate?.();}});}
export function disposeProtagonists(root:T.Object3D){root.traverse(o=>{(o.userData.protagonistModel as ProtagonistModel|undefined)?.dispose();});}
