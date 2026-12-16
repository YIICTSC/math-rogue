import * as THREE from 'three';
import {createConstructionGeometry,voxelMaterial} from '../../src/rpg/voxelRendering';
import {CATALOG_BLOCKS,type CatalogBlock} from '../../src/rpg/voxelCatalog';
import type {TerrainBlock} from '../../src/rpg/voxel';

const columns=16,cell=72;
export async function renderRpgBlockAtlas(){
 const ids=[...CATALOG_BLOCKS],rows=Math.ceil(ids.length/columns),surface=document.createElement('canvas');
 surface.width=columns*cell;surface.height=rows*cell;
 const atlas=surface.getContext('2d',{willReadFrequently:true});if(!atlas)throw Error('Missing atlas canvas');
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(cell,cell,false);
 renderer.setClearColor('#000000',0);
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.19;
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,30);
 const ambient=new THREE.HemisphereLight('#fff4dc','#829baf',2.1);
 const main=new THREE.DirectionalLight('#fff6e2',2.1);main.position.set(-3,5,4);
 const rim=new THREE.DirectionalLight('#b9d5ff',.65);rim.position.set(3,3,-4);
 scene.add(ambient,main,rim);
 let done:()=>void=()=>{},count=0;
 const ready=new Promise<void>(r=>{done=r;});
 const models=createConstructionGeometry(()=>{if(++count>=2)done();});
 let timer=0;
 try{
  await Promise.race([ready,new Promise<never>((_,reject)=>{timer=window.setTimeout(()=>reject(Error('Missing original workshop model assets')),16000);})]);
  if(models.readyShapes<5)throw Error('Workshop models did not load');
  const eye=new THREE.Vector3(4,3.05,5.15);
  for(const [i,id] of ids.entries()){
   const source=models.get(id as CatalogBlock);if(!source)throw Error('Missing geometry for '+id);
   if(!source.boundingBox)source.computeBoundingBox();
   const bounds=source.boundingBox!,center=bounds.getCenter(new THREE.Vector3());
   camera.position.copy(center).add(eye);camera.lookAt(center);camera.updateMatrixWorld(true);
   let extent=0;
   for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    const p=new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
    extent=Math.max(extent,Math.abs(p.x),Math.abs(p.y));
   }
   const half=Math.max(.41,extent*1.12);camera.left=-half;camera.right=half;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
   const mat=voxelMaterial(id as TerrainBlock),mesh=new THREE.Mesh(source,mat);
   scene.add(mesh);renderer.render(scene,camera);
   const x=i%columns*cell,y=Math.floor(i/columns)*cell;
   atlas.drawImage(renderer.domElement,x,y);
   const pixels=atlas.getImageData(x,y,cell,cell).data;let visible=0;
   for(let j=3;j<pixels.length;j+=4)if(pixels[j]>45)visible++;
   if(visible<29)throw Error('Empty thumbnail: '+id);
   scene.remove(mesh);mat.map?.dispose();mat.dispose();
  }
  return {ids,columns,rows,cell,webp:surface.toDataURL('image/webp',.92)};
 }finally{window.clearTimeout(timer);models.dispose();renderer.dispose();renderer.forceContextLoss();}
}
