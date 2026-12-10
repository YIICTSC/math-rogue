import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const {outputFiles:[file]}=await build({stdin:{contents:`
export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export {SkinnedMesh,Vector3,Box3} from 'three';
export * from './src/three/islandGarmentParts';
export * from './src/mini-games/gakuro-island/islandGarmentLook';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveFour';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveFive';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveSix';
export * from './src/mini-games/gakuro-island/islandTailoredLooksWaveSeven';
export {ISLAND_HEROES} from './src/mini-games/gakuro-island/islandHeroes';
export {default as partRoles} from './src/three/wardrobeParts.json';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(file.text).toString('base64'));
globalThis.self??=globalThis; // No images or external files in the shipped wardrobe GLBs.
const assets=process.env.ISLAND_WARDROBE_ASSETS??'public/models/sports-wardrobe';
const newIds=m.ISLAND_TAILORED_WAVE_FOUR_IDS,catalog=m.ISLAND_TAILORED_WAVE_FOUR;
const oldCheck=m.ISLAND_GARMENT_LOOKS.slice(0,18);
assert.equal(newIds.length,50);assert.equal(m.ISLAND_GARMENT_LOOKS.length,148);
const waveFive=m.ISLAND_TAILORED_WAVE_FIVE_IDS,waveFiveMeta=m.ISLAND_TAILORED_WAVE_FIVE;
assert.equal(waveFive.length,32);
assert.equal(new Set(waveFive.map(id=>waveFiveMeta[id].cut)).size,8);
assert.equal(new Set(waveFive.map(id=>waveFiveMeta[id].feature)).size,4);
assert.equal(new Set(waveFive.map(id=>waveFiveMeta[id].cut+':'+waveFiveMeta[id].feature)).size,32);
for(let i=0;i<3;i++)assert.equal(new Set(waveFive.map(id=>waveFiveMeta[id].names[i])).size,32);
const waveSix=m.ISLAND_TAILORED_WAVE_SIX_IDS,waveSixMeta=m.ISLAND_TAILORED_WAVE_SIX;
assert.equal(waveSix.length,24);
assert.equal(new Set(waveSix.map(id=>waveSixMeta[id].cut)).size,6);
assert.equal(new Set(waveSix.map(id=>waveSixMeta[id].feature)).size,4);
assert.equal(new Set(waveSix.map(id=>waveSixMeta[id].cut+':'+waveSixMeta[id].feature)).size,24);
for(let i=0;i<3;i++)assert.equal(new Set(waveSix.map(id=>waveSixMeta[id].names[i])).size,24);
const waveSeven=m.ISLAND_TAILORED_WAVE_SEVEN_IDS,waveSevenMeta=m.ISLAND_TAILORED_WAVE_SEVEN;
assert.equal(waveSeven.length,24);
assert.equal(new Set(waveSeven.map(id=>waveSevenMeta[id].cut)).size,8);
assert.equal(new Set(waveSeven.map(id=>waveSevenMeta[id].feature)).size,3);
assert.equal(new Set(waveSeven.map(id=>waveSevenMeta[id].cut+':'+waveSevenMeta[id].feature)).size,24);
for(let i=0;i<3;i++)assert.equal(new Set(waveSeven.map(id=>waveSevenMeta[id].names[i])).size,24);
const prior124=createHash('sha256');
const historicalGeometry=createHash('sha256');
assert.equal(new Set(newIds.map(k=>catalog[k].cut+':'+catalog[k].feature)).size,50);
assert.equal(new Set(newIds.map(k=>catalog[k].cut)).size,10);
assert.equal(new Set(newIds.map(k=>catalog[k].feature)).size,10);
for(let i=0;i<3;i++)assert.equal(new Set(newIds.map(k=>catalog[k].names[i])).size,50,'localized names must not duplicate');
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
 for(const look of [...oldCheck,...newIds,...waveFive,...waveSix,...waveSeven]){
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
  if(!waveSeven.includes(look))prior124.update(id+'|'+look+'|'+hash+'\n');
  if(!waveSix.includes(look)&&!waveSeven.includes(look))historicalGeometry.update(id+'|'+look+'|'+hash+'\n');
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
assert.equal(historicalGeometry.digest('hex'),'b9f8df59ea14239290831fcc81ba3e5b18051932b2a0bd5fa3f7b18cd8324fc3','all 100 established body meshes stay exactly the same across the shipped roster');
assert.equal(prior124.digest('hex'),'e229bd5d2a909927e5752dfa2a8f3e7015178c65c2c770eab84d6983007454b9','all 124 established body meshes stay exactly the same across the shipped roster');
console.log(`PASS ${checked} rigged replacements over ${m.ISLAND_HEROES.length} shipped GLBs, 24 wave-seven non-palette silhouettes, previous geometry exact, restored old costumes, no duplicate overlay.`);
