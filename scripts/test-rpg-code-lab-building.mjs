import assert from 'node:assert/strict';
import {createServer} from 'vite';
const loader=await createServer({configFile:false,publicDir:false,server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'});
try{
 const [E,C,V,L]=await Promise.all(['engine','codeLab/sharedCourse','voxel','life'].map(n=>loader.ssrLoadModule('/src/rpg/'+n+'.ts')));
 let now=5000;
 const building={origin:{x:40,y:4,z:40},width:3,depth:3,height:3};
 const game={endsAt:0,score:0,outcome:'',targets:[],duration:120,building};
 const setup=()=>{
  const w=E.createWorld(12,undefined,0,now,'COOP');
  const n=E.WIDTH*E.HEIGHT;
  w.earthTerrain={version:1,lat:35.7,lon:140.3,source:'standard',baseElevation:4,heights:Array(n).fill(4),features:Array(n).fill(0),buildingHeights:Array(n).fill(0)};
  for(const id of ['host','guest','outside']){
   E.addPlayer(w,id,id);
   w.players[id].position3D={x:39.5,z:39.5,y:4,surface2D:true};
   L.lifePlayer(w.players[id]).bag.stone=100;
   L.lifePlayer(w.players[id]).energy=100;
  }
  w.hostId='host';w.started=true;return w;
 };
 const course=(w,id,command,extra={})=>C.applyLabCourse(w,w.players[id],{command,course:w.codeLabCourse?.id,...extra},now,game);
 const work=(w,id,tile,broken=false)=>{
  now+=300;const p=w.players[id];
  assert.equal(V.applyVoxel(w,p,{type:broken?'voxel-break':'voxel-place',...tile,...(broken?{}:{block:'stone'})},now),true,JSON.stringify(tile));
  assert.equal(V.blockAt(w,tile.x,tile.y,tile.z),broken?null:'stone');
 };
 const tick=w=>C.advanceLabCourse(w,now,()=>{});
 const w=setup();
 assert.equal(course(w,'host','course-publish',{title:'House',mode:'race'}),false);
 assert.equal(C.applyLabCourse(w,w.players.host,{command:'course-publish',title:'Invalid',mode:'coop'},now,{...game,building:{...building,width:13}}),false);
 assert.equal(C.applyLabCourse(w,w.players.host,{command:'course-publish',title:'Wrong area',mode:'coop'},now,{...game,building:{...building,origin:{x:-300,y:4,z:40}}}),false);
 const old={x:40,y:4,z:40},outside={x:41,y:4,z:40},floors=[];
 for(let x=40;x<=42;x++)for(let z=38;z<=40;z++)floors.push({x,y:4,z});
 work(w,'host',old);
 assert.equal(course(w,'host','course-publish',{title:'House',mode:'coop'}),true);
 assert.equal(course(w,'host','course-join'),true);
 assert.equal(course(w,'guest','course-join'),true);
 assert.equal(course(w,'host','course-start'),true);
 now=w.codeLabCourse.startsAt+1;
 work(w,'outside',outside);
 work(w,'guest',{x:40,y:4,z:41}); // south of the north-facing plot
 tick(w);
 assert.deepEqual(w.codeLabCourse.buildingProgress,{placed:0,required:26,complete:false});
 const corners=(x,z)=>(x===40||x===42)&&(z===38||z===40);
 for(const [i,tile] of floors.entries()){
  if(tile.z===40&&tile.x<=41)continue;
  work(w,i%2?'host':'guest',tile);
 }
 for(const [i,tile] of floors.entries())if(corners(tile.x,tile.z))work(w,i%2?'host':'guest',{...tile,y:5});
 tick(w);
 assert.equal(w.codeLabCourse.won,undefined,'pillars and incomplete floor cannot win');
 for(const [i,tile] of floors.entries()){
  if(!corners(tile.x,tile.z)&&(tile.x===40||tile.x===42||tile.z===38))work(w,i%2?'host':'guest',{...tile,y:5}); // open doorway at south
  work(w,i%2?'guest':'host',{...tile,y:6});
 }
 tick(w);
 assert.equal(w.codeLabCourse.buildingProgress.placed,24,'preexisting and outsider cells excluded');
 const removed={x:42,y:6,z:40};
 work(w,'host',removed,true);
 tick(w);
 assert.equal(w.codeLabCourse.buildingProgress.placed,23,'destruction reduces progress');
 work(w,'guest',old,true);work(w,'guest',old);
 work(w,'host',outside,true);work(w,'host',outside);
 tick(w);assert.equal(w.codeLabCourse.buildingProgress.placed,25);
 assert.equal(course(w,'guest','course-leave'),true);
 work(w,'host',removed);
 tick(w);
 assert.equal(w.codeLabCourse.won,true,'attributed guest work survives departure; remaining player completes structure');
 assert.deepEqual(w.codeLabCourse.buildingProgress,{placed:26,required:26,complete:true});
 const solo=setup();
 assert.equal(C.applyLabCourse(solo,solo.players.host,{command:'course-publish',title:'Mini house',mode:'coop'},now,{...game,building:{...building,width:2,depth:2,height:2}}),true);
 assert.equal(course(solo,'host','course-join'),true);
 assert.equal(course(solo,'host','course-start'),true);
 now=solo.codeLabCourse.startsAt+1;
 for(let y=4;y<6;y++)for(let x=40;x<42;x++)for(let z=39;z<41;z++)work(solo,'host',{x,y,z});
 tick(solo);assert.equal(solo.codeLabCourse.won,true,'a single player can finish a building goal');
 console.log('Code Lab construction objective: solo, cooperative credit, preexisting/outsider exclusion, north bounds, destruction and windows PASS.');
}finally{await loader.close();}
