import assert from 'node:assert/strict';
import {build} from 'esbuild';
const source=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/residentErrands';
  export * from './src/mini-games/gakuro-island/friendship';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].text).toString('base64'));
const near=(state,id)=>{
  const {x,z}=m.getResidents(state).find(npc=>npc.id===id);
  return {...state,position:{x,z}};
};
const reject=(operation,state,id,code)=>{
  const result=operation(state,id);assert.equal(result.code,code);assert.equal(result.state,state);
};
const load=state=>m.readIslandSave(m.writeIslandSave(state));
for(let i=0;i<24;i++){
  const fresh=m.createIsland({seed:'errands-'+i,name:'島',playerName:'みずき',mode:'play'});
  let state=fresh;
  for(const id of ['komugi','yuzuha','mameta','shion']){
    const before=near(state,id),offer=m.residentErrand(before,id);
    assert.equal(offer.status,'offered');
    assert.deepEqual(m.residentErrand(load(before),id),offer);
    reject(m.deliverResidentErrand,before,id,'not-accepted');
    reject(m.acceptResidentErrand,{...before,position:{x:-1,z:0}},id,'too-far');
    reject(m.acceptResidentErrand,before,'__proto__','unknown-resident');
    const accepted=m.acceptResidentErrand(before,id);
    assert.equal(accepted.code,'accepted');assert.equal(accepted.state.energy,before.energy);
    const saved=load(accepted.state);
    assert.equal(m.residentErrand(saved,id).status,'accepted');
    reject(m.acceptResidentErrand,saved,id,'already-accepted');
    reject(m.deliverResidentErrand,saved,id,'no-item');
    const ready={...saved,inventory:{...saved.inventory,[offer.item]:1}};
    reject(m.deliverResidentErrand,{...ready,energy:0},id,'need-energy');
    reject(m.deliverResidentErrand,{...ready,coins:m.MAX_COINS},id,'full');
    reject(m.deliverResidentErrand,{...ready,position:{x:-1,z:0}},id,'too-far');
    const pay=m.deliverResidentErrand(ready,id);
    assert.equal(pay.code,'delivered');
    assert.equal(pay.state.coins,ready.coins+offer.coins);
    assert.equal(pay.state.energy,ready.energy-1);
    assert.equal(pay.state.inventory[offer.item],0);
    assert.equal(m.residentFriendship(pay.state,id).points,2);
    assert.equal(m.residentFriendship(pay.state,id).talkedToday,false);
    assert.equal(m.residentFriendship(pay.state,id).giftedToday,false);
    assert.equal(m.residentFriendship(load(pay.state),id).points,2,'Errand-only friendship persists');
    reject(m.deliverResidentErrand,load(pay.state),id,'already-completed');
    state=pay.state;
  }
  const tomorrow=near({...state,clockMinutes:state.clockMinutes+1440},'komugi');
  const nextOffer=m.residentErrand(tomorrow,'komugi');
  assert.equal(nextOffer.status,'offered');assert.equal(nextOffer.day,2);
  assert.notEqual(nextOffer.item,m.residentErrand(state,'komugi').item);
  const pending=m.acceptResidentErrand(tomorrow,'komugi').state;
  assert.equal(m.residentErrand({...pending,clockMinutes:pending.clockMinutes+1440},'komugi').status,'offered');
  assert.equal(pending.coins,state.coins);assert.equal(pending.energy,state.energy);
  reject(m.acceptResidentErrand,near({...pending,clockMinutes:state.clockMinutes},'yuzuha'),'yuzuha','clock-rollback');
  const old=JSON.parse(m.writeIslandSave(fresh));delete old.state.residentErrands;delete old.state.residentErrandDay;
  assert.deepEqual(m.readIslandSave(JSON.stringify(old)),fresh);
  old.state.residentErrands={komugi:{day:2,completed:false},yuzuha:{day:2,completed:1},['__proto__']:{day:99,completed:true}};
  const sanitized=m.readIslandSave(JSON.stringify(old));
  assert.deepEqual(sanitized.residentErrands,{komugi:{day:2,completed:false}});
  assert.equal(sanitized.residentErrandDay,2);assert.equal(sanitized.coins,0);
  const atGift=near({...state,inventory:{...state.inventory,flower:2}},'komugi');
  assert.equal(m.giveResidentGift(atGift,'komugi','flower').code,'gifted','Errand does not consume the daily gift limit');
}
console.log('PASS 24 islands: deterministic residents and errands, acceptance/delivery, same day gifts, rollback and save migration');
