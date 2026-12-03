import * as T from 'three';
import type {World} from '../engine';
import {roadVehiclePose} from './roadVehicle';
import {roadCarAngle,visibleRoadCar} from './roadCarModel';
import {createRoadCarGeometry} from './roadCarGeometry';

/** One lazily generated mesh, shared vertex colors, no network or GLB assets. */
export class RoadCarModel {
 private mesh?:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
 constructor(private scene:T.Object3D){}
 private create(){
  const geometry=createRoadCarGeometry();
  if(!geometry)return;
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.14});
  this.mesh=new T.Mesh(geometry,material);this.mesh.name='earth-road-car';
  this.mesh.castShadow=true;this.mesh.receiveShadow=true;
  this.scene.add(this.mesh);
 }
 update(w:World,focus:{x:number;z:number},now=Date.now(),reducedMotion=false){
  const car=visibleRoadCar(w);
  if(!car||Math.hypot(car.x-focus.x,car.z-focus.z)>43){if(this.mesh)this.mesh.visible=false;return false;}
  if(!this.mesh)this.create();
  if(!this.mesh)return false;
  const pose=roadVehiclePose(car,now,reducedMotion);
  this.mesh.visible=true;this.mesh.position.set(pose.x,pose.y,pose.z);
  this.mesh.rotation.y=-roadCarAngle(pose.heading);
  return true;
 }
 dispose(){if(!this.mesh)return;this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh=undefined;}
}
