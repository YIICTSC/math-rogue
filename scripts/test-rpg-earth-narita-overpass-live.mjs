import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

const ns=['atlas','atlasChunk','atlasRuntime','atlasWorld','roadDriving','vectorAtlas','rasterAtlas'];
const imports=ns.map(name=>"export * as "+name+" from './src/rpg/earthWorld/"+name+".ts';").join('\n');
const modules=await build({stdin:{contents:imports+"\n export * as voxel from './src/rpg/voxel.ts';",resolveDir:process.cwd()},bundle:true,write:false,define:{'import.meta.env':'{}'},format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(modules.outputFiles[0].text).toString('base64'));
const junction=process.env.NARITA_AIRPORT_JUNCTION==='1';
const p=m.atlas.makeEarthProject('東関東自動車道の立体交差',junction?{lat:35.77805,lon:140.34168}:{lat:35.7662303,lon:140.3275712},1000,'standard');
const data=JSON.parse(gunzipSync(await readFile(process.env.NARITA_VECTOR_PACK||'scripts/fixtures/earth-vector-legacy/narita.geojson.gz')));
const index=new m.vectorAtlas.VectorIndex(p,data);
const w=m.atlasWorld.createEarthWorld(p),store=new m.atlasRuntime.EarthChunks(p);
m.atlasRuntime.attachEarthChunks(w,store);
const exec=promisify(execFile),cache=new Map(),controller=new AbortController();
const fetcher=async(input)=>{
 const url=String(input);
 if(!cache.has(url))cache.set(url,exec('curl',['-fLsS','--max-time','18',url],{encoding:'buffer',maxBuffer:4<<20})
  .then(r=>new Response(new Uint8Array(r.stdout),{status:200}),()=>new Response('',{status:404})));
 return (await cache.get(url)).clone();
};
const raster=new m.rasterAtlas.EarthRasterSource(controller.signal,false,undefined,fetcher),read=new Map();
const shapes=index.query([-192,-192,192,192]);
for(let z=junction?-9:-3;z<=(junction?9:3);z++)for(let x=junction?-9:-3;x<=(junction?9:3);x++)read.set(x+','+z,raster.sample(p,x,z,controller.signal));
const region=await Promise.all([...read.entries()].map(async ([key,data])=>[key,await data]));
const recorded=new Map(region);
console.log('DEM source codes', [...new Set(region.flatMap(([,r])=>[...r.sources]))]);
const raw=({x,z})=>{const at=m.atlas.earthChunkAt(x,z);const n=recorded.get(at.cx+','+at.cz)?.heights[at.index];return n===m.rasterAtlas.MISSING_HEIGHT?undefined:n;};
for(let z=junction?-9:-3;z<=(junction?9:3);z++)for(let x=junction?-9:-3;x<=(junction?9:3);x++)store.put(await m.atlasChunk.generateEarthChunk(p,x,z,recorded.get(x+','+z),shapes,'ready',async q=>raw(q)));
if(!junction){
const cells=[];
for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){const c=m.atlasRuntime.earthColumn(w,x,z);
 const y=c.chunk.roadBelow?.[c.index]??m.rasterAtlas.MISSING_HEIGHT,d=c.chunk.deck[c.index];
 if(y!==m.rasterAtlas.MISSING_HEIGHT)cells.push({x,z,ground:y,deck:d});
}
assert(cells.length,'mapped stacked cells');
const good=cells.filter(({x,z,ground,deck})=>
 m.roadDriving.earthRoadParkingPoint(w,{x:x+.5,y:ground,z:z+.5})&&m.roadDriving.earthRoadParkingPoint(w,{x:x+.5,y:deck,z:z+.5}));
assert(good.length>=2,JSON.stringify(cells));
let passes=0;
for(const {x,z,ground,deck} of good)for(const y of [ground,deck])
 if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>m.roadDriving.earthRoadDriveStep(w,{x:x+.5,y,z:z+.5},dx,dz).ok))passes++;
assert(passes>=good.length);
}
const geo=([lon,lat])=>m.atlas.earthXY(p,{lat,lon});
const place=(pt,level)=>{
 const picks=[];
 for(let x=Math.floor(pt.x)-4;x<=Math.floor(pt.x)+4;x++)for(let z=Math.floor(pt.z)-4;z<=Math.floor(pt.z)+4;z++){
  const c=m.atlasRuntime.earthColumn(w,x,z);if(!c)continue;
  const {chunk,index}=c,y=level==='surface'?chunk.heights[index]:chunk.deck[index];
  if(level==='deck'&&y-chunk.heights[index]<3)continue;
  if(level==='surface'&&y!==chunk.deck[index]&&y!==chunk.roadBelow?.[index])continue;
  const park=m.roadDriving.earthRoadParkingPoint(w,{x:x+.5,y,z:z+.5});
  if(park)picks.push({park,dist:Math.hypot(x+.5-pt.x,z+.5-pt.z)});
 }
 return picks.sort((a,b)=>a.dist-b.dist)[0]?.park;
};
const key=v=>[v.x,v.y,v.z].join(',');
function travel(a,b,raised){
 if(!a||!b)return null;
 const queue=[{p:a,done:0,crossed:false}],seen=new Set([key(a)]);
 for(const {p:v,done,crossed} of queue){
  if(key(v)===key(b)&&crossed)return done;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const plan=m.roadDriving.earthRoadDriveStep(w,v,dx,dz);if(!plan.ok)continue;
   const q=plan.point,id=key(q);
   const c=m.atlasRuntime.earthColumn(w,q.x,q.z),h=c.chunk.heights[c.index];
   if(!junction&&(raised?(q.y-h<3):q.y!==h))continue;
   const visited=crossed||Math.abs(q.x)<=4&&Math.abs(q.z)<=4;
   const tagged=id+':'+visited;
   if(seen.has(tagged))continue;seen.add(tagged);queue.push({p:q,done:done+1,crossed:visited});
  }
 }
}
if(junction){
 const point=(x,z)=>place(geo([x,z]),'surface');
 const a=point(140.34093,35.77703),b=point(140.34165,35.77812);
 const distance=travel(a,b,false),inverse=travel(b,a,false);
 console.log('Narita airport link',a,b,distance,inverse);
 assert(distance&&inverse,'mapped ramp can be entered and exited');
}else{
const surface=[geo([140.32763,35.76611]),geo([140.32750,35.76637])].map(v=>place(v,'surface'));
const viaduct=[geo([140.32747,35.76616]),geo([140.32782,35.76641])].map(v=>place(v,'deck'));
for(const [name,route] of [['surface',surface],['viaduct',viaduct]]){
 const a=travel(route[0],route[1],name==='viaduct'),b=travel(route[1],route[0],name==='viaduct');
 console.log(name,route,a,b);assert(a&&b,name+' has a vehicle-valid route across the mapped crossing, both ways');
}
console.log('PASS Narita real expressway crossing');
}
