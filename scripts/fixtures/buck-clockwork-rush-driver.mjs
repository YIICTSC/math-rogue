import assert from 'node:assert/strict';

export const clockworkSave='learning-rogue:buck-clockwork:v1';
export const clockworkPacing={progress:0,rate:2};
const bits=[1,2,4,8,16,32];
export function buckRushDriver({page,host,hold,tap,reach}){
 const value=async key=>Number(await host.getAttribute('data-buck-'+key));
 const record=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),clockworkSave);
 const first=async()=>{
  let symbol;
  await reach(async()=>{
   symbol=await value('prompt');
   return bits.includes(symbol);
  },'painted six-button clockwork cue',200);
  assert.ok([2,3].includes(await value('phase')));
  return symbol;
 };
 const wait=()=>reach(async()=>await value('phase')===1,'clockwork between-cue gap');
 const start=async()=>{await host.focus();await first();};
 const answers=async(goal,slow=false)=>{
  for(let i=1;i<=goal;i++){
   const symbol=await first();
   if(slow){
    const age=await value('age');
    const ms=await value('window');
    assert(ms>age+120,'relaxed prompt has ample remaining time');
    await page.clock.runFor(ms-age-105);
   }
   await tap(symbol);
   await reach(async()=>await value('hits')===i,'matching '+i+'th signal');
  }
 };
 const wrong=async()=>{
  for(let i=1;i<=3;i++){
   const symbol=await first();
   await tap(symbol===1?2:1);
   await reach(async()=>await value('strikes')===i,'native '+i+'th wrong press');
  }
 };
 const heldBefore=async()=>{
  await wait();const pending=await value('elapsed');assert(pending<620);
  // First authored cue is Up. A held matching key is not a new attempt.
  const release=await hold(4);
  try{
   assert.equal(await first(),4);assert.equal(await value('qualified'),0);
   await reach(async()=>await value('strikes')===1,'the pre-held matching cue expires without counting');
   assert.equal(await value('hits'),0);
   assert.equal(await value('qualified'),0);
  }finally{await release();}
  assert.equal(await value('hits'),0);
  assert.equal(await value('qualified'),0);
 };
 return {value,record,first,wait,start,answers,wrong,heldBefore};
}
