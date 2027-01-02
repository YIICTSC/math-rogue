import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
const names={A:'atlas',C:'atlasChunk',G:'photoGeometry',M:'atlasMesh',R:'atlasRuntime',W:'atlasWorld',Wire:'atlasWire',V:'vectorAtlas'};
const contents=Object.entries(names).map(([k,p])=>`export * as ${k} from './src/rpg/earthWorld/${p}';`).join('');
const bundle=await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const {A,C,G,M,R,W,Wire,V}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const project={...A.makeEarthProject('Actual outline QA',{lat:35.7268,lon:140.3431}),appearance:'photoreal',scale:'real'};
const raster=(cx=0,cz=0)=>({heights:Int16Array.from({length:256},(_,i)=>42+Math.floor((cx*16+i%16)/4)),sources:new Uint8Array(256).fill(2),failures:0});
const box=(id,points,tags,holes=[])=>({id,type:'area',kind:'building',tags,bounds:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],rings:[points,...holes].map(r=>r.map(([x,z])=>({x,z})))});
const shapes=[box(1,[[11.25,2.2],[21.6,5.4],[18.1,12.3],[9,9.1]],{building:'house',height:8,'roof:shape':'gabled'}),
 box(2,[[1.1,2.2],[7.6,2.5],[7.3,11.8],[.6,11.3]],{building:'school',height:12,'roof:shape':'flat'},[[[2.5,5.1],[5.5,5.2],[5.2,8.5],[2.4,8.3]]])];
const mk=async(p,features=shapes)=>{
 const w=W.createEarthWorld(p),store=new R.EarthChunks(p);
 for(let cz=-1;cz<=1;cz++)for(let cx=-1;cx<=1;cx++)store.put(await C.generateEarthChunk(p,cx,cz,raster(cx,cz),features,'ready',async()=>42));
 R.attachEarthChunks(w,store);return {w,store};
};
const {w,store}=await mk(project);
const plain=await mk({...project,appearance:undefined});
const photoPackets=new Wire.EarthChunkWriter().build(store,{x:0,z:0});
const standardPackets=new Wire.EarthChunkWriter().build(plain.store,{x:0,z:0});
assert.deepEqual({...photoPackets,chunks:photoPackets.chunks.map(({photoBuildings,...rest})=>rest)},standardPackets);
const received=new R.EarthChunks(project);
assert(Wire.applyEarthChunks(received,{x:0,z:0},photoPackets));
assert.deepEqual(received.get(0,0).photoBuildings,store.get(0,0).photoBuildings);
const bad=structuredClone(photoPackets);bad.chunks[0].photoBuildings=[{rings:[[[-9999,0],[0,0],[1,1]]],cells:[0],base:42,total:8,pitch:0,shape:'flat',style:1}];
assert(Wire.applyEarthChunks(received,{x:0,z:0},bad));assert.equal(received.get(bad.chunks[0].cx,bad.chunks[0].cz).photoBuildings,undefined);
const footprint=store.get(0,0).photoBuildings?.find(x=>x.style===2);
assert(footprint,'courtyard polygon preserved');
const triangleArea=tri=>Math.abs((tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[1][1]-tri[0][1])*(tri[2][0]-tri[0][0]))/2;
const ringArea=p=>Math.abs(p.reduce((sum,a,i)=>sum+a[0]*p[(i+1)%p.length][1]-a[1]*p[(i+1)%p.length][0],0))/2;
assert(Math.abs(G.photoRoofTriangles(footprint).reduce((s,t)=>s+triangleArea(t),0)-(ringArea(footprint.rings[0])-ringArea(footprint.rings[1])))<1e-4);
const a=store.get(0,0).photoBuildings?.find(x=>x.style===1),b=store.get(1,0).photoBuildings?.find(x=>x.style===1);
assert(a&&b,'rotated house survives across chunk seam');
assert(JSON.stringify(store.get(0,0).photoBuildings).length<=7000);
assert(M.photoGroundHeight(w,7.75,14.5,43)>43,'feet follow the rendered continuous slope');
assert.equal(M.photoGroundHeight(w,7.75,14.5,48),48,'jump/raised feet unchanged');
const ra=G.photoRoofTriangles(a),rb=G.photoRoofTriangles(b);
assert(ra.some(t=>t.some(p=>Math.abs(p[0]-16)<1e-6))&&rb.some(t=>t.some(p=>Math.abs(p[0])<1e-6)));
for(const z of [5,6,7,8,9])assert(Math.abs(G.photoRoof(a,16,z)-G.photoRoof(b,0,z))<1e-7);
assert(G.photoWallEdges(a).some(([p,q])=>Math.abs(p[0]-q[0])>1e-5&&Math.abs(p[1]-q[1])>1e-5),'non-axis-aligned walls');
const posStats=(c,step)=>{const m=M.surfaceMesh(w,c,step),g=m.dry.geometry(),p=g.getAttribute('position'),r=g.getAttribute('photoInfo');let diagonal=0,fractional=0;for(let i=0;i<p.count;i++)if(r.getX(i)>=10&&(Math.abs(p.getX(i)%1)>.001||Math.abs(p.getZ(i)%1)>.001))diagonal++;else if(r.getX(i)===1&&Math.abs(p.getY(i)%1)>.001)fractional++;g.dispose();return {diagonal,fractional,exact:m.exactBuildings,faces:m.dry.faces};};
for(const step of [1,2,4]){const stats=posStats(store.get(0,0),step);assert(stats.diagonal>0&&stats.fractional>0&&stats.exact>0,JSON.stringify(stats));}
w.voxels.edits['2,42,3']=null;w.voxels.revision++;assert.equal(M.surfaceMesh(w,store.get(0,0),1).exactBuildings,0);
const realPack=new URL('../scripts/fixtures/earth-vector-legacy/',import.meta.url),manifest=JSON.parse(await readFile(new URL('manifest.json',realPack),'utf8'));
for(const id of ['tomisato','narita']){
 const [lat,lon]=manifest.regions.find(r=>r.id===id).center;
 const p={...A.makeEarthProject(id,{lat,lon}),appearance:'photoreal',scale:'real'};
 const vectors=new V.EarthVectorSource(p,async path=>new Uint8Array(await readFile(new URL(path.split('/').at(-1),realPack))));
 const w=W.createEarthWorld(p),s=new R.EarthChunks(p);
 for(let cz=-3;cz<=3;cz++)for(let cx=-3;cx<=3;cx++){
  const data=await vectors.chunk(cx,cz);s.put(await C.generateEarthChunk(p,cx,cz,{heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0},data.features,data.state,async()=>42));
 }
 R.attachEarthChunks(w,s);let mapped=0,exact=0;for(const c of s.values()){mapped+=c.building.filter(Boolean).length;exact+=M.surfaceMesh(w,c,2).exactBuildings;}
 assert(mapped>50&&exact>mapped*.35,JSON.stringify({id,mapped,exact}));
 console.log('Real OSM geographic footprint mesh:',JSON.stringify({id,mapped,exact}));
}
console.log('PASS diagonal real vector footprints, courtyard, roof seam, slopes at each LOD, optional wire validation, editing fallback; standard collision bytes unchanged');
