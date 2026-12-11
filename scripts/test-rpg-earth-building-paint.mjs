import assert from 'node:assert/strict';
import {build} from 'esbuild';
const contents=Object.entries({A:'atlas',C:'atlasChunk',M:'atlasMesh',R:'atlasRuntime',W:'atlasWire',E:'atlasWorld',P:'buildingPaint'}).
 map(([name,file])=>`export * as ${name} from './src/rpg/earthWorld/${file}';`).join('');
const bundle=await build({stdin:{contents,resolveDir:process.cwd()},write:false,bundle:true,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const {A,C,M,R,W,E,P}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const box=(id,l,f,r,b,tags)=>({id,type:'area',kind:'building',bounds:[l,f,r,b],
 tags,rings:[[{x:l,z:f},{x:r,z:f},{x:r,z:b},{x:l,z:b},{x:l,z:f}]]});
const project=A.makeEarthProject('building paint',{lat:35.72,lon:140.34});
const raster={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
const homes=Array.from({length:40},(_,i)=>box(i,0,0,4,4,{building:'yes','earth:vector-id':'buildings:'+i}));
assert(new Set(homes.map(s=>P.buildingPaint(s,1)[0])).size>=7);
const mapColor=box(44,13,3,20,10,{building:'house',height:8,'building:colour':'#104e60','roof:colour':'#000'});
const school=box(45,3,4,9,10,{building:'school',height:8});
const shop=box(46,3,11,9,15,{building:'yes',shop:'bakery',height:8});
const base=box(47,10,11,16,15,{building:'school',height:6,'plateau:building':'combined','building:colour':'#845a72'});
const part=box(48,12,11,16,15,{building:'yes',height:10,'plateau:building':'combined'});
const shapes=[mapColor,school,shop,base,part];
const store=new R.EarthChunks(project);
for(const x of [0,1])store.put(await C.generateEarthChunk(project,x,0,raster,shapes,'ready',async()=>42));
const left=store.get(0,0);
const right=store.get(1,0);
const wall=(c,i)=>P.earthPaintCss(c.paint[i*2]);
const equalColor=(x,z)=>{const row=store.column(x,z);return wall(row.chunk,row.index)};
assert.equal(equalColor(15,5),'#104e60');
assert.equal(equalColor(16,5),'#104e60');
assert.equal(C.earthColumnColor(left,5*16+15),'#000000');
assert.equal(C.earthColumnColor(right,5*16),'#000000');
assert.notEqual(equalColor(4,5),equalColor(4,12),'school and bakery must use different palettes');
assert.equal(equalColor(11,12),equalColor(13,12),'parts with a shared parent use the same facade');
const world=E.createEarthWorld(project);R.attachEarthChunks(world,store);
const assertGeometry=(chunk,receiver)=>{for(const step of [1,4]){
 const {dry}=M.surfaceMesh(receiver,chunk,step);const g=dry.geometry(),color=g.getAttribute('color');
 assert(Array.from({length:color.count},(_,i)=>color.getX(i)+color.getY(i)+color.getZ(i)).some(value=>value===0),'explicit black roof must reach the renderer');
 g.dispose();
}};
assertGeometry(left,world);
const packet=new W.EarthChunkWriter().build(store,{x:0,z:0});
assert(packet.chunks[0].paint);
const remote=new R.EarthChunks(project);
assert(W.applyEarthChunks(remote,{x:0,z:0},packet));
assert.deepEqual(remote.get(0,0).paint,left.paint);
assert.deepEqual(remote.get(1,0).paint,right.paint);
const remoteWorld=E.createEarthWorld(project);R.attachEarthChunks(remoteWorld,remote);
assertGeometry(remote.get(0,0),remoteWorld);
for(const mode of ['missing','bad']){
 const previous=structuredClone(packet);
 for(const chunk of previous.chunks)if(mode==='missing')delete chunk.paint;else chunk.paint='!'.repeat(chunk.paint.length);
 const legacy=new R.EarthChunks(project);assert(W.applyEarthChunks(legacy,{x:0,z:0},previous));
 assert.deepEqual(legacy.get(0,0).roof,left.roof);assert(!legacy.get(0,0).paint);
}
assert.equal(C.naturalEarthBlock(left,5*16+15,15,left.roof[5*16+15]-1,5,project),'darkplank');
console.log('PASS varied residences, school and shop, mapped colors, part/chunk continuity, near/far, legacy packets and unchanged roof block');
