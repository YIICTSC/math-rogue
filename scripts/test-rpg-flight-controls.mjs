import assert from 'node:assert/strict';
import {createServer} from 'vite';
const loader=await createServer({publicDir:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
try{
 const load=path=>loader.ssrLoadModule('/src/rpg/'+path+'.ts');
 const [input,atlas,chunk,runtime,worldApi,engine]=await Promise.all(['flightInput','earthWorld/atlas','earthWorld/atlasChunk','earthWorld/atlasRuntime','earthWorld/atlasWorld','engine'].map(load));
 const tap=new input.ForwardFlightTap();
 assert.equal(tap.update(true,100),false);assert.equal(tap.update(true,150),false);tap.update(false,180);
 assert.equal(tap.update(true,250),true);assert.equal(tap.update(true,900),true);assert.equal(tap.update(false,910),false);
 assert.equal(tap.update(true,920),false);tap.update(false,930);assert.equal(tap.update(true,1400),false);tap.reset();assert.equal(tap.active,false);
 // A separate Space tracker must not share the forward dash state; repeats are not new edges.
 const space=new input.ForwardFlightTap();assert.equal(space.update(true,10),false);assert.equal(space.update(true,30),false);assert.equal(space.update(true,500),false);space.update(false,510);assert.equal(space.update(true,520),false);space.update(false,530);assert.equal(space.update(true,600),true);assert.equal(tap.active,false);space.update(false,610);assert.equal(space.active,false);space.reset();assert.equal(space.update(true,650),false);
 const project=atlas.makeEarthProject('Flight test',{lat:35.7,lon:140.3});
 const w=worldApi.createEarthWorld(project,undefined,10000),tiles=new runtime.EarthChunks(project);
 const source={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
 for(let cx=62;cx<=63;cx++)tiles.put(await chunk.generateEarthChunk(project,cx,0,source,[],'ready',async()=>42));
 runtime.attachEarthChunks(w,tiles);assert.ok(engine.addPlayer(w,'pilot','Pilot'));w.hostId='pilot';w.started=true;
 const p=w.players.pilot;p.position3D={x:1000.5,y:50,z:8.5,surface2D:false,layered2D:true};p.x=1000;p.y=8;p.lastMove=0;
 const act=(action,now)=>engine.applyAction(w,p.id,action,now);
 assert.equal(act({type:'voxel-creative-flight'},20000),true);
 for(let i=0;i<5;i++)assert.equal(act({type:'voxel-jump'},20100+i*65),true);
 assert.ok(Math.abs(p.position3D.y-51.2)<1e-8);assert.equal(act({type:'voxel-dive'},20365),false,'Cooldown');
 assert.equal(act({type:'voxel-dive'},20500),true);
 assert.equal(act({type:'voxel-move',dx:.64,dy:0},20600),false,'Fast movement must explicitly request flight dash');
 assert.equal(act({type:'voxel-move',dx:.64,dy:0,flightDash:true},20700),true);
 assert.ok(Math.abs(p.position3D.x-1001.14)<1e-8);assert.equal(p.x,1001);
 assert.equal(act({type:'move',dx:1,dy:0,flightDash:true},20900),true);assert.equal(p.x,1003);
 w.voxels.edits['1004,50,8']='brick';w.voxels.edits['1004,51,8']='brick';
 assert.equal(act({type:'move',dx:1,dy:0,flightDash:true},21100),false,'Dash must not skip a wall');
 assert.equal(p.x,1003);
 p.position3D={x:1023.5,y:50,z:8.5,surface2D:false,layered2D:true};p.x=1023;
 assert.equal(act({type:'voxel-move',dx:.8,dy:0,flightDash:true},21300),false,'Unloaded chunk blocks dash');
 console.log('PASS: tap edge detection, smooth flight altitude, dash, cooldown, 2D/3D coordinates, swept collision, unloaded chunk');
}finally{await loader.close();}
