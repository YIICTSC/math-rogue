import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,access} from 'node:fs/promises';
import {build} from 'esbuild';
import * as T from 'three';
const require=createRequire(import.meta.url);
const {outputFiles:[binary]}=await build({stdin:{contents:`
 export {ISLAND_ITEMS} from './src/mini-games/gakuro-island/engine';
 export {createIslandItemModel,islandItemModelPath} from './src/mini-games/gakuro-island/islandItemModel3d';
 export {DISH_CATALOG,CROP_IDS} from './src/mini-games/gakuro-island/farmCatalog';
 export {ISLAND_HEROES} from './src/mini-games/gakuro-island/islandHeroes';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',external:['three'],
 define:{'import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false','import.meta.env.PROD':'true'}});
const box={exports:{}};new Function('require','module','exports',binary.text)(require,box,box.exports);
const {ISLAND_ITEMS,createIslandItemModel,islandItemModelPath,DISH_CATALOG,ISLAND_HEROES}=box.exports;
async function glb(path,semantic=false){
 const data=await readFile('public/'+path);
 assert.equal(data.readUInt32LE(0),0x46546c67);
 assert.equal(data.readUInt32LE(4),2);
 assert.equal(data.readUInt32LE(8),data.length);
 const jsonEnd=20+data.readUInt32LE(12);
 assert.equal(data.readUInt32LE(16),0x4e4f534a);
 const parsed=JSON.parse(data.toString('utf8',20,jsonEnd));
 assert.equal(data.readUInt32LE(jsonEnd+4),0x004e4942);
 const binLength=data.readUInt32LE(jsonEnd);
 assert(binLength>0&&jsonEnd+8+binLength===data.length);
 assert.equal(parsed.buffers?.length,1);
 assert(!parsed.buffers[0].uri&&parsed.buffers[0].byteLength<=binLength);
 const scene=parsed.scenes?.[parsed.scene??0];assert(scene?.nodes?.length);
 const reachable=new Set(),meshes=new Set();
 function visit(index){
  if(reachable.has(index))return;reachable.add(index);
  const n=parsed.nodes[index];assert(n&&typeof n==='object');
  if(n.mesh!==undefined)meshes.add(n.mesh);
  for(const c of n.children??[])visit(c);
 }
 for(const n of scene.nodes)visit(n);
 let positions=0,partMeshes=0;
 for(const m of meshes)for(const p of parsed.meshes[m].primitives){
  const a=parsed.accessors[p.attributes.POSITION],v=parsed.bufferViews[a.bufferView];
  if(Object.keys(p.attributes).some(x=>x.toLowerCase()==='_part'))partMeshes++;
  const positionReaders={5120:['readInt8',1],5121:['readUInt8',1],5122:['readInt16LE',2],5123:['readUInt16LE',2],5126:['readFloatLE',4]};
  const encoding=positionReaders[a.componentType];
  assert(a.count>=3&&a.type==='VEC3'&&encoding);
  if(a.componentType!==5126)assert(parsed.extensionsUsed?.includes('KHR_mesh_quantization'));
  const [get,bytes]=encoding;
  assert(v?.buffer===0&&Array.isArray(a.min)&&a.min.length===3&&a.max.length===3);
  assert(a.min.every((x,i)=>Number.isFinite(x)&&Number.isFinite(a.max[i])&&a.max[i]>=x));
  const off=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??3*bytes,end=off+(a.count-1)*stride+3*bytes;
  assert(end<=(v.byteOffset??0)+v.byteLength&&end<=binLength);
  const binary=jsonEnd+8;let sample=0;
  for(let i=0;i<a.count;i++)for(let k=0;k<3;k++){
   const n=data[get](binary+off+i*stride+k*bytes);
   assert(Number.isFinite(n));sample+=Math.abs(n);
  }
  assert(sample>0);positions+=a.count;
 }
 assert(positions>=3);
 if(semantic){assert(partMeshes>0,'wardrobe mesh requires semantic parts');assert(parsed.skins?.some(s=>s.joints.some(j=>parsed.nodes[j]?.name==='head')),'wardrobe must expose the head bone');}
 return positions;
}
function mesh(root){
 if(!root)return 0;
 const gs=new Set(),ms=new Set(),textures=new Set();
 let count=0;
 try{
  root.traverse(o=>{
   if(!o.isMesh)return;
   gs.add(o.geometry);
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    ms.add(m);
    for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
   }
   const vertex=o.geometry.getAttribute('position');
   assert(vertex.itemSize===3&&vertex.count>=3&&vertex.array.every(Number.isFinite));
   count+=vertex.count;
  });
  if(!count)return 0;
  const size=new T.Box3().setFromObject(root).getSize(new T.Vector3());
  assert(size.toArray().filter(x=>Number.isFinite(x)&&x>1e-6).length>=2);
  return count;
 }finally{
  for(const t of textures)t.dispose();for(const m of ms)m.dispose();for(const g of gs)g.dispose();
 }
}
const totals={inventory:0,dishes:0,glb:0,procedural:0};const problems=[],missing=[],fallback=[];
for(const id of Object.keys(ISLAND_ITEMS)){
 totals.inventory++;if(Object.hasOwn(DISH_CATALOG,id))totals.dishes++;
 const path=islandItemModelPath(id);
 if(path){
  try{await glb(path);totals.glb++;continue;}catch(e){problems.push({id,path,reason:e.message.slice(0,130)});}
 }
 try{
  if(mesh(createIslandItemModel(id))>0){totals.procedural++;if(path)fallback.push(id);}
  else missing.push(id);
 }catch(e){missing.push(id);problems.push({id,reason:e.message.slice(0,130)});}
}
const heroes=[];
for(const {id} of ISLAND_HEROES){
 try{
  await glb('models/protagonists/'+id+'.glb');
  await access('public/models/protagonists/'+id+'.png');
  await glb('models/sports-wardrobe/'+id+'.glb',true);
 }catch(e){heroes.push({id,reason:e.message.slice(0,130)});}
}
console.log('INVENTORY AUDIT',JSON.stringify({totals,missing,problems,fallback,heroCount:ISLAND_HEROES.length,semanticHeroCount:ISLAND_HEROES.length-heroes.length,heroes}));
assert.equal(totals.dishes,250);
assert.equal(ISLAND_HEROES.length,26);
assert.deepEqual(missing,[],'every actual inventory row needs a mesh');
assert.deepEqual(problems,[],'declared GLBs must have real distinct geometry before fallback is needed');
assert.deepEqual(heroes,[]);
