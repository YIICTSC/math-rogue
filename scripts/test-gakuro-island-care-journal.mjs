import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:['engine','islandCareData','islandDesignCanvasData','islandPondTopology','islandBridgeTopology'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
assert.equal(m.CARE_IDS.length,11);
assert.deepEqual(m.CARE_FLAG_IDS.map(id=>m.CARE_FLAGS[id].need),[3,6,9]);
const colors=m.CARE_FLAG_IDS.map(id=>m.COMMEMORATIVE_FLAGS[id]);
assert.equal(new Set(colors).size,3);assert(colors.every(m.validDesignPixels));
const reload=s=>m.readIslandSave(m.writeIslandSave(s));
let count=0;
for(const seed of ['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:9},(_,i)=>'care-'+i)])for(const mode of ['play','real']){
 const s=m.createIsland({seed,mode,name:'Island',playerName:'Care'},new Date(2026,11,5,11).valueOf());
 const initial=reload(s);
 assert.equal(initial.islandCare,undefined);assert.equal(m.applyIslandCare(s,{kind:'record'}).code,'unchanged');
 assert.equal(m.applyIslandCare(s,{kind:'display',flag:'leaf'}).code,'locked');
 for(const v of Object.values(m.careEvidence(s)))assert.equal(v,false);
 const world=m.getIslandForState(s),{id:soil}=m.islandFarmSoil(world)[0];
 const tile=world.tiles.find(t=>t.terrain==="grass"&&m.normalizeIslandPonds(s,[{x:t.x,z:t.z}]).length);
 assert(tile);
 const snapshots=[
  {...s,fishLog:{aji:1},friendships:{komugi:{points:3,lastTalkDay:1,lastGiftDay:1}},fossilDonations:{'fossil-ammonite':true}},
  {...s,parkLedger:{version:1,day:1,picked:['paper','can','bottle'],sorted:['paper','can','bottle'],finishedDays:1},
   lunchReceipt:{version:1,day:1,menu:4},campusLedger:{version:1,stamps:['landmarks']}},
  {...s,farmWatered:{[soil]:1},homeFurnishings:[{item:'lantern',x:1,z:1,rotation:0},{item:'studyDesk',x:4,z:1,rotation:0}],
   customPonds:[{x:tile.x,z:tile.z}]},
 ];
 // For the most inclusive calculation also verify independent mobility and travel evidence.
 const every={...s,...snapshots[0],...Object.fromEntries(['parkLedger','lunchReceipt','campusLedger'].map(k=>[k,snapshots[1][k]])),
  ...Object.fromEntries(['farmWatered','homeFurnishings','customPonds'].map(k=>[k,snapshots[2][k]])),
  customBridges:[{start:{x:12,z:10},end:{x:16,z:10}}],bambooExpedition:{...s.bambooExpedition,lastDay:1}};
 assert(Object.values(m.careEvidence(every)).every(Boolean));
 let ledger;
 for(const [i,merged] of snapshots.entries()){
  const r=m.applyIslandCare({...merged,islandCare:ledger},{kind:'record'});
  assert.equal(r.code,'recorded');assert.equal(r.next.islandCare.seen.length,(i+1)*3);
  const choice=m.CARE_FLAG_IDS[i],posted=m.applyIslandCare(r.next,{kind:'display',flag:choice});
  assert.equal(posted.code,'displayed');assert.equal(m.displayIslandFlag(undefined,choice),colors[i]);assert.equal(m.displayIslandFlag(colors[(i+1)%3],choice),colors[(i+1)%3]);
  assert.deepEqual(posted.next.position,s.position);assert.deepEqual(posted.next.inventory,s.inventory);
  assert.equal(posted.next.energy,s.energy);assert.equal(posted.next.coins,s.coins);
  ledger=reload(posted.next).islandCare;assert.equal(ledger.display,choice);
  if(i<2)assert.equal(m.applyIslandCare(posted.next,{kind:'display',flag:m.CARE_FLAG_IDS[i+1]}).code,'locked');
 }
 assert.equal(m.applyIslandCare({...initial,islandCare:ledger},{kind:'record'}).code,'unchanged');
 const removed=m.applyIslandCare({...initial,islandCare:ledger},{kind:'display',flag:'none'});
 assert.equal(removed.code,'hidden');assert.equal(reload(removed.next).islandCare.seen.length,9);
 const old=JSON.parse(m.writeIslandSave(removed.next));old.state.islandCare.seen=['cleanup','cleanup'];
 assert.equal(m.readIslandSave(JSON.stringify(old)),null);
 count++;
}
console.log('PASS',count,'empty/custom-save slots; 11 independent evidence areas, progressive 3/6/9 flags, retention, custom priority, no economy changes and reload.');
