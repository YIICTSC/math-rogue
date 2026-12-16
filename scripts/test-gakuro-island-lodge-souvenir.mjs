import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandLodgePlacement';
export * from './src/mini-games/gakuro-island/islandLodgeConstruction';
export * from './src/mini-games/gakuro-island/islandLodgeStay';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const inspect=m.inspectIslandLodgeConstruction;
let count=0;
for(const mode of ['real','play'])for(const seed of ['ribbon-river','sunrise-mile','lodge-survey-01']){
 const old=m.createIsland({mode,seed,name:'Test',playerName:'Traveler'},new Date(2026,11,2,12).getTime());
 const map=m.planIslandLodgePlacement(old);
 if(map.code!=='placeable')continue;
 const {origin,front,footprint}=map.plan;
 const building=m.prepareIslandLodgeConstruction({...old,lodgeBookmark:origin},{owner:old,expectedOrigin:origin});
 const at={...building.state,position:front};
 assert.equal(m.lodgePostcardOffer(at,inspect(at)).code,'unavailable');
 const receipt=m.islandLodgeStayReceipt(at,inspect(at));
 const stay=m.prepareIslandLodgeStay(at,inspect(at),{...receipt.base,theme:'woodland'}).state;
 const durable=m.readIslandSave(m.writeIslandSave(stay));
 const offer=m.lodgePostcardOffer(durable,inspect(durable));
 assert.equal(offer.code,'available');
 assert.equal(m.prepareLodgePostcard(durable,inspect(durable),{...offer.claim,seed:'other'}).code,'stale');
 assert.equal(m.prepareLodgePostcard(durable,inspect(durable),{...offer.claim,origin:{x:1,z:2}}).code,'stale');
 assert.equal(m.prepareLodgePostcard(durable,inspect(durable),{...offer.claim,stay:{...offer.claim.stay,day:offer.claim.stay.day+1}}).code,'stale');
 assert.equal(m.lodgePostcardOffer({...durable,position:footprint[0]},inspect({...durable,position:footprint[0]})).code,'unavailable');
 const take=m.prepareLodgePostcard(Object.freeze(durable),inspect(durable),offer.claim);
 assert.equal(take.code,'ready');
 const {lodgeSouvenir,...rest}=take.state;
 assert.equal(lodgeSouvenir,'seaside-postcard');assert.deepEqual(rest,durable,'no other state or guestbook changes');
 const owned=m.readIslandSave(m.writeIslandSave(take.state));
 assert.deepEqual(owned.lodgeStayHistory,durable.lodgeStayHistory);
 for(const delta of [-1440,0,1440]){
  const changed={...owned,clockMinutes:owned.clockMinutes+delta};
  assert.equal(m.lodgePostcardOffer(changed,inspect(changed)).code,'owned');
  assert.equal(m.prepareLodgePostcard(changed,inspect(changed),offer.claim).code,'owned');
  if(delta){
   const unowned={...changed,lodgeSouvenir:undefined};
   assert.equal(m.lodgePostcardOffer(unowned,inspect(unowned)).code,'unavailable');
  }
 }
 const encoded=JSON.parse(m.writeIslandSave(owned));
 for(const invalid of [undefined,true,'unknown',{id:'seaside-postcard'},['seaside-postcard']]){
  encoded.state.lodgeSouvenir=invalid;
  const decoded=m.readIslandSave(JSON.stringify(encoded));
  assert.equal(decoded.lodgeSouvenir,undefined);
  assert.deepEqual(decoded.lodgeStayHistory,durable.lodgeStayHistory);
 }
 count++;
}
assert(count>=4);
console.log('Island lodge postcard: '+count+' exact mode/seed cases, front/owner/day/build, no economy changes, one postcard, v1 sanitation and retained guestbook');
