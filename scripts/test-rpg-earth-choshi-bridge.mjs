import {createServer} from 'vite';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const vrt=await createServer({configFile:false,publicDir:false,server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'});
const load=n=>vrt.ssrLoadModule('/src/rpg/'+n+'.ts');
const ac=new AbortController();
try{
const [A,R,V,S,T,W,D,B]=await Promise.all(['earthWorld/atlas','earthWorld/rasterAtlas','earthWorld/vectorAtlas','earthWorld/atlasStream','earthWorld/atlasRuntime','earthWorld/atlasWorld','earthWorld/roadDriving','voxel'].map(load));
const intersects=(shape,[l,f,r,b])=>shape.bounds[0]<=r&&shape.bounds[2]>=l&&shape.bounds[1]<=b&&shape.bounds[3]>=f;
// Recorded stages of the actual application's map providers, not a flat height mock.
const real=JSON.parse(await fs.readFile(process.env.RPG_CHOSHI_FIXTURE||
 new URL('./fixtures/earth-choshi-bridge.json',import.meta.url),'utf8'));
const baseline=process.env.RPG_CHOSHI_EXPECT_BLOCKED==='1';
for(const entry of real.cases){
 {
  const {left,right,front,back,selected,dem}=entry;
  const project=real.p;
  const w=W.createEarthWorld(project,undefined,1000),storage=new T.EarthChunks(project);
  T.attachEarthChunks(w,storage);
  const loadProject=project;
  const empty=new TextEncoder().encode(JSON.stringify({version:1,source:{name:'Choshi fixture'},regions:[]}));
  const vectors=new V.EarthVectorSource(loadProject,async()=>empty,undefined,false,undefined,{
    bytes:0,chunk:async bounds=>({state:'ready',features:selected.filter(s=>intersects(s,bounds))}),
  });
  const demStore={bytes:0,sample:async (_p,x,z)=>({heights:Int16Array.from(dem[x+','+z]??Array(256).fill(R.MISSING_HEIGHT)),sources:new Uint8Array(256).fill(2),failures:0})};
  const dataset=new S.EarthDataset(loadProject,demStore,vectors,ac.signal);
  const builds=[];for(let z=front;z<back;z++)for(let x=left;x<right;x++)builds.push(dataset.load(x,z,ac.signal).then(c=>storage.put(c)));
  await Promise.all(builds);
  const waypoint=g=>{
    const p=A.earthXY(project,g);
    let best;
    for(let x=Math.floor(p.x)-3;x<=Math.floor(p.x)+3;x++)for(let z=Math.floor(p.z)-3;z<=Math.floor(p.z)+3;z++){
     const col=T.earthColumn(w,x,z),distance=Math.hypot(p.x-x-.5,p.z-z-.5);
     if(!col)continue;const y=col.chunk.deck[col.index];
     const point=D.earthRoadParkingPoint(w,{x:x+.5,y,z:z+.5});
     if(point&&(!best||distance<best.distance))best={point,distance};
    }
    assert(best,JSON.stringify(entry.source));return best.point;
  };
  const route=(from,to)=>{
    const key=p=>p.x+','+p.z;
    const queue=[{point:from,steps:0}],visited=new Set([key(from)]);
    for(const {point,steps} of queue){
     if(key(point)===key(to))return steps;
     for(const [dx,dz] of [[1,0],[-1,0],[0,-1],[0,1]]){
      const next=D.earthRoadDriveStep(w,point,dx,dz);
      if(!next.ok||visited.has(key(next.point)))continue;
      assert.equal(B.floorAt(w,next.point.x,next.point.z,next.point.y,next.point.y),next.point.y);
      visited.add(key(next.point));queue.push({point:next.point,steps:steps+1});
     }
    }
  };
  const from=waypoint(entry.source),to=waypoint(entry.target);
  const a=route(from,to),b=route(to,from);
  console.log(entry.id,baseline?'before':'after',from,to,a,b);
  if(baseline)assert(!a&&!b,'Unpatched road must reproduce the gap');
  else assert(a&&b,'Both directions must have a vehicle-valid route');
 }
}
}finally{await vrt.close();}
