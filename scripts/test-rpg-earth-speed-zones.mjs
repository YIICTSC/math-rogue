import assert from 'node:assert/strict';
import {createServer} from 'vite';
const vite=await createServer({configFile:false,publicDir:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
try{
 const load=p=>vite.ssrLoadModule('/src/rpg/'+p+'.ts');
 const [engine,A,W,C,T,R,D,P]=await Promise.all(['engine','earthWorld/atlas','earthWorld/atlasWorld','earthWorld/atlasRuntime','earthWorld/atlasChunk','earthWorld/roadVehicle','earthWorld/roadDriving','earthWorld/roadVehiclePhysics'].map(load));
 const source={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
 const line=(id,x,z,xx,zz,tags)=>({type:'line',kind:'road',id,a:{x,z},b:{x:xx,z:zz},bounds:[Math.min(x,xx),Math.min(z,zz),Math.max(x,xx),Math.max(z,zz)],tags:{width:8,...tags}});
 const local=line(1,0,8.5,48,8.5,{highway:'residential'}),motor=line(2,48,8.5,176,8.5,{highway:'motorway'}),ramp=line(3,176,8.5,224,8.5,{highway:'motorway_link'});
 for(const quality of ['standard','light'])for(const reverse of [false,true])for(const kind of ['road','buggy']){
  const project=A.makeEarthProject('Speed zones',{lat:35.72,lon:140.34},1000,quality);
  const w=W.createEarthWorld(project,undefined,10_000),chunks=new C.EarthChunks(project);C.attachEarthChunks(w,chunks);
  // In both configurations the north/south deck crosses the east/west deck.
  const highAbove=line(10,24.5,0,24.5,15,{highway:'motorway',bridge:true,layer:1});
  const highBelow=line(11,90.5,0,90.5,15,{highway:'secondary',bridge:true,layer:1});
  const selectors=reverse?[highBelow,highAbove,ramp,motor,local]:[local,motor,ramp,highAbove,highBelow];
  for(let cx=0;cx<=14;cx++)chunks.put(await T.generateEarthChunk(project,cx,0,source,selectors,'ready',async()=>42));
  for(const [x,aboveClass,belowClass] of [[24,true,false],[90,false,true]]){
   const {chunk,index}=C.earthColumn(w,x,8),upper=chunk.deck[index],lower=chunk.roadBelow?.[index];
   assert(upper-lower>=3,'crossing has independent decks');
   assert.equal(D.earthRoadIsMotorway(w,{x:x+.5,y:upper,z:8.5}),aboveClass);
   assert.equal(D.earthRoadIsMotorway(w,{x:x+.5,y:lower,z:8.5}),belowClass);
   assert.equal(D.earthRoadIsMotorway(w,{x:x+.5,y:upper+1,z:8.5}),false);
  }
  assert.equal(D.earthRoadIsMotorway(w,{x:190.5,y:42,z:8.5}),false);
  assert.equal(D.earthRoadIsMotorway(w,{x:80.5,y:42,z:14.5}),false,'off the mainline');
  const flag=chunks.get(3,0).motorwayDecks;
  delete chunks.get(3,0).motorwayDecks;
  assert.equal(D.earthRoadIsMotorway(w,{x:55.5,y:42,z:8.5}),false,'missing or legacy classification falls back to 60');
  chunks.get(3,0).motorwayDecks=flag;
  assert(engine.addPlayer(w,'local','Driver'));w.hostId='local';w.started=true;w.creative=true;
  const p=w.players.local;p.x=3;p.y=8;p.position3D={x:3.5,y:42,z:8.5,surface2D:false,layered2D:false};
  w.roadVehicle=R.createRoadVehicle(w,p,10_000,kind);assert(w.roadVehicle);const car=w.roadVehicle;
  assert(R.boardRoadVehicle(w,p,car,10_000));car.heading=1;
  const speed=R.roadVehicleSpeedDisplay(car);
  let ordinary=0,motorway=0,rampSpeed=0,transition=false,advanceTicks=0;
  for(let time=10040;time<=26000;time+=40){
   const before=car.x;R.tickRoadVehicleDrive(w,p,1,0,false,time);
   assert(car.x-before<=.04*120/3.6+1e-7,'fixed-distance sweeps, no teleport');
   const fast=D.earthRoadIsMotorway(w,car);
   if(fast)motorway=Math.max(motorway,speed.read());else{
    assert(speed.read()<=60,'immediately cap on the receiving deck');
    if(car.x<40)ordinary=Math.max(ordinary,speed.read());
    if(car.x>184){transition=true;rampSpeed=Math.max(rampSpeed,speed.read());}
   }
   if(fast&&speed.read()===120)advanceTicks++;
   if(car.x>208)break;
  }
  assert.equal(ordinary,60);assert.equal(motorway,120);assert(advanceTicks>3,'maintains 120 with motion rather than a spurious meter sample');
  assert(transition);assert.equal(rampSpeed,60);
  assert(!JSON.stringify(car).includes('speed'));assert.equal(R.roadVehicleSpeedDisplay(R.restoreRoadVehicle(w,p,car,30_000)).read(),0);
  assert.equal(R.roadVehicleForwardLimit(w,car,'buggy'),P.ROAD_MAX_FORWARD_SPEED);
  assert.equal(R.roadVehicleForwardLimit(w,{x:91.5,y:42,z:14.5},'buggy'),P.BUGGY_MAX_FORWARD_SPEED);
  const deck=C.earthColumn(w,90,8);const upper=deck.chunk.deck[deck.index],lower=deck.chunk.roadBelow[deck.index];
  assert.equal(R.roadVehicleForwardLimit(w,{x:90.5,y:upper,z:8.5},'buggy'),P.ROAD_MAX_FORWARD_SPEED);
  assert.equal(R.roadVehicleForwardLimit(w,{x:90.5,y:lower,z:8.5},'buggy'),P.MOTORWAY_MAX_FORWARD_SPEED);
 }
 for(const rate of [0,8,60/3.6,120/3.6])for(const dt of [.016,.04,.08]){
  const count=P.roadVehicleSubsteps(dt,rate,P.MOTORWAY_MAX_FORWARD_SPEED);
  const move=P.roadVehiclePhysics(rate,0,1,1,false,dt/count,false,P.MOTORWAY_MAX_FORWARD_SPEED);
  assert(Math.hypot(move.dx,move.dz)<=.15);
 }
 assert(P.roadVehicleSubsteps(.04,60/3.6,P.MOTORWAY_MAX_FORWARD_SPEED)<P.roadVehicleSubsteps(.04,120/3.6,P.MOTORWAY_MAX_FORWARD_SPEED));
 console.log('PASS standard/light and order-independent stacked roads (coupe and buggy), motorway-only 120, 60 normal+links, 120→60 transition, bounded steps, no save velocity, and unchanged off-road cap');
}finally{await vite.close();}
