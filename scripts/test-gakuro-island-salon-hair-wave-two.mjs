import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Box3,BoxGeometry,Group,Mesh,MeshLambertMaterial,SphereGeometry,Vector3} from 'three';
const {outputFiles:[bundle]}=await build({stdin:{
 contents:"export * from './src/mini-games/gakuro-island/islandSalonHairWaveTwo';",resolveDir:process.cwd(),
},bundle:true,write:false,format:'esm',platform:'node'});
const {SALON_HAIR_WAVE_TWO_NAMES,buildSalonHairWaveTwo}=await import('data:text/javascript;base64,'+Buffer.from(bundle.text).toString('base64'));
const variants=new Map(),records=new Map(),cube=new BoxGeometry(),round=new SphereGeometry(.5,10,7),color=new MeshLambertMaterial();
buildSalonHairWaveTwo(id=>{
 assert(!variants.has(id));const g=new Group();variants.set(id,g);records.set(g,[]);return g;
},(g,_shade,x,y,z,w,h,d,r=0,smooth=false)=>{
 assert([x,y,z,w,h,d,r].every(Number.isFinite));assert(w>0&&h>0&&d>0);
 records.get(g).push([x,y,z,w,h,d,r,smooth].join(','));
 const m=new Mesh(smooth?round:cube,color);m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=r;g.add(m);
});
assert.deepEqual([...variants.keys()].sort(),Object.keys(SALON_HAIR_WAVE_TWO_NAMES).sort());
assert.equal(variants.size,10);
const signatures=new Set(),bounds=new Map();
for(const [id,g] of variants){
 const names=SALON_HAIR_WAVE_TWO_NAMES[id];assert.equal(names.length,3);assert(names.every(n=>n.trim().length>=2));
 const pieces=records.get(g);assert(pieces.length>=7&&pieces.length<=23,id+' bounded mesh count');
 signatures.add(pieces.slice().sort().join('|'));
 const b=new Box3().setFromObject(g,true),size=b.getSize(new Vector3());
 assert(size.x>=1&&size.x<=1.74&&size.y>=.55&&size.y<=1.99&&size.z>=1&&size.z<=1.65,id+' bounded shape');
 assert(b.min.y>=-.93&&b.max.y<=.88,id+' head-relative range');
 bounds.set(id,b);
}
assert.equal(signatures.size,10,'no palette-only variants');
assert(bounds.get('twinBraids').min.y<bounds.get('bluntLob').min.y-.18,'hanging braids extend past the blunt shoulder cut');
assert(bounds.get('lowChignon').min.z<bounds.get('pixie').min.z-.17,'low bun rises from the back');
assert(bounds.get('highQuiff').max.y>bounds.get('centerPart').max.y+.15,'tall quiff rises above center part');
assert(bounds.get('sideTail').max.x>-bounds.get('sideTail').min.x+.16,'side ponytail is asymmetric');
cube.dispose();round.dispose();color.dispose();
console.log('PASS 10 palette-independent salon silhouettes, finite and bounded face-relative geometry, all 3 labels and no duplicate IDs.');
