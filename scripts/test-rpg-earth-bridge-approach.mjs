import assert from 'node:assert/strict';
import {Raycaster,Scene,Vector3} from 'three';
import {createServer} from 'vite';

const vite=await createServer({publicDir:false,optimizeDeps:{noDiscovery:true,include:[]},
  server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
try{
 const load=p=>vite.ssrLoadModule('/src/rpg/'+p+'.ts');
 const [atlas,chunk,raster,helper,runtime,mesh,worldApi,drive,voxel]=await Promise.all([
   'earthWorld/atlas','earthWorld/atlasChunk','earthWorld/rasterAtlas','earthWorld/roadBridgeApproach','earthWorld/atlasRuntime',
   'earthWorld/atlasMesh','earthWorld/atlasWorld','earthWorld/roadDriving','voxel'].map(load));
 const project=atlas.makeEarthProject('Bridge approach fixture',{lat:35.752677,lon:140.1836784},1000);
 const line=(id,a,b,tags={},kind='road')=>({type:'line',kind,id,a:{x:a[0],z:a[1]},b:{x:b[0],z:b[1]},
   bounds:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],
   tags:{highway:'tertiary',width:6,...tags}});
 const area=(id,kind,[x0,z0,x1,z1],tags={})=>({type:'area',kind,id,bounds:[x0,z0,x1,z1],tags,
   rings:[[{x:x0,z:z0},{x:x0,z:z1},{x:x1,z:z1},{x:x1,z:z0}]]});
 const land=line(1,[-10,7.5],[16.5,7.5]);
 const bridge=line(2,[16.5,7.5],[40.5,7.5],{bridge:true});
 const far=line(3,[40.5,7.5],[67,7.5]);
 const stream=area(4,'water',[22,2,33,13]);
 const fixture=[land,bridge,far,stream];
 const width=s=>s.tags.width;
 const twoBridges=[line(20,[-18,2],[0,2],{bridge:true}),line(21,[0,2],[12,2]),line(22,[12,2],[30,2],{bridge:true})];
 assert.equal(helper.knownEarthBridgeApproaches(twoBridges,width).length,0,'No competing slopes on one shared ordinary road');
 const splitLand={...land,tags:{...land.tags,'earth:vector-id':'streets:1'}};
 const landing=helper.knownEarthBridgeApproaches([splitLand,bridge],width)[0];
 assert(helper.continuesEarthBridgeApproach(landing,line(23,[-40,7.5],[-10,7.5],{'earth:vector-id':'streets:1'})));
 assert(!helper.continuesEarthBridgeApproach(landing,line(24,[-40,8.5],[-10,8.5],{'earth:vector-id':'streets:1'})));
 assert(!helper.continuesEarthBridgeApproach(landing,line(25,[-10,7.5],[-10,20],{'earth:vector-id':'streets:1'})));

 assert.equal(helper.knownEarthBridgeApproaches(fixture,width).length,2);
 const protect=x=>fixture.map(s=>s===land?{...s,tags:{...s.tags,...x}}:s);
 for(const tags of [{embankment:'yes'},{incline:'9%'},{layer:1},{tunnel:true},{ford:true},{highway:'track'},{junction:'roundabout'}])
   assert.equal(helper.knownEarthBridgeApproaches(protect(tags),width).length,1);
 const junction=line(9,[16.5,7.5],[16.5,-10]);
 assert.equal(helper.knownEarthBridgeApproaches([...fixture,junction],width).length,1);
 const rail=line(9,[16.5,7.5],[16.5,-10],{railway:'rail'},'rail');
 assert.equal(helper.knownEarthBridgeApproaches([...fixture,rail],width).length,1);
 const parallel=line(9,[-10,8.5],[16.5,8.5]);
 assert.equal(helper.knownEarthBridgeApproaches([parallel,bridge],width).length,0);
 assert.equal(helper.knownEarthBridgeApproaches([land,{...bridge,tags:{...bridge.tags,layer:1}}],width).length,0);
 assert.equal(helper.knownEarthBridgeApproaches([land,{...bridge,tags:{...bridge.tags,width:12}}],width).length,0);
 for(const [along,y] of [[9,5],[7,6],[4.5,7],[1,8],[-2,8]])
   assert.equal(helper.earthBridgeApproachGrade(5,along,5,5,5),y);
 assert.equal(helper.earthBridgeApproachGrade(5,3,undefined,5,5),5);
 assert.equal(helper.earthBridgeApproachGrade(5,3,5,8,5),5);
 assert.equal(helper.earthBridgeApproachGrade(5,3,6,5,5),5);

 async function gen(cx,shapes=fixture,o={}){
   const make=o.h??(()=>5),old=Int16Array.from({length:256},(_,i)=>make(cx*16+i%16,Math.floor(i/16)));
   const data={heights:old,sources:new Uint8Array(256).fill(2),failures:0},baseline=old.slice();
   const requests=[];
   const made=await chunk.generateEarthChunk(o.project??project,cx,0,data,shapes,o.state??'ready',async ({x,z})=>{
      requests.push({x,z});return o.missing?undefined:make(Math.floor(x),Math.floor(z));
   });
   assert.deepEqual(old,baseline,'Never mutate input DEM');
   const knownSource=shapes.some(s=>s.tags.bridge&&s.tags['earth:vector-id']);
   assert(requests.length<=(knownSource?240:10),'Cross-chunk read scope is bounded per bridge');
   return made;
 }
 const get=(c,x,z)=>{const i=atlas.earthChunkAt(x,z).index;return {h:c.heights[i],d:c.deck[i],w:c.water[i],cover:c.cover[i],rail:c.track[i]};};
 const newChunks=await Promise.all([0,1,2,3].map(x=>gen(x)));
 assert(newChunks.every(c=>!c.roadBelow||c.roadBelow.every(y=>y===raster.MISSING_HEIGHT)),
   'One continuous road meeting its bridge at shared endpoints is not an underpass');
 const reordered=await Promise.all([3,2,1,0].map(x=>gen(x)));
 assert.deepEqual(newChunks,reordered.reverse(),'Result independent of the chunk loading order');
 const oldChunks=await Promise.all([0,1,2,3].map(x=>gen(x,fixture,{project:{...project,designVersion:undefined}})));
 const use=(a,x,z)=>get(a[atlas.earthChunkAt(x,z).cx],x,z);
 const cells=Array.from({length:42},(_,i)=>i+5);
 const fresh=cells.map(x=>use(newChunks,x,7));
 const old=cells.map(x=>use(oldChunks,x,7));
 assert(old.some((v,i)=>i&&Math.abs(v.d-old[i-1].d)>1));
 assert(fresh.every((v,i)=>!i||Math.abs(v.d-fresh[i-1].d)<=1),'Continuous road traversal from one side across the bridge to the other');
 assert(fresh.some(v=>v.d===6)&&fresh.some(v=>v.d===7)&&fresh.some(v=>v.d===8));
 for(const x of cells){
   const a=use(oldChunks,x,7),b=use(newChunks,x,7);
   assert.equal(b.w,a.w);
   if(a.d>a.h||a.w!==raster.MISSING_HEIGHT)assert.deepEqual([b.d,b.h],[a.d,a.h],'Never change bridge or its water');
   if(a.d===a.h&&b.d!==a.d)assert.equal(b.d,b.h,'Ramp ground and deck are identical');
   assert.equal(use(newChunks,x,2).h,use(oldChunks,x,2).h,'Outside ordinary road unchanged');
 }
 assert.equal(get(await gen(0,[...fixture,junction]),15,7).d,5,'Do not turn an ambiguous fork into a ramp');
 assert.equal(get(await gen(0,protect({embankment:'yes'})),12,7).d,5);
 assert.equal(get(await gen(0,fixture,{missing:true}),12,7).d,5,'Missing bridge datum means no guess');
 assert.equal(get(await gen(0,fixture,{state:'failed'}),12,7).d,5);
 const wet=area(10,'water',[11,6,13,9]);
 assert.notEqual(get(await gen(0,[...fixture,wet]),12,7).w,raster.MISSING_HEIGHT);
 const building=area(10,'building',[12,7,14,9],{height:9,building:'yes'});
 assert.equal(get(await gen(0,[...fixture,building]),13,7).h,5);
 const build=(parts)=>{const store=new runtime.EarthChunks(project),w=worldApi.createEarthWorld(project,undefined,1000);runtime.attachEarthChunks(w,store);parts.forEach(x=>store.put(x));return w;};
 const bad=build(oldChunks),good=build(newChunks);
 function travel(w,from,toward) {
   let p=from,bad;
   for(let i=0;i<41;i++){
    const step=drive.earthRoadDriveStep(w,p,toward,0);
    if(!step.ok){bad=step.reason;break;}
    p=step.point;assert.equal(voxel.floorAt(w,p.x,p.z,p.y,p.y),p.y);
   }
   return {p,bad};
 }
 assert.equal(travel(bad,{x:5.5,y:5,z:7.5},1).bad,'road');
 assert.deepEqual(travel(good,{x:5.5,y:5,z:7.5},1),{p:{x:46.5,y:6,z:7.5},bad:undefined});
 assert.deepEqual(travel(good,{x:46.5,y:6,z:7.5},-1),{p:{x:5.5,y:5,z:7.5},bad:undefined});
 const scene=new Scene(),renderer=new mesh.EarthChunkMeshes(scene,false);
 try{
  for(let i=0;i<3;i++)renderer.update(good,16,7);
  scene.updateMatrixWorld(true);
  for(const x of [12,15,16,17,22,25]){
   const y=use(newChunks,x,7).d;
   const ray=new Raycaster(new Vector3(x+.5,100,7.5),new Vector3(0,-1,0));
   assert.equal(ray.intersectObjects(scene.children,true)[0]?.point.y,y,'Mesh matches road/physics across the seam');
  }
 }finally{renderer.dispose();}
 good.voxels.edits['12,7,7']='stone';good.voxels.revision++;
 assert.deepEqual(drive.earthRoadDriveStep(good,{x:11.5,y:use(newChunks,11,7).d,z:7.5},1,0),{ok:false,reason:'obstacle'});
 // Source-backed short spans grade their own dry ends, including when
 // a wider mapped street forms a T junction. Unrelated fields/roads and
 // freshwater remain at their authoritative terrain levels.
 const ids=(name,s)=>({...s,tags:{...s.tags,'earth:vector-id':'streets:'+name}});
 const tagged=[ids('near',land),ids('track',line(48,[19,-6],[19,15],{highway:'track',width:2})),
   ids('deck',bridge),ids('far',far),stream];
 const dip=(x,z)=>z===7&&x>=17&&x<21?3:5;
 const normalized=await Promise.all([0,1,2,3].map(x=>gen(x,tagged,{h:dip})));
 const refs=await Promise.all([0,1,2,3].map(x=>gen(x,tagged,{h:dip,project:{...project,designVersion:undefined}})));
 const normalizedWorld=build(normalized);
 const p0={x:5.5,y:5,z:7.5},p1={x:46.5,y:5,z:7.5};
 assert.deepEqual(travel(normalizedWorld,p0,1),{p:p1,bad:undefined});
 assert.deepEqual(travel(normalizedWorld,p1,-1),{p:p0,bad:undefined});
 for(const x of cells){
  const a=use(refs,x,7),b=use(normalized,x,7);
  assert.equal(b.w,a.w,'Never reshape freshwater');
  assert.equal(b.h,a.h,'Bridge-local grade does not change ground or nearby road');
  if(a.w!==raster.MISSING_HEIGHT)assert(b.d>=b.w+3,'Retain three blocks of clearance');
  assert.equal(use(normalized,x,2).h,use(refs,x,2).h,'Never reshape off-road terrain');
 }
 const normalizedMesh=new mesh.EarthChunkMeshes(scene,false);
 try{
  for(let i=0;i<4;i++)normalizedMesh.update(normalizedWorld,16,7);
  scene.updateMatrixWorld(true);
  for(const x of [16,17,18,19,22,32,36]){
   const y=use(normalized,x,7).d;
   const ray=new Raycaster(new Vector3(x+.5,100,7.5),new Vector3(0,-1,0));
   assert.equal(ray.intersectObjects(scene.children,true)[0]?.point.y,y,'Graded deck meshes and physical floor agree');
   assert.equal(voxel.floorAt(normalizedWorld,x+.5,7.5,y,y),y,'Walking uses the same deck');
  }
 } finally {normalizedMesh.dispose();}
 const [gradedBridge]=helper.earthBridgeProfiles(tagged,width);
 assert(gradedBridge);
 assert.equal(await helper.sampleEarthBridgeProfile(gradedBridge,6,async()=>5,()=>false,()=>false),undefined,'No inferred water');
 assert.equal(await helper.sampleEarthBridgeProfile(gradedBridge,6,async()=>undefined,p=>p.x>20&&p.x<30,()=>false),undefined,'Never guess missing DEM');
 assert.equal(await helper.sampleEarthBridgeProfile(gradedBridge,6,async()=>5,p=>p.x>20&&p.x<30,()=>true),undefined,'Never reshape water crossing shared by another structure');
 normalizedWorld.voxels.edits['25,8,7']='stone';normalizedWorld.voxels.revision++;
 const before={x:24.5,y:8,z:7.5};
 assert.deepEqual(drive.earthRoadDriveStep(normalizedWorld,before,1,0),{ok:false,reason:'obstacle'},'Authored block still stops the car');
 const vectorApi=await load('earthWorld/vectorAtlas');
 const manifest=async()=>new TextEncoder().encode(JSON.stringify({version:1,source:{name:'Tests'},regions:[]}));
 const nearScope=[-32,-32,48,48],extendedScope=[-64,-64,80,80];
 async function queryBounds(features,wider='ready',which=project){
  const queried=[];
  const source=new vectorApi.EarthVectorSource(which,manifest,undefined,false,undefined,{
   bytes:0,chunk:async b=>{queried.push(b);return queried.length===1?{state:'ready',features}:
    {state:wider,features:wider==='ready'?tagged:[]};}
  });
  return {queried,result:await source.chunk(0,0)};
 }
 assert.deepEqual((await queryBounds([land])).queried,[nearScope],'No wider requests for ordinary roads');
 assert.deepEqual((await queryBounds([ids('deck',bridge)])).queried,[nearScope,extendedScope]);
 assert.deepEqual((await queryBounds([ids('deck',bridge)],'ready',{...project,designVersion:undefined})).queried,[nearScope]);
 const missingExtra=await queryBounds([ids('deck',bridge)],'failed');
 assert.equal(missingExtra.result.state,'ready','Unready wider tile does not replace normal mapped terrain');
 assert.equal(missingExtra.result.features.length,1);
 const [engine,saving,vehicle]=await Promise.all([load('engine'),load('worldSave'),load('earthWorld/roadVehicle')]);
 const recoveryChunks=await Promise.all([0,1,2,3].map(x=>gen(x,tagged,{h:(x,z)=>x>=19&&x<=20&&z>=6&&z<=8?1:5})));
 const recovery=build(recoveryChunks);
 const repaired=cells.map(x=>{
   const col=runtime.earthColumn(recovery,x,7);
   return {x,old:helper.legacyBridgeFloor(col.chunk,col.index),next:col.chunk.deck[col.index]};
 }).find(p=>p.old!==undefined&&p.next>=p.old+2);
 assert(repaired,'Known prior deck height is attached to dry repaired cells only');
 const {x,old:priorY,next}=repaired,z=7;
 function previous(rider=true){
  const w=worldApi.createEarthWorld(project,undefined,10000);
  assert(engine.addPlayer(w,'local','Bridge driver'));
  w.hostId='local';w.started=true;w.creative=true;
  const p=w.players.local;p.x=x;p.y=z;p.position3D={x:x+.5,y:priorY,z:z+.5};
  if(rider)w.roadVehicle={x:x+.5,y:priorY,z:z+.5,heading:1,projectId:project.id,riderId:p.id,ownerId:p.id,lastStep:10000};
  w.voxels.edits['15,6,8']='brick';
  return JSON.parse(JSON.stringify({version:1,savedAt:10000,selfId:p.id,world:w,
     player:{deck:[],relics:[],currentHp:72,maxHp:72}}));
 }
 for(const rider of [false,true]){
  const save=previous(rider),original=JSON.stringify(save),w=saving.restoreWorldSave(save,10000),p=w.players.local;
  assert.equal(worldApi.restoreBridgeGrounding(w,p),'waiting');
  runtime.attachEarthChunks(w,runtime.activeEarthChunks(recovery));
  assert.equal(worldApi.restoreBridgeGrounding(w,p),'adjusted');
  assert.equal(p.position3D.y,next);assert.equal(p.position3D.x,x+.5);assert.equal(p.moveCount,save.world.players.local.moveCount);
  assert.equal(w.roadVehicle?.y,rider?next:undefined);
  assert.equal(w.voxels.edits['15,6,8'],'brick');
  assert.equal(JSON.stringify(save),original);
  assert.equal(worldApi.restoreBridgeGrounding(w,p),'unchanged','One-time correction');
  if(rider){
    assert(vehicle.localRoadVehicleCommand(w,p,'abort',10001),'Manual emergency exit still works');
    assert(!w.roadVehicle);assert(vehicle.canPlaceLocalRoadVehicle(w,p),'Rider can place a new car on the corrected deck');
  }
 }
 for(const reject of ['authored','overlap','flight','wrongY','falling']){
  const w=saving.restoreWorldSave(previous(false),10000),p=w.players.local;
  runtime.attachEarthChunks(w,runtime.activeEarthChunks(recovery));
  if(reject==='authored'||reject==='overlap')w.voxels.edits[[x,reject==='authored'?priorY-1:next,z]]='stone';
  if(reject==='flight')p.creativeFlight=true;
  if(reject==='wrongY')p.position3D.y=priorY-1;
  if(reject==='falling')p.position3D.vy=-1;
  const before={...p.position3D};assert.equal(worldApi.restoreBridgeGrounding(w,p),'unchanged',reject);
  assert.deepEqual(p.position3D,before);
 }
 console.log('PASS bridge approach: two directed slopes; actual mesh/voxel/car across seam; bridge height, water, protected and ambiguous junctions unchanged');
}finally{await vite.close();}
