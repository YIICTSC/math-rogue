import assert from 'node:assert/strict';
import {build} from 'esbuild';

const imports={A:'earthWorld/atlas',C:'earthWorld/atlasChunk',R:'earthWorld/atlasRuntime',W:'earthWorld/atlasWorld',
 M:'earthWorld/atlasDesign',T:'earthWorld/atlasWire',V:'voxel',L:'worldLandscape',S:'worldSave'};
const contents=Object.entries(imports).map(([name,file])=>`export * as ${name} from './src/rpg/${file}';`).join('');
const bundle=await build({stdin:{contents,resolveDir:process.cwd()},write:false,bundle:true,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const {A,C,R,W,M,T,V,L}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const origin={lat:35.72,lon:140.34};
const old=A.makeEarthProject('normal',origin);
const human=A.makeEarthProject('real',origin,4000,'standard','creative','real');
assert.equal(old.scale,undefined);
assert.equal(A.readEarthProject(JSON.parse(JSON.stringify(human))).scale,'real');
assert.equal(A.readEarthProject({...human,scale:'standard'}).scale,undefined);
assert.equal(A.readEarthProject({...human,scale:7}),undefined);
const point={lat:origin.lat,lon:origin.lon+.001};
assert.deepEqual(A.earthXY(old,point),A.earthXY(human,point));
assert.equal(L.WORLD_SCALE.playerHeight,1.78);
assert.equal(L.WORLD_SCALE.block,1);
const rect=(id,l,f,r,b,tags)=>({id,type:'area',kind:'building',tags,bounds:[l,f,r,b],rings:[[{x:l,z:f},{x:r,z:f},{x:r,z:b},{x:l,z:b},{x:l,z:f}]]});
const shapes=[
 rect(1,1,1,6,5,{building:'house','building:levels':2,'roof:shape':'flat'}),
 rect(2,7,1,12,6,{building:'school',height:'23 m','roof:shape':'flat'}),
 rect(3,1,8,6,15,{building:'warehouse',height:9,min_height:3,'roof:shape':'flat'}),
 rect(4,8,8,14,15,{building:'house',height:6,'roof:shape':'flat'}),
];
const raster={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
const make=p=>C.generateEarthChunk(p,0,0,raster,shapes,'ready',async()=>42);
const a=await make(old),b=await make(human);
assert.deepEqual(a.heights,b.heights);
assert.deepEqual(a.deck,b.deck);
assert.deepEqual(a.building,b.building);
assert.equal(b.roof[2*16+8]-b.base[2*16+8],23,'measured school height dominates defaults');
assert.equal(b.roof[10*16+4],51,'total mapped height is above ground, not above a raised base');
assert.equal(a.roof[10*16+4],54,'normal retains its older interpretation');
assert.equal(M.earthHumanBuildingEnvelope({building:'school','building:levels':3},2,NaN,0,NaN).total,11);
assert.equal(M.earthHumanBuildingEnvelope({building:'garage'},4,NaN,0,NaN).total,3);
const world=W.createEarthWorld(human),store=new R.EarthChunks(human);
store.put(b);R.attachEarthChunks(world,store);
const ix=14*16+11;
assert(b.walls[ix]&C.EarthWalls.entry);
assert.equal(V.blockAt(world,11,42,14),null);
assert.equal(V.blockAt(world,11,43,14),null);
assert.notEqual(V.blockAt(world,11,44,14),null);
assert(V.bodyClear(world,11,14,42),'1.78 m player can pass 2 m entrance');
assert(!(b.walls[ix-1]&C.EarthWalls.entry),'new aperture is 1 m wide');
const receiver=new R.EarthChunks(human);
assert(T.applyEarthChunks(receiver,{x:0,z:0},new T.EarthChunkWriter().build(store,{x:0,z:0})));
assert.deepEqual(receiver.get(0,0).roof,b.roof);
assert.deepEqual(receiver.get(0,0).walls,b.walls);
console.log('PASS default/real settings and round trip, unchanged map distances and terrain, measured height and elevated part, 1.78 m player clears preserved 2 m entrance, online chunk parity');
