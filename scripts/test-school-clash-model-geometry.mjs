import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const directory=await mkdtemp(join(tmpdir(),'clash-rig-'));
try{
 const file=join(directory,'rig-check.mjs');
 await build({stdin:{contents:`import * as T from 'three';
import assert from 'node:assert/strict';
import {FighterRig} from './src/mini-games/school-clash/FighterRig';
import {createMatch,MOVES,type Pose,type Move} from './src/mini-games/school-clash/engine';
const base=createMatch([0,1],[2,3],1,true).fighters[0];let tested=0;
for(let i=0;i<6;i++){
 const m=new FighterRig(i);let meshes=0,triangles=0,originalEyes=0,outlined=0;
 m.root.traverse(o=>{if(o instanceof T.Mesh){meshes++;if(o.material?.map?.image?.width===64&&o.material?.map?.image?.height===44)originalEyes++;if(o.userData.silhouette)outlined++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));}});
 assert.ok(m.materials.skin instanceof T.MeshToonMaterial&&m.materials.hair instanceof T.MeshToonMaterial);assert.ok(m.head.scale.y<.84);assert.equal(originalEyes,2,'both original painted eye UVs');assert.ok(outlined>8,'articulated ink silhouettes');assert.ok(meshes<100, 'draw calls '+meshes); assert.ok(triangles<110000,'tris '+triangles);
 const poses:Pose[]=['idle','walk','jump','guard','hurt','down','dodge','light','heavy','skill','throw','assist'];
 for(const pose of poses){const move=pose in MOVES?pose as Move:null;const age=move?MOVES[move].wind+1:0;for(const face of [-1,1] as const){m.root.rotation.y=face*1.13; m.root.position.y=pose==='jump'?.5:0;m.animate({...base,pose,move,age,face,y:m.root.position.y,stun:pose==='hurt'?16:0},.016,false);m.root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(m.root); assert.ok([box.min.x,box.min.y,box.min.z,box.max.x,box.max.y,box.max.z].every(Number.isFinite));assert.ok(box.max.y-box.min.y<3.1);assert.ok(box.min.y>-.4,JSON.stringify({i,pose,face,minimum:box.min.y,maximum:box.max.y}));tested++;}}
 console.log(i,'meshes',meshes,'triangles',triangles,'poses',24);m.dispose();
}
assert.equal(tested,144);console.log('144 rig pose/side samples passed.');
`,sourcefile:'clash-rig-check.ts',loader:'ts',resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',outfile:file,logLevel:'silent'});
 await import(pathToFileURL(file).href);
}finally{await rm(directory,{recursive:true,force:true});}
