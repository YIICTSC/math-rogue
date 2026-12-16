import * as T from 'three';

const SCALE=.27;

/** Dynamic NPC/player circles share one geometry and material, unlike the
 * distinct character meshes. Keep the former per-circle frustum rejection
 * so batching does not add off-camera vertices as the island population grows. */
export function createIslandActorShadowBatch(
 scene:T.Scene,geometry:T.BufferGeometry,material:T.Material,
){
 let mesh:T.InstancedMesh|undefined,capacity=0,used=0;
 const viewProjection=new T.Matrix4(),frustum=new T.Frustum(),matrix=new T.Matrix4();
 geometry.computeBoundingSphere();
 const sphere=geometry.boundingSphere!.clone();
 sphere.radius*=SCALE;
 const localCenter=sphere.center.clone().multiplyScalar(SCALE);
 const release=()=>{
  if(!mesh)return;
  scene.remove(mesh);mesh.dispose();mesh=undefined;capacity=0;
 };
 return {
  begin(camera:T.Camera,max:number){
   used=0;
   if(!mesh||capacity<max){
    const nextCapacity=Math.max(16,max,capacity*2);
    release();
    mesh=new T.InstancedMesh(geometry,material,nextCapacity);capacity=nextCapacity;
    mesh.name='Island actor ground shadows';
    mesh.frustumCulled=false; // Each original circle still has its own frustum test.
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
   }
   frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  },
  add(position:T.Vector3){
   sphere.center.copy(position).add(localCenter);
   if(!mesh||!frustum.intersectsSphere(sphere))return;
   mesh.setMatrixAt(used++,matrix.makeScale(SCALE,SCALE,SCALE).setPosition(position));
  },
  finish(){
   if(!mesh)return;
   mesh.count=used;mesh.visible=used>0;
   if(used)mesh.instanceMatrix.needsUpdate=true;
  },
  dispose:release,
 };
}
