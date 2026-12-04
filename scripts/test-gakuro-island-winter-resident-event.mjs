import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles}=await build({stdin:{
  contents:`export {createIsland,getConditions,getResidents,readIslandSave,writeIslandSave} from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/islandWinterResidentEvent';`,
  resolveDir:process.cwd(),loader:'ts',
},bundle:true,platform:'node',format:'esm',write:false});
const {
  createIsland,getConditions,getResidents,readIslandSave,writeIslandSave,
  previewWinterResidentEvent,completeWinterResidentEvent,parseWinterResidentLedger,
  WINTER_RESIDENT_ID,WINTER_RESIDENT_CONVERSATION,
}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const epoch=(year,month,day,h=12,m=0)=>new Date(year,month-1,day,h,m).getTime()/60_000;
const slot=mode=>createIsland({seed:'winter-event-test',name:'Test island',playerName:'Traveler',mode},epoch(2026,2,1)*60_000);
const near=(island,clockMinutes)=>{
  const state={...island,clockMinutes};
  const resident=getResidents(state).find(r=>r.id===WINTER_RESIDENT_ID);
  assert(resident);
  return {...state,position:{x:resident.x,z:resident.z}};
};
const preview=(state,ledger)=>previewWinterResidentEvent(state,ledger,WINTER_RESIDENT_ID);
const hear=(state,ledger)=>{
  const offer=preview(state,ledger);
  assert.equal(offer.code,'available');
  const before=JSON.stringify(state);
  const result=completeWinterResidentEvent(state,ledger,WINTER_RESIDENT_ID,offer.ticket);
  assert.equal(result.code,'heard');
  assert.equal(JSON.stringify(state),before,'event does not change current game state');
  return result.ledger;
};
const real=slot('real');
assert.equal(preview(near(real,epoch(2026,11,30,23,59))).code,'not-winter');
const december=near(real,epoch(2026,12,1,0,0));
assert.equal(getConditions(december).season,'winter');
const initial=preview(december);
assert.equal(previewWinterResidentEvent(december,undefined,'shion').code,'wrong-resident');
assert.equal(preview({...december,position:{x:december.position.x+2,z:december.position.z}}).code,'too-far');
assert.equal(preview({...december,bambooExpedition:{...december.bambooExpedition,active:{}}}).code,'away');
const kept=hear(december);
const restored=parseWinterResidentLedger(JSON.parse(JSON.stringify(kept)),'real');
assert.deepEqual(restored,kept);
assert.equal(preview(near(real,epoch(2027,1,1)),restored).code,'already');
assert.equal(preview(near(real,epoch(2027,2,28,23,59)),restored).code,'already');
const spring=near(real,epoch(2027,3,1,0,0));
assert.equal(preview(spring,restored).code,'not-winter');
assert.equal(completeWinterResidentEvent(spring,restored,WINTER_RESIDENT_ID,initial.ticket).code,'stale');
const other={...december,createdAt:december.createdAt+1};
assert.equal(completeWinterResidentEvent(other,restored,WINTER_RESIDENT_ID,initial.ticket).code,'stale');
assert.equal(completeWinterResidentEvent(december,restored,WINTER_RESIDENT_ID,initial.ticket).code,'already');
// Overshooting the clock can never consume seasons in between. A completed winter
// remains consumed even after moving backward and forward, including from January to December.
const far=hear(near(real,epoch(2030,12,1)),restored);
assert.equal(preview(december,far).code,'already');
assert.equal(preview(near(real,epoch(2030,12,1)),far).code,'already');
const next=near(real,epoch(2027,12,1));
assert.equal(preview(next,far).code,'available');
const both=hear(next,far);
assert.equal(preview(near(real,epoch(2031,2,28)),both).code,'already');
assert.equal(preview(next,both).code,'already');
assert.equal(preview(near(real,epoch(2028,2,29,23,59)),both).code,'already');
assert.equal(preview(near(real,epoch(2028,3,1,0,0)),both).code,'not-winter');

const play=slot('play'),day=1440;
assert.equal(preview(near(play,21*day-.0001)).code,'not-winter');
const first=near(play,21*day);
const firstLedger=hear(first);
assert.equal(firstLedger.completed,'1');
assert.equal(preview(near(play,28*day-.0001),firstLedger).code,'already');
assert.equal(preview(near(play,28*day),firstLedger).code,'not-winter');
const nextPlay=near(play,49*day);
const second=hear(nextPlay,firstLedger);
assert.equal(second.completed,'3');
assert.equal(preview(first,second).code,'already');
assert.equal(preview(nextPlay,firstLedger).code,'available');
const final=near(play,(Math.floor(100_000_000/(28*day))-1)*28*day+21*day);
const finalLedger=hear(final,second);
assert(finalLedger.completed.length<=621);
assert.equal(preview(final,parseWinterResidentLedger(JSON.parse(JSON.stringify(finalLedger)),'play')).code,'already');

const old=readIslandSave(writeIslandSave(december));
assert(old);
assert.equal(preview(old,old.winterResidentEvent).code,'available','old v1 save has no event record');
const saved=readIslandSave(writeIslandSave({...december,winterResidentEvent:kept}));
assert.deepEqual(saved.winterResidentEvent,kept);
assert.equal(preview(saved,saved.winterResidentEvent).code,'already');
const malformed=JSON.parse(writeIslandSave(december));malformed.state.winterResidentEvent={version:1,mode:'real',completed:'nope'};
assert.equal(readIslandSave(JSON.stringify(malformed)).winterResidentEvent,undefined);
for(const junk of [null,{},[],{version:2,mode:'real',completed:'1'},{version:1,mode:'play',completed:'1'},
 {version:1,mode:'real',completed:'abcX'},{version:1,mode:'real',completed:'1'.repeat(622)},
 {version:1,mode:'real',completed:'0'.repeat(50)+'f'}]){
 assert.equal(parseWinterResidentLedger(junk,'real').completed,'');
 assert.equal(preview(december,junk).code,'available');
}
assert.deepEqual(parseWinterResidentLedger({version:1,mode:'play',completed:'1000'},'play'),firstLedger);
for(const group of Object.values(WINTER_RESIDENT_CONVERSATION))assert(group.length===3&&group.every(Boolean));
console.log('PASS island winter resident event: real/local & accelerated winter edges, replay/date repair, stale slot, one resident/nearby, immutable ledger, explicit save migration, bounded invalid data, 3 locales');
