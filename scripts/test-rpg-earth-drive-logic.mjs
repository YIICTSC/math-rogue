import assert from 'node:assert/strict';
import {createServer} from 'vite';
const vite=await createServer({publicDir:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
try{
 const load=p=>vite.ssrLoadModule('/src/rpg/'+p+'.ts');
 const [engine,atlas,worldApi,chunksApi,chunkApi,R]=await Promise.all(['engine','earthWorld/atlas','earthWorld/atlasWorld','earthWorld/atlasRuntime','earthWorld/atlasChunk','earthWorld/roadVehicle'].map(load));
 const project=atlas.makeEarthProject('Drive test',{lat:35.72,lon:140.34});
 const w=worldApi.createEarthWorld(project,undefined,10000);
 const terrain=new chunksApi.EarthChunks(project),source={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
 const line=(id,x,z,toX,toZ)=>({type:'line',kind:'road',id,a:{x,z},b:{x:toX,z:toZ},bounds:[x,z,toX,toZ],tags:{highway:'residential',width:1}});
 const roads=[line(1,0,8.5,48,8.5),line(2,15.5,8.5,15.5,30)];
 for(let cx=0;cx<=2;cx++)for(let cz=0;cz<=1;cz++)terrain.put(await chunkApi.generateEarthChunk(project,cx,cz,source,roads,'ready',async()=>42));
 chunksApi.attachEarthChunks(w,terrain);assert(engine.addPlayer(w,'local','Driver'));w.hostId='local';w.started=true;w.creative=true;
 const p=w.players.local;
 function onboard(x,z,now,heading=1){
   p.x=x;p.y=z;p.position3D={x:x+.5,y:42,z:z+.5,surface2D:false,layered2D:false};
   w.roadVehicle=R.createRoadVehicle(w,p,now);
   assert(w.roadVehicle);
   assert(R.boardRoadVehicle(w,p,w.roadVehicle,now));
   w.roadVehicle.heading=heading;
   return w.roadVehicle;
 }
 function advance(start,duration,throttle=1,steer=0,brake=false){
   for(let now=start;now<=start+duration;now+=R.ROAD_VEHICLE_INPUT_MS)R.tickRoadVehicleDrive(w,p,throttle,steer,brake,now);
 }
 const c=onboard(4,8,20000);
 advance(20005,500);
 assert(c.x>4.5);
 const early=c.x;
 advance(20530,800);
 assert(c.x-early>=4);
 const pose0=R.roadVehiclePose(c,c.lastStep);
 const pose1=R.roadVehiclePose(c,c.lastStep+60);
 assert(pose0.x===c.x-1&&pose1.x>pose0.x&&pose1.x<c.x,'Smooth render stays within the actual validated step');
 const copy=structuredClone(c);R.copyRoadVehiclePresentation(c,copy);
 assert.equal(R.roadVehiclePose(copy,c.lastStep+60).x,pose1.x,'Render snapshot preserves transition outside saved data');
 assert.equal(R.roadVehiclePose(copy,c.lastStep+60,true).x,c.x);
 const before=c.x;
 advance(21355,950,0);
 assert(c.x>before&&c.x-before<=4);
 const coast=c.x;
 advance(22330,550,0);
 assert.equal(c.x,coast);
 advance(22905,900,-1);
 assert(c.x<coast&&c.heading===1,'Reverse preserves heading');
 const stop=c.x;
 advance(23830,500,-1,0,true);
 assert.equal(c.x,stop);
 assert.equal(R.roadVehiclePose(JSON.parse(JSON.stringify(c)),c.lastStep).x,c.x,'No motion is serialized');
 const turn=onboard(15,8,26000);
 advance(26025,600,1,1);
 assert.equal(turn.heading,2);
 assert(turn.z>8.5&&turn.x===15.5);
 const wall=onboard(21,8,28000);w.voxels.edits['23,42,8']='brick';
 advance(28025,2200);
 assert.equal(wall.x,22.5,'Every step checks obstruction, even at full throttle');
 assert.equal(p.position3D.x,22.5);
 console.log('PASS: acceleration, coasting, reverse, steering, braking, render interpolation and obstacle protection');
}finally{await vite.close();}
