import {addMarshQuestOutcome} from './fantasiaMarshQuestScene';
import type {MarshQuestState} from './fantasiaMarshQuest';
import {advanceMounted,canMount,canDismount,MOUNT_STABLE} from './mount';
import {createMountModel,animateMountModel} from './mountModel';
import {type FantasiaRegion} from './fantasiaRegions';
import {createFantasiaTransitStop} from './fantasiaTransitScene';
import {createSaltMarsh,addHeartlandGate} from './fantasiaSaltMarsh3d';
import {createFantasiaHouseExterior,createFantasiaHouseInterior} from './fantasiaHousingScene';
import {HOUSE_FRONT,HOUSE_HALF_X} from './fantasiaHousingGeometry';
import {createLivingActors,type LivingActorPose} from './fantasiaLivingActors';
import {createFieldEnemy,type FieldEnemyView} from './fantasiaFieldEnemy';
import {createTideCavern} from './fantasiaTideCavern3d';
import {addTideCavernEntrance} from './fantasiaTideCavernEntrance3d';
import type {CaveStage} from './fantasiaCave';
import * as T from 'three';
import type {SluiceFlow} from './fantasiaSluice';
import {
 advanceFantasia,createFantasiaMotion,FANTASIA_SPAWN,fantasiaSurface,fantasiaJump,
 fantasiaLocation,fantasiaLook,terrainHeight,type FantasiaPosition,type FantasiaSnapshot,
} from './fantasiaEngine';
import {createFantasiaAvatar,createFantasiaFootprint,createFantasiaWorld,releaseFantasiaGpu} from './fantasiaWorld3d';
import {normalizeFantasiaControls,type FantasiaControls} from './fantasiaControlSettings';
import {advanceFantasiaTime,FANTASIA_START_MINUTE,fantasiaSky,validFantasiaMinute} from './fantasiaTime';
import type {FantasiaHero} from './fantasiaHeroes';
import type {ProtagonistModel} from '../../three/protagonistModel';
export type {FantasiaPosition,FantasiaSnapshot,FantasiaLocation} from './fantasiaEngine';
export {FANTASIA_SPAWN} from './fantasiaEngine';

type Options={
 region?:FantasiaRegion;
 marshQuestOutcome?:MarshQuestState['route'];
 initial?:FantasiaPosition; initialView?:FantasiaSnapshot['view'];
 onState?:(state:FantasiaSnapshot)=>void;
 onUnavailable?:()=>void;
 reducedMotion?:boolean; controls?:FantasiaControls; initialWorldMinute?:number; hero?:FantasiaHero;
};
export type FantasiaRuntime={
 setMove:(right:number,forward:number)=>void; setSprint:(sprint:boolean)=>void;
 look:(dx:number,dy:number,source?:'mouse'|'touch')=>void; jump:()=>void; toggleView:()=>void;
 setPaused:(paused:boolean)=>void; setPausedWorldMinute:(minute:number)=>void; setPausedPosition:(position:FantasiaPosition)=>void; setControls:(controls:FantasiaControls)=>void;
 setMounted:(value:boolean,danger?:boolean)=>boolean;
 setMarshQuestOutcome:(route:MarshQuestState['route'])=>void;
 setLivingActors:(poses:readonly LivingActorPose[], chestOpen?:boolean)=>void;
 setFieldEnemy:(enemy:FieldEnemyView|null)=>void;
 setSluiceFlow:(flow:SluiceFlow)=>void; setCaveStage:(stage:CaveStage)=>void;
 clearControls:()=>void; getSnapshot:()=>FantasiaSnapshot; dispose:()=>void;
};
const clampAxis=(n:number)=>Number.isFinite(n)?Math.max(-1,Math.min(n,1)):0;
const codes=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight','Space','KeyQ','KeyE','KeyV','KeyF']);

export function mountFantasiaScene(host:HTMLElement,options:Options={}):FantasiaRuntime{
 const region=options.region??'heartland',marsh=region==='salt-marsh',cavern=region==='tide-cavern',home=region==='windward-home';
 const {height,blocked}=fantasiaSurface(region);
 const scene=new T.Scene();
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power',alpha:false});
 const canvas=renderer.domElement, motion=createFantasiaMotion(options.initial,region);
 const footDistance=home?3.1:5.8;
 let riding=false,rideTime=0,rideDistance=footDistance,rideShoulder=0;
 let mountModel:T.Group|undefined;
 let view:FantasiaSnapshot['view']=options.initialView==='first'?'first':'third';
 const camera=new T.PerspectiveCamera(61,1,.06,242);
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.02;
 canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none;cursor:grab;';
 canvas.tabIndex=0;
 canvas.dataset.region=region;
 canvas.dataset.testid='gakuro-fantasia-canvas';
 canvas.setAttribute('aria-label','3D Exploration / 3D探索画面');
 host.appendChild(canvas);
 let avatar:ReturnType<typeof createFantasiaAvatar>,footprint:ReturnType<typeof createFantasiaFootprint>;
 let environment:ReturnType<typeof createFantasiaWorld>;
 let caveEnvironment:ReturnType<typeof createTideCavern>|undefined;
 let world=fantasiaSky(validFantasiaMinute(options.initialWorldMinute)?options.initialWorldMinute:FANTASIA_START_MINUTE);
 try{
  if(cavern)caveEnvironment=createTideCavern(scene);
  if(home){
   const daylight=new T.DirectionalLight('#ffebc7',1.15);daylight.position.set(-3,6,2);
   scene.add(createFantasiaHouseInterior(),daylight,new T.HemisphereLight('#eff8fb','#a47764',1.65));
   scene.background=new T.Color('#28404a');
   environment={setSluiceFlow(){},update(){}};
  }else environment=caveEnvironment??(marsh?createSaltMarsh(scene):createFantasiaWorld(scene));
  if(marsh||region==='heartland')scene.add(createFantasiaTransitStop(region,height));
  if(marsh){
   addTideCavernEntrance(scene);
   if(options.marshQuestOutcome){
    addMarshQuestOutcome(scene,options.marshQuestOutcome,height);
    canvas.dataset.marshQuestOutcome=options.marshQuestOutcome;
   }
  }
  else if(!cavern&&!home){
   addHeartlandGate(scene,terrainHeight);
   scene.add(createFantasiaHouseExterior(terrainHeight));
   mountModel=createMountModel();scene.add(mountModel);
  }
  avatar=createFantasiaAvatar(scene);footprint=createFantasiaFootprint(scene);}
 catch(error){releaseFantasiaGpu(scene);renderer.dispose();canvas.remove();throw error;}
 const reduced=options.reducedMotion??window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const fieldEnemy=region!=='heartland'?null:createFieldEnemy(scene,reduced);
 const livingActors=region!=='heartland'?null:createLivingActors(scene,reduced);
 const keys=new Set<string>();
 let externalRight=0,externalForward=0,externalSprint=false;
 let pointer:number|undefined,lastX=0,lastY=0,previous=0,frameId=0,clock=0,disposed=false,lost=false;
 let lastReport=-Infinity,lastReportKey='',paused=false,repaint=true;
 let controls=normalizeFantasiaControls(options.controls);
 let chosen:ProtagonistModel|undefined;
 const hero=options.hero;
 if(hero&&hero!=='traveler'){
  // The title/default explorer never loads the shared GLB module or any hero model.
  void import('../../three/protagonistModel').then(async ({ProtagonistModel})=>{
   if(disposed)return;
   const model=new ProtagonistModel();chosen=model;
   await model.set(hero,hero==='magic-akari');
   if(disposed||!model.ready)return;
   model.root.updateMatrixWorld(true);
   const bounds=new T.Box3().setFromObject(model.root,true);
   const height=bounds.max.y-bounds.min.y;
   if(!Number.isFinite(height)||height<.35||height>5||!Number.isFinite(bounds.min.y))return;
   const scale=1.74/height;
   model.root.scale.setScalar(scale);
   model.root.position.y=-bounds.min.y*scale;
   // Existing character assets face +Z; the explorer uses -Z for forward.
   model.root.rotation.y=Math.PI;
   avatar.group.children.forEach(child=>{child.visible=false;});
   avatar.group.add(model.root);
   canvas.dataset.fantasiaModel=hero;
   repaint=true;
  }).catch(()=>{/* Keep the original traveler visible if a shared module/model is unavailable. */});
 }
 const direction=new T.Vector3(),target=new T.Vector3(),desired=new T.Vector3(),cast=new T.Vector3(),cameraPoint=new T.Vector3();
 const getSnapshot=():FantasiaSnapshot=>({
  position:{x:motion.x,z:motion.z,yaw:motion.yaw,pitch:motion.pitch},
  location:fantasiaLocation(motion.x,motion.z,region),view,
  moving:motion.moving,sprinting:motion.sprinting,grounded:motion.grounded,mounted:riding,
  worldMinute:world.minute,phase:world.phase,weather:world.weather,
 });
 const report=(now:number,force=false)=>{
  if(!force&&now-lastReport<90)return;
  const s=getSnapshot(),p=s.position;
  const key=[s.location,s.view,s.moving,s.sprinting,s.grounded,s.mounted,p.x.toFixed(3),p.z.toFixed(3),p.yaw.toFixed(3),p.pitch.toFixed(3),Math.floor(s.worldMinute/5),s.phase,s.weather].join(':');
  if(force||lastReportKey!==key){lastReport=now;lastReportKey=key;options.onState?.(s);}
 };
 const capacity=()=>{
  const bounds=host.getBoundingClientRect(),width=Math.max(1,Math.round(bounds.width)),height=Math.max(1,Math.round(bounds.height));
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();repaint=true;
 };
 capacity();
 const resize=new ResizeObserver(capacity);resize.observe(host);
 const focus=()=>host.contains(document.activeElement);
 const toggleView=()=>{
  if(paused)return;
  view=view==='first'?'third':'first';
  report(performance.now(),true);
 };
 const clearControls=()=>{
  keys.clear();externalRight=0;externalForward=0;externalSprint=false;
  const previousPointer=pointer;pointer=undefined;
  if(previousPointer!==undefined&&canvas.hasPointerCapture(previousPointer))canvas.releasePointerCapture(previousPointer);
  canvas.style.cursor='grab';
 };
 const keydown=(e:KeyboardEvent)=>{
  if(paused||!codes.has(e.code)||e.altKey||e.ctrlKey||e.metaKey||!focus()||document.hidden)return;
  if(e.target instanceof HTMLElement&&(e.target.isContentEditable||/^(?:INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)))return;
  e.preventDefault();
  if(e.code==='Space'){if(!e.repeat&&!riding)fantasiaJump(motion);return;}
  if(e.code==='KeyV'||e.code==='KeyF'){if(!e.repeat)toggleView();return;}
  if(!e.repeat||keys.has(e.code))keys.add(e.code);
 };
 const keyup=(e:KeyboardEvent)=>{keys.delete(e.code);};
 const release=()=>{clearControls();previous=0;};
 const onBlur=()=>{release();};
 const pointerdown=(e:PointerEvent)=>{
  if(paused||e.pointerType==='touch'||pointer!==undefined||e.button!==0)return;
  canvas.focus({preventScroll:true});
  pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;
  canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
 };
 const look:FantasiaRuntime['look']=(dx,dy,source='touch')=>{
  if(paused)return;
  const speed=controls[source]/100;
  fantasiaLook(motion,dx*speed,dy*speed*(controls.invertY?-1:1));
 };
 const pointermove=(e:PointerEvent)=>{
  if(paused||pointer!==e.pointerId)return;
  look(e.clientX-lastX,e.clientY-lastY,'mouse');
  lastX=e.clientX;lastY=e.clientY;
 };
 const pointerend=(e:PointerEvent)=>{
  if(pointer!==e.pointerId)return;
  pointer=undefined;canvas.style.cursor='grab';
 };
 const contextlost=(e:Event)=>{e.preventDefault();lost=true;release();options.onUnavailable?.();};
 const contextrestored=()=>{lost=false;repaint=true;};
 const visibility=()=>{if(document.hidden)release();else previous=0;};
 canvas.addEventListener('pointerdown',pointerdown);
 canvas.addEventListener('pointermove',pointermove);
 canvas.addEventListener('pointerup',pointerend);
 canvas.addEventListener('pointercancel',pointerend);
 canvas.addEventListener('lostpointercapture',pointerend);
 canvas.addEventListener('webglcontextlost',contextlost);
 canvas.addEventListener('webglcontextrestored',contextrestored);
 canvas.addEventListener('blur',onBlur);
 window.addEventListener('keydown',keydown);
 window.addEventListener('keyup',keyup);
 window.addEventListener('blur',onBlur);
 document.addEventListener('visibilitychange',visibility);
 const isDown=(...values:string[])=>values.some(v=>keys.has(v));
 function frame(now:number){
  if(disposed)return;
  frameId=requestAnimationFrame(frame);
  if(document.hidden||lost||paused&&!repaint&&!fieldEnemy?.animating(now))return;
  repaint=false;
  let modelDt=0;
  if(!paused){
   const dt=previous?Math.min(.05,(now-previous)/1000):1/60;previous=now;
   // Q/E are optional accessible camera-only turns; arrows remain movement.
   if(isDown('KeyQ','KeyE'))fantasiaLook(motion,(Number(isDown('KeyE'))-Number(isDown('KeyQ')))*325*dt,0);
   const right=clampAxis(externalRight+Number(isDown('KeyD','ArrowRight'))-Number(isDown('KeyA','ArrowLeft')));
   const forward=clampAxis(externalForward+Number(isDown('KeyW','ArrowUp'))-Number(isDown('KeyS','ArrowDown')));
   if(riding)advanceMounted(motion,right,forward,dt);
   else advanceFantasia(motion,right,forward,externalSprint||isDown('ShiftLeft','ShiftRight'),dt,region);
   rideTime+=dt;
   rideShoulder+=((riding?.96:0)-rideShoulder)*Math.min(1,dt*10);
   rideDistance+=((riding?7.0:footDistance)-rideDistance)*Math.min(1,dt*10);
   modelDt=dt;
   clock+=dt*(motion.sprinting?12:8);
   world=fantasiaSky(advanceFantasiaTime(world.minute,dt));
  }
  const wave=!riding&&motion.moving&&!reduced&&motion.grounded?Math.sin(clock):0;
  avatar.group.visible=view==='third';
  if(chosen?.root.parent&&avatar.group.visible){
   chosen.update(modelDt,!motion.grounded?'Jump':motion.moving&&!riding?'Walk':'Idle',reduced);
   if(riding)for(const side of ['L','R']){
    chosen.pose('thigh.'+side,-.94,side==='L'?.35:-.35);
    chosen.pose('shin.'+side,1.2);
    chosen.pose('upper_arm.'+side,-.67);
    chosen.pose('forearm.'+side,-.36);
   }
  }
  footprint.visible=avatar.group.visible;
  footprint.position.set(motion.x,height(motion.x,motion.z)+.17,motion.z);
  if(mountModel){
   mountModel.visible=!riding||view==='third';
   mountModel.position.set(riding?motion.x:MOUNT_STABLE.x,riding?motion.y:height(MOUNT_STABLE.x,MOUNT_STABLE.z),riding?motion.z:MOUNT_STABLE.z);
   mountModel.rotation.y=riding?-motion.yaw:-.32;
   animateMountModel(mountModel,reduced?0:rideTime,!reduced&&riding&&motion.moving);
  }
  avatar.group.position.set(motion.x,motion.y+(riding?.36:0),motion.z);
  avatar.group.rotation.y=-motion.yaw;
  avatar.limbs.forEach((limb,index)=>{
   limb.rotation.x=riding?(index%2===0?-.94:-.69):wave*(index<2?1:-1)*(index%2===0?-.39:.45);
   limb.rotation.z=riding&&index%2===1?(index===1?-.49:.49):0;
  });
  avatar.cloak.rotation.x=-.18-(motion.sprinting&&!reduced?.2:0);
  const cp=Math.cos(motion.pitch);
  direction.set(Math.sin(motion.yaw)*cp,Math.sin(motion.pitch),-Math.cos(motion.yaw)*cp);
  target.set(motion.x,motion.y+1.49+(riding?.46:0),motion.z);
  if(view==='first'){
   camera.position.copy(target).addScaledVector(direction,.10);
   camera.lookAt(cast.copy(camera.position).add(direction));
  } else {
   desired.copy(target).addScaledVector(direction,-rideDistance);desired.y+=.95;
   desired.x+=Math.cos(motion.yaw)*rideShoulder;
   desired.z+=Math.sin(motion.yaw)*rideShoulder;
   // Move the camera inward if a wall, terrain crest or tree would obscure the player.
   cameraPoint.copy(target);
   for(let i=1;i<=20;i++){
    cast.copy(target).lerp(desired,i/20);
    // The room's near wall is a low cutaway: allow an elevated camera above it
    // so the player does not fill the screen at the entrance. Feet stay inside.
    const aboveHomeCutaway=home&&cast.z>=HOUSE_FRONT-.18&&Math.abs(cast.x)<HOUSE_HALF_X-.18&&cast.y>1.55;
    if(cast.y<height(cast.x,cast.z)+.30||(!aboveHomeCutaway&&blocked(cast.x,cast.z,cast.y,.18)))break;
    cameraPoint.copy(cast);
   }
   if(cameraPoint.distanceToSquared(target)<.12)cameraPoint.copy(target).addScaledVector(direction,-.31);
   cameraPoint.y=Math.max(cameraPoint.y,height(cameraPoint.x,cameraPoint.z)+.32);
   camera.position.copy(cameraPoint);
   camera.lookAt(cast.copy(target).addScaledVector(direction,1.28));
  }
  fieldEnemy?.update(now,camera,target,avatar.group,footprint);
  livingActors?.update(now,modelDt,target,camera.position);
  environment.update(world,reduced);
  renderer.render(scene,camera);
  canvas.dataset.view=view;
  report(now);
 }
 frameId=requestAnimationFrame(frame);canvas.focus({preventScroll:true});report(performance.now(),true);
 return {
  getSnapshot,clearControls,toggleView,
  setMounted(value,danger=false){
   if(disposed||lost||paused||value===riding)return false;
   if(value?!canMount(motion,region,paused,danger):!canDismount(motion,region))return false;
   riding=value;motion.moving=false;motion.sprinting=false;release();repaint=true;
   report(performance.now(),true);
   return true;
  },
  setMarshQuestOutcome(route){
   if(disposed||lost||!marsh||canvas.dataset.marshQuestOutcome)return;
   addMarshQuestOutcome(scene,route,height);canvas.dataset.marshQuestOutcome=route;repaint=true;
  },
  setLivingActors(poses,chestOpen){if(!disposed&&!lost){livingActors?.set(poses,chestOpen);repaint=true;}},
  setFieldEnemy(enemy){if(!disposed){fieldEnemy?.set(enemy);repaint=true;}},
  setCaveStage(stage){if(!disposed&&!lost&&caveEnvironment){caveEnvironment.setCaveStage(stage);repaint=true;}},
  setSluiceFlow(flow){if(!disposed&&!lost){environment.setSluiceFlow(flow);canvas.dataset.fantasiaSluiceFlow=flow;repaint=true;}},
  setMove(right,forward){if(!paused){externalRight=clampAxis(right);externalForward=clampAxis(forward);}},
  setSprint(sprint){if(!paused)externalSprint=!!sprint;},
  look,
  jump(){if(!paused&&!riding)fantasiaJump(motion);},
  setControls(next){controls=normalizeFantasiaControls(next);},
  setPausedPosition(position){
   if(disposed||lost||!paused)return;
   riding=false;rideDistance=footDistance;rideShoulder=0;
   Object.assign(motion,createFantasiaMotion(position,region));repaint=true;report(performance.now(),true);
  },
  setPausedWorldMinute(minute){
   if(disposed||lost||!paused||!validFantasiaMinute(minute))return;
   world=fantasiaSky(minute);repaint=true;report(performance.now(),true);
  },
  setPaused(value){
   if(paused===value)return;
   paused=value;release();
   if(paused){motion.moving=false;motion.sprinting=false;}
   repaint=true;report(performance.now(),true);
  },
  dispose(){
   if(disposed)return;disposed=true;release();cancelAnimationFrame(frameId);resize.disconnect();
   canvas.removeEventListener('pointerdown',pointerdown);
   canvas.removeEventListener('pointermove',pointermove);
   canvas.removeEventListener('pointerup',pointerend);
   canvas.removeEventListener('pointercancel',pointerend);
   canvas.removeEventListener('lostpointercapture',pointerend);
   canvas.removeEventListener('webglcontextlost',contextlost);
   canvas.removeEventListener('webglcontextrestored',contextrestored);
   canvas.removeEventListener('blur',onBlur);
   window.removeEventListener('keydown',keydown);
   window.removeEventListener('keyup',keyup);
   window.removeEventListener('blur',onBlur);
   document.removeEventListener('visibilitychange',visibility);
   if(chosen){chosen.root.removeFromParent();chosen.dispose();}
   releaseFantasiaGpu(scene);renderer.dispose();canvas.remove();
  },
 };
}
