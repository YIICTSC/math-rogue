import assert from 'node:assert/strict';
import {boardOracle,roundPower} from './fantasy-rampage-four-lights-tape.mjs';

export function fourLightsDriver({page,host,tap,reach}){
 const attr=k=>host.getAttribute('data-four-lights-'+k),v=async k=>Number(await attr(k));
 const matrix=async k=>(await attr(k)).split(';').map(row=>row.split(':').map(Number));
 const expect=(k,i)=>reach(async()=>await attr(k)===String(i),'actual Four Lights '+k+'='+i,360);
 const step=async(slot,confirmAgain=false)=>{
  assert.equal(await attr('phase'),'0');
  const at=await v('round'),before=await v('picks'),prior=await v('last'),used=await v('used');
  assert.equal(used&(1<<slot),0,'native board choice is legal and unused');
  for(let j=0;j<8&&await v('cursor')!==slot;j++)await tap(2);
  assert.equal(await v('cursor'),slot);
  const [cards,hand,preview]=await Promise.all([matrix('cards'),matrix('hand'),matrix('preview')]);
  const [_,rival,field]=hand[at],calc=roundPower(cards[hand[slot][0]],cards[rival],field,prior);
  assert.deepEqual(preview[slot],[calc.p,calc.c,calc.winner,calc.tied]);
  await tap(16);await expect('phase',1);await expect('picks',before+1);
  assert.equal(await v('used'),used|(1<<slot),'exactly the submitted card is retired');
  assert.deepEqual([await v('power'),await v('rival-power'),await v('winner'),await v('tie')],preview[slot]);
  if(calc.tied){assert.equal(await v('before'),prior);assert.equal(await v('winner'),prior);}
  if(confirmAgain){
   // While the current reveal is still working, confirm again. This may dismiss the
   // reveal after its opening frames, but cannot submit a second card.
   await tap(16);
   assert.equal(await v('picks'),before+1);
   assert.equal(await v('used'),used|(1<<slot));
  }
  await reach(async()=>await attr('phase')!=='1'&&(await v('round'))===at+1,'resolved card advances exactly one turn',360);
  return calc;
 };
 const play=async win=>{
  const [cards,hand]=await Promise.all([matrix('cards'),matrix('hand')]);
  const board=boardOracle(cards,hand,await v('last'));
  for(const slot of (win?board.winning:board.losing))await step(slot);
  await page.clock.runFor(75);
  await expect('phase',win?2:3);
  assert.equal(await v('wins'),win?board.max:board.min);
  return board;
 };
 return {v,attr,expect,step,play};
}
