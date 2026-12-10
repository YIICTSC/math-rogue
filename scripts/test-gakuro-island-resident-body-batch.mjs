import assert from 'node:assert/strict';
import * as T from 'three';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';

const folder=await mkdtemp(join(process.cwd(),'.island-resident-batch-'));
try{
  const output=join(folder,'batch.mjs');
  await build({stdin:{contents:`
    export {createIslandResidentBodyBatch} from './src/mini-games/gakuro-island/islandResidentBodies3d.ts';
    export {createIslandModelFactory} from './src/mini-games/gakuro-island/islandSceneModels.ts';
  `,resolveDir:process.cwd()},outfile:output,format:'esm',platform:'node',packages:'external',bundle:true});
  const {createIslandResidentBodyBatch,createIslandModelFactory}=await import(output);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-7,7,6,-6,.1,45);
  const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0});
  scene.fog=new T.Fog('#99aaaa',25,64);
  const colors=['position','normal','color'];
  for(const low of [false,true]){
    const factory=createIslandModelFactory(low), batch=createIslandResidentBodyBatch(scene,surface);
    const actors=['rabbit','platypus','bison','rhino','lemur','peacock','chameleon','pelican','snail']
      .map((kind,i)=>{
        const model=new T.Mesh(factory.actor(kind,i%5),surface);
        model.position.set(i>=7?120+i:i-3,i*.017,-i*.5);
        model.scale.setScalar(.90+(i%5)*.018);model.rotation.y=.28+i*.13;
        return model;
      });
    let obtain=0;
    const render=()=>batch.update(camera,()=>{obtain++;return actors;});
    const look=(offset=0)=>{
      camera.position.set(5.8+offset,10.22,10.8);camera.lookAt(offset,.42,0);camera.updateMatrixWorld();
      return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    };
    const original=look();render();
    const [mesh]=scene.children;
    assert(mesh.isMesh&&mesh.visible&&scene.children.length===1);
    assert(mesh.material!==surface&&mesh.material.fog&&mesh.material.roughness===surface.roughness&&mesh.material.vertexColors);
    const shader={uniforms:{},vertexShader:'#include <common>\n#include <beginnormal_vertex>\n#include <begin_vertex>'};
    mesh.material.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/objectNormal=islandRotateY/);
    const texture=shader.uniforms.islandResidentPose.value;
    const pos=texture.image.data, geometry=mesh.geometry;
    const index=geometry.index.array, positions=geometry.getAttribute('position');
    let offset=0,cursor=0;
    const close=(a,b)=>assert(Math.abs(a-b)<2e-6,`${a} vs ${b}`);
    for(const [slot,actor] of actors.entries()){
      actor.updateMatrixWorld();
      const shown=original.intersectsObject(actor), source=actor.geometry;
      const size=source.getAttribute('position').count;
      for(const k of colors){
        const wanted=source.getAttribute(k).array;
        assert(geometry.getAttribute(k).array.subarray(offset*3,(offset+size)*3).every((n,i)=>n===wanted[i]),'original mesh vertex, normal and color streams are unchanged');
      }
      if(shown){
        const t=slot*8, c=pos[t+4],s=pos[t+5];
        for(const i of [0,size>>1,size-1]){
          const local=new T.Vector3().fromBufferAttribute(positions,offset+i), prior=local.clone().applyMatrix4(actor.matrixWorld);
          close((c*local.x+s*local.z)*pos[t+3]+pos[t],prior.x);
          close(local.y*pos[t+3]+pos[t+1],prior.y);
          close((-s*local.x+c*local.z)*pos[t+3]+pos[t+2],prior.z);
          const n=new T.Vector3().fromBufferAttribute(geometry.getAttribute('normal'),offset+i);
          const normal=n.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(actor.matrixWorld));
          close(c*n.x+s*n.z,normal.x);close(n.y,normal.y);close(-s*n.x+c*n.z,normal.z);
        }
        for(let i=0;i<size;i++)assert.equal(index[cursor++],offset+i);
      }
      offset+=size;
    }
    assert.equal(geometry.drawRange.count,cursor,'exactly original visible triangles, not just a smaller draw count');
    const version=geometry.index.version;
    actors[0].position.x+=.005;render();
    assert.equal(obtain,1,'movement does not rebuild packed model geometry');
    assert.equal(mesh.geometry.index.version,version,'same visibility does not rewrite GPU indices');
    look(-140);render();assert.equal(mesh.visible,false);assert.equal(mesh.geometry.drawRange.count,0);
    look();render();assert.equal(mesh.visible,true);assert.equal(obtain,1);
    let disposed=0,textureDisposed=0;
    geometry.addEventListener('dispose',()=>disposed++);
    texture.addEventListener('dispose',()=>textureDisposed++);
    actors.splice(0,8);batch.invalidate();render();
    assert.equal(disposed,1);assert.equal(textureDisposed,1);assert.equal(obtain,2);
    actors.unshift(new T.Mesh(new T.BoxGeometry(),surface));
    batch.invalidate();render();assert.deepEqual(scene.children,actors,'unknown geometry safely retains separate original meshes');
    batch.dispose();assert.equal(scene.children.length,0);
    for(const actor of actors)actor.geometry.dispose();
    factory.dispose();
  }
  surface.dispose();
  console.log('PASS realistic resident bodies at both quality levels: identical baked vertex data, GPU poses, frustum/count, warm reuse, roster changes, disposal and original-mesh fallback');
}finally{await rm(folder,{recursive:true,force:true});}
