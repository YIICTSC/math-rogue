import * as T from 'three';
import partNames from '../../three/wardrobeParts.json';

const body=new Set(['skin','eyes','face','hands','thumb','paw','legs','shoes','soles','hair_cap','hair_crown','hair_back','hair_fringe','hair_sides','hair_spikes','hair_wave','long_hair','side_locks','top_bun','ponytail']);
const names=partNames as Record<string,string>;
/** Stable standing body dimensions: outfit parts and the salon mirror's
 * attached (including invisible) geometry must not change the map scale. */
export function islandHeroBodyBounds(root:T.Object3D,box:T.Box3){
 root.updateWorldMatrix(true,true);root.updateMatrixWorld(true);box.makeEmpty();
 const point=new T.Vector3();
 root.traverse(mesh=>{
  if(!(mesh instanceof T.SkinnedMesh))return;
  const parts=mesh.geometry.getAttribute('_part');
  if(!parts)return;
  for(let i=0;i<parts.count;i++)if(body.has(names[String(Math.round(parts.getX(i)))]??'')){
   mesh.getVertexPosition(i,point);mesh.localToWorld(point);box.expandByPoint(point);
  }
 });
 return box.isEmpty()?box.setFromObject(root,true):box;
}
