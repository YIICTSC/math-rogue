import * as T from 'three';
import {islandVisitorPalette,islandVisitorVisualPoses,type IslandVisitorId,type IslandVisitorVisualPose} from './islandVisitorVisual';

type Actor={root:T.Group;body:T.Group;legs:[T.Group,T.Group];phase:number};
/** Optional disposable scene layer. Reusing rounded primitives keeps the
 * style consistent with island residents and never requires a network fetch. */
export function createIslandVisitorView(parent:T.Object3D,{lowQuality=false,groundY}:{
 lowQuality?:boolean;groundY:(x:number,z:number)=>number|undefined;
}){
 const root=new T.Group();root.name='island-visitors';
 const actors=new Map<IslandVisitorId,Actor>();
 const ball=new T.SphereGeometry(1,lowQuality?8:12,lowQuality?6:8);
 const brim=new T.CylinderGeometry(1,1,1,lowQuality?10:16,1);
 const materials=new Map<string,T.Material>();
 let disposed=false;
 function paint(color:string){
  const m=materials.get(color);if(m)return m;
  const next=new T.MeshLambertMaterial({color});materials.set(color,next);return next;
 }
 function piece(parent:T.Group,color:string,at:readonly[number,number,number],size:readonly[number,number,number],geo:T.BufferGeometry=ball){
  const obj=new T.Mesh(geo,paint(color));obj.position.set(...at);obj.scale.set(...size);parent.add(obj);return obj;
 }
 function make(id:IslandVisitorId):Actor {
  const p=islandVisitorPalette[id],actor=new T.Group(),body=new T.Group();
  actor.name='island-visitor-'+id;actor.add(body);
  const legs:[T.Group,T.Group]=[new T.Group(),new T.Group()];
  for(const [i,x] of [-.085,.085].entries()){
   const leg=legs[i];leg.position.set(x,.20,0);body.add(leg);
   piece(leg,p.trim,[0,-.109,.029],[.076,.087,.108]);
   piece(body,p.coat,[x*2.52,.408,.013],[.068,.123,.069]);
  }
  piece(body,p.coat,[0,.40,0],[.175,.234,.138]);
  piece(body,p.skin,[0,.724,.012],[.194,.191,.166]);
  for(const x of [-.066,.066])piece(body,'#312f2a',[x,.75,.163],[.025,.032,.012]);
  if(p.symbol==='sun'){
   piece(body,p.trim,[0,.84,.016],[.267,.042,.229],brim).rotation.z=-.13;
   piece(body,p.coat,[.002,.905,.016],[.166,.105,.152]).rotation.z=-.13;
   piece(body,p.accent,[.13,.879,.161],[.042,.04,.028]);
  }else if(p.symbol==='leaf'){
   piece(body,p.trim,[0,.842,.019],[.177,.087,.163]);
   piece(body,p.accent,[.064,.862,.170],[.044,.019,.019]).rotation.z=.36;
   piece(body,p.trim,[0,.448,-.134],[.141,.177,.082]);
   piece(body,p.accent,[0,.447,-.192],[.096,.060,.031]);
   if(!lowQuality)piece(body,p.trim,[.105,.47,.115],[.030,.141,.028]).rotation.z=.12;
  }else{
   piece(body,p.accent,[0,.849,.013],[.199,.088,.173]);
   piece(body,p.trim,[0,.825,.029],[.161,.022,.142],brim);
   piece(body,p.accent,[0,.567,.112],[.128,.059,.061]);
   piece(body,p.trim,[.044,.514,.153],[.045,.064,.022]).rotation.z=.19;
  }
  return {root:actor,body,legs,phase:0};
 }
 return {
  update(input:readonly IslandVisitorVisualPose[],deltaSeconds=0){
   if(disposed)return null;
   let presented:IslandVisitorVisualPose|null=null;
   const active=new Set<IslandVisitorId>(),dt=Number.isFinite(deltaSeconds)?Math.max(0,Math.min(.09,deltaSeconds)):0;
   for(const pose of islandVisitorVisualPoses(input)){
    const {x,z}=pose.position,y=groundY(x,z);
    if(y===undefined||!Number.isFinite(y))continue;
    let actor=actors.get(pose.id);
    if(!actor){actor=make(pose.id);actors.set(pose.id,actor);}
    if(actor.root.parent!==root)root.add(actor.root);
    active.add(pose.id);presented??=pose;
    actor.root.position.set(x,y,z);actor.root.rotation.y=pose.heading;
    if(pose.moving){actor.phase=(actor.phase+dt*10)%(2*Math.PI);}
    const step=pose.moving?Math.sin(actor.phase):0;
    actor.legs[0].rotation.x=step*.43;actor.legs[1].rotation.x=-step*.43;
    actor.body.position.y=pose.moving?Math.abs(step)*.022:0;
   }
   for(const [id,a] of actors)if(!active.has(id))a.root.removeFromParent();
   if(active.size){if(root.parent!==parent)parent.add(root);}else root.removeFromParent();
   return presented;
  },
  dispose(){
   if(disposed)return;
   disposed=true;root.removeFromParent();root.clear();actors.clear();
   ball.dispose();brim.dispose();for(const mat of materials.values())mat.dispose();materials.clear();
  },
 };
}
