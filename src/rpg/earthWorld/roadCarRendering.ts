import * as T from 'three';
import type {World} from '../engine';
import {roadVehicleKind,roadVehiclePose} from './roadVehicle';
import {roadCarAngle,visibleRoadCar} from './roadCarModel';
import {createRoadBuggyGeometry} from './roadBuggyGeometry';
import {createRoadCarGeometry} from './roadCarGeometry';

/** One lazily generated mesh, shared vertex colors, no network or GLB assets. */
export class RoadCarModel {
 private mesh?:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
 private kind?:ReturnType<typeof roadVehicleKind>;
 constructor(private scene:T.Object3D){}
 private create(kind:ReturnType<typeof roadVehicleKind>){
  const geometry=kind==='buggy'?createRoadBuggyGeometry():createRoadCarGeometry();
  if(!geometry)return;
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.14});
  this.mesh=new T.Mesh(geometry,material);this.mesh.name=kind==='buggy'?'earth-road-buggy':'earth-road-car';
  this.kind=kind;
  this.mesh.castShadow=true;this.mesh.receiveShadow=true;
  this.scene.add(this.mesh);
 }
 update(w:World,focus:{x:number;z:number},now=Date.now(),reducedMotion=false){
  const car=visibleRoadCar(w);
  if(!car||Math.hypot(car.x-focus.x,car.z-focus.z)>43){if(this.mesh)this.mesh.visible=false;return false;}
  const kind=roadVehicleKind(car);
  if(this.mesh&&this.kind!==kind)this.dispose();
  if(!this.mesh)this.create(kind);
  if(!this.mesh)return false;
  const pose=roadVehiclePose(car,now,reducedMotion);
  this.mesh.visible=true;this.mesh.position.set(pose.x,pose.y,pose.z);
  this.mesh.rotation.y=-roadCarAngle(pose.heading);
  return true;
 }
 dispose(){if(!this.mesh)return;this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh=undefined;this.kind=undefined;}
}
