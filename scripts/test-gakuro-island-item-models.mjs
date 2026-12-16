import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const dir='./src/mini-games/gakuro-island/';
const out=await build({stdin:{contents:[
 "export * from 'three';",
 ...['engine','farmCatalog','islandItemModel3d','islandKitchenDish3d'].map(id=>`export * from '${dir}${id}';`)
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const T=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'));
const items=Object.keys(T.ISLAND_ITEMS),fromFiles=new Set(),generated=new Set();
function geometryLabel(id,root){
 assert(root,id+' must have a 3D model');
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3());
 assert(!bounds.isEmpty()&&size.toArray().every(n=>Number.isFinite(n)&&n>0),id+' nonzero XYZ bounds');
 let meshes=0,vertices=0;const appearances=[];
 root.traverse(piece=>{
  if(!piece.isMesh)return;
  const p=piece.geometry.getAttribute('position'),colors=Array.isArray(piece.material)?piece.material:[piece.material];
  assert(p?.count>=3,id+' position count');
  meshCheck(piece,p,id);meshes++;vertices+=p.count;
  const meshSignature=createHash('sha256').update(Buffer.from(p.array.buffer,p.array.byteOffset,p.array.byteLength)).digest('hex').slice(0,16);
  appearances.push([p.count,meshSignature,colors.map(c=>c.color?.getHexString()),piece.position.toArray(),piece.rotation.toArray(),piece.scale.toArray()]);
 });
 assert(meshes>0&&vertices>=3,id+' triangle geometry');
 assert(vertices<45_000,id+' too much geometry for an inspected item');
 return JSON.stringify(appearances);
}
function meshCheck(piece,p,id){
 assert(p.array.every(Number.isFinite),id+' finite mesh values');
 if(piece.geometry.index)assert(piece.geometry.index.count%3===0,id+' triangle indices');
}
for(const id of items){
 const path=T.islandItemModelPath(id);
 if(path){
  const asset=await readFile('public/'+path);
  assert.equal(asset.toString('ascii',0,4),'glTF');
  assert.equal(asset.readUInt32LE(4),2);
  assert.equal(asset.readUInt32LE(8),asset.length);
  const len=asset.readUInt32LE(12),gltf=JSON.parse(asset.toString('utf8',20,20+len));
  assert(gltf.meshes.some(m=>m.primitives.some(g=>g.attributes.POSITION!==undefined)),id);
  assert(!gltf.buffers.some(b=>b.uri),id+' external buffer');
  fromFiles.add(id);
 }else{
  geometryLabel(id,T.createIslandItemModel(id));generated.add(id);
 }
}
assert.equal(fromFiles.size+generated.size,items.length);
assert.equal(T.islandItemModelPath('invalid'),undefined);
assert.equal(T.createIslandItemModel('invalid'),undefined);
const visualGroups=new Set(T.DISH_IDS.map(id=>geometryLabel(id,T.makeIslandKitchenDish(id))));
assert.equal(T.DISH_IDS.length,250);
assert.equal(T.KITCHEN_DISH_IDS.length,219);
assert.equal(T.BAKERY_DISH_IDS.length,31);
assert.equal(visualGroups.size,T.DISH_IDS.length,'each dish keeps its own geometry/position/material composition');
for(const group of [['wood','stone','flower','shell'],['wheatFlour','firmTofu','islandMilk','proofedDough'],['rod','net','diningTable']]){
 const variety=new Set(group.map(id=>geometryLabel(id,T.createIslandItemModel(id))));
 assert.equal(variety.size,group.length);
}
console.log(JSON.stringify({inventoryTotal:items.length,glbRoutes:fromFiles.size,localGeometryRoutes:generated.size,dishes:T.DISH_IDS.length,dishRenderSignatures:visualGroups.size}));
