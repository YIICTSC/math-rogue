import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {build} from 'esbuild';

const archived='docs/frontier-renewal/work-intake/20261230-m6-mirror/m6-cast-original.webp';
const current='public/sprites/frontier-quarter/hero-actions/m6/cast.webp';
const sha=b=>createHash('sha256').update(b).digest('hex');
const before=readFileSync(archived),after=readFileSync(current);
assert.equal(sha(before),'0402ecc9f2e7fc929f442230b264dbc4cc5183338d24f93ed058bd7a4e100c66','original physical atlas remains unchanged');
assert.equal(sha(after),'2c47e72ac2301fd65e4454714d8d57b547004a76afe61238d0e9bcfdcce3fdc7','known exact derived atlas');
const a=await sharp(before).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const b=await sharp(after).ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([a.info.width,a.info.height,a.info.channels],[1024,1024,4]);assert.deepEqual([b.info.width,b.info.height,b.info.channels],[256,1024,4]);
const sourceRows=[3,0,2,3],size=256,sourceColumn=2;
for(let d=0;d<4;d++)for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const sx=d===0?size-1-x:x;
  const si=((sourceRows[d]*size+y)*1024+sourceColumn*size+sx)*4;
  const di=((d*size+y)*256+x)*4;
  for(let c=0;c<4;c++)assert.equal(b.data[di+c],a.data[si+c],'decoded pixel differs: '+[d,x,y,c].join(','));
}
const {outputFiles}=await build({entryPoints:['src/mini-games/school-trpg/adventure/heroActionArt.ts'],bundle:true,write:false,format:'esm'});
const {HERO_ACTION_ATLASES,heroActionDirectionAvailable,heroActionPhysicalRow}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const cast=HERO_ACTION_ATLASES.m6.cast;
assert.equal(cast.sha256,sha(after));assert.deepEqual(cast.frames,[100]);
assert.deepEqual([0,1,2,3].map(d=>heroActionDirectionAvailable(cast,d)),[true,true,true,true]);assert.deepEqual([0,1,2,3].map(d=>heroActionPhysicalRow(cast,d)),[0,1,2,3]);
assert.deepEqual(cast.feet.map(r=>r[0].map(n=>n*256)),[[255-122,238],[96,238],[161,238],[122,238]],'exact original and reflected ground anchor');
console.log('PASS original three contacts exact RGBA, missing NE exact horizontal reflection, 4 facing records and ground anchors');
