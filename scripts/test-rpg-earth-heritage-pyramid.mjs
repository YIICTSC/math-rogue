import assert from 'node:assert/strict';
import {build} from 'esbuild';
const imports={A:'earthWorld/atlas',C:'earthWorld/atlasChunk',H:'earthWorld/atlasHeritage',V:'voxel',R:'earthWorld/atlasRuntime',W:'earthWorld/atlasWorld',E:'engine',M:'earthWorld/atlasMesh',Wire:'earthWorld/atlasWire',Save:'worldSave'};
const contents=Object.entries(imports).map(([k,p])=>"export * as "+k+" from './src/rpg/"+p+"';").join('');
const bundle=await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const {A,C,H,V,R,W,E,M,Wire,Save}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const p=A.makeEarthProject('Synthetic heritage regression',{lat:29.979167,lon:31.134167},1000,'standard');
const make=(id,l,f,r,b,tag={})=>({id:1,type:'area',kind:'building',tags:{building:'yes',height:139,'earth:vector-id':id,...tag},bounds:[l,f,r,b],rings:[[{x:l,z:f},{x:r,z:f},{x:r,z:b},{x:l,z:b},{x:l,z:f}]]});
const khufu=make('buildings:44203972',-108.4,-115.7,116.8,115.0);
const legacy={...khufu,tags:{...khufu.tags,'earth:vector-id':'synthetic-baseline'}};
const selected=H.earthKnownPyramid(p,khufu);assert(selected);
assert.equal(H.earthPyramidHeight(selected,selected.x,selected.z),139);
for(const shape of [legacy,make('buildings:44203972',-352,-116,-127,115),
 make('buildings:44203972',-84,-115,116,115),make('buildings:44203972',-108,-115,117,115,{'roof:shape':'flat'}),
 make('buildings:44203972',-108,-115,117,115,{height:146.5}),make('buildings:44203972',-108,-115,117,115,{'plateau:building':'1'}),
 {...khufu,rings:[khufu.rings[0],khufu.rings[0]]}])assert.equal(H.earthKnownPyramid(p,shape),undefined);
assert.equal(H.earthKnownPyramid({...p,vectorVersion:undefined},khufu),undefined);
assert.equal(H.earthKnownPyramid({...p,designVersion:undefined},khufu),undefined);
assert.equal(H.earthKnownPyramid(A.makeEarthProject('Rome',{lat:41.8902,lon:12.4922}),khufu),undefined);
const raster={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
const gen=(pr,shape,cx,cz)=>C.generateEarthChunk(pr,cx,cz,raster,[shape],'ready',async()=>42,true);
async function column(project,shape,x,z){
 const {cx,cz,index}=A.earthChunkAt(x,z),c=await gen(project,shape,cx,cz);
 return {depth:c.roof[index]-c.base[index],style:c.building[index],roof:c.roof[index],c};
}
for(const quality of ['standard','light']){
 const project={...p,quality};
 const samples=[];
 for(const [x,z] of [[4,0],[-50,0],[-98,0],[103,0],[4,-101],[0,101]]){
  const newer=await column(project,khufu,x,z),older=await column(project,legacy,x,z);
  assert.equal(newer.style,older.style);
  for(const field of ['heights','sources','water','deck','track','base','cover','building','walls'])assert.deepEqual(newer.c[field],older.c[field]);
  samples.push(newer.depth);
 }
 assert.equal(samples[0],139);assert(samples[1]>55&&samples[1]<95);
 assert(samples.slice(2).every(h=>h>=2&&h<=22),quality+' four edges taper: '+samples);
 const edges=[];
 for(const x of [-97,-96,-95]){
  const a=await column(project,khufu,x,0);edges.push(a.depth);
 }
 assert(edges[0]<=edges[1]&&edges[1]<=edges[2]&&edges[2]-edges[0]<=3,'No roof seam at chunk boundary');
}
// Vector IDs seed paint variation, not structure/geometry or traversal.
const structuralChunk=({paint,...chunk})=>chunk;
const west=make('buildings:44203973',-353,-116,-128,115),westOld=await column(p,west,-140,0);
assert.deepEqual(structuralChunk(westOld.c),structuralChunk(await gen(p,{...west,tags:{...west.tags,'earth:vector-id':'legacy'}},Math.floor(-140/16),0)));
const rome=A.makeEarthProject('Rome',{lat:41.8902,lon:12.4922},1000,'standard');
const colosseum=make('buildings:18348273',-75,-79,103,27,{height:49});
assert.deepEqual(structuralChunk((await column(rome,colosseum,4,0)).c),structuralChunk((await column(rome, {...colosseum,tags:{...colosseum.tags,'earth:vector-id':'legacy'}},4,0)).c));

// Saved host stood on the erroneous former roof. No position is edited until
// the building's authenticated loaded column and its former floor are proven.
const x=-98,z=0,old=await column(p,legacy,x,z),fixed=await column(p,khufu,x,z);
const w=W.createEarthWorld(p,undefined,0);
assert(E.addPlayer(w,'old','Fixture'));w.hostId='old';w.started=true;
w.players.old.x=x;w.players.old.y=z;w.players.old.position3D={x:x+.5,y:old.roof,z:z+.5};
const original=JSON.stringify(w);
const store=new R.EarthChunks(p);
for(let cx=-8;cx<=-5;cx++)for(let cz=-1;cz<=1;cz++)store.put(await gen(p,khufu,cx,cz));
const useFixture=()=>JSON.parse(original);
const restored=useFixture();
assert.equal(W.restoreKhufuGrounding(restored,restored.players.old),'waiting');
R.attachEarthChunks(restored,store);
W.restoreEarthHost(restored,'old','restored');
assert.equal(W.restoreKhufuGrounding(restored,restored.players.restored),'adjusted');
const player=restored.players.restored,hp=player.hp;
assert.equal(player.position3D.y,fixed.roof,'Grounding runs directly on restored host after column streaming');
assert.equal(V.floorAt(restored,x,z,old.roof+1),fixed.roof);
assert(V.bodyClear(restored,x,z,fixed.roof));
assert.equal(player.hp,hp);
assert.equal(player.position3D.x,x+.5);assert.equal(player.position3D.z,z+.5);
assert.equal(W.restoreKhufuGrounding(restored,player),'unchanged','No repeated snap');
assert.equal(JSON.stringify(w),original,'The source snapshot is untouched');
assert.deepEqual(restored.voxels.edits,w.voxels.edits);
player.life.bag.plank=9;
const profile={id:'WARRIOR',currentHp:player.hp,maxHp:player.maxHp,gold:0,deck:[],relics:[]};
player.profile={hp:profile.currentHp,maxHp:profile.maxHp,gold:profile.gold,deck:[]};
const saveClone=Save.makeWorldSave(restored,'restored',profile,1200).world;
assert.equal(saveClone.players.restored.position3D.y,old.roof);
assert.equal(saveClone.players.restored.life.bag.plank,9,'Only the saved Y is preserved, not other state');
assert.equal(player.position3D.y,fixed.roof,'Autosave must not move the running player');
assert(V.applyVoxel(restored,player,{type:'voxel-move',dx:.2,dy:0},1250));
const movedSave=Save.makeWorldSave(restored,'restored',profile,1300).world;
assert.equal(movedSave.players.restored.position3D.y,player.position3D.y,'Intentional walking restores ordinary saves');
assert.notEqual(movedSave.players.restored.position3D.y,old.roof);
for(const alter of [
 (_,p)=>{p.creativeFlight=true;},
 (_,p)=>{p.position3D.vy=-.1;},
 (_,p)=>{p.position3D.y--;},
 (w,p)=>{w.roadVehicle={riderId:p.id};},
 (w)=>{w.voxels.edits[`${x},${old.roof-1},${z}`]='plank';},
 (w)=>{w.voxels.edits[`${x},${fixed.roof-1},${z}`]=null;},
]){
 const trial=useFixture(),current=trial.players.old;alter(trial,current);R.attachEarthChunks(trial,store);
 const before=JSON.stringify(trial);assert.equal(W.restoreKhufuGrounding(trial,current),'unchanged');
 assert.equal(JSON.stringify(trial),before,'Rejected grounding may not alter the player, edit, or vehicle');
}
const ordinary=useFixture(),otherChunks=new R.EarthChunks(p);
otherChunks.put((await column(p,legacy,x,z)).c);
R.attachEarthChunks(ordinary,otherChunks);
assert.equal(W.restoreKhufuGrounding(ordinary,ordinary.players.old),'unchanged');
console.log('PASS old Khufu roof safely repositions only a grounded player copy; flight, buggy, edits and other structures preserved');
console.log('PASS Khufu only, light/normal, slope and seam, west neighbor/Rome, collision and no original save changes');

// Production shared paths use the default loader and the original generic
// geometry. These vector IDs intentionally seed different facade paint.
// The terrain bytes and every other wire field must still be identical.
const center={x,z},key=A.earthChunkAt(x,z),networked=new R.EarthChunks(p),generic=new R.EarthChunks(p);
networked.put(await C.generateEarthChunk(p,key.cx,key.cz,raster,[khufu],'ready',async()=>42));
generic.put(await C.generateEarthChunk(p,key.cx,key.cz,raster,[legacy],'ready',async()=>42));
const packet=new Wire.EarthChunkWriter().build(networked,center);
const genericPacket=new Wire.EarthChunkWriter().build(generic,center);
const withoutFacadePaint=(value)=>({...value,chunks:value.chunks.map(({paint,...row})=>row)});
assert(packet&&genericPacket);
assert.deepEqual(withoutFacadePaint(packet),withoutFacadePaint(genericPacket));
const received=new R.EarthChunks(p);
assert(packet&&Wire.applyEarthChunks(received,center,packet));
const remoteColumn=received.column(x,z);
assert(!H.isKhufuMasonry(remoteColumn.chunk,remoteColumn.index));
assert.equal(remoteColumn.chunk.roof[remoteColumn.index],old.roof);
for(let y=42;y<fixed.roof;y++)assert.equal(V.blockAt(restored,x,y,z),'sandstone');
assert(V.bodyClear(restored,x,z,fixed.roof));
assert(!V.bodyClear(restored,x,z,fixed.roof-2));
const localColumn=R.earthColumn(restored,x,z);
// Geometry, including the faces crossing whole rises, agrees in both LODs.
// No horizontal office floor fragments can appear above the bare ground
// and below the natural Khufu roof.
for(const step of [1,2,4]){
 const {dry}=M.surfaceMesh(restored,localColumn.chunk,step),mesh=dry.geometry();
 const positions=mesh.getAttribute('position');
 let nearSloped=0;
 for(let i=0;i<positions.count;i+=4){
  const heights=[0,1,2,3].map(j=>positions.getY(i+j));
  if(Math.max(...heights)<=42)continue;
  if(Math.min(...heights)!==Math.max(...heights)){
   if(Math.max(...heights)-Math.min(...heights)>=2)nearSloped++;
   continue;
  }
  const wx=Math.min(...[0,1,2,3].map(j=>positions.getX(i+j)))+localColumn.chunk.cx*16;
  const wz=Math.min(...[0,1,2,3].map(j=>positions.getZ(i+j)))+localColumn.chunk.cz*16;
  assert.equal(heights[0],R.earthColumn(restored,wx,wz).chunk.roof[R.earthColumn(restored,wx,wz).index],'Only the stepped roof top has an elevated horizontal face');
 }
 assert(nearSloped>0,'Risers cover multi-voxel gaps in step '+step);
 mesh.dispose();
}
const uneven={...raster,heights:new Int16Array(256).fill(38)};
const foot=await C.generateEarthChunk(p,key.cx,key.cz,uneven,[khufu],'ready',async()=>42,true);
assert.equal(foot.base[key.index],42);
for(let iy=38;iy<42;iy++)assert.equal(C.naturalEarthBlock(foot,key.index,x,iy,z,p),'sandstone','The matched building must meet the lower natural slope');
console.log('PASS closed near/far roof risers, no hollow floors, and unchanged terrain packets in shared worlds (facade paint varies by ID)');
