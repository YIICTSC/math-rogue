import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/islandPathGeometry3d';
 export * from './src/mini-games/gakuro-island/islandPathCatalog';
 export * from './src/mini-games/gakuro-island/islandPathPatterns';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
assert.deepEqual(m.PATH_STYLE_IDS,['stone','wood','brick','dirt','seaglass','sproutMosaic']);
assert.equal(m.PATH_STYLES.stone.color,'#a4a9af');assert.equal(m.PATH_STYLES.wood.color,'#ad7c53');
assert.equal(m.PATH_STYLES.stone.material,'stone');assert.equal(m.PATH_STYLES.wood.material,'wood');
for(const style of ['brick','dirt','seaglass','sproutMosaic']){
 const low=m.createPathPatternGeometry(style,true),normal=m.createPathPatternGeometry(style,false);
 assert.equal(low.index.count,36);assert(normal.index.count>36&&normal.index.count<200);
 normal.computeBoundingBox();
 const b=normal.boundingBox;
 assert(b.min.y>=0&&b.max.y<=.039501);
 assert(Math.abs(b.max.x-.45)<1e-6&&Math.abs(b.min.x+.45)<1e-6);
 assert(Math.abs(b.max.z-.45)<1e-6&&Math.abs(b.min.z+.45)<1e-6);
 const colors=normal.getAttribute('color');
 assert(colors.count===normal.getAttribute('position').count);
 assert(new Set(Array.from({length:colors.count},(_,i)=>[colors.getX(i),colors.getY(i),colors.getZ(i)].join(','))).size>=4);
 low.dispose();normal.dispose();
}
assert.equal(m.pathRotation('brick',5,8),0);
assert.notEqual(m.pathRotation('dirt',5,8),m.pathRotation('dirt',6,8));
console.log('PASS new path geometry: standard tile footprint and height, production and light paints, old rules and shared patterns');
