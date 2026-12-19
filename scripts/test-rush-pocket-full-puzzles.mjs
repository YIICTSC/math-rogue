import assert from 'node:assert/strict';
import { POCKET_RUSH_PUZZLES } from '../src/mini-games/after-school-rush/pocket/puzzles.ts';
import { POCKET_PUZZLE_EDITIONS } from '../src/mini-games/after-school-rush/pocket/puzzleEditions.ts';
import { gridNeighbor,followSignal } from '../src/mini-games/after-school-rush/pocket/puzzleCore.ts';
import { controlsFor,resolveControl } from '../src/mini-games/after-school-rush/controls.ts';

const fake={now:0,before:0,dt:0};
const solved=(m,s)=>m.result(s)==='clear';
let branches=0,total=0;
for(const {entry} of POCKET_RUSH_PUZZLES){
 const edition=POCKET_PUZZLE_EDITIONS[entry.key];
 assert.equal(edition.stages.length,8);
 const names=new Set(),layouts=new Set();
 for(const stage of edition.stages){
  total++;
  assert(stage.title.length===3&&stage.summary.length===3);
  names.add(stage.title[0]);
  const full=stage.configure(entry);
  assert.equal(full.key,entry.key,'full edition never creates a second discovery key');
  assert.equal(full.game.id,entry.game.id);
  const m=full.game.mechanic, initial=m.initial, ui=m.display(initial,fake);
  assert.equal(m.layout,'grid');assert.equal(m.direct,true);assert(m.columns>=3&&m.columns<=5);
  const profile=controlsFor(full);assert.equal(profile.columns,m.columns,'real cursor uses actual board width');assert.equal(profile.scheme,'select');
  assert(m.columns*m.columns>=ui.buttons.length&&ui.buttons.length%m.columns===0);
  assert(!solved(m,initial));
  assert(full.game.seconds>=48 && full.game.seconds<=125);
  layouts.add(m.columns+'x'+ui.buttons.length/m.columns);
  const follow=(from)=>{
   let state=from,used=0;
   while(!solved(m,state)&&used++<110){
    const hint=stage.hint(state);
    assert.equal(typeof hint.index,'number');
    assert(hint.text.length===3);
    assert(!m.display(state,fake).buttons[hint.index].disabled);
    assert.deepEqual(resolveControl(profile,hint.index,ui.buttons.length,'a'),{index:hint.index});
    const next=m.tap(state,hint.index,fake);
    assert(Array.isArray(next));assert.notDeepEqual(next,state,'hint must actually advance or undo');
    state=next;
   }
   assert(solved(m,state),stage.title[0]+' hint witness reaches the end');
   assert.equal(m.display(state,fake).meter,1);
   assert(used<=110);
   return used;
  };
  const ordinary=follow(initial);
  assert(ordinary>=1&&ordinary<=30);
  for(const [cell,button] of ui.buttons.entries()){
   if(button.disabled)continue;
   const changed=m.tap(initial,cell,fake);
   assert(Array.isArray(changed));
   if(!solved(m,changed))follow(changed);
   branches++;
  }
  // Retry is lossless even after trying all first-move alternatives.
  assert.deepEqual(stage.configure(entry).game.mechanic.initial,initial);
  assert.equal(follow(stage.configure(entry).game.mechanic.initial),ordinary);
 }
 assert.equal(names.size,8);assert(layouts.size>=4);
}
assert.equal(total,16);
const ink=POCKET_RUSH_PUZZLES[1].entry;
let stage=POCKET_PUZZLE_EDITIONS[ink.key].stages[1];
let m=stage.configure(ink).game.mechanic,s=m.tap(m.initial,7,fake);
assert.equal(stage.hint(s).index,7,'dead-end hint finds the correct undo tile');
assert.deepEqual(m.tap(s,7,fake),m.initial);
assert.equal(m.tap(s,4,fake),undefined,'an out-of-order stamp cannot be accepted');
stage=POCKET_PUZZLE_EDITIONS[ink.key].stages[3];
m=stage.configure(ink).game.mechanic;s=[4,0].reduce((p,i)=>m.tap(p,i,fake),m.initial);
const extended=m.tap(s,1,fake);
assert.match(m.display(extended,fake).buttons[10].text[1],/^Ink/);
assert.equal(m.display(extended,fake).buttons[1].disabled,true,'lift entrance is inked too');
assert.deepEqual(m.tap(extended,10,fake),s,'one undo rewinds the entire lift');
assert(!followSignal({columns:3,rows:3,from:1,dir:2,to:8,goalPort:0,resolve:(cell,input)=>({4:1,5:0,2:3,1:2}[cell])}),'a closed cycle does not hang or fake a clear');
assert.equal(gridNeighbor(5,5,4,1),-1,'no wrap across right edge');
console.log('PASS 16 complete stages, '+branches+' first-move branches cleared/retried, meaningful Ink dead-end / one-step lift undo, order and no-wrap rules.');

