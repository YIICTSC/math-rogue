import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles:[bundle]}=await build({write:false,bundle:true,format:'esm',platform:'node',
 stdin:{loader:'ts',resolveDir:process.cwd(),contents:`
import * as T from 'three';
import {INSECT_IDS} from './src/mini-games/gakuro-island/insectCatalog';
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
 const sum={species:0,before:0,after:0,vertices:0,triangles:0,wingGroups:0};
 for(const id of INSECT_IDS){
  const geometries=new Set<T.BufferGeometry>();
  const own=(g:T.BufferGeometry)=>{geometries.add(g);return g;};
  const make=()=>buildSmallSpecimen(id,'insect',EXHIBIT_INFO[id].color,own,paint);
  const old=make(),next=make();
  const oldStats=stats(old.root);
  mergeMuseumInsectParts(next.root,new Set(colors.values()),atlas,own);
  const {meshes,...nextStats}=stats(next.root);
  const {meshes:before,...oldShape}=oldStats;
  if(JSON.stringify(nextStats)!==JSON.stringify(oldShape)||meshes>before)throw Error(id+' changed shape or color counts');
  for(const phase of [0,.17,-.39]){
   old.wings.forEach((wing,j)=>{wing.rotation.z=phase*(j%2?1:-1);wing.scale.x=.62;});
   next.wings.forEach((wing,j)=>{wing.rotation.z=phase*(j%2?1:-1);wing.scale.x=.62;});
   const a=new T.Box3().setFromObject(old.root,true),b=new T.Box3().setFromObject(next.root,true);
   if(a.min.distanceTo(b.min)>1e-6||a.max.distanceTo(b.max)>1e-6)throw Error(id+' changed model bounds in live wing pose');
  }
  if(next.wings.some(w=>w.parent!==next.root))throw Error(id+' lost a wing pivot');
  sum.species++;sum.before+=before;sum.after+=meshes;sum.triangles+=nextStats.triangles;
  sum.vertices+=nextStats.vertices;sum.wingGroups+=next.wings.length;
  for(const g of geometries)g.dispose();
 }
 for(const m of colors.values())m.dispose();
 atlas.dispose();
 return sum;
}
`}});
const {verify}=await import('data:text/javascript;base64,'+Buffer.from(bundle.contents).toString('base64'));
const totals=verify();
assert.equal(totals.species,100);
assert(totals.wingGroups>0);
assert(totals.after<totals.before*.40,'Museum model meshes should drop by at least 60%');
console.log('PASS insect geometry, palette and wing poses',JSON.stringify(totals));
