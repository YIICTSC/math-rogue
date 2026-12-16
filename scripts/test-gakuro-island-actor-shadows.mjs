import assert from 'node:assert/strict';
import * as THREE from 'three';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';

const dir=await mkdtemp(join(process.cwd(),'.island-actor-shadows-'));
try{
 const path=join(dir,'shadow.mjs');
 await build({entryPoints:['src/mini-games/gakuro-island/islandActorShadows3d.ts'],outfile:path,format:'esm',platform:'node',packages:'external',bundle:true});
 const {createIslandActorShadowBatch}=await import(path);
 for(const low of [false,true]){
  const scene=new THREE.Scene(),geo=new THREE.CircleGeometry(1,low?10:16).rotateX(-Math.PI/2);
  const mat=new THREE.MeshBasicMaterial({color:'#3f5950',transparent:true,depthWrite:false,opacity:.18,side:THREE.DoubleSide});
  const camera=new THREE.OrthographicCamera(-7,7,6,-6,.1,45);
  camera.position.set(5.8,10.22,10.8);camera.lookAt(0,.42,0);camera.updateMatrixWorld();
  const newBatch=createIslandActorShadowBatch(scene,geo,mat);
  const oldFrustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const poses=[...Array.from({length:28},(_,i)=>new THREE.Vector3((i%7-3)*1.8+.05,.006+(i%3)*.22,Math.floor(i/7)*2-3)),
   new THREE.Vector3(128,.006,128),new THREE.Vector3(-128,.226,-128),new THREE.Vector3(.05,.006,.0)];
  const oldMatrix=pos=>{
   const old=new THREE.Mesh(geo,mat);
   old.position.copy(pos);old.scale.setScalar(.27);old.updateMatrixWorld();
   return oldFrustum.intersectsObject(old)?old.matrixWorld:null;
  };
  const got=new THREE.Matrix4(),draw=(max,points)=>{
   newBatch.begin(camera,max);
   for(const p of points)newBatch.add(p);
   newBatch.finish();
   const [batch]=scene.children;
   assert(batch.isInstancedMesh&&batch.geometry===geo&&batch.material===mat,'identical geometry, fog and transparency material');
   assert.equal(scene.children.length,1,'one instance batch, separate from character meshes');
   const visible=points.map(oldMatrix).filter(Boolean);assert.equal(batch.count,visible.length);
   for(const [i,matrix] of visible.entries()){
    batch.getMatrixAt(i,got);
    assert(matrix.elements.every((n,j)=>Math.abs(n-got.elements[j])<1e-6),'old circle position, scale and rotation preserved');
   }
   return batch;
  };
  const first=draw(poses.length,poses);
  let oldDisposed=0,newDisposed=0,materialsDisposed=0,geometryDisposed=0;
  first.addEventListener('dispose',()=>oldDisposed++);
  mat.addEventListener('dispose',()=>materialsDisposed++);
  geo.addEventListener('dispose',()=>geometryDisposed++);
  assert.equal(draw(3,[new THREE.Vector3(.05,.346,0)]),first,'shrinking resident list clears stale instance transforms');
  assert.equal(draw(3,[]),first);
  assert.equal(first.visible,false);assert.equal(first.count,0,'zero visible circles does not draw residual shadows');
  assert.equal(draw(1,[new THREE.Vector3(.05,.226,0)]),first);
  assert.equal(first.visible,true);
  const second=draw(155,[new THREE.Vector3(.05,.226,0)]);assert.notEqual(first,second);
  assert.equal(oldDisposed,1);
  second.addEventListener('dispose',()=>newDisposed++);
  newBatch.dispose();newBatch.dispose();
  assert.equal(scene.children.length,0);assert.equal(newDisposed,1);
  assert.equal(materialsDisposed,0);assert.equal(geometryDisposed,0,'resident and map shadow resources still owned by the scene');
  geo.dispose();mat.dispose();
 }
 console.log('PASS original circle transforms and frustum in normal and low quality; shared materials, shrink, zero, growth, reuse and disposal');
}finally{await rm(dir,{recursive:true,force:true});}
