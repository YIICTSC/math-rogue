import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {World} from '../engine';
import {roadVehiclePose} from './roadVehicle';
import {earthRoadCarParts,roadCarAngle,visibleRoadCar} from './roadCarModel';

/** One lazily generated mesh, shared vertex colors, no network or GLB assets. */
export class RoadCarModel {
 private mesh?:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
 constructor(private scene:T.Object3D){}
 private create(){
  const parts=earthRoadCarParts().map(p=>{
   const g=new T.BoxGeometry(p.width,p.height,p.depth).translate(p.x,p.y,p.z);
   g.deleteAttribute('uv');
   const color=new T.Color(p.color),rgb=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
   g.setAttribute('color',new T.BufferAttribute(rgb,3));return g;
  });
  const geometry=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  if(!geometry)return;
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.08});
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
