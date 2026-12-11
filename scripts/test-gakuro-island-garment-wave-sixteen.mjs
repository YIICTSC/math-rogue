import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const {outputFiles:[file]}=await build({stdin:{contents:`
export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export {SkinnedMesh,Vector3,Box3} from 'three';
export * from './src/three/islandGarmentParts';
export * from './src/mini-games/gakuro-island/islandGarmentLook';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveSixteen';
export {ISLAND_HEROES} from './src/mini-games/gakuro-island/islandHeroes';
export {default as partRoles} from './src/three/wardrobeParts.json';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(file.text).toString('base64'));
globalThis.self??=globalThis; // No images or external files in the shipped wardrobe GLBs.
const assets=process.env.ISLAND_WARDROBE_ASSETS??'public/models/sports-wardrobe';
const ids=m.ISLAND_TAILORED_WAVE_SIXTEEN_IDS,meta=m.ISLAND_TAILORED_WAVE_SIXTEEN;
const fifteen=m.ISLAND_GARMENT_LOOKS.slice(348,380);
assert(m.ISLAND_GARMENT_LOOKS.length>=412);
const prior=m.ISLAND_GARMENT_LOOKS.slice(0,348),priorSet=new Set(prior),all348=createHash('sha256');
assert.equal(m.ISLAND_HEROES.length,26);
assert.equal(ids.length,32);
assert.equal(new Set(ids.map(id=>meta[id].cut)).size,8);
assert.equal(new Set(ids.map(id=>meta[id].feature)).size,4);
assert.equal(new Set(ids.map(id=>meta[id].cut+':'+meta[id].feature)).size,32);
assert(ids.every(id=>m.ISLAND_GARMENT_LOOKS.includes(id)&&!priorSet.has(id)));
for(let i=0;i<3;i++)assert.equal(new Set(ids.map(id=>meta[id].names[i])).size,32);
const toRole=(g,i)=>m.partRoles[String(Math.round(g.getAttribute('_part').getX(i)))];
let checked=0;
for(const {id} of m.ISLAND_HEROES){
 const raw=await readFile(`${assets}/${id}.glb`),loader=new m.GLTFLoader();
 const {scene}=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
 let body;scene.traverse(o=>{if(o instanceof m.SkinnedMesh&&o.geometry.getAttribute('_part'))body=o;});
 assert(body,id);
 const roles=()=>new Set(Array.from(body.geometry.index.array).map(i=>toRole(body.geometry,i)));
 m.applyIslandGarment(scene);
 const oldCount=body.geometry.index.count, before=roles();
 const identity=new Set(['face','eyes','hands','hair_cap'].filter(k=>before.has(k)));
 assert(identity.has('face')&&identity.has('hands')&&identity.has('hair_cap'),id);
 const geometry=new Set(), origPositions=body.geometry.getAttribute('position');
 for(const look of [...prior,...fifteen,...ids]){
  m.applyIslandGarment(scene,look);
  const piece=body.children.find(o=>o.userData.islandGarment),after=roles();
  assert(piece&&piece.skeleton===body.skeleton,id+': '+look);
  assert.equal(body.geometry.getAttribute('position'),origPositions);
  assert(['shirt','sleeves','waist','shirt_front','tie','lapels','cuffs','coat_tails'].every(k=>!after.has(k)),id+': source uniform visible');
  assert([...identity].every(k=>after.has(k)),id+': face/hair/hands changed');
  assert.equal(body.children.filter(o=>o.userData.islandGarment).length,1);
  const pos=piece.geometry.getAttribute('position'),skin=piece.geometry.getAttribute('skinIndex'),weight=piece.geometry.getAttribute('skinWeight');
  assert(pos.count>300&&pos.count<16000,id+': unreasonable garment density');
  const box=new m.Box3().setFromBufferAttribute(pos),extent=box.getSize(new m.Vector3());
  assert([extent.x,extent.y,extent.z].every(x=>Number.isFinite(x)&&x>0&&x<2),id+': garment extents');
  const hash=createHash('sha256').update(Buffer.from(pos.array.buffer,pos.array.byteOffset,pos.array.byteLength)).digest('hex');
  if(priorSet.has(look))all348.update([id,look,hash].join('|')+'\n');
  assert(!geometry.has(hash),id+': geometry duplicated independent of colors for '+look);geometry.add(hash);
  for(let i=0;i<weight.count;i++){
   assert(Math.abs(weight.getX(i)+weight.getY(i)+weight.getZ(i)+weight.getW(i)-1)<.002,id+': invalid skin weight');
   assert(skin.getX(i)>=0&&skin.getX(i)<body.skeleton.bones.length,id+': skin joint missing');
  }
  checked++;
 }
 m.applyIslandGarment(scene);
 assert.equal(body.geometry.index.count,oldCount);
 assert.deepEqual(roles(),before);
 assert(!body.children.some(o=>o.userData.islandGarment));
 m.disposeIslandGarment(scene);
}
assert.equal(checked,26*(prior.length+fifteen.length+ids.length));
assert.equal(all348.digest('hex'),'e156b8625e9cde793f079e355f72bcd327b9c823c769d896c79d54b8d083bb4e','all 348 prior garment shapes unchanged on all 26 actual character GLBs');
console.log('PASS 64 new 3D garments × 26 shipped protagonist GLBs; 348 old meshes on all rigs exact; old uniform replaced, face/hands/hair intact, restoration and bone weights.');
