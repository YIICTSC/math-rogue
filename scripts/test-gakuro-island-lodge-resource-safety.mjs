import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/fossils';
export * from './src/mini-games/gakuro-island/islandSeasonalPickups';
export * from './src/mini-games/gakuro-island/islandLodgeConstruction';
export * from './src/mini-games/gakuro-island/islandLodgePlacement';
export * from './src/mini-games/gakuro-island/islandLodgeRuntimeSafety';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const key=p=>p.x+','+p.z;
let fossils=0,seasonal=0,front=0,foot=0,dayChanges=0;
for(const seed of ['ribbon-river','sunrise-mile','runtime-safety-1']){
 const base=m.createIsland({seed,mode:'play',name:'Test island',playerName:'Traveler'},0);
 const survey=m.planIslandLodgePlacement(base);
 if(survey.code!=='placeable')continue;
 const {origin,front:entrance,footprint}=survey.plan;
 const picked={...base,lodgeBookmark:origin};
 const construction=m.prepareIslandLodgeConstruction(picked,{owner:base,expectedOrigin:origin});
 assert.equal(construction.code,'ready');
 const state=construction.state;
 const reserved=new Set([entrance,...footprint].map(key));
 const mask=m.islandLodgeResourceReservation(state);
 assert.equal(m.islandLodgeResourceReservation(state),mask,'same snapshots reuse the cached mask');
 for(const p of [entrance,...footprint])assert.equal(mask(p),true);
 assert.equal(mask(base.position),false);
 const blocked={...state,position:footprint[0]};
 assert.equal(m.inspectIslandLodgeConstruction(blocked).code,'blocked');
 assert.equal(m.islandLodgeResourceReservation(blocked)(entrance),false);
 assert.equal(m.islandLodgeResourceReservation({...blocked,position:entrance})(entrance),true);
 let previous;
 for(let d=1;d<=220;d++){
   const at={...base,clockMinutes:d*1440+23*60};
   const installed={...state,clockMinutes:at.clockMinutes};
   const raw=m.fossilSites(at),shown=m.fossilSites(installed);
   assert.deepEqual(shown,raw.filter(p=>!reserved.has(key(p))));
   if(previous&&previous!==raw.map(key).join('|'))dayChanges++;
   previous=raw.map(key).join('|');
   const hidden=raw.filter(p=>reserved.has(key(p)));
   for(const p of hidden){
    fossils++;
    const near={...installed,position:entrance,inventory:{...at.inventory,shovel:1}};
    const rejected=m.digFossil(near,p.id);
    assert.deepEqual(rejected,{state:near,code:'too-far'});
    const legacy={...near,position:p,lodgeConstruction:undefined};
    const old=m.digFossil(legacy,p.id);
    assert.equal(old.code,'dug');
    const stored=m.readIslandSave(m.writeIslandSave({...old.state,position:base.position,lodgeConstruction:state.lodgeConstruction}));
    assert.equal(stored.fossilDays[p.id],m.getConditions(at).day);
    assert.deepEqual(stored.fossilQueue,old.state.fossilQueue);
    assert.deepEqual(stored.inventory,old.state.inventory);
   }
   for(const hour of [0,4,12,20,23]){
    const old={...at,clockMinutes:d*1440+hour*60};
    const active={...installed,clockMinutes:old.clockMinutes};
    const classic=m.getIslandSeasonalPickups(old),current=m.getIslandSeasonalPickups(active);
    assert.deepEqual(current,classic.filter(p=>!reserved.has(key(p))),'no reranking or replacement');
    const missed=classic.filter(p=>reserved.has(key(p)));
    for(const p of missed){
      seasonal++;if(key(p)===key(entrance))front++;else foot++;
      const near={...active,position:entrance};
      assert.equal(m.nearbyIslandSeasonalPickup(near,[p]),undefined,'even a stale display candidate cannot be exposed');
      assert.deepEqual(m.collectIslandSeasonalPickup(near,p),{state:near,code:'unavailable'});
      const legacy={...old,position:p};
      const collected=m.collectIslandSeasonalPickup(legacy,p);
      assert.equal(collected.code,'collected');
      const ledger=m.readIslandSave(m.writeIslandSave({...collected.state,position:base.position,lodgeConstruction:state.lodgeConstruction}));
      assert.deepEqual(ledger.seasonalPickups,collected.state.seasonalPickups);
      assert.equal(ledger.inventory[p.kind],collected.state.inventory[p.kind]);
    }
    if(missed.length){
     assert.deepEqual(m.getIslandSeasonalPickups({...active,lodgeConstruction:undefined}),classic);
     assert.deepEqual(m.getIslandSeasonalPickups({...active,position:footprint[0]}),classic);
    }
   }
 }
}
const noSite=m.createIsland({seed:'clover-shores',mode:'play',name:'Test',playerName:'Traveler'},0);
assert.equal(m.planIslandLodgePlacement(noSite).code,'no-site');
assert.equal(m.islandLodgeResourceReservation(noSite)(noSite.position),false);
assert.ok(fossils>0&&seasonal>0&&front>0&&foot>0&&dayChanges>0);
console.log(`Lodge daily resource safety: ${fossils} blocked fossil slots, ${seasonal} blocked seasonal samples (${front} front, ${foot} footprint), ${dayChanges} daily allocation changes`);
