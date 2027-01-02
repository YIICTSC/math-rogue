import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {createServer} from 'vite';

const loader=await createServer({publicDir:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
try {
  const load=path=>loader.ssrLoadModule('/src/rpg/'+path+'.ts');
  const [atlas,terrain,chunk,stream,runtime,vectors,engine,worldApi,voxels,wire,program,compiler,saves]=await Promise.all([
    'earthWorld/atlas','earthWorld/rasterAtlas','earthWorld/atlasChunk','earthWorld/atlasStream',
    'earthWorld/atlasRuntime','earthWorld/vectorAtlas','engine','earthWorld/atlasWorld','voxel','earthWorld/atlasWire',
    'codeLab/program','codeLab/worldApi','worldSave',
  ].map(load));

  const demo=vectors.EARTH_DEMOS[0];
  const project=atlas.makeEarthProject('Tomisato test',demo);
  assert.equal(project.size,4000);assert.equal(project.designVersion,1);assert.equal(atlas.readEarthProject({...project,designVersion:undefined}).designVersion,undefined);assert.equal(atlas.readEarthProject({...project,designVersion:2}),undefined);
  assert.equal(atlas.readEarthProject({...project,appearance:'photoreal'}).appearance,'photoreal');
  assert.equal(atlas.readEarthProject({...project,appearance:'unsupported'}),undefined);
  const {photoFrame}=await load('earthWorld/photoSurface');
  const frame=photoFrame(project,0,0,18);
  assert.equal(frame.left,233265);assert.equal(frame.top,103184);
  assert.ok(frame.basis.x>0&&frame.basis.w>0);
  assert.equal(photoFrame({...project,lat:48,lon:2},0,0,18),undefined);
  const design=await load('earthWorld/atlasDesign');
  assert.equal(design.earthRoofProfile({'roof:shape':'gabled'},1,8,3,.5,.5,true,false),8);
  assert.equal(design.earthRoofProfile({'roof:shape':'gabled'},1,8,3,.5,0,true,false),5);
  assert.equal(design.earthRoofProfile({'roof:shape':'hipped'},1,8,3,0,.5,true,false),5);
  assert.equal(design.earthRoofProfile({'roof:shape':'skillion'},1,8,3,.5,1,true,false),8);
  assert.equal(design.earthRoadDetail({highway:'residential',sidewalk:'no'},6,2.7,1,0),'road');
  assert.equal(design.earthRoadDetail({highway:'residential',sidewalk:'left'},6,2.7,-1,0),'footpath');
  assert.equal(design.earthRoadDetail({highway:'residential',sidewalk:'left'},6,2.7,1,0),'road');
  assert.equal(design.earthRoadDetail({highway:'residential',lanes:1},6,0,0,0),'road');
  assert.equal(design.earthRoadDetail({highway:'primary',lanes:4},12,3,1,0),'marking');
  const relief=await load('earthWorld/atlasRelief');
  assert.equal(relief.reliefTileMask(0,0,new Set(['0,0','1,0','-1,0'])),'0,0;1,0');
  assert.equal(relief.reliefTileMask(-256,0,new Set(['-1,0','0,0'])),'-1,0');
  assert.equal(atlas.inEarthWorld(project,2000,0),false);
  assert.equal(atlas.inEarthWorld(project,-2000,0),true);
  for(const size of atlas.EARTH_SIZES){
    const sample=atlas.makeEarthProject('Validation',demo,size);
    assert.equal(atlas.inEarthWorld(sample,size?size/2-1:100000,0),true);
    assert.equal(atlas.inEarthWorld(sample,size?size/2:21000000,0),false);
  }
  for(const x of [-15000,-2000,0,2000,15000]){
    const point={x,z:x/3};
    const geo=atlas.earthGeo(project,point), restored=atlas.earthXY(project,geo);
    assert.ok(Math.hypot(restored.x-x,restored.z-point.z)<1e-5);
  }
  assert.deepEqual(atlas.earthChunkAt(-1,-1),{cx:-1,cz:-1,index:255});
  const source=(h=42)=>({heights:new Int16Array(256).fill(h),sources:new Uint8Array(256).fill(2),failures:0});
  const make=(cx,cz,h=42)=>chunk.generateEarthChunk(project,cx,cz,source(h),[],'ready',async()=>h);
  let active=0,maxActive=0;
  const streamer=new stream.EarthStream(project,async(cx,cz,signal)=>{
    active++;maxActive=Math.max(active,maxActive);
    await new Promise(resolve=>setTimeout(resolve,1));
    active--;signal.throwIfAborted();
    return make(cx,cz);
  },()=>{},()=>0,120,3);
  const world=worldApi.createEarthWorld(project,undefined,10_000);
  runtime.attachEarthChunks(world,streamer.chunks);
  await streamer.preload(0,0,1);
  const requested=streamer.chunks.column(0,0);
  const adjacent=streamer.chunks.column(1,0);
  adjacent.chunk.building[adjacent.index]=1;
  adjacent.chunk.heights[adjacent.index]=55;
  assert.deepEqual(stream.findEarthStart(streamer.chunks),{x:.5,y:42,z:.5,surface2D:true,layered2D:true},
    'A walkable pin beside a cliff still wins if it has a safe exit');
  requested.chunk.water[requested.index]=42;
  const safe=stream.findEarthStart(streamer.chunks);
  assert(safe&&Math.hypot(safe.x-.5,safe.z-.5)<=Math.SQRT2&&!(safe.x===.5&&safe.z===.5),
    'A water pin falls back to nearby safe terrain, never the water block');
  requested.chunk.water[requested.index]=terrain.MISSING_HEIGHT;
  adjacent.chunk.building[adjacent.index]=0;
  adjacent.chunk.heights[adjacent.index]=42;
  assert.ok(worldApi.addEarthPlayer(world,'atlas-test','Tester'));
  world.hostId='atlas-test';
  engine.applyAction(world,'atlas-test',{type:'rpg-start'},20_000);
  const explorer=world.players['atlas-test'];
  assert.ok(world.started);
  assert.ok(!voxels.voxelWorldReady(world,1000,1000));
  assert.equal(voxels.bodyClear(world,1000,1000,42),false);
  let now=20_100;
  for(let x=0;x<=1040;x++){
    if(x%16===0){
      streamer.center([{x,z:0,dx:1,radius:2}]);
      await streamer.preload(x+8,0,1);
    }
    now+=400;
    assert.ok(engine.applyAction(world,explorer.id,{type:'move',dx:1,dy:0},now),`Movement refused at ${x}`);
  }
  assert.ok(explorer.position3D.x>=1040);
  assert.equal(Math.floor(explorer.position3D.x),explorer.x);
  assert.ok(streamer.chunks.size<120);
  assert.equal(streamer.chunks.get(0,0),undefined);
  assert.ok(maxActive<=6);

  const cx=Math.floor(explorer.position3D.x/16), cz=0;
  streamer.chunks.put(await make(cx,cz,900));
  assert.equal(voxels.terrainHeight(world,cx*16,0),900);
  assert.equal(voxels.blockAt(world,cx*16,-80,0),'stone');
  world.voxels.edits[`${cx*16},899,0`]=null;
  world.voxels.edits[`${cx*16},910,0`]='brick';
  world.voxels.revision++;
  assert.equal(voxels.blockAt(world,cx*16,899,0),null);
  assert.equal(voxels.blockAt(world,cx*16,910,0),'brick');
  assert.equal(runtime.earthEditedBlocks(world,cx,cz).length,2);
  assert.ok(compiler.inLabWorld(world,{x:cx*16,y:901,z:0}));
  assert.ok(program.labPosition({x:1000000,y:-25,z:8000000}));
  const saved={version:1,selfId:explorer.id,savedAt:now,world,player:{deck:[],relics:[],currentHp:80,maxHp:80}};
  const restored=saves.restoreWorldSave(saved,now);
  assert.deepEqual(restored.players[explorer.id].position3D,explorer.position3D,'Atlas save retains the position outside the fixed RPG map');
  assert.equal(restored.voxels.edits[`${cx*16},910,0`],'brick');

  const receiver=new runtime.EarthChunks(project);
  const writer=new wire.EarthChunkWriter();
  const packet=writer.build(streamer.chunks,{x:cx*16,z:0});
  assert.ok(packet);
  assert.ok(wire.applyEarthChunks(receiver,{x:cx*16,z:0},packet));
  assert.equal(receiver.column(cx*16,0).chunk.heights[0],900);
  assert.ok(wire.applyEarthChunks(receiver,{x:-1900,z:-1900},packet));
  assert.equal(receiver.size,0);
  streamer.stop();

  const packDir=new URL('../scripts/fixtures/earth-vector-legacy/',import.meta.url);
  const manifest=vectors.readVectorManifest(JSON.parse(await readFile(new URL('manifest.json',packDir),'utf8')));
  assert.deepEqual(manifest.regions.map(region=>region.id).sort(),['kujukuri','narita','tomisato','tsukuba','yokohama']);
  const tomisato=manifest.regions.find(region=>region.id==='tomisato');
  assert.ok(tomisato.counts.building>2000&&tomisato.counts.road>2000);
  const packs=new vectors.EarthVectorSource(project,async path=>new Uint8Array(await readFile(new URL(path.split('/').at(-1),packDir))));
  const mapped=await packs.chunk(0,0);
  assert.equal(mapped.state,'ready');
  assert.ok(mapped.features.some(shape=>shape.kind==='building'));
  assert.ok(mapped.features.some(shape=>shape.kind==='road'));
  for(const corrupt of [false,true]){
    const decoded=new vectors.EarthVectorSource(project,async path=>{
      const file=await readFile(new URL(path.split('/').at(-1),packDir));
      if(path.endsWith('.json'))return new Uint8Array(file);
      const data=new Uint8Array(gunzipSync(file));
      if(corrupt)data[100]^=1;
      return data;
    });
    const tile=await decoded.chunk(0,0);
    assert.equal(tile.state,corrupt?'failed':'ready');
    if(!corrupt)assert.deepEqual(tile.features,mapped.features);
  }
  const fallback=await packs.chunk(-10000,-10000);
  assert.equal(fallback.state,'unmapped');

  const painted=await chunk.generateEarthChunk(project,0,0,source(42),[
    {type:'area',kind:'building',id:1,rings:[[{x:2,z:2},{x:8,z:2},{x:8,z:8},{x:2,z:8}]],bounds:[2,2,8,8],tags:{building:'office',height:'400'}},
    {type:'line',kind:'rail',id:2,a:{x:-32,z:12},b:{x:40,z:12},bounds:[-32,12,40,12],tags:{railway:'rail'}},
  ],'ready',async()=>42);
  assert.ok(painted.roof[3*16+3]>400);
  assert.equal(chunk.naturalEarthBlock(painted,12*16+2,2,42,12),'rail');
  const ring=(left,front,right,back,height)=>[{x:left,z:front,height},{x:right,z:front,height},{x:right,z:back,height},{x:left,z:back,height}];
  const face=(id,bounds,tags,height)=>({type:'area',kind:'building',id,bounds,rings:[ring(...bounds,height)],tags});
  const buildingTags={building:'yes',height:12,'plateau:ground':42,'plateau:building':'1','roof:shape':'flat'};
  const joined=await chunk.generateEarthChunk(project,0,0,source(42),[
    face(1,[2,2,8,10],buildingTags,42),face(2,[8,2,14,10],buildingTags,42),
    face(3,[2,2,8,10],{...buildingTags,'plateau:roof':true},50),
    face(4,[8,2,14,10],{...buildingTags,'plateau:roof':true},54),
  ],'ready',async()=>42);
  assert.equal(joined.roof[6*16+7],50);assert.equal(joined.roof[6*16+8],54);
  assert.equal(joined.walls[6*16+7]&chunk.EarthWalls.edge,0);
  assert.equal(joined.walls[6*16+8]&chunk.EarthWalls.edge,0);
  const road={type:'line',kind:'road',id:9,a:{x:-20,z:8},b:{x:40,z:8},bounds:[-20,8,40,8],tags:{highway:'residential',width:'8',sidewalk:'left'}};
  const street=await chunk.generateEarthChunk(project,0,0,source(42),[road],'ready',async()=>42);
  assert.equal(street.cover[4*16+2],chunk.EarthCover.footpath);
  assert.notEqual(street.cover[11*16+2],chunk.EarthCover.footpath);
  const old=await chunk.generateEarthChunk({...project,designVersion:undefined},0,0,source(42),[road],'ready',async()=>42);
  assert.equal(old.cover[11*16+2],chunk.EarthCover.footpath);
  const diagonal={type:'line',kind:'rail',id:11,a:{x:-8,z:-8},b:{x:24,z:24},bounds:[-8,-8,24,24],tags:{railway:'rail'}};
  const railWorld=new runtime.EarthChunks(project);
  for(let cz=-1;cz<=1;cz++)for(let cx=-1;cx<=1;cx++)railWorld.put(await chunk.generateEarthChunk(project,cx,cz,source(42),[diagonal],'ready',async()=>42));
  const queue=[[-5,-5]],visited=new Set(['-5,-5']);
  for(let k=0;k<queue.length;k++){const [x,z]=queue[k];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz,key=[nx,nz].join(',');const col=railWorld.column(nx,nz);if(!visited.has(key)&&col&&col.chunk.track[col.index]){visited.add(key);queue.push([nx,nz]);}}}
  assert.ok(visited.has('22,22'),'Diagonal railway retains cardinal connections across chunk boundaries');
  assert.ok(design.railTouchesCell({x:0,z:0},{x:8,z:8},1,0));
  assert.equal(design.railTouchesCell({x:0,z:0},{x:8,z:8},1,0),design.railTouchesCell({x:8,z:8},{x:0,z:0},1,0));
  const park=face(40,[-16,-16,32,32],{leisure:'park'},42);park.kind='land';
  const parkChunk=await chunk.generateEarthChunk(project,0,0,source(42),[park],'ready',async()=>42);
  const legacyPark={...project,designVersion:undefined};
  let trunks=0,canopy=0;
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
    const i=z*16+x;
    for(let y=42;y<50;y++){
      const block=chunk.naturalEarthBlock(parkChunk,i,x,y,z,project);
      if(['wood','darkwood','birchwood'].includes(block))trunks++;
      if(block==='leaves')canopy++;
      assert.equal(chunk.naturalEarthBlock(parkChunk,i,x,y,z,legacyPark),null);
    }
  }
  assert.ok(trunks>0&&canopy>0);
  assert.equal(chunk.earthDecoration(parkChunk,0,0,0,{...project,quality:'light'}),null);
  const sidewalk={...road,tags:{...road.tags,sidewalk:'both'}};
  let lamps=0;
  for(let cx=-2;cx<=2;cx++){
    const c=await chunk.generateEarthChunk(project,cx,0,source(42),[sidewalk],'ready',async()=>42);
    for(let z=0;z<16;z++)for(let x=0;x<16;x++){
      const i=z*16+x,gx=cx*16+x;
      if(chunk.earthDecoration(c,i,gx,z,project)?.kind!=='lamp')continue;
      lamps++;assert.equal(c.cover[i],chunk.EarthCover.footpath);assert.equal(chunk.naturalEarthBlock(c,i,gx,42,z,project),'steel');
      assert.equal(chunk.naturalEarthBlock(c,i,gx,45,z,project),'lantern');assert.equal(chunk.naturalEarthBlock(c,i,gx,46,z,project),null);
      assert.equal(chunk.naturalEarthBlock(c,i,gx,42,z,legacyPark),null);
    }
  }
  assert.ok(lamps>0);
  const farm=face(41,[-16,-16,32,32],{landuse:'farmland'},42);farm.kind='land';
  const field=await chunk.generateEarthChunk(project,0,0,source(42),[farm],'ready',async()=>42);
  // Mapped farmland now uses terrain shading rather than one-cell stripes.
  const groundPalette=await load('earthWorld/groundPaint');
  const clear=await chunk.generateEarthChunk(project,0,0,source(42),[],'ready',async()=>42);
  assert.equal(field.groundPaint[0],groundPalette.GroundPaint.field);
  assert.equal(chunk.earthColumnColor(field,0,'terrain',project),groundPalette.mappedGroundColor(groundPalette.GroundPaint.field,0,0));
  assert.notEqual(chunk.earthColumnColor(field,0,'terrain',project),chunk.earthColumnColor(clear,0,'terrain',project));
  assert.equal(chunk.earthColumnColor(field,0,'terrain',{...legacyPark,quality:'light'}),groundPalette.mappedGroundColor(groundPalette.GroundPaint.field,0,0,false));
  const scenery=await load('earthWorld/atlasScenery');
  const crossingRoad={...road,a:{x:-20,z:8.5},b:{x:40,z:8.5},bounds:[-20,8.5,40,8.5],tags:{highway:'residential',width:6}};
  const crossingRail={...diagonal,a:{x:8.5,z:-20},b:{x:8.5,z:40},bounds:[8.5,-20,8.5,40]};
  const junction=await chunk.generateEarthChunk(project,0,0,source(42),[crossingRoad,crossingRail],'ready',async()=>42);
  const crossingStore=new runtime.EarthChunks(project);crossingStore.put(junction);
  const lookup=(x,z)=>crossingStore.column(x,z);
  assert.equal(scenery.earthCrossing(lookup(8,8),8,8,lookup),true);
  const roadGraph=await load('earthWorld/roadConnectivity');
  assert.ok(roadGraph.earthRoadCell(4,8,lookup));
  assert.equal(roadGraph.earthRoadCell(8,1,lookup),undefined);
  const roads=roadGraph.earthConnectedRoads(4,42,8,12,lookup);
  assert.ok(roads.cells.has('12,8'),'Connected roadway crosses a same-grade railway');
  assert.ok(!roads.cells.has('8,1'),'Rail alone is not a road');
  // Road motion is a separate, read-only primitive; test the authoritative voxel floor
  // and edits rather than trusting the navigation overlay.
  const drive=await load('earthWorld/roadDriving');
  const driveWorld=worldApi.createEarthWorld(project,undefined,10_000);
  runtime.attachEarthChunks(driveWorld,crossingStore);
  const origin={x:4.5,y:42,z:8.5};
  const step=()=>drive.earthRoadDriveStep(driveWorld,origin,1,0);
  assert.deepEqual(step(),{ok:true,point:{x:5.5,y:42,z:8.5}});
  assert.deepEqual(drive.earthRoadDriveStep(driveWorld,origin,1,1),{ok:false,reason:'invalid'});
  assert.deepEqual(drive.earthRoadDriveStep(driveWorld,{...origin,y:55},1,0),{ok:false,reason:'road'});
  driveWorld.voxels.edits['5,42,8']='brick';
  assert.deepEqual(step(),{ok:false,reason:'obstacle'},'Placed wall blocks road motion');
  delete driveWorld.voxels.edits['5,42,8'];
  driveWorld.voxels.edits['5,41,8']=null;
  assert.deepEqual(step(),{ok:false,reason:'obstacle'},'Removed road support blocks motion');
  delete driveWorld.voxels.edits['5,41,8'];
  assert.deepEqual(step(),{ok:true,point:{x:5.5,y:42,z:8.5}});
  // Prototype vehicle lifecycle, with real World/Adventurer state and no wire changes.
  const cars=await load('earthWorld/roadVehicle');
  assert.ok(engine.addPlayer(driveWorld,'driver','Driver'));
  driveWorld.hostId='driver';driveWorld.started=true;driveWorld.creative=true;
  const pilot=driveWorld.players.driver;
  pilot.x=4;pilot.y=8;pilot.position3D={...origin,surface2D:true,layered2D:true};
  const car=cars.createRoadVehicle(driveWorld,pilot,20000);
  assert.ok(car);assert.equal(car.riderId,undefined);
  assert.equal(cars.boardRoadVehicle(driveWorld,pilot,car,20010),true);
  assert.equal(cars.boardRoadVehicle(driveWorld,pilot,car,20011),false);
  assert.equal(cars.steerRoadVehicle(driveWorld,pilot,car,1,0,true,20050),false,'Rate limited');
  assert.equal(cars.steerRoadVehicle(driveWorld,pilot,car,1,0,true,20200),true);
  assert.equal(pilot.x,5);assert.equal(pilot.y,8);assert.equal(pilot.position3D.x,5.5);
  driveWorld.voxels.edits['6,42,8']='brick';
  assert.equal(cars.steerRoadVehicle(driveWorld,pilot,car,1,0,false,20400),false);
  assert.equal(car.x,5.5);assert.equal(pilot.position3D.x,5.5);
  delete driveWorld.voxels.edits['6,42,8'];
  assert.equal(cars.steerRoadVehicle(driveWorld,pilot,car,1,0,false,20400),true);
  assert.equal(pilot.position3D.surface2D,false);assert.equal(pilot.x,6);assert.equal(car.heading,1);
  assert.equal(cars.restoreRoadVehicle(driveWorld,pilot,{...car,x:Infinity},20600),undefined);
  assert.equal(cars.restoreRoadVehicle(driveWorld,pilot,{...car,ownerId:'other'},20600),undefined);
  assert.equal(cars.restoreRoadVehicle(driveWorld,pilot,{...car,riderId:'other'},20600).riderId,undefined);
  const restoredCar=cars.restoreRoadVehicle(driveWorld,pilot,JSON.parse(JSON.stringify(car)),20600);
  assert.equal(restoredCar.riderId,pilot.id);assert.equal(restoredCar.lastStep,20600);
  assert.equal(cars.exitRoadVehicle(driveWorld,pilot,restoredCar,20800),true);
  assert.equal(restoredCar.riderId,undefined);assert.equal(pilot.position3D.x,6.5);
  assert.equal(cars.steerRoadVehicle(driveWorld,pilot,restoredCar,1,0,true,21000),false,'Parked car cannot drive');
  pilot.creativeFlight=true;assert.equal(cars.boardRoadVehicle(driveWorld,pilot,restoredCar,21000),false);delete pilot.creativeFlight;
  assert.equal(cars.boardRoadVehicle(driveWorld,pilot,restoredCar,21000),true);
  assert.equal(cars.exitRoadVehicle(driveWorld,pilot,restoredCar,21200),true);
  assert.equal(roadGraph.earthRoadNeighbor(roadGraph.earthRoadCell(7,8,lookup),1,0,lookup)?.crossingAxis,1);
  assert.equal(roadGraph.earthRoadNeighbor(roadGraph.earthRoadCell(8,8,lookup),0,1,lookup),undefined);
  assert.equal(roadGraph.earthRoadNeighbor(roadGraph.earthRoadCell(7,8,lookup),1,0,(x,z)=>x===8?undefined:lookup(x,z)),undefined);

  assert.equal(roadGraph.earthConnectedRoads(4,55,8,12,lookup).cells.size,0);
  assert.equal(roadGraph.earthConnectedRoads(4,42,8,12,(x,z)=>x===8?undefined:lookup(x,z)).cells.has('12,8'),false);
  const limitedRoads=roadGraph.earthConnectedRoads(4,42,8,12,lookup,2);
  assert.equal(limitedRoads.cells.size,2);assert.equal(limitedRoads.limited,true);
  assert.equal(scenery.earthCrossing(lookup(8,1),8,1,lookup),false);
  assert.equal(scenery.earthCrossing(lookup(8,8),8,8,(x,z)=>x<8?undefined:lookup(x,z)),false);
  // Warning posts use actual road/track continuity and never occupy mapped road cells.
  const posts=[];
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
    const col=lookup(x,z);if(scenery.earthCrossingPost(col,x,z,lookup))posts.push([x,z]);
  }
  assert.deepEqual(posts,[[7,4],[9,12]]);
  assert.equal(scenery.earthCrossingTraffic(7.5,42,8.5,lookup,[{x:8,y:42,z:2,moving:true}]),true);
  assert.equal(scenery.earthCrossingTraffic(7.5,42,8.5,lookup,[{x:8,y:42,z:2,moving:false}]),false);
  assert.equal(scenery.earthCrossingTraffic(7.5,42,8.5,lookup,[{x:8,y:42,z:8,moving:false}]),true);
  assert.equal(scenery.earthCrossingTraffic(7.5,42,8.5,lookup,[{x:8,y:46,z:8,moving:false}]),false);
  assert.equal(scenery.earthCrossingTraffic(7.5,42,8.5,(x,z)=>x<8?undefined:lookup(x,z),[{x:8,y:42,z:8,moving:false}]),false);
  assert.equal(scenery.earthCrossingTraffic(7.5,42,8.5,lookup,[{x:8,y:46,z:2,moving:true}]),false);
  assert.equal(scenery.earthCrossingTraffic(7.5,42,8.5,(x,z)=>z===3?undefined:lookup(x,z),[{x:8,y:42,z:2,moving:true}]),false);
  const edgeRoad={...crossingRoad,a:{x:-20,z:16.5},b:{x:40,z:16.5},bounds:[-20,16.5,40,16.5]};
  const edgeRail={...crossingRail,a:{x:15.5,z:-20},b:{x:15.5,z:40},bounds:[15.5,-20,15.5,40]};
  const edgeStore=new runtime.EarthChunks(project);
  for(let cz=0;cz<=1;cz++)for(let cx=0;cx<=1;cx++)edgeStore.put(await chunk.generateEarthChunk(project,cx,cz,source(42),[edgeRoad,edgeRail],'ready',async()=>42));
  const edgeLookup=(x,z)=>edgeStore.column(x,z);
  assert.ok(scenery.earthCrossingPost(edgeLookup(14,12),14,12,edgeLookup));
  assert.ok(scenery.earthCrossingPost(edgeLookup(16,20),16,20,edgeLookup));
  assert.ok(roadGraph.earthConnectedRoads(10,42,16,12,edgeLookup).cells.has('20,16'),'Road graph crosses loaded chunk boundaries');
  runtime.attachEarthChunks(driveWorld,edgeStore);
  assert.equal(roadGraph.earthRoadNeighbor(roadGraph.earthRoadCell(14,16,edgeLookup),1,0,edgeLookup)?.crossingAxis,1);
  // Unloaded forward chunk cannot be traversed even when the vector extends beyond it.
  assert.deepEqual(drive.earthRoadDriveStep(driveWorld,{x:31.5,y:42,z:16.5},1,0),{ok:false,reason:'road'});

  assert.ok(scenery.earthCrossingTraffic(14.5,42,16.5,edgeLookup,[{x:15,y:42,z:5,moving:true}]));
  assert.ok(scenery.earthCrossingTraffic(14.5,42,16.5,edgeLookup,[{x:15,y:42,z:16,moving:false}]));
  const pitch=face(93,[3,3,13,13],{leisure:'pitch',surface:'dirt'},42);pitch.kind='land';
  const schoolField=await chunk.generateEarthChunk(project,0,0,source(42),[pitch,park],'ready',async()=>42);
  assert.equal(schoolField.cover[7*16+7],chunk.EarthCover.sand);
  assert.equal(schoolField.cover[0],chunk.EarthCover.park);
  assert.equal(chunk.earthDecoration(schoolField,7*16+7,7,7,project),null);
  const grassPitch=await chunk.generateEarthChunk(project,0,0,source(42),[{...pitch,tags:{leisure:'pitch',surface:'grass'}},park],'ready',async()=>42);
  assert.equal(grassPitch.cover[7*16+7],chunk.EarthCover.grass);
  const elevated=await chunk.generateEarthChunk(project,0,0,source(42),[{...crossingRoad,tags:{...crossingRoad.tags,bridge:'yes',layer:1}},crossingRail],'ready',async()=>42);
  crossingStore.put(elevated);
  assert.equal(roadGraph.earthConnectedRoads(4,46,8,12,lookup).cells.has('12,8'),false,'Grade-separated rail does not connect road decks');
  assert.equal(scenery.earthCrossing(lookup(8,8),8,8,lookup),false);
  assert.equal(scenery.earthCrossingTraffic(7.5,42,8.5,lookup,[{x:8,y:42,z:2,moving:true}]),false);
  assert.equal(scenery.earthCrossingTraffic(7.5,42,8.5,lookup,[{x:8,y:42,z:8,moving:false}]),false);
  assert.equal(scenery.earthGuardrail(lookup(2,5),lookup(2,4)),true);
  assert.equal(scenery.earthGuardrail(lookup(2,5),lookup(2,6)),false);
  assert.equal(scenery.earthGuardrail(lookup(2,5),undefined),false);
  assert.equal(scenery.earthFacadeTint(2,3,'whiteconcrete','#fff'),'#a4b6bd');
  assert.equal(scenery.earthFacadeTint(2,2,'glass','#abc'),'#abc');
  // Exercise the real machinery command path without placing any artificial rails.
  const machines=await load('machinery');
  const life=await load('life');
  const trainWorld=worldApi.createEarthWorld(project,undefined,10_000);
  const trainChunks=new runtime.EarthChunks(project);
  const line={type:'line',kind:'rail',id:901,a:{x:990,z:8.5},b:{x:1080,z:8.5},bounds:[990,8.5,1080,8.5],tags:{railway:'rail',width:'1'}};
  for(let cx=61;cx<=67;cx++)for(let cz=-1;cz<=1;cz++)trainChunks.put(await chunk.generateEarthChunk(project,cx,cz,source(42),[line],'ready',async()=>42));
  // addPlayer is the ordinary engine operation; choose a loaded start next to the real mapped railway.
  assert.ok(engine.addPlayer(trainWorld,'train-tester','Tester'));
  trainWorld.hostId='train-tester';trainWorld.started=true;
  const driver=trainWorld.players['train-tester'];
  driver.x=1000;driver.y=7;driver.position3D={x:1000.5,y:42,z:7.5,surface2D:true,layered2D:true};
  runtime.attachEarthChunks(trainWorld,trainChunks);
  life.lifePlayer(driver).bag.minecart_engine=1;
  assert.equal(trainWorld.voxels.machinery,undefined);
  const trackCell={x:1000,y:42,z:8};
  assert.equal(machines.isPublicEarthRail(trainWorld,trackCell),true);
  assert.equal(machines.canPlaceRailCart(trainWorld,trackCell,driver.id),true);
  assert.equal(machines.canPlaceRailCart(trainWorld,{...trackCell,z:7},driver.id),false);
  // Owned replacement track is not public, and protected zones remain protected.
  trainWorld.voxels.edits['1000,42,8']='rail';trainWorld.voxels.placedBy={'1000,42,8':'other'};
  assert.equal(machines.isPublicEarthRail(trainWorld,trackCell),false);
  assert.equal(machines.canPlaceRailCart(trainWorld,trackCell,driver.id),false);
  delete trainWorld.voxels.edits['1000,42,8'];delete trainWorld.voxels.placedBy['1000,42,8'];
  trainWorld.sandbox={options:{},zones:[{id:'blocked',name:'Protected',left:999,right:1001,front:8,back:8,access:'protected'}],history:[],sequence:0};
  assert.equal(machines.canPlaceRailCart(trainWorld,trackCell,driver.id),false);
  delete trainWorld.sandbox;
  const cmd=(command,x,z,now,extra={})=>machines.applyMachineCommand(trainWorld,driver,{type:'voxel-device',command,x,y:42,z,...extra},now);
  assert.equal(cmd('cart-place',1000,7,20_000,{value:'minecart_engine'}),false);
  assert.equal(trainWorld.voxels.machinery,undefined);
  assert.equal(cmd('cart-place',1000,8,20_500,{value:'minecart_engine'}),true);
  assert.equal(life.lifePlayer(driver).bag.minecart_engine,0);
  assert.equal(machines.canPlaceRailCart(trainWorld,trackCell,driver.id),false);
  assert.deepEqual(trainWorld.voxels.edits,{});
  assert.equal(cmd('cart-ride',1000,8,21_000),true);
  const cart=()=>machines.machineCarts(trainWorld)[0];
  // Select a heading through the same validated command used by the inspector.
  assert.deepEqual(machines.earthCartHeadings(trainWorld,trackCell,cart()).sort(),[1,3]);
  assert.equal(cmd('cart-heading',1000,8,21_250,{value:0}),false);
  assert.equal(cmd('cart-heading',1000,8,21_300,{value:4}),false);
  assert.equal(cmd('cart-heading',1000,8,21_500,{value:1}),true);
  assert.equal(cart().direction,1);
  assert.equal(cmd('cart-drive',1000,8,21_750),true);
  assert.deepEqual(machines.earthCartHeadings(trainWorld,trackCell,cart()),[]);
  for(let now=22_000;now<30_000;now+=250)machines.advanceMachinery(trainWorld,now);
  assert.ok(cart().x>=1024,'Ridden cart traverses more than one natural chunk');
  assert.equal(driver.x,cart().x);assert.equal(driver.y,cart().z);
  assert.equal(driver.position3D.x,cart().x+.5);
  assert.equal(cmd('cart-stop',cart().x,cart().z,30_500),true);
  const terminal=cart().x;
  assert.equal(cmd('cart-heading',cart().x,cart().z,30_750,{value:3}),true);
  assert.equal(cmd('cart-drive',cart().x,cart().z,31_000),true);
  for(let now=31_250;now<33_000;now+=250)machines.advanceMachinery(trainWorld,now);
  assert.ok(cart().x<terminal,'Reverse heading drives west');
  assert.equal(cmd('cart-stop',cart().x,cart().z,33_250),true);
  assert.equal(cmd('cart-ride',cart().x,cart().z,33_500),true);
  assert.equal(machines.ridingCart(trainWorld,driver.id),false);
  assert.equal(driver.x,Math.floor(driver.position3D.x));assert.equal(driver.y,Math.floor(driver.position3D.z));
  assert.deepEqual(trainWorld.voxels.edits,{});
  const appearance=await load('earthWorld/railVehicles');
  const kinds=['minecart','minecart_engine','minecart_chest','minecart_hopper','minecart_work'];
  assert.equal(new Set(kinds.map(kind=>appearance.earthRailVehicleColor(kind))).size,5);
  for(const kind of kinds){
    const parts=appearance.earthRailVehicleParts(kind);
    assert.ok(parts.length>10&&parts.length<=20);
    for(const p of parts)assert.ok(Math.abs(p.x)+p.width/2<=.51&&Math.abs(p.z)+p.depth/2<=.51&&p.y-p.height/2>=0&&p.y+p.height/2<=1);
  }
  const importer=await load('earthWorld/importedBuild');
  const imported=worldApi.createEarthWorld(project,undefined,10000);
  const importStream=new stream.EarthStream(project,(cx,cz)=>make(cx,cz),()=>{},()=>0,280,3);
  runtime.attachEarthChunks(imported,importStream.chunks);
  const campusCells=Array.from({length:51200},(_,i)=>({x:i%128,y:Math.floor(i/12800),z:Math.floor(i/128)%100,block:'brick'}));
  const plan=importer.atlasImportPlan(project,campusCells);
  assert.deepEqual(plan,{originX:8,originZ:8,minCX:0,maxCX:8,minCZ:0,maxCZ:6});
  assert.throws(()=>importer.atlasImportPlan(project,[{x:128,y:0,z:0,block:'brick'}]));
  assert.throws(()=>importer.atlasImportPlan(project,[campusCells[0],campusCells[0]]));
  await assert.rejects(()=>importStream.preloadArea(0,0,30,30));
  await importStream.preloadArea(plan.minCX,plan.minCZ,plan.maxCX,plan.maxCZ);
  assert.equal(importStream.chunks.size,63);
  assert.equal((await importer.installAtlasBuild(imported,'campus',campusCells)).count,51200);
  assert.equal(voxels.blockAt(imported,135,45,107),'brick');
  assert.equal(Object.keys(imported.voxels.edits).length,51200);
  assert.equal(imported.voxels.placedBy['135,45,107'],'campus');
  await assert.rejects(()=>importer.installAtlasBuild(imported,'campus',campusCells));
  importStream.stop();
  // Existing watercraft and glide movement must keep wide-world 2D/3D coordinates aligned.
  const transport=await load('transport');
  const boatWorld=worldApi.createEarthWorld(project,undefined,10000);
  const boatChunks=new runtime.EarthChunks(project);
  const pond={type:'area',kind:'water',id:1901,rings:[[{x:992,z:0},{x:1024,z:0},{x:1024,z:16},{x:992,z:16}]],bounds:[992,0,1024,16],tags:{}};
  for(let cx=62;cx<=63;cx++)boatChunks.put(await chunk.generateEarthChunk(project,cx,0,source(42),[pond],'ready',async()=>42));
  runtime.attachEarthChunks(boatWorld,boatChunks);
  assert.ok(engine.addPlayer(boatWorld,'boat-tester','Tester'));
  boatWorld.hostId='boat-tester';boatWorld.started=true;
  const sailor=boatWorld.players['boat-tester'];
  sailor.x=0;sailor.y=0;sailor.position3D={x:1000.9,y:42.18,z:8.5,surface2D:true,layered2D:true};
  boatWorld.transport={sequence:1,boats:{'boat-1':{id:'boat-1',item:'rowboat',owner:sailor.id,rider:sailor.id,x:1000.9,y:42,z:8.5,heading:0,cargo:{}}}};
  transport.restoreTransport(boatWorld,20_000);
  assert.equal(transport.boardedBoat(boatWorld,sailor.id)?.id,'boat-1');
  assert.equal(sailor.x,1000);assert.equal(sailor.y,8);
  sailor.lastMove=20_000;
  assert.equal(transport.steerTransport(boatWorld,sailor,.4,0,true,20_100),true);
  assert.equal(sailor.x,1001);assert.equal(sailor.x,Math.floor(sailor.position3D.x));assert.equal(sailor.y,Math.floor(sailor.position3D.z));
  // Glider flight uses the same position writer, with no new save or network fields.
  delete boatWorld.transport;
  sailor.position3D={x:1002.5,y:50,z:8.5,surface2D:false,layered2D:false};
  sailor.gliding={dx:1,dz:0,lastUpdate:21_000,boost:0,usedBoost:false};
  transport.advanceTransport(boatWorld,21_250);
  assert.ok(sailor.position3D.x>1002.5);
  assert.equal(sailor.x,Math.floor(sailor.position3D.x));assert.equal(sailor.y,Math.floor(sailor.position3D.z));
  const missing=await chunk.generateEarthChunk(project,0,0,source(terrain.MISSING_HEIGHT),[],'failed',async()=>undefined);
  assert.equal(chunk.naturalEarthBlock(missing,0,0,0,0),null);
  console.log(JSON.stringify({distance:Math.floor(explorer.position3D.x),keptChunks:receiver.size,rasterFixtures:'synthetic',source:'real Geofabrik snapshot',tomisato:tomisato.counts}));
  console.log('PASS: wide bounds, projection, 1 km movement, chunks, tall terrain, underground edits, rail, wire and real vector pack');
} finally {await loader.close();}
