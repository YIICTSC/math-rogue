import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/islandSalonHairWaveThree';
export * from './src/mini-games/gakuro-island/islandSalonCreativeMarks';
export * from './src/mini-games/gakuro-island/islandSalonData';
export * from './src/mini-games/gakuro-island/islandSalonHeroParts';
export * from './src/three/islandGarmentParts';
export {ISLAND_HEROES} from './src/mini-games/gakuro-island/islandHeroes';
export {default as roles} from './src/three/wardrobeParts.json';
export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export {Box3,BoxGeometry,Group,Mesh,MeshLambertMaterial,SphereGeometry,Vector3} from 'three';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
globalThis.self??=globalThis;
const ids=Object.keys(m.SALON_HAIR_WAVE_THREE_NAMES),makeups=Object.keys(m.SALON_CREATIVE_MAKEUP);
const assets=process.env.ISLAND_WARDROBE_ASSETS??'public/models/sports-wardrobe';
assert.equal(ids.length,10);assert.equal(makeups.length,8);
const fingerprints=new Set(),extents=new Map();
const cube=new m.BoxGeometry(),round=new m.SphereGeometry(.5,10,7),material=new m.MeshLambertMaterial();
for(const id of ids){
 const g=new m.Group();
 m.buildSalonHairWaveThree(key=>{assert.equal(key,id);return g;},(root,_tone,x,y,z,w,h,d,r=0,smooth=false)=>{
  assert([x,y,z,w,h,d,r].every(Number.isFinite)&&Math.min(w,h,d)>0);
  const mesh=new m.Mesh(smooth?round:cube,material);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.rotation.z=r;root.add(mesh);
 },id);
 assert(g.children.length>=7&&g.children.length<=23,id);
 const geometry=g.children.map(o=>[o.geometry.type,...o.position.toArray(),...o.scale.toArray(),o.rotation.z].join(',')).sort().join('|');
 assert(!fingerprints.has(geometry));fingerprints.add(geometry);
 const whole=new m.Box3().setFromObject(g,true);extents.set(id,whole);
 assert(whole.min.y>=-.95&&whole.max.y<=.91&&whole.max.x<=.79&&whole.min.x>=-.79,id);
 for(const mesh of g.children){
  const box=new m.Box3().setFromObject(mesh,true);
  // The eye/mouth region is untouched by any new hair solids at the front plane.
  assert(!(box.min.x<.31&&box.max.x>-.31&&box.min.y<.18&&box.max.y>-.29&&box.max.z>=.50),id+' blocks face center '+JSON.stringify(box));
 }
}
assert(extents.get('singleBraid').min.z<extents.get('angledBob').min.z-.18);
assert(extents.get('lowPigtails').min.y<extents.get('featherShag').min.y-.22);
assert(extents.get('skyPompadour').max.y>extents.get('angledBob').max.y+.15);
cube.dispose();round.dispose();material.dispose();
const markprints=new Set(Object.values(m.SALON_MARK_GEOMETRY).map(x=>JSON.stringify(x)));
assert.equal(markprints.size,8);
for(const pieces of Object.values(m.SALON_MARK_GEOMETRY))for(const [x,y,w,h] of pieces){
 assert(x-Math.max(w,h)/2>.25&&x+Math.max(w,h)/2<=.50&&y<0&&y>=-.15);
}
const roleNames=(body)=>new Set(Array.from(body.geometry.index.array).map(i=>m.roles[String(Math.round(body.geometry.getAttribute('_part').getX(i)))]));
const combinations=Math.max(ids.length,makeups.length);
let cases=0;
for(const {id} of m.ISLAND_HEROES){
 const b=await readFile(`${assets}/${id}.glb`);
 const {scene}=await new m.GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 let body;scene.traverse(o=>{if(o.geometry?.getAttribute('_part')&&o.isSkinnedMesh)body=o;});assert(body,id);
 const head=body.skeleton.bones.find(o=>o.name==='head');assert(head,id);
 const parts=m.createIslandSalonHeroParts();
 for(let k=0;k<combinations;k++){
  const style=ids[k],makeup=makeups[k%makeups.length],look={shape:'none',tone:'aurora',style,makeup,dye:true};
  m.applyIslandGarment(scene,'nightWatchDuster');
  assert(parts.apply(scene,look));assert.deepEqual(m.readHairLook(look),look);
  const visible=new Map();head.traverseVisible(o=>{if(o.name)visible.set(o.name,o);});
  const hair=visible.get('IslandSalonHair:'+style),marks=visible.get('IslandSalonMark:'+m.SALON_CREATIVE_MAKEUP[makeup].mark);
  assert(hair&&marks&&hair.parent.parent===marks.parent.parent.parent&&hair.parent.parent.parent.parent===head,id+': real head attachment');
  const names=roleNames(body);
  assert(![...names].some(k=>m.isIslandSalonHairPart(k)),id+': old hair overlays new');
  assert(['face','hands'].every(k=>names.has(k)),id+': identity lost');
  assert(body.children.some(o=>o.userData.islandGarment),id+': original clothing selection lost');
  const shape=new m.Box3().setFromObject(hair,true);assert(!shape.isEmpty());
  assert.equal(marks.children.length,2*m.SALON_MARK_GEOMETRY[m.SALON_CREATIVE_MAKEUP[makeup].mark].length);
  cases++;
 }
 m.applyIslandGarment(scene);assert(parts.apply(scene,m.SALON_NATURAL));
 assert(roleNames(body).has('hair_cap'),id+': original style not restored');
 parts.dispose();m.disposeIslandGarment(scene);assert(!head.getObjectByName('IslandSalonHair:'+ids[0]));
}
console.log(`PASS ${cases} genuine head-rig combinations, unique hair and pigment geometry, face and selected garment retained, original hair restored.`);
