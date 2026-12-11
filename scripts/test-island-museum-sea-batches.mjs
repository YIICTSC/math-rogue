import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles:[bundle]}=await build({write:false,bundle:true,format:'esm',platform:'node',
 stdin:{loader:'ts',resolveDir:process.cwd(),contents:`
import * as T from 'three';
import {SEA_IDS} from './src/mini-games/gakuro-island/seaCatalog';
import {habitatMove,habitatPose} from './src/mini-games/gakuro-island/museumHabitatMotion';
import {EXHIBIT_INFO} from './src/mini-games/gakuro-island/museumHabitatLayouts';
import {buildSmallSpecimen} from './src/mini-games/gakuro-island/museumHabitatModels';
import {mergeMuseumInsectParts} from './src/mini-games/gakuro-island/islandMuseumInsectBatch';
export function verify(){
 const atlas=new T.MeshStandardMaterial({color:'#fff',roughness:.88,vertexColors:true});
 const colors=new Map<string,T.MeshStandardMaterial>();
 const paint=(c:string)=>{
  const m=colors.get(c)??new T.MeshStandardMaterial({color:c,roughness:.88});
  colors.set(c,m);return m;
 };
 const stats=(g:T.Group)=>{
  let meshes=0,triangles=0,vertices=0;
  const colors=new Set<string>();
  const key=(r:number,g:number,b:number)=>[r,g,b].map(x=>x.toFixed(5)).join(',');
  g.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   const geometry=o.geometry as T.BufferGeometry;
   const position=geometry.getAttribute('position'),color=geometry.getAttribute('color');
   meshes++;vertices+=position.count;triangles+=(geometry.index?.count??position.count)/3;
   if(color)for(let i=0;i<color.count;i++)colors.add(key(color.getX(i),color.getY(i),color.getZ(i)));
   else colors.add(key(o.material.color.r,o.material.color.g,o.material.color.b));
  });
  return {meshes,triangles,vertices,colors:[...colors].sort()};
 };
 const sum={species:0,before:0,after:0,vertices:0,triangles:0,movingGroups:0};
 for(const id of SEA_IDS){
  const geometries=new Set<T.BufferGeometry>();
  const own=(g:T.BufferGeometry)=>{geometries.add(g);return g;};
  const make=()=>buildSmallSpecimen(id,'sea',EXHIBIT_INFO[id].color,own,paint);
  const old=make(),next=make();
  const oldStats=stats(old.root);
  const legacy=new Set(['manilaClam','scallop','seaStar']);
  if(!legacy.has(id))mergeMuseumInsectParts(next.root,new Set(colors.values()),atlas,own);
  const {meshes,...nextStats}=stats(next.root);
  const {meshes:before,...oldShape}=oldStats;
  if(JSON.stringify(nextStats)!==JSON.stringify(oldShape)||meshes>before)throw Error(id+' changed shape or color counts');
  for(const phase of [0,2,7]){
   const move=habitatMove('sea',id),pose=habitatPose(move,phase,1,false);
   for(const specimen of [old,next]){
    specimen.root.position.set(pose.dx,pose.dy,pose.dz);
    if(move==='pulse'){
     specimen.root.rotation.y=pose.yaw+Math.PI/2;
     specimen.root.scale.set(1/pose.stretch,pose.stretch,1/pose.stretch);
    }
    specimen.fronds.forEach((f,i)=>{f.rotation.z=pose.sway*(.7+i*.19);});
   }
   const a=new T.Box3().setFromObject(old.root,true),b=new T.Box3().setFromObject(next.root,true);
   if(a.min.distanceTo(b.min)>1e-6||a.max.distanceTo(b.max)>1e-6)throw Error(id+' changed model bounds in live sea pose');
  }
  if(next.fronds.length!==old.fronds.length||next.fronds.some(f=>f.parent!==next.root))throw Error(id+' lost a swaying frond');
  sum.species++;sum.before+=before;sum.after+=meshes;sum.triangles+=nextStats.triangles;
  sum.vertices+=nextStats.vertices;sum.movingGroups+=next.fronds.length+Number(habitatMove('sea',id)==='pulse');
  for(const g of geometries)g.dispose();
 }
 for(const m of colors.values())m.dispose();
 atlas.dispose();
 return sum;
}
`}});
const {verify}=await import('data:text/javascript;base64,'+Buffer.from(bundle.contents).toString('base64'));
const totals=verify();
assert.equal(totals.species,50);
assert(totals.movingGroups>0);
assert(totals.after<totals.before*.65,'Museum model meshes should drop by at least 35%');
console.log('PASS sea specimen geometry, palette, pulse and sway',JSON.stringify(totals));
