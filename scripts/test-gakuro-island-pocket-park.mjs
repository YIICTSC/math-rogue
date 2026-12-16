import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:['engine','islandParkData','islandParkActions','islandBridgeTopology','islandCheckupStats'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const key=p=>p.x+','+p.z,time=new Date(2026,11,5,11).valueOf(),reload=s=>m.readIslandSave(m.writeIslandSave(s));
let layouts=0,activity=0;
for(const seed of ['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:80},(_,i)=>'park-'+i)]){
 const s=m.createIsland({seed,mode:'play',name:'Park Island',playerName:'Visitor'},time);s.clockMinutes=11*60;
 const now=m.getIslandForState(s),original=m.getIslandForState({...s,parkSite:'deferred'}),door=m.islandFacilityDoor(now,m.PARK_FACILITY);
 assert.ok(door);assert.equal(m.getIsland(seed),now);assert.equal(original.tiles,now.tiles);assert.deepEqual(now.entities.slice(0,-1),original.entities);
 const reach=m.bridgeReachable(now,now.spawn),baseReach=m.bridgeReachable(original,original.spawn);
 assert.ok(reach.has(key(door)));
 assert.equal(m.islandFacilityAt(now,door),m.PARK_FACILITY);
 const plannedBody={x:door.x,z:door.z-1};
 for(const p of baseReach)assert(p===key(plannedBody)||reach.has(p));
 const raw=JSON.parse(m.writeIslandSave(s));raw.state.position=plannedBody;raw.state.customPaths[key(plannedBody)]='stone';
 const loaded=m.readIslandSave(JSON.stringify(raw));assert.ok(loaded);assert.deepEqual(loaded.position,plannedBody);
 assert.equal(loaded.customPaths[key(plannedBody)],'stone');assert.ok(loaded.parkSite&&loaded.parkSite!=='deferred');
 assert.notDeepEqual(m.islandFacilityDoor(m.getIslandForState(loaded),m.PARK_FACILITY),door);
 assert.equal(reload({...loaded,position:now.spawn,customPaths:{}}).parkSite,loaded.parkSite);
 layouts++;
 if(layouts>16)continue;
 let current={...s,position:door,energy:11,coins:24};
 const seenSpotLayouts=[];
 for(let i=0;i<3;i++){
  const v=m.parkPlan(current);
  assert.equal(v.sorted.length,0);assert.equal(v.finishedDays,i);seenSpotLayouts.push(v.spots.map(key).join('|'));
  for(const spot of v.spots){
   const which={kind:'pick',item:spot.id},p={x:spot.x,z:spot.z};
   assert.equal(m.applyParkAction({...current,position:now.spawn},p,which).code,'unavailable');
   assert.equal(m.applyParkAction({...current,clockMinutes:current.clockMinutes+9*60},p,which).code,'closed');
   assert.equal(m.applyParkAction(current,{x:8,z:0},which).code,'far');
   const got=m.applyParkAction(current,p,which);assert.equal(got.code,'picked');current=reload(got.next);assert.ok(current);
   assert.equal(m.applyParkAction(current,p,which).code,'already');
  }
  const station={x:4,z:2};
  for(const [j,id] of m.PARK_LITTER.entries()){
   const wrong={kind:'sort',item:id,bin:m.PARK_LITTER[(j+1)%3]};
   assert.equal(m.applyParkAction(current,station,wrong).code,'wrong');
   assert.equal(m.applyParkAction(current,{x:0,z:5},{...wrong,bin:id}).code,'far');
   const done=m.applyParkAction(current,station,{...wrong,bin:id});assert.equal(done.code,j===2?'finished':'sorted');
   current=reload(done.next);assert.ok(current);
  }
  assert.deepEqual(current.parkLedger.sorted,m.PARK_LITTER);assert.equal(current.parkLedger.finishedDays,i+1);
  assert.equal(m.islandCheckup(current).parkCleanupDays,i+1);
  for(const k of ['coins','energy','inventory','position'])assert.deepEqual(current[k],k==='coins'?24:k==='energy'?11:k==='position'?door:s.inventory);
  if(i>0)assert.equal(m.applyParkAction({...current,clockMinutes:current.clockMinutes-1440},{x:4,z:4},{kind:'pick',item:'paper'}).code,'clock');
  current={...current,clockMinutes:current.clockMinutes+1440};activity++;
 }
 assert.equal(new Set(seenSpotLayouts).size,3);
 const bad=JSON.parse(m.writeIslandSave(current));bad.state.parkLedger.picked=[];
 assert.equal(m.readIslandSave(JSON.stringify(bad)),null);
 assert.deepEqual(m.readIslandSaveWithBackup(JSON.stringify(bad),m.writeIslandSave(current)).parkLedger,current.parkLedger);
}
console.log('PASS',layouts,'physical park / old layout cases;',activity,'three-item completion days, discovery, sorting, once, checkup, no debit, day guard and reload.');
