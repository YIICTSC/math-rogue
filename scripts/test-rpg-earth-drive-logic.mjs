import assert from 'node:assert/strict';
import {createServer} from 'vite';
const vite=await createServer({publicDir:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
try{
 const load=p=>vite.ssrLoadModule('/src/rpg/'+p+'.ts');
 const [engine,atlas,worldApi,chunksApi,chunkApi,R,P]=await Promise.all(['engine','earthWorld/atlas','earthWorld/atlasWorld','earthWorld/atlasRuntime','earthWorld/atlasChunk','earthWorld/roadVehicle','earthWorld/roadVehiclePhysics'].map(load));
 const project=atlas.makeEarthProject('Drive test',{lat:35.72,lon:140.34});
 const w=worldApi.createEarthWorld(project,undefined,10000);
 const terrain=new chunksApi.EarthChunks(project),source={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
 const line=(id,x,z,toX,toZ)=>({type:'line',kind:'road',id,a:{x,z},b:{x:toX,z:toZ},bounds:[x,z,toX,toZ],tags:{highway:'residential',width:1}});
 const roads=[line(1,0,8.5,48,8.5),line(2,15.5,8.5,15.5,30),
  {...line(3,0,24.5,48,24.5),tags:{highway:'residential',width:18}}];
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
 function advance(start,duration,throttle=1,steer=0,brake=false,ms=R.ROAD_VEHICLE_INPUT_MS){
   for(let now=start;now<=start+duration;now+=ms)R.tickRoadVehicleDrive(w,p,throttle,steer,brake,now);
 }
 const c=onboard(4,8,20000);
 advance(20005,500);
 assert(c.x>4.5);
 const early=c.x;
 advance(20530,800);
 assert(c.x-early>=4);
 const pose0=R.roadVehiclePose(c,c.lastStep);
 const pose1=R.roadVehiclePose(c,c.lastStep+20);
 assert(pose0.x<c.x&&pose1.x>pose0.x&&pose1.x<=c.x,'Smooth render stays within the actual validated step');
 const copy=structuredClone(c);R.copyRoadVehiclePresentation(c,copy);
 assert.equal(R.roadVehiclePose(copy,c.lastStep+20).x,pose1.x,'Render snapshot preserves transition outside saved data');
 assert.equal(R.roadVehiclePose(copy,c.lastStep+20,true).x,c.x);
 const before=c.x;
 advance(21355,1060,0);
 assert(c.x>before&&c.x-before<=5);
 const coast=c.x;
 advance(22450,450,0);
 assert.equal(c.x,coast);
 advance(22905,900,-1);
 assert(c.x<coast&&c.heading===1,'Reverse preserves heading');
 const stop=c.x;
 advance(23830,500,-1,0,true);
 assert(c.x<stop&&stop-c.x<1,'Brake slows a moving car rapidly without teleporting it');
 const braked=c.x;
 advance(24350,250,-1,0,true);assert.equal(c.x,braked,'Held brake suppresses acceleration');
 assert.equal(R.roadVehiclePose(JSON.parse(JSON.stringify(c)),c.lastStep).x,c.x,'No motion is serialized');
 const restored=R.restoreRoadVehicle(w,p,JSON.parse(JSON.stringify(c)),24500);
 assert.equal(restored.x,c.x);assert.equal(restored.yaw,c.yaw);assert.equal(restored.riderId,p.id);
 const old={...c,x:Math.floor(c.x)+.5,z:Math.floor(c.z)+.5};delete old.yaw;
 assert(R.restoreRoadVehicle(w,p,old,24500));
 assert(!R.restoreRoadVehicle(w,p,{...c,yaw:8},24500));
 const turn=onboard(14,24,26000);
 let unwrapped=turn.heading,oldYaw=unwrapped,mixedAxes=false;
 const first={x:turn.x,z:turn.z};
 for(let now=26040;now<34000;now+=40){
    R.tickRoadVehicleDrive(w,p,.27,1,false,now);
    const yaw=turn.yaw??turn.heading,sweep=P.roadYawDifference(oldYaw,yaw);
    assert(Math.abs(sweep)<.1,'No 90-degree yaw jumps');
    unwrapped+=sweep;oldYaw=yaw;
    if(Math.abs(turn.x-first.x)>.35&&Math.abs(turn.z-first.z)>.35)mixedAxes=true;
 }
 assert(unwrapped>5,'continuous right stick can make a full 360° turn');
 assert(mixedAxes,'vehicle takes non-cardinal arcs');
 const wall=onboard(21,8,35000);w.voxels.edits['23,42,8']='brick';
 advance(35040,2200);
 assert(wall.x>=22&&wall.x<23,'Full throttle cannot cross an obstacle');
 assert.equal(p.position3D.x,wall.x);
 assert(R.exitRoadVehicle(w,p,wall,37300),'Park from a fractional coordinate');
 assert.equal(p.position3D.x,Math.floor(p.position3D.x)+.5);
 const flush=onboard(4,8,38000);
 advance(38040,350);
 const last=flush.x;
 assert(!R.tickRoadVehicleDrive(w,p,0,0,false,42000),'Background gap clears momentum without input');
 assert.equal(flush.x,last);
 const resumed=onboard(4,8,43000);
 assert(R.steerRoadVehicle(w,p,resumed,1,0,true,43200),'Legacy 2D route uses cardinal steps');
 assert.equal(resumed.x,5.5);assert.equal(resumed.z,8.5);
 // Similar displacement and yaw with equivalent 25/60 Hz schedules.
 const sample=(ms,start)=>{
  const v=onboard(13,24,start);
  advance(start+1,1200,.21,.35,false,ms);
  return {x:v.x,z:v.z,yaw:v.yaw};
 };
 const a=sample(40,45000), b=sample(17,48000);
 assert(Math.hypot(a.x-b.x,a.z-b.z)<.15);
 assert(Math.abs(P.roadYawDifference(a.yaw,b.yaw))<.06);
 const low=P.roadVehiclePhysics(2,0,.25,1,false,1/120);
 const high=P.roadVehiclePhysics(8,0,1,1,false,1/120);
 assert(low.yaw>high.yaw,'Low-speed steering is sharper than high-speed steering');
 // Full speed on a clear segment: actual position, shared HUD snapshot, and stop without a world revision.
 const rapid=onboard(4,24,52000),clone=structuredClone(rapid);
 R.copyRoadVehiclePresentation(rapid,clone);
 const speed=R.roadVehicleSpeedDisplay(clone),values=[];
 const off=speed.subscribe(()=>values.push(speed.read()));
 assert.equal(speed.read(),0);
 advance(52040,1320);
 assert.equal(speed.read(),60,'The actual local-road pace is 60 km/h');
 const full=rapid.x;
 advance(53400,400);
 assert(rapid.x-full>=6.65,'On a clear straight the car truly travels at the higher speed');
 w.voxels.edits['31,42,24']='brick';
 advance(53840,1170);
 assert(rapid.x<31&&rapid.x>=30,'Full-speed swept movement cannot tunnel through a wall');
 assert.equal(speed.read(),0,'A sustained throttle at a wall does not claim forward speed');
 advance(55075,340,-1);
 assert(speed.read()<0,'Reverse speed is signed');
 R.stopRoadVehicleDrive(rapid);
 assert.equal(speed.read(),0,'Stop/blur clears even an unchanged presentation snapshot');
 assert(values.some(v=>v===60)&&values.some(v=>v<0)&&values.at(-1)===0);
 off();
 assert(!JSON.stringify(rapid).includes('speed'),'Car speed is never in a world save');
 for(const steer of [-1,0,1]){
  const sweep=P.roadVehiclePhysics(P.ROAD_MAX_FORWARD_SPEED,0,1,steer,false,P.MAX_ROAD_SUBSTEP);
  assert(Math.hypot(sweep.dx,sweep.dz)<=.15,'Maximum steering step remains inside the collision slice limit');
 }
 let v=0,distance=0;
 for(let frame=0;frame<240;frame++)v=P.roadVehiclePhysics(v,0,1,0,false,P.MAX_ROAD_SUBSTEP).speed;
 assert.equal(v,P.ROAD_MAX_FORWARD_SPEED);
 for(let frame=0;frame<240;frame++){const p=P.roadVehiclePhysics(v,0,0,0,false,P.MAX_ROAD_SUBSTEP);v=p.speed;distance-=p.dz;}
 assert.equal(v,0);assert(distance>2&&distance<5,'Coasts after release without sliding across many cells');
 console.log('PASS: acceleration, coasting, reverse, steering, braking, render interpolation 360°, frame rates, restoration and obstacle protection');
}finally{await vite.close();}
