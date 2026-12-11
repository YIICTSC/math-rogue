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
 // Synthetic transport crossing and two DEM raster defects, not Tomisato survey data.
 const crossing=line(3,[13.5,-12],[13.5,19],{highway:'secondary',width:5});
 const a=line(1,[-14,7.5],[27,7.5],{highway:'motorway',width:10,bridge:true,layer:1});
 const b=line(2,[27,7.5],[85,7.5],{highway:'motorway',width:10});
 const shapes=[a,b,crossing];
 const terrain=(x,z)=>{
  x=Math.floor(x);z=Math.floor(z);
  if(x>=46&&x<=48&&z>=5&&z<=9)return -11;
  if(x>=59&&x<=64&&z>=3&&z<=11)return 16;
  if(x>=5&&x<=8&&z>=4&&z<=10)return 13;
  return 5;
 };
 for(const quality of ['standard','light'])for(const reverse of [false,true]){
  const p={...project,quality},w=worldApi.createEarthWorld(p),store=new runtime.EarthChunks(p);runtime.attachEarthChunks(w,store);
  for(let cz=-1;cz<2;cz++)for(let cx=-1;cx<6;cx++){
   const surface=Int16Array.from({length:256},(_,i)=>terrain(cx*16+i%16,cz*16+Math.floor(i/16)));
   store.put(await chunk.generateEarthChunk(p,cx,cz,{heights:surface,sources:new Uint8Array(256).fill(1),failures:0},
    reverse?[...shapes].reverse():shapes,'ready',async ({x,z})=>terrain(x,z)));
  }
  const walk=(point,dx,dz,n)=>{
   const walked=[point.y];
   for(let j=0;j<n;j++){
    const step=drive.earthRoadDriveStep(w,point,dx,dz,'road');
    assert(step.ok,JSON.stringify({quality,reverse,point,dx,dz,step}));
    point=step.point;walked.push(point.y);
   }
   return {point,walked};
  };
  const start={x:.5,y:10,z:7.5};
  const outbound=walk(start,1,0,79);
  assert.equal(outbound.point.y,5);
  assert(outbound.walked.every((y,i,ys)=>i===0||y<=ys[i-1]),'A locally flat viaduct approach must not rise and fall with ground artifacts');
  assert.deepEqual(walk(outbound.point,-1,0,79).point,start);
  assert.equal(walk({x:13.5,y:5,z:.5},0,1,14).point.y,5);
 }
 // A real abrupt bank spread across multiple chunks cannot become a wall
 // where pre-existing segments meet, including a change in positive layer.
 const high=line(10,[-90,7.5],[0,7.5],{highway:'motorway',width:10,bridge:true,layer:2});
 const raised=line(11,[0,7.5],[42,7.5],{highway:'motorway',width:10,bridge:true,layer:1});
 const level=line(12,[42,7.5],[112,7.5],{highway:'motorway',width:10});
 const source=(x)=>x<4?5:25;
 const w=worldApi.createEarthWorld(project),store=new runtime.EarthChunks(project);runtime.attachEarthChunks(w,store);
 for(let cx=-6;cx<7;cx++){
  const d={heights:Int16Array.from({length:256},(_,i)=>source(cx*16+i%16)),sources:new Uint8Array(256).fill(1),failures:0};
  let batch=0;
  store.put(await chunk.generateEarthChunk(project,cx,0,d,[high,raised,level],'ready',async({x})=>source(x),false,
    async points=>{batch++;assert(points.length<400);return points.map(({x})=>source(x));}));
  assert.equal(batch,1);
 }
 let point={x:-83.5,y:15,z:7.5};
 for(let t=0;t<184;t++){
  const step=drive.earthRoadDriveStep(w,point,1,0,'road');
  assert(step.ok,JSON.stringify({where:'compound hill/layer',point,step}));
  point=step.point;
 }
 assert.equal(point.y,25);
 // Untagged narrow transverse toll roof spanning several expressway
 // lanes is inferred, but an ordinary building overlapping a road isn't.
 const polygon=(id,l,f,r,b)=>({type:'area',kind:'building',id,
  bounds:[l,f,r,b],rings:[[{x:l,z:f},{x:r,z:f},{x:r,z:b},{x:l,z:b},{x:l,z:f}]],tags:{building:'yes','earth:vector-id':'buildings:'+id}});
 const shelter=polygon(90,12,0,21,50);
 const building=polygon(91,25,2,35,13);
 const fast=[line(92,[-10,7.5],[52,7.5],{highway:'motorway',width:9}),line(93,[-10,24.5],[52,24.5],{highway:'motorway',width:9})];
 for(const quality of ['standard','light']){
  const p={...project,quality},w=worldApi.createEarthWorld(p),store=new runtime.EarthChunks(p);runtime.attachEarthChunks(w,store);
  const terrain={heights:new Int16Array(256).fill(5),sources:new Uint8Array(256).fill(1),failures:0};
  for(const z of [0,1])for(const x of [0,1,2])store.put(await chunk.generateEarthChunk(p,x,z,terrain,
    [...fast,shelter,building],'ready',async()=>5));
  for(const z of [7,24])for(const kind of ['road','buggy']){
   const cell=runtime.earthColumn(w,16,z),i=cell.index;
   assert.equal(cell.chunk.building[i],1);
   assert.equal(voxel.floorAt(w,16,z,5,5),5);
   assert(voxel.bodyClear(w,16,z,5,7));
   assert(voxel.blockAt(w,16,cell.chunk.roof[i]-1,z),'roof remains solid above lane');
   let point={x:8.5,y:5,z:z+.5};
   for(let n=0;n<13;n++){
    const move=drive.earthRoadDriveStep(w,point,1,0,kind);assert(move.ok,JSON.stringify({point,move,kind}));point=move.point;
   }
  }
  for(const kind of ['road','buggy']) assert(!drive.earthRoadParkingPoint(w,{x:28.5,y:5,z:7.5},kind),'not a canopy: an ordinary mapped building remains solid');
 }
 // Preserve the actual lower road when independent raster estimates
 // reduce a positively tagged, crossing bridge to less than car clearance.
 const over=line(97,[13.5,-6],[13.5,20],{highway:'busway',bridge:'yes',width:3});
 const lower=line(98,[-6,7.5],[27,7.5],{highway:'motorway',width:8});
 for(const order of [[over,lower],[lower,over]]){
  const p=project,w=worldApi.createEarthWorld(p),store=new runtime.EarthChunks(p);runtime.attachEarthChunks(w,store);
  const terr=(x)=>x>=12&&x<=14?3:5;
  for(let cx=0;cx<=1;cx++){
   const d={heights:Int16Array.from({length:256},(_,i)=>terr(cx*16+i%16)),sources:new Uint8Array(256).fill(1),failures:0};
   store.put(await chunk.generateEarthChunk(p,cx,0,d,order,'ready',async({x})=>terr(Math.floor(x))));
  }
  const c=runtime.earthColumn(w,13,7);
  assert.equal(c.chunk.roadBelow[c.index],5);
  assert(c.chunk.deck[c.index]>=9);
  assert(voxel.bodyClear(w,13,7,5,7));
  let at={x:8.5,y:5,z:7.5};
  for(let n=0;n<14;n++){
   const move=drive.earthRoadDriveStep(w,at,1,0);assert(move.ok,JSON.stringify({at,move}));at=move.point;
  }
  const start=runtime.earthColumn(w,13,0);
  at={x:13.5,y:start.chunk.deck[start.index],z:.5};
  for(let n=0;n<15;n++){
   const move=drive.earthRoadDriveStep(w,at,0,1);assert(move.ok,JSON.stringify({above:true,at,move}));at=move.point;
  }
 }
 console.log('PASS mapped low-clearance bridge preserves lower motorway and actual vehicle collision, both source orders');
 console.log('PASS thin transverse canopy keeps roof and physical road opening, ordinary building remains blocked');
 console.log('PASS continuous compound terrain step/layer joint with one elevation batch per chunk');
 console.log('PASS DEM peak/trench suppression, deck gradient across chunk/way seams, both drive directions and retained underpass');
}finally{await vite.close();}
