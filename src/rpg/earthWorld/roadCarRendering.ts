import * as T from 'three';
import type {World} from '../engine';
import {roadVehicleKind,roadVehiclePose} from './roadVehicle';
import {roadCarAngle,visibleRoadCar} from './roadCarModel';
import {createRoadBuggyGeometry} from './roadBuggyGeometry';
import {createRoadCarBodyGeometry,createRoadCarWheelGeometry,roadCarWheelPositions} from './roadCarGeometry';
import {EARTH_COUPE_WHEEL_RADIUS} from './roadVehicleDimensions';

type Mesh=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
type Pose=ReturnType<typeof roadVehiclePose>;
/** Metric Earth-only model: shared wheel geometry/material; no texture fetch.
 * Road physics and the 2D symbol remain independent of the rendered shell. */
export class RoadCarModel {
 private root?:T.Group;
 private material?:T.MeshStandardMaterial;
 private wheels:Mesh[]=[];
 private previous?:Pose;
 private roll=0;
 private kind?:ReturnType<typeof roadVehicleKind>;
 constructor(private scene:T.Object3D){}
 private create(kind:ReturnType<typeof roadVehicleKind>){
  const body=kind==='buggy'?createRoadBuggyGeometry():createRoadCarBodyGeometry();
  const wheel=kind==='road'?createRoadCarWheelGeometry():undefined;
  if(!body||kind==='road'&&!wheel){body?.dispose();wheel?.dispose();return;}
  const material=this.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.12});
  const root=this.root=new T.Group();
  root.name=kind==='buggy'?'earth-road-buggy':'earth-road-car';this.kind=kind;
  const make=(geometry:T.BufferGeometry)=>{
   const mesh=new T.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;
  };
  make(body).name='road-body';
  if(wheel)this.wheels=roadCarWheelPositions().map((position,i)=>{
   const mesh=make(wheel);mesh.name='road-wheel-'+i;mesh.position.set(...position);return mesh;
  });
  this.scene.add(root);
 }
 update(w:World,focus:{x:number;z:number},now=Date.now(),reducedMotion=false){
  const car=visibleRoadCar(w);
  if(!car||Math.hypot(car.x-focus.x,car.z-focus.z)>43){if(this.root)this.root.visible=false;this.previous=undefined;return false;}
  const kind=roadVehicleKind(car);
  if(this.root&&this.kind!==kind)this.dispose();
  if(!this.root)this.create(kind);
  if(!this.root)return false;
  const pose=roadVehiclePose(car,now,reducedMotion),yaw=roadCarAngle(pose.heading);
  this.root.visible=true;this.root.position.set(pose.x,pose.y,pose.z);this.root.rotation.y=-yaw;
  if(!reducedMotion&&this.previous&&this.wheels.length){
   const dx=pose.x-this.previous.x,dz=pose.z-this.previous.z;
   if(Math.hypot(dx,dz)<4)this.roll=(this.roll-(dx*Math.sin(yaw)-dz*Math.cos(yaw))/EARTH_COUPE_WHEEL_RADIUS)%(Math.PI*2);
  }
  for(const wheel of this.wheels)wheel.rotation.x=this.roll;
  this.previous=pose;
  return true;
 }
 dispose(){
  if(!this.root)return;
  const geometries=new Set(this.root.children.map(mesh=>(mesh as Mesh).geometry));
  this.root.removeFromParent();geometries.forEach(g=>g.dispose());this.material?.dispose();
  this.root=undefined;this.material=undefined;this.kind=undefined;this.previous=undefined;this.wheels=[];this.roll=0;
 }
}
