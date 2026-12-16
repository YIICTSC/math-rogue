import assert from 'node:assert/strict';
import {createServer} from 'vite';

const loader=await createServer({configFile:false,publicDir:false,server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'});
try{
 const [E,A,C,S]=await Promise.all(['engine','codeLab/authority','codeLab/sharedCourse','codeLab/earthCourseSamples'].map(n=>loader.ssrLoadModule('/src/rpg/'+n+'.ts')));
 const now=5_000;
 const make=()=>{
  const w=E.createWorld(12,undefined,0,now,'COOP');
  const n=E.WIDTH*E.HEIGHT;
  w.earthTerrain={version:1,lat:35.7,lon:140.3,source:'standard',baseElevation:4,heights:Array(n).fill(4),features:Array(n).fill(0),buildingHeights:Array(n).fill(0)};
  E.addPlayer(w,'host','Host');E.addPlayer(w,'guest','Guest');w.hostId='host';w.started=true;
  for(const p of Object.values(w.players))p.position3D={x:40.5,z:40.5,y:4,surface2D:true};
  return w;
 };
 const move=(p,cell)=>{p.position3D={x:cell.x+.5,y:cell.y,z:cell.z+.5,surface2D:true};};
 const action=(w,p,input,at=now)=>A.applyCodeLabAction(w,w.players[p],{type:'code-lab',...input},at);
 const solo=make();
 assert.equal(action(solo,'host',{command:'course-sample',sample:'race',solo:true,language:0}),true);
 const race=solo.codeLabCourse;
 assert.equal(race.mode,'race');assert.equal(race.targets.length,2);assert.equal(race.duration,90);
 assert.deepEqual(Object.keys(race.players),['host']);assert.notEqual(race.phase,'lobby');
 const walkStart=(race.startsAt??now)+1;
 for(const {cell} of race.targets){move(solo.players.host,cell);C.advanceLabCourse(solo,walkStart,()=>{});}
 move(solo.players.host,race.goal);C.advanceLabCourse(solo,walkStart+1,()=>{});
 assert.equal(race.phase,'finished');assert(race.players.host.finishedAt);
 const room=make();
 assert.equal(action(room,'host',{command:'course-sample',sample:'coop',solo:false,language:1}),true);
 const game=room.codeLabCourse,id=game.id;
 assert.equal(game.phase,'lobby');assert.equal(game.targets.length,3);assert.equal(game.duration,120);
 assert.equal(action(room,'guest',{command:'course-sample',sample:'race',solo:true,language:0}),false,'cannot replace an active game');
 assert.equal(action(room,'guest',{command:'course-join',course:id}),true);
 assert.equal(action(room,'guest',{command:'course-start',course:id}),false);
 assert.equal(action(room,'host',{command:'course-start',course:id}),true);
 const active=(game.startsAt??now)+1;
 game.targets.forEach(({cell},i)=>{move(room.players[i%2?'guest':'host'],cell);C.advanceLabCourse(room,active+i,()=>{});});
 move(room.players.guest,game.goal);C.advanceLabCourse(room,active+3,()=>{});
 assert.equal(game.phase,'finished');assert.equal(game.won,true);assert.equal(C.courseHits(game,'host').length,3);
 const unavailable=make();unavailable.players.host.creativeFlight=true;
 assert.equal(action(unavailable,'host',{command:'course-sample',sample:'race',solo:true,language:0}),false);
 unavailable.players.host.creativeFlight=undefined;
 assert.equal(action(unavailable,'host',{command:'course-sample',sample:'../invalid',solo:true,language:0}),false);
 delete unavailable.earthTerrain;assert(!S.hasEarthCourseSamples(unavailable));
 assert.equal(action(unavailable,'host',{command:'course-sample',sample:'race',solo:true,language:0}),false);
 console.log('PASS Earth course samples: ground-relative race and co-op, solo start, two-player authority, results, slot ownership, invalid input and scope.');
}finally{await loader.close();}
