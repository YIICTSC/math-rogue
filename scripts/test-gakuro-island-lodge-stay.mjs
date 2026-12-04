import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandLodgePlacement';
export * from './src/mini-games/gakuro-island/islandLodgeConstruction';
export * from './src/mini-games/gakuro-island/islandLodgeStay';
export * from './src/mini-games/gakuro-island/islandLodgeStayData';
export * from './src/mini-games/gakuro-island/islandLodgeGuests';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const inspect=m.inspectIslandLodgeConstruction;
let tested=0;
for(const mode of ['real','play'])for(const seed of ['ribbon-river','sunrise-mile','lodge-survey-01']){
 const now=new Date(2026,11,2,12).getTime();
 const old=m.createIsland({mode,seed,name:'Test',playerName:'Traveler'},now);
 const survey=m.planIslandLodgePlacement(old);
 if(survey.code!=='placeable')continue;
 const {origin,front,footprint}=survey.plan;
 const marked={...old,lodgeBookmark:origin};
 const build=m.prepareIslandLodgeConstruction(marked,{owner:old,expectedOrigin:origin});
 assert.equal(build.code,'ready');
 assert.equal(m.readIslandSave(m.writeIslandSave(build.state)).lodgeStay,undefined);
 const at={...build.state,position:front},receipt=m.islandLodgeStayReceipt(at,inspect(at));
 assert.equal(receipt.code,'available');
 const claim={...receipt.base,theme:'woodland'};
 assert.equal(claim.guestId,'haru');
 assert.equal(m.prepareIslandLodgeStay(at,inspect(at),{...claim,guestId:'komore'}).code,'stale');
 const first=m.prepareIslandLodgeStay(Object.freeze(at),inspect(at),claim);
 assert.equal(first.code,'ready');
 const {lodgeStay,lodgeStayHistory,...rest}=first.state;
 assert.deepEqual(lodgeStayHistory,[lodgeStay]);
 assert.deepEqual(rest,at,'no clock, coins, inventory, position, or energy change');
 assert.deepEqual(lodgeStay,{day:m.getConditions(at).day,theme:'woodland'});
 const reloaded=m.readIslandSave(m.writeIslandSave(first.state));
 assert.deepEqual(reloaded.lodgeStay,lodgeStay);
 assert.equal(m.islandLodgeStayReceipt(reloaded,inspect(reloaded)).code,'stayed');
 const repeat=m.prepareIslandLodgeStay(reloaded,inspect(reloaded),{...claim,theme:'lamplight'});
 assert.equal(repeat.code,'stayed');assert.equal(repeat.state,reloaded);
 assert.equal(m.prepareIslandLodgeStay(at,inspect(at),{...claim,seed:'other'}).code,'stale');
 assert.equal(m.prepareIslandLodgeStay(at,inspect(at),{...claim,mode:mode==='real'?'play':'real'}).code,'stale');
 assert.equal(m.prepareIslandLodgeStay(at,inspect(at),{...claim,origin:{x:1,z:2}}).code,'stale');
 assert.equal(m.prepareIslandLodgeStay(at,inspect(at),{...claim,theme:'unknown'}).code,'stale');
 const oldBack={...first.state,clockMinutes:at.clockMinutes-2000};
 if(mode==='real')assert.equal(m.islandLodgeStayReceipt(oldBack,inspect(oldBack)).code,'rollback');
 const later={...reloaded,clockMinutes:at.clockMinutes+1440};
 assert(m.getConditions(later).day>m.getConditions(at).day);
 assert.equal(m.prepareIslandLodgeStay(later,inspect(later),claim).code,'stale');
 const nextOffer=m.islandLodgeStayReceipt(later,inspect(later));
 assert.equal(nextOffer.code,'available');
 const laterClaim={...nextOffer.base,theme:'lamplight'};
 assert.notEqual(laterClaim.guestId,claim.guestId);
 assert.deepEqual(m.islandLodgeStayReceipt(m.readIslandSave(m.writeIslandSave(later)),inspect(later)),nextOffer);
 const second=m.prepareIslandLodgeStay(later,inspect(later),laterClaim);
 assert.equal(second.code,'ready');
 const storedNext=m.readIslandSave(m.writeIslandSave(second.state));
 assert.deepEqual(storedNext.lodgeStay,{day:laterClaim.day,theme:'lamplight',guestId:laterClaim.guestId});
 assert.equal(m.lodgeStayGuest(storedNext.lodgeStay),laterClaim.guestId);
 assert.deepEqual(storedNext.lodgeStayHistory,[storedNext.lodgeStay,lodgeStay]);
 assert.deepEqual(m.islandLodgeStayHistory(lodgeStay,undefined),[lodgeStay]);
 assert(!m.sameIslandLodgeStayHistory(storedNext.lodgeStay,[lodgeStay],[]));
 assert(m.sameIslandLodgeStayHistory(storedNext.lodgeStay,[storedNext.lodgeStay,lodgeStay],[lodgeStay]));
 let round=second.state;
 for(let i=0;i<8;i++){
  const advance={...round,clockMinutes:round.clockMinutes+1440};
  const offer=m.islandLodgeStayReceipt(advance,inspect(advance));
  assert.equal(offer.code,'available');
  round=m.prepareIslandLodgeStay(advance,inspect(advance),{...offer.base,theme:'woodland'}).state;
 }
 assert.equal(round.lodgeStayHistory.length,7);
 assert.deepEqual(round.lodgeStayHistory.map(x=>x.day),Array.from({length:7},(_,i)=>round.lodgeStay.day-i));
 const gapped={...round,clockMinutes:round.clockMinutes+8*1440};
 const gapOffer=m.islandLodgeStayReceipt(gapped,inspect(gapped));
 assert.deepEqual(m.prepareIslandLodgeStay(gapped,inspect(gapped),{...gapOffer.base,theme:'woodland'}).state.lodgeStayHistory,
  [{day:gapOffer.base.day,theme:'woodland',...(gapOffer.base.guestId==='haru'?{}:{guestId:gapOffer.base.guestId})}]);
 const raw=JSON.parse(m.writeIslandSave(round));
 raw.state.lodgeStayHistory=[{...round.lodgeStay,theme:'lamplight'},{day:round.lodgeStay.day+1,theme:'woodland'},null,'bad',
    lodgeStay,round.lodgeStayHistory[1],{...round.lodgeStayHistory[1],theme:'lamplight'}];
 assert.deepEqual(m.readIslandSave(JSON.stringify(raw)).lodgeStayHistory,round.lodgeStayHistory.slice(0,2));
 raw.state.lodgeStayHistory=Array(29).fill(lodgeStay);
 assert.deepEqual(m.readIslandSave(JSON.stringify(raw)).lodgeStayHistory,[round.lodgeStay]);
 assert(!m.sameIslandLodgeStay(storedNext.lodgeStay,{day:laterClaim.day,theme:'lamplight'}));
 const imported=JSON.parse(m.writeIslandSave(second.state));
 for(const bad of [undefined,'not-allowlisted',5,null]){
  imported.state.lodgeStay.guestId=bad;
  const legacy=m.readIslandSave(JSON.stringify(imported));
  assert.deepEqual(legacy.lodgeStay,{day:laterClaim.day,theme:'lamplight'});
  assert.equal(m.lodgeStayGuest(legacy.lodgeStay),'haru');
  assert.equal(m.prepareIslandLodgeStay(legacy,inspect(legacy),laterClaim).code,'stayed');
 }
 const rollback={...second.state,clockMinutes:at.clockMinutes};
 assert.equal(m.prepareIslandLodgeStay(rollback,inspect(rollback),claim).code,'rollback');
 const elsewhere={...first.state,position:old.position},blocked={...first.state,position:footprint[0]};
 for(const s of [old,elsewhere,blocked,{...first.state,bambooExpedition:{active:{}}}]){
  assert.equal(m.islandLodgeStayReceipt(s,inspect(s)).code,'unavailable');
 }
 for(const invalid of [{day:-5,theme:'woodland'},{day:10_000_000,theme:'lamplight'},{day:1,theme:'hacked'},{day:1.5,theme:'woodland'},['lamplight'],null]){
  const v=JSON.parse(m.writeIslandSave(first.state));v.state.lodgeStay=invalid;
  const clean=m.readIslandSave(JSON.stringify(v));
  assert.equal(clean.lodgeStay,undefined);assert.deepEqual(clean.lodgeConstruction,first.state.lodgeConstruction);
 }
 const without=JSON.parse(m.writeIslandSave(first.state));delete without.state.lodgeConstruction;
 assert.equal(m.readIslandSave(JSON.stringify(without)).lodgeStay,undefined);
 tested++;
}
assert(tested>=4);
for(const seed of ['odd','even','ribbon-river']){
 const run=Array.from({length:9},(_,i)=>m.dailyLodgeGuest(seed,i+1));
 assert.equal(run[0],'haru');
 assert.equal(new Set(run.slice(0,3)).size,3);
 assert.deepEqual(run.slice(0,3),run.slice(3,6));
 assert(run.slice(1).every((guest,i)=>guest!==run[i]));
}
assert.notEqual(m.dailyLodgeGuest('a',2),m.dailyLodgeGuest('b',2));
for(const guest of Object.values(m.LODGE_GUESTS))for(const [i,copy] of guest.preferred.entries()){
 assert(copy&&guest.clue[i]&&guest.alternative[i]&&copy!==guest.alternative[i]);
}
console.log(`Island lodge stay: ${tested} mode/seed pairs; single daily receipt, exact owner+origin, rollback and next day, v1 sanitization, no economy mutation`);
