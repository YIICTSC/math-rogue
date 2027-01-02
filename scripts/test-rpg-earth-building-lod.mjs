import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {build} from 'esbuild';
const imports={A:'earthWorld/atlas',C:'earthWorld/atlasChunk',R:'earthWorld/atlasRuntime',M:'earthWorld/atlasMesh',V:'earthWorld/vectorAtlas',W:'earthWorld/atlasWorld',Wire:'earthWorld/atlasWire'};
const base='c2e00de036f86e7947b1c9994e44a96e578c4dfd';
let baseMesh=null;
try{baseMesh=execFileSync('git',['show',base+':src/rpg/earthWorld/atlasMesh.ts'],
 {encoding:'utf8',env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['ignore','pipe','ignore']});}
catch{console.log('INFO original revision absent; running all current-shape regressions without the historical A/B comparisons');}
const contents=Object.entries(imports).map(([k,p])=>`export * as ${k} from './src/rpg/${p}';`).join('')+"export * as Before from 'baseline-atlas-mesh';";
const bundle=await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',
 define:{'import.meta.env':'{}'},plugins:[{name:'original-atlas-mesh',setup(b){
  b.onResolve({filter:/^baseline-atlas-mesh$/},()=>({path:'before',namespace:'baseline'}));
  b.onLoad({filter:/^before$/,namespace:'baseline'},()=>({contents:baseMesh??'export const surfaceMesh=null;',resolveDir:process.cwd()+'/src/rpg/earthWorld',loader:'ts'}));
 }}]});
const {A,C,R,M,V,W,Wire,Before}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const raster={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
const rectangle=(l,f,r,b)=>[{x:l,z:f},{x:r,z:f},{x:r,z:b},{x:l,z:b},{x:l,z:f}];
const box=(id,l,f,r,b,tags,holes=[])=>({id,type:'area',kind:'building',tags,bounds:[l,f,r,b],rings:[rectangle(l,f,r,b),...holes]});
const faces=[
 box(1,1,1,2,2,{building:'house',height:4}),
 box(2,5,1,8,4,{building:'school',height:12}),
 box(3,9,1,12,4,{building:'public',height:9}),
 box(4,5,9,12,15,{building:'yes',height:7},[rectangle(7,10,10,13)]),
 box(5,14,5,18,8,{building:'apartments',height:13}),
];
const project=A.makeEarthProject('building geometry only',{lat:35.72,lon:140.34});
const generate=(p,cx,cz,shapes)=>C.generateEarthChunk(p,cx,cz,raster,shapes,'ready',async()=>42);
const setup=async(p,rows)=>{
 const w=W.createEarthWorld(p,undefined,0),store=new R.EarthChunks(p);
 for(const [cx,cz,shapes] of rows)store.put(await generate(p,cx,cz,shapes));
 R.attachEarthChunks(w,store);return {w,store};
};
function profile(mesh){
 const g=mesh.dry.geometry(),p=g.getAttribute('position'),roof=new Map();
 for(let i=0;i<p.count;i+=4){
  const xs=[0,1,2,3].map(j=>p.getX(i+j)),zs=[0,1,2,3].map(j=>p.getZ(i+j)),ys=[0,1,2,3].map(j=>p.getY(i+j));
  if(ys[0]<=42||ys.some(y=>y!==ys[0]))continue;
  for(let z=Math.ceil(Math.min(...zs)-.5);z+.5<Math.max(...zs);z++)
   for(let x=Math.ceil(Math.min(...xs)-.5);x+.5<Math.max(...xs);x++){
    const key=z*16+x;roof.set(key,Math.max(roof.get(key)??42,ys[0]));
   }
 }
 g.dispose();return {roof,faces:mesh.dry.faces+mesh.wet.faces};
}
const fixture=await setup(project,[[0,0,faces],[1,0,faces]]);
const c=fixture.store.get(0,0),beforePacket=new Wire.EarthChunkWriter().build(fixture.store,{x:0,z:0});
if(Before.surfaceMesh)assert.deepEqual(profile(M.surfaceMesh(fixture.w,c,1)),profile(Before.surfaceMesh(fixture.w,c,1)),'Near path is unmodified');
for(const step of [2,4]){
 const b=Before.surfaceMesh&&profile(Before.surfaceMesh(fixture.w,c,step)),a=profile(M.surfaceMesh(fixture.w,c,step));
 assert(!b?.roof.has(17),'Off-grid house is missing in the exact original build');
 assert(!b?.roof.has(21),'Off-grid school is missing in the exact original build');
 for(let i=0;i<256;i++){if(c.building[i])assert.equal(a.roof.get(i),c.roof[i]);else assert(!a.roof.has(i));}
 assert(!a.roof.has(11*16+8),'Open mapped courtyard remains open');
 assert.equal(a.roof.get(6*16+15),fixture.store.column(16,6).chunk.roof[6*16],'Across-chunk apartments retain adjacent height');
 assert(a.faces<265,'Far shell must remain bounded');
}
assert.deepEqual(new Wire.EarthChunkWriter().build(fixture.store,{x:0,z:0}),beforePacket);
const photo=await setup({...project,appearance:'photoreal'},[[0,0,faces],[1,0,faces]]);
for(const step of [1,2,4]){
 const mesh=M.surfaceMesh(photo.w,photo.store.get(0,0),step),geometry=mesh.dry.geometry();
 const info=geometry.getAttribute('photoInfo');
 assert.equal(info.count,geometry.getAttribute('position').count);
 const kinds=Array.from({length:info.count},(_,i)=>info.getX(i));
 assert(kinds.includes(1)&&kinds.includes(3)&&kinds.some(kind=>kind>=10),'Photo ground, roofs, and facades survive LOD changes');
 geometry.dispose();
}
const photoPacket=new Wire.EarthChunkWriter().build(photo.store,{x:0,z:0});
assert.deepEqual({...photoPacket,chunks:photoPacket.chunks.map(({photoBuildings,...row})=>row)},beforePacket,'Photoreal geometry does not change collision bytes');
console.log('PASS photoreal mesh attributes at three detail levels, terrain packets unchanged');
const shared=new R.EarthChunks(project);
assert(Wire.applyEarthChunks(shared,{x:0,z:0},beforePacket));
const received=W.createEarthWorld(project);R.attachEarthChunks(received,shared);
assert.deepEqual(profile(M.surfaceMesh(received,shared.get(0,0),4)),profile(M.surfaceMesh(fixture.w,c,4)));
fixture.w.voxels.edits['1,45,1']=null;
assert(!profile(M.surfaceMesh(fixture.w,c,4)).roof.has(17),'Removed roof is not re-created, even at a coarse LOD');
console.log('PASS house/school/public/unknown/courtyard/chunk seam, near geometry unchanged, receiver sends no new geometry metadata');

const pack=new URL('../scripts/fixtures/earth-vector-legacy/',import.meta.url),manifest=JSON.parse(await readFile(new URL('manifest.json',pack),'utf8'));
for(const id of ['narita','tomisato']){
 const [lat,lon]=manifest.regions.find(row=>row.id===id).center;
 const p=A.makeEarthProject('built-in '+id,{lat,lon});
 const vectors=new V.EarthVectorSource(p,async path=>new Uint8Array(await readFile(new URL(path.split('/').at(-1),pack))));
 const rows=[];
 for(let cz=-3;cz<=3;cz++)for(let cx=-3;cx<=3;cx++)rows.push([cx,cz,(await vectors.chunk(cx,cz)).features]);
 const {w,store}=await setup(p,rows);
 let mapped=0,old=0,now=0,oldFalse=0,afterFalse=0,nearFaces=0,coarseFaces=0,beforeFaces=0,beforeMs=0,afterMs=0;
 for(const tile of store.values()){
  const t0=performance.now(),b=Before.surfaceMesh&&profile(Before.surfaceMesh(w,tile,4)),t1=performance.now(),n=profile(M.surfaceMesh(w,tile,4));
  beforeMs+=t1-t0;afterMs+=performance.now()-t1;
  beforeFaces+=b?.faces??0;coarseFaces+=n.faces;nearFaces+=M.surfaceMesh(w,tile,1).dry.faces;
  for(let i=0;i<256;i++){
   const style=tile.building[i],height=tile.roof[i];
   if(style){mapped++;old+=Number(b?.roof.get(i)===height);now+=Number(n.roof.get(i)===height);}
   else {oldFalse+=Number(b?.roof.has(i));afterFalse+=Number(n.roof.has(i));}
  }
 }
 assert(mapped>50&&now===mapped);if(Before.surfaceMesh)assert(old<now);
 assert.equal(afterFalse,0,'No unmatched added building roofs');
 assert(coarseFaces<nearFaces*.6,'Reduced cost retained relative to exact near mesh');
 console.log(JSON.stringify({region:id,mappedRoofCells:mapped,previousExact:Before.surfaceMesh?old:null,currentExact:now,previousFalseRoofSamples:Before.surfaceMesh?oldFalse:null,currentFalseRoofSamples:afterFalse,nearFaces,previousFarFaces:Before.surfaceMesh?beforeFaces:null,currentFarFaces:coarseFaces,meshAndProbePreviousMs:Before.surfaceMesh?Math.round(beforeMs):null,meshAndProbeCurrentMs:Math.round(afterMs)}));
}
