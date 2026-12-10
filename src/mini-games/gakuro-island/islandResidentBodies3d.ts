import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The resident silhouettes are distinct, so instancing a single geometry cannot
 * batch them. Pack their unchanged vertex streams once per roster change, then
 * upload rigid per-body transforms and index only the visible bodies. This does
 * not require WEBGL_multi_draw and does not change labels, paths or hit logic.
 */
export function createIslandResidentBodyBatch(scene:T.Scene,baseMaterial:T.MeshStandardMaterial){
  const pose={value:null as T.DataTexture|null};
  const material=baseMaterial.clone();
  material.onBeforeCompile=shader=>{
    shader.uniforms.islandResidentPose=pose;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute float islandResidentSlot;
        uniform highp sampler2D islandResidentPose;
        vec3 islandRotateY(vec3 value, vec2 turn){
          return vec3(turn.x * value.x + turn.y * value.z, value.y, -turn.y * value.x + turn.x * value.z);
        }`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        int islandSlot=int(islandResidentSlot);
        vec4 islandOrigin=texelFetch(islandResidentPose,ivec2(0,islandSlot),0);
        vec2 islandTurn=texelFetch(islandResidentPose,ivec2(1,islandSlot),0).xy;
        objectNormal=islandRotateY(objectNormal,islandTurn);`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed=islandRotateY(transformed * islandOrigin.w,islandTurn)+islandOrigin.xyz;`);
  };
  let draw:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined;
  let members:T.Mesh[]=[];
  let fallback:T.Mesh[]=[];
  let first:number[]=[],count:number[]=[];
  let shown:boolean[]=[];
  let rebuild=true;
  const clip=new T.Frustum(), viewProjection=new T.Matrix4();
  const sphere=new T.Sphere();
  const clearDraw=()=>{
    for(const body of fallback)body.removeFromParent();
    fallback=[];
    if(draw){draw.removeFromParent();draw.geometry.dispose();draw=undefined;}
    pose.value?.dispose();pose.value=null;
  };
  const setMembers=(bodies:T.Mesh[])=>{
    clearDraw();
    members=bodies;
    first=[];count=[];shown=[];
    if(!members.length)return;
    // All resident scene models are baked position/normal/color triangle streams.
    const compatible=members.every(body=>!body.geometry.index&&
      Object.keys(body.geometry.attributes).length===3&&
      ['position','normal','color'].every(key=>body.geometry.getAttribute(key)?.itemSize===3));
    const geometry=compatible?mergeGeometries(members.map(body=>body.geometry)):null;
    if(!geometry){
      fallback=members;
      scene.add(...fallback);
      return;
    }
    const size=geometry.getAttribute('position').count;
    const slots=new Float32Array(size);
    let offset=0;
    for(const [slot,body] of members.entries()){
      const length=body.geometry.getAttribute('position').count;
      first.push(offset);count.push(length);slots.fill(slot,offset,offset+length);
      offset+=length;
    }
    geometry.setAttribute('islandResidentSlot',new T.BufferAttribute(slots,1));
    const indexes=new T.BufferAttribute(size>65536?new Uint32Array(size):new Uint16Array(size),1);
    geometry.setIndex(indexes.setUsage(T.DynamicDrawUsage));
    geometry.setDrawRange(0,0);
    pose.value=new T.DataTexture(new Float32Array(members.length*8),2,members.length,T.RGBAFormat,T.FloatType);
    draw=new T.Mesh(geometry,material);
    // Individual world-space model bounds are tested below, not the static packed bounds.
    draw.frustumCulled=false;scene.add(draw);
  };
  const update=(camera:T.Camera)=>{
    if(!draw||!pose.value)return;
    viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    clip.setFromProjectionMatrix(viewProjection);
    const positions=pose.value.image.data as Float32Array;
    let dirty=false;
    for(const [slot,body] of members.entries()){
      body.updateMatrix();
      if(!body.geometry.boundingSphere)body.geometry.computeBoundingSphere();
      sphere.copy(body.geometry.boundingSphere!).applyMatrix4(body.matrix);
      const visible=body.visible&&clip.intersectsSphere(sphere);
      if(shown[slot]!==visible){shown[slot]=visible;dirty=true;}
      if(!visible)continue;
      const base=slot*8;
      positions[base]=body.position.x;positions[base+1]=body.position.y;positions[base+2]=body.position.z;
      positions[base+3]=body.scale.x;
      positions[base+4]=Math.cos(body.rotation.y);positions[base+5]=Math.sin(body.rotation.y);
    }
    if(dirty){
      const index=draw.geometry.getIndex()!,array=index.array;
      let end=0;
      for(const [slot,visible] of shown.entries())if(visible){
        const start=first[slot],length=count[slot];
        for(let i=start;i<start+length;i++)array[end++]=i;
      }
      index.clearUpdateRanges();
      if(end){index.addUpdateRange(0,end);index.needsUpdate=true;}
      draw.geometry.setDrawRange(0,end);draw.visible=end>0;
    }
    if(draw.visible)pose.value.needsUpdate=true;
  };
  return {
    invalidate(){rebuild=true;},
    update(camera:T.Camera,bodies:()=>T.Mesh[]){if(rebuild){rebuild=false;setMembers(bodies());}update(camera);},
    dispose(){clearDraw();members=[];material.dispose();},
  };
}
