import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/islandSalonMesh';
export * from './src/mini-games/gakuro-island/islandSalonData';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
const f={x:.05,y:1.21,z:0,width:.5,height:.49,depth:.4};
const mesh=e.createSalonMesh();
const visible=()=>{const v=[];mesh.root.traverseVisible(o=>{if(o.isMesh)v.push(o);});return v;};
const signature=()=>visible().map(o=>[o.geometry.type,...o.position.toArray(),...o.scale.toArray(),o.rotation.z].join(',')).sort().join('|');
mesh.show({shape:'clip',tone:'mint'});assert.equal(visible().length,4);
assert.equal(e.salonHairColor({shape:'clip',tone:'mint'}),undefined,'legacy accessory does not dye hair');
assert.equal(e.salonHairColor({shape:'none',tone:'mint',dye:true}),e.HAIR_TONES.mint.hue);
assert.equal(e.salonHairColor({shape:'none',tone:'original',style:'bob'}),undefined);
const styles=new Set();
for(const style of e.HAIR_STYLE_IDS.filter(k=>k!=='original')){
 mesh.show({shape:'none',tone:'chestnut',style},f,{replaceVerified:false});
 assert.equal(visible().length,0,'never stack a new hairstyle over unsafe original hair');
 mesh.show({shape:'none',tone:'chestnut',style},f,{replaceVerified:true});
 const first=signature();assert(visible().length>=6);styles.add(first);
 mesh.show({shape:'none',tone:'night',style},f,{replaceVerified:true});
 assert.equal(signature(),first,'palette swaps are not extra shapes');
}
assert.equal(styles.size,e.HAIR_STYLE_IDS.length-1);
assert(styles.size>=26);
assert.equal(e.HAIR_TONE_IDS.length,30);
assert.deepEqual([...new Set(e.SALON_TONE_GROUPS.flatMap(g=>g.ids))].sort(),[...e.HAIR_TONE_IDS].sort());
assert.equal(new Set(e.HAIR_TONE_IDS.map(id=>e.HAIR_TONES[id].hue)).size,e.HAIR_TONE_IDS.length);
mesh.show({shape:'none',tone:'original',makeup:'rose'},f);
assert.equal(visible().length,3);
const colors=()=>visible().map(o=>o.material.color.getHex()).join(',');
const rose=colors();
const recipes=new Set(),surfaceFamilies=new Set();
for(const makeup of e.MAKEUP_LOOK_IDS.filter(k=>k!=='none')){
 const look={shape:'none',tone:'original',makeup};
 mesh.show(look,f);
 assert(visible().length>0);
 recipes.add(signature()+colors());
 surfaceFamilies.add(signature());
 assert.deepEqual(e.readHairLook(look),look);
}
assert.equal(recipes.size,20);
assert(surfaceFamilies.size>=14,'Makeup must vary placement and shape, not only swatch');
mesh.show({shape:'none',tone:'original',makeup:'stage'},f);
assert.notEqual(colors(),rose);
mesh.show();assert.equal(visible().length,0);
mesh.dispose();
console.log('PASS expanded distinct replacement hair silhouettes, guarded replacement, original-color/dye and legacy preservation, face makeup geometry and variants.');
