import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:['engine','islandCampusData','islandCampusActions','islandDistrictActions','islandDistrictLayout','islandBridgeTopology'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const key=p=>p.x+','+p.z;
const doors=(w)=>m.CAMPUS_BUILDINGS.map(id=>({id,door:m.islandFacilityDoor(w,id)}));
const time=new Date(2026,11,5,11).valueOf();
const seeds=['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:80},(_,i)=>'campus-'+i)];
let layouts=0,stampCount=0,gymCount=0;
for(const seed of seeds)for(const mode of ['play','real']){
 const base=m.createIsland({seed,name:'Class room test',playerName:'Player',mode},time);
 if(mode==='play')base.clockMinutes=11*60;
 const original=m.getIslandForState({...base,campusSite:'deferred'}),world=m.getIslandForState(base);
 assert.equal(original.tiles,world.tiles);assert.equal(original.width,world.width);
 assert.equal(world.entities.length-original.entities.length,2,seed);
 assert.deepEqual(world.entities.filter(e=>!m.CAMPUS_BUILDINGS.includes(e.id)),original.entities);
 const reach=m.bridgeReachable(world,world.spawn),old=m.bridgeReachable(original,original.spawn);
 const locations=doors(world),unwalkable=new Set(locations.map(({door:p})=>p.x+','+(p.z-1)));
 for(const {id,door} of locations){assert.ok(reach.has(key(door)));assert.equal(m.islandFacilityAt(world,door),id);}
 for(const p of old)assert(unwalkable.has(p)||reach.has(p),key(world.spawn)+' '+p);
 // Position and player-authored paving at a former vacant school site survive.
 const oldEnvelope=JSON.parse(m.writeIslandSave({...base,campusSite:'deferred'}));
 delete oldEnvelope.state.campusSite;
 const schoolLot=locations[0].door,formerTile={x:schoolLot.x,z:schoolLot.z-1};
 oldEnvelope.state.position=formerTile;oldEnvelope.state.customPaths[key(formerTile)]='stone';
 const adopted=m.readIslandSave(JSON.stringify(oldEnvelope));assert.ok(adopted);
 assert.deepEqual(adopted.position,formerTile);assert.equal(adopted.customPaths[key(formerTile)],'stone');
 assert.notDeepEqual(doors(m.getIslandForState(adopted)),locations);assert.ok(adopted.campusSite&&adopted.campusSite!=='deferred');
 const adopter=m.readIslandSave(m.writeIslandSave({...adopted,position:world.spawn,customPaths:{}}));
 assert.equal(adopter.campusSite,adopted.campusSite,'layout stable after unrelated later edit');
 layouts++;
 // Test all activities in each of three presets and seven generated maps.
 if(!seeds.slice(0,10).includes(seed))continue;
 let s={...base,position:locations[0].door,coins:51,energy:15};
 for(const lesson of m.SCHOOL_STATIONS){
  const p={x:lesson.x,z:lesson.z+1},answer=m.SCHOOL_MAP_LESSONS[lesson.topic].correct;
  const cmd={kind:'stamp',topic:lesson.topic,answer};
  assert.equal(m.applyCampusAction(s,{x:0,z:5},cmd).code,'far');
  assert.equal(m.applyCampusAction(s,p,{...cmd,answer:(answer+1)%3}).code,'wrong');
  assert.equal(m.applyCampusAction({...s,position:locations[1].door},p,cmd).code,'unavailable');
  assert.equal(m.applyCampusAction({...s,clockMinutes:s.clockMinutes+9*60},p,cmd).code,'closed');
  const done=m.applyCampusAction(s,p,cmd);assert.equal(done.code,'stamped');
  s=m.readIslandSave(m.writeIslandSave(done.next));assert.equal(m.applyCampusAction(s,p,cmd).code,'already');stampCount++;
 }
 assert.deepEqual(s.campusLedger.stamps,m.SCHOOL_TOPICS);
 s={...s,position:locations[1].door};
 for(const [i,total] of [10000,9200,11100].entries()){
  const now=i*100000+100;
  const started=m.startGymCourse(s,m.GYM_LINE,now);assert.ok(started);
  assert.equal(m.startGymCourse(s,{x:0,z:0},now),null);
  assert.equal(m.markGymCourse(s,m.GYM_CONES[1],started,now+1000),started);
  let course=started;
  for(const [index,cone] of m.GYM_CONES.entries())course=m.markGymCourse(s,cone,course,now+1000+index*1000);
  assert.equal(course.marks.length,4);
  assert.equal(m.finishGymCourse(s,m.GYM_LINE,course,now+500),null);
  assert.equal(m.finishGymCourse(s,{x:7,z:4},course,now+total),null);
  const approved=m.finishGymCourse(s,m.GYM_LINE,course,now+total);
  const result=m.applyCampusAction(s,m.GYM_LINE,{kind:'gym',run:approved});assert.equal(result.code,'saved');
  s=m.readIslandSave(m.writeIslandSave(result.next));assert.ok(s);
  assert.equal(m.applyCampusAction(s,m.GYM_LINE,{kind:'gym',run:approved}).code,'invalid');
  assert.equal(s.campusLedger.gym.rounds,i+1);assert.equal(s.campusLedger.gym.last,total);
  assert.equal(s.coins,51);assert.equal(s.energy,15);assert.deepEqual(s.position,locations[1].door);
  assert.deepEqual(s.campusLedger.stamps,m.SCHOOL_TOPICS);gymCount++;
 }
 assert.equal(s.campusLedger.gym.best,9200);
 const bad=JSON.parse(m.writeIslandSave(s));bad.state.campusLedger.gym.best=11199;
 assert.equal(m.readIslandSave(JSON.stringify(bad)),null);
 assert.deepEqual(m.readIslandSaveWithBackup(JSON.stringify(bad),m.writeIslandSave(s)).campusLedger,s.campusLedger);
}
const blank=m.createIsland({seed:'ribbon-river',name:'Deferred island',playerName:'Player',mode:'real'},time);
const original=m.getIslandForState({...blank,campusSite:'deferred'}),hall=original.entities.find(e=>e.id==='hall');
const hallApproach=original.tiles.find(p=>m.canWalk(original,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
const base={...blank,position:{x:hallApproach.x,z:hallApproach.z}},paths={};
for(const site of Object.keys(m.CAMPUS_SITES)){
 const {door}=doors(m.getIslandForState({...base,campusSite:site}))[0];
 paths[door.x+','+(door.z-1)]='stone';
}
const preserved=m.readIslandSave(m.writeIslandSave({...base,customPaths:paths}));
assert.equal(preserved.campusSite,'deferred');assert.deepEqual(preserved.customPaths,paths);
assert.equal(m.availableCampusInstallation(preserved),undefined);
const [freed,...held]=Object.entries(paths);
const available={...preserved,customPaths:Object.fromEntries(held)};
const site=m.availableCampusInstallation(available);assert.equal(site,'courtyard');
const installed=m.readIslandSave(m.writeIslandSave({...available,campusSite:site}));
assert.equal(installed.campusSite,'courtyard');assert.deepEqual(installed.customPaths,available.customPaths);assert.deepEqual(installed.position,available.position);
console.log('PASS',layouts,'campus and legacy alternatives',stampCount,'site-bound stamps',gymCount,'ordered gym rounds with replay, save, record and backup.');
