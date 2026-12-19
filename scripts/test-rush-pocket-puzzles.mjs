import assert from 'node:assert/strict';
import { POCKET_RUSH_PUZZLES } from '../src/mini-games/after-school-rush/pocket/puzzles.ts';
import { controlsFor, resolveControl } from '../src/mini-games/after-school-rush/controls.ts';

const clock={now:0,before:0,dt:0};
const visible=(g,s)=>g.mechanic.display(s,clock);
const solution=(game,initial)=>{
 const visited=new Set([JSON.stringify(initial)]), queue=[{s:initial,path:[]}];
 for(let i=0;i<queue.length;i++){
  const {s,path}=queue[i];
  for(const [t,p] of visible(game,s).buttons.entries()){
   if(p.disabled)continue;
   const next=game.mechanic.tap(s,t,clock);
   if(!next||typeof next==='string')continue;
   const branch=[...path,t];
   if(game.mechanic.result(next)==='clear')return branch;
   const key=JSON.stringify(next);
   if(!visited.has(key)){visited.add(key);queue.push({s:next,path:branch});}
  }
 }
 throw new Error('A generated board did not have a legal route: '+game.id+':'+initial);
};
assert.deepEqual(POCKET_RUSH_PUZZLES.map(x=>x.entry.key),['lab/twin-signal-patch','roof/comet-ink-relay']);
for(const {entry,category} of POCKET_RUSH_PUZZLES){
 const {game}=entry,profile=controlsFor(entry),touched=new Set();
 assert.equal(category,'planning');
 assert.equal(profile.scheme,'select');assert.equal(profile.columns,3);
 assert.equal(game.mechanic.direct,true);
 assert(game.title.every(Boolean)&&game.cue.every(Boolean));
 for(let level=0;level<5;level++)for(let seed=0;seed<96;seed++){
  const initial=game.mechanic.initialFor(seed,level);
  assert.deepEqual(initial,game.mechanic.initialFor(seed,level));
  const board=game.mechanic.display(initial,clock);
  assert.equal(board.buttons.length,9);
  assert(board.buttons.every(x=>x.text?.[0]&&x.text[1]));
  assert(!game.mechanic.result(initial),'never begin in a cleared state');
  touched.add(board.buttons.map(x=>x.text[0]).join('/'));
  const path=solution(game,initial);
  assert(path.length>=2&&path.length<=7);
  if(entry.chapter===5)assert.equal(path.length,level+2,'twin signals add exactly one optimal rotation per tier');
  // At 600 ms per click, including a 2 s read, retain at least 900ms
  // at each actual Rush speed cap (1.0, 1.1, 1.2, 1.3, and 1.4).
  assert(path.length*600+2000+900<game.seconds*1000/(1+level*.1));
  let s=initial;path.forEach((target,i)=>{
   assert(!visible(game,s).buttons[target].disabled,
      'touch only selects enabled cells');
   const pad=resolveControl(profile,target,9,'a');
   assert.deepEqual(pad,{index:target},'real cursor-confirm dispatches the same index as a touch');
   const next=game.mechanic.tap(s,target,{now:450+i*620,before:400+i*620,dt:50});
   assert.deepEqual(next,game.mechanic.tap(s,target,clock),'input does not depend on frame cadence');
   if(entry.chapter===8 && i===0){
    const current=visible(game,next).buttons.findIndex(b=>b.text[1].startsWith('Ink'));
    assert.deepEqual(game.mechanic.tap(next,current,clock),initial,'the ink tile undoes exactly one legal step');
    assert.equal(visible(game,next).buttons.find(b=>b.text[1]==='Exit').disabled,true,'gate waits for all stamps');
   }
   s=next;
  });
  assert.equal(game.mechanic.result(s),'clear');
  assert.equal(visible(game,s).meter,1,'the result board retains the finish state');
 }
 assert(touched.size>=8,game.id+' rotates/reorients across replay seeds');
}
console.log('PASS: two Rush puzzle entries, 960 generated boards solved; 5 time ramps, touch/pad parity, change/undo, language copy and final visual state.');

