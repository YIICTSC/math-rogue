import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
 export * from './src/mini-games/gakuro-island/islandTownHallData';
 export * from './src/mini-games/gakuro-island/islandTownHallActions';
 export * from './src/mini-games/gakuro-island/islandTownOutingActions';
 export * from './src/mini-games/gakuro-island/islandParkActions';
 export * from './src/mini-games/gakuro-island/islandWindHallActions';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
const replay=s=>e.readIslandSave(e.writeIslandSave(s));
for(const [month,season] of [[3,'spring'],[6,'summer'],[9,'autumn'],[11,'winter']]){
 for(const idea of e.TOWN_IDEA_IDS){
  const time=new Date(2026,month,5,11).valueOf(),venue=e.townVenue(idea);
  const base=e.createIsland({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Tester'},time);
  const open={...base,parkSite:'garden',windHallSite:'hill',coins:46,energy:19,
   townJournal:{version:1,plans:{[season]:idea,[(season==='summer'?'spring':'summer')]:'walk'}}};
  const door=e.townVenueDoor(open,idea);assert(door,idea+' needs a reachable built venue');
  assert.equal(e.townVenueDoor({...open,parkSite:'deferred',windHallSite:'deferred'},idea),undefined);
  assert.equal(e.townVenueDoor({...open,position:{x:-500,z:-500}},idea),undefined);
  const inside={...open,position:door};
  let state=replay(inside);
  assert.deepEqual(state.townJournal,inside.townJournal);
  assert.equal(e.townOuting(open,venue),undefined);
  assert.equal(e.townOuting(state,venue==='facility-park'?'facility-wind-hall':'facility-park'),undefined);
  for(let i=0;i<3;i++){
   const p=e.townOuting(state,venue);assert.equal(p.season,season);assert.equal(p.count,i);
   assert(e.nearTownOuting(p.spot.point,p.spot.point,venue));
   assert.equal(e.advanceTownOuting(state,venue,{x:4,z:5},p.key).code,'far');
   assert.equal(e.advanceTownOuting(state,venue,p.spot.point,'old').code,'stale');
   assert.equal(e.advanceTownOuting({...state,clockMinutes:state.clockMinutes-420},venue,p.spot.point,p.key).code,'closed');
   const advanced=e.advanceTownOuting(state,venue,p.spot.point,p.key);
   assert.equal(advanced.code,i===2?'finished':'step');
   const next=replay(advanced.next);assert(next);assert(!e.sameTownJournal(next.townJournal,state.townJournal));
   assert.deepEqual(next.townJournal.plans,inside.townJournal.plans);
   for(const k of ['coins','energy','inventory','position','parkLedger','windHall','facilityConstruction'])assert.deepEqual(next[k],state[k]);
   assert.equal(e.advanceTownOuting(next,venue,p.spot.point,p.key).code,'stale');
   state=next;
  }
  const complete=e.townOuting(state,venue);assert.equal(complete.count,3);assert.equal(complete.spot,undefined);
  assert.equal(e.advanceTownOuting(state,venue,{x:4,z:2},complete.key).code,'unavailable');
  const removed=replay({...state,townJournal:{...state.townJournal,plans:{}}});
  assert.deepEqual(removed.townJournal.outings,{[e.townOutingKey(season,idea)]:3});
  assert.equal(e.townOuting(removed,venue),undefined);
  const restored=replay({...removed,townJournal:{...removed.townJournal,plans:{[season]:idea}}});
  assert.equal(e.townOuting(restored,venue).count,3);
 }
}
for(const outings of [{invalid:1},{'spring:walk':0},{'spring:walk':4},{'spring:walk':1.5},{'spring:walk':'1'},[],null]){
 assert.equal(e.readTownJournal({version:1,plans:{spring:'walk'},outings}),undefined);
}
console.log('PASS four seasons × three outings; reachable entrances, physical checkpoints, time and stale guard, resume, preserved plans/materials, old/corrupt saves');
