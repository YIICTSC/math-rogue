import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/friendship';
  export * from './src/mini-games/gakuro-island/islandEnergy';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const at=(state,id)=>{
  const {x,z}=m.getResidents(state).find(r=>r.id===id);
  return {...state,position:{x,z}};
};
const reject=(state,code,action)=>{
  const result=action(state);assert.equal(result.state,state);assert.equal(result.code,code);return result;
};
for(let i=0;i<20;i++){
 let state=m.createIsland({seed:'friendship-'+i,name:'学ロア島',playerName:'みずき',mode:'play'});
 const fresh=state;
 const people=Object.keys(m.RESIDENT_LIKES);
 assert(people.length>=8);
 reject(state,'unknown-resident',s=>m.talkToResident(s,'__proto__'));
 reject({...state,position:{x:-9,z:-9}},'too-far',s=>m.talkToResident(s,'komugi'));
 for(const id of people){
   const item=m.RESIDENT_LIKES[id][0];
   const person=at(state,id);
   const talk=m.talkToResident(person,id);
   assert.equal(talk.code,'talked');
   assert.equal(talk.delta,1);assert.equal(talk.state.energy,person.energy);assert(talk.message.includes(talk.resident.name));
   assert(reject(talk.state,'already-talked',s=>m.talkToResident(s,id)).message);
   reject(talk.state,'invalid-gift',s=>m.giveResidentGift(s,id,'wateringCan'));
   reject({...talk.state,inventory:{...talk.state.inventory,[item]:0}},'no-item',s=>m.giveResidentGift(s,id,item));
   // A larger roster can exceed one day's starting energy. Model solving a question
   // where needed; the genuine gift charge and insufficient-energy case still apply.
   const ready=talk.state.energy<m.ENERGY_PER_ACTION?m.refillIslandEnergy(talk.state):talk.state;
   const stock={...ready,inventory:{...ready.inventory,[item]:2}};
   reject({...stock,energy:0},'need-energy',s=>m.giveResidentGift(s,id,item));
   reject({...stock,position:{x:0,z:0}},'too-far',s=>m.giveResidentGift(s,id,item));
   const gift=m.giveResidentGift(stock,id,item);
   assert.equal(gift.code,'gifted');
   assert.equal(gift.delta,3);assert.equal(gift.liked,true);
   assert.equal(gift.state.energy,stock.energy-m.ENERGY_PER_ACTION);
   assert.equal(gift.state.inventory[item],1);assert.equal(stock.inventory[item],2);
   state=m.readIslandSave(m.writeIslandSave(gift.state));
   assert.deepEqual(state,gift.state);
   reject(state,'already-gifted',s=>m.giveResidentGift(s,id,item));
   assert.deepEqual(m.residentFriendship(state,id),{points:4,level:1,talkedToday:true,giftedToday:true,likes:m.RESIDENT_LIKES[id]});
 }
 const rested=state.energy<m.ENERGY_PER_ACTION?m.refillIslandEnergy(state):state;
 const next=at({...rested,clockMinutes:state.clockMinutes+1440,inventory:{...rested.inventory,stone:2}},'komugi');
 assert.equal(m.residentFriendship(next,'komugi').talkedToday,false);
 const gift=m.giveResidentGift(next,'komugi','stone');
 assert.equal(gift.code,'gifted');assert.equal(gift.liked,false);assert.equal(gift.delta,2);
 reject(at({...gift.state,clockMinutes:state.clockMinutes},'yuzuha'),'clock-rollback',s=>m.talkToResident(s,'yuzuha'));
 const raw=JSON.parse(m.writeIslandSave(fresh));
 delete raw.state.friendships;delete raw.state.friendshipDay;
 assert.deepEqual(m.readIslandSave(JSON.stringify(raw)),fresh);
 raw.state.friendships={komugi:{points:4,lastTalkDay:2,lastGiftDay:2},yuzuha:{points:100,lastTalkDay:999,lastGiftDay:999},['__proto__']:{points:5,lastTalkDay:1,lastGiftDay:1}};
 const clean=m.readIslandSave(JSON.stringify(raw));
 assert.deepEqual(clean.friendships,{komugi:{points:4,lastTalkDay:2,lastGiftDay:2}});
 assert.equal(clean.friendshipDay,2);
 assert.deepEqual(clean.inventory,fresh.inventory);
 const weather=new Set();
 let positionChanged=false;
 const night=m.getResidents({...fresh,clockMinutes:60});
 for(let day=0;day<35;day++){
   const afternoon={...fresh,clockMinutes:day*1440+840};
   const conditions=m.getConditions(afternoon),npcs=m.getResidents(afternoon);
   weather.add(conditions.weather);
   for(const [index,npc] of npcs.entries()){
     assert(m.canWalk(m.getIsland(fresh.seed),npc));
     if(conditions.weather==='rain'||conditions.weather==='snow')assert.deepEqual([npc.x,npc.z],[night[index].x,night[index].z]);
     else if(npc.x!==night[index].x||npc.z!==night[index].z)positionChanged=true;
     assert.notEqual(npc.dialogue,night[index].dialogue);
   }
 }
 assert(positionChanged);
 assert(weather.size>=2);
}
console.log('PASS 20 islands: resident schedules/weather, preferences, successful-only energy and inventory cost, dates, and compatible saves');
