import assert from 'node:assert/strict';
import {createServer} from 'vite';

const vite=await createServer({publicDir:false,optimizeDeps:{noDiscovery:true,include:[]},
 server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
try{
 const load=p=>vite.ssrLoadModule('/src/rpg/'+p+'.ts');
 const [atlas,chunk,runtime,worldApi,drive,voxel,grades,wire,mesh,raster]=await Promise.all([
  'earthWorld/atlas','earthWorld/atlasChunk','earthWorld/atlasRuntime','earthWorld/atlasWorld','earthWorld/roadDriving',
  'voxel','earthWorld/expresswayGrades','earthWorld/atlasWire','earthWorld/atlasMesh','earthWorld/rasterAtlas'].map(load));
 const project=atlas.makeEarthProject('Mapped expressway topology QA',{lat:35.75,lon:140.38},1000);
 const line=(id,a,b,tags)=>({type:'line',kind:'road',id,a:{x:a[0],z:a[1]},b:{x:b[0],z:b[1]},
  bounds:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],tags});
 const freeway=(id,a,b)=>line(id,a,b,{highway:'motorway',bridge:true,layer:1,width:10});
 const upper=[freeway(1,[-12,7.5],[36.5,7.5]),freeway(2,[36.5,7.5],[68,7.5])];
 const road=line(3,[13.5,-12],[13.5,29],{highway:'residential',width:5});
 const access=line(4,[20,38.5],[36.5,38.5],{highway:'secondary',width:6});
 const rampA=line(5,[36.5,7.5],[36.5,21.5],{highway:'motorway_link',bridge:true,width:5});
 const rampB=line(6,[36.5,21.5],[36.5,38.5],{highway:'motorway','earth:ramp':true,width:5});
 const fake=line(7,[53.5,-12],[53.5,25],{highway:'motorway_link',width:4});
 const shapes=[...upper,road,access,rampA,rampB,fake],profile=grades.earthInterchangeProfiles(shapes);
 assert.equal(profile.size,2,'A geometric crossing is not a graph connection');
 assert.equal(grades.earthInterchangeRise(rampA,profile.get(rampA),36.5,7.5),5);
 assert.equal(grades.earthInterchangeRise(rampB,profile.get(rampB),36.5,38.5),0);
 assert.equal(grades.earthJunctionHalo(shapes,[0,0,1,1]),0);
 async function generate(p,cx,cz,v){
  return chunk.generateEarthChunk(p,cx,cz,{heights:new Int16Array(256).fill(5),sources:new Uint8Array(256).fill(1),failures:0},v,'ready',async()=>5);
 }
 for(const quality of ['standard','light']){
  const p={...project,quality},w=worldApi.createEarthWorld(p),store=new runtime.EarthChunks(p);runtime.attachEarthChunks(w,store);
  for(let cz=-1;cz<3;cz++)for(let cx=-1;cx<4;cx++)store.put(await generate(p,cx,cz,shapes));
  const columns=runtime.earthColumn(w,13,7),i=columns.index;
  assert.equal(columns.chunk.roadBelow[i],5);assert.equal(columns.chunk.deck[i],10);
  assert.equal(voxel.floorAt(w,13,7,5,5),5);assert.equal(voxel.floorAt(w,13,7,10,10),10);
  assert.equal(voxel.bodyClear(w,13,7,5,7),true);
  const walk=(from,dx,dz,steps,kind='road')=>{
   for(let j=0;j<steps;j++){
    const step=drive.earthRoadDriveStep(w,from,dx,dz,kind);
    assert(step.ok,JSON.stringify({quality,from,dx,dz,step}));from=step.point;
   }
   return from;
  };
  for(const kind of ['road','buggy']){
   assert.equal(walk({x:13.5,y:5,z:.5},0,1,16,kind).y,5,'Car can pass underneath');
   assert.equal(walk({x:4.5,y:10,z:7.5},1,0,21,kind).y,10,'Car can pass over');
  }
  const landed=walk({x:36.5,y:10,z:7.5},0,1,31);
  assert.deepEqual(landed,{x:36.5,y:5,z:38.5});
  assert.deepEqual(walk(landed,0,-1,31),{x:36.5,y:10,z:7.5});
  assert.equal(walk(landed,-1,0,10).y,5);
  assert.equal(drive.earthRoadParkingPoint(w,{x:13.5,y:5,z:7.5})?.y,5);
  assert.equal(drive.earthRoadParkingPoint(w,{x:13.5,y:10,z:7.5})?.y,10);
  const reverse=await generate(p,0,0,[...shapes].reverse());
  assert.equal(reverse.roadBelow[i],5);assert.equal(reverse.deck[i],10);
  const remote=new runtime.EarthChunks(p),pack=new wire.EarthChunkWriter().build(store,{x:13.5,z:7.5});
  assert(pack.chunks.find(c=>c.cx===0&&c.cz===0)?.roadBelow);
  assert.equal(wire.applyEarthChunks(remote,{x:13.5,z:7.5},pack),true);
  assert.equal(remote.get(0,0).roadBelow[i],5,'online preserves underpass');
  const malformed=new runtime.EarthChunks(p);
  const invalid={...pack,chunks:pack.chunks.map(c=>({...c,roadBelow:'bad'}))};
  assert.equal(wire.applyEarthChunks(malformed,{x:13.5,z:7.5},invalid),true);
  assert.equal(malformed.get(0,0).roadBelow,undefined,'optional malformed layer keeps existing terrain');
  const geometry=mesh.surfaceMesh(w,columns.chunk,1);
  assert(geometry,'layered mapped mesh built');
 }
 console.log('PASS both decks and parking, reciprocal connected IC, cross-chunk transition, normal+light, remote optional layer');
}finally{await vite.close();}
