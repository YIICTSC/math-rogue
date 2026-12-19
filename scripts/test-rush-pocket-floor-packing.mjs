import assert from 'node:assert/strict';
import { build } from 'esbuild';
const b=await build({stdin:{contents:[
  "export * from './src/mini-games/after-school-rush/engine'",
  "export * from './src/mini-games/after-school-rush/catalog'",
  "export * from './src/mini-games/after-school-rush/controls'",
  "export * from './src/mini-games/after-school-rush/pocket/floorPacking'",
  "export * from './src/mini-games/after-school-rush/pocket/campaignModel'",
  "export * from './src/mini-games/arduboy/arduboyCatalog'",
].join(';'),resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const {POCKET_FLOOR_PACKING_CAMPAIGNS:campaigns}=E;
const [wax,packing]=E.POCKET_FLOOR_PACKING_ROUNDS.map(g=>g.entry);
const zero={now:0,before:0,dt:0};
const scene=(e,s)=>e.game.mechanic.display(s,zero);
function bfs(entry,s0){
  const m=entry.game.mechanic, visited=new Set([s0.join(',')]), q=[[s0,[]]];
  for(let j=0;j<q.length;j++){
    const [s,path]=q[j];
    for(const [i,p] of m.display(s,zero).buttons.entries()){
      if(p.disabled)continue;
      const next=m.tap(s,i,zero);
      if(!next||typeof next==='string')continue;
      if(m.result(next)==='clear')return [...path,i];
      if(m.result(next)||visited.has(next.join(',')))continue;
      visited.add(next.join(','));q.push([next,[...path,i]]);
    }
  }
  throw Error('No route: '+entry.key+' '+JSON.stringify(scene(entry,s0)));
}
function keyboard(s,target){
  const p=E.controlsFor(s.round.entry);
  let cursor=s.round.cursor??0;
  for(let i=0;i<9&&cursor!==target;i++){
    s=E.control(s,s.now,'right');
    cursor=s.round.cursor;
  }
  assert.equal(cursor,target);
  return E.control(s,s.now,'a');
}
function play(entry,seed,kind){
  const ready=E.start({kind:'practice',entry},0,seed);
  let s=E.step(ready,E.readyDuration(ready));
  const path=bfs(entry,s.round.state);
  for(const [i,tile] of path.entries()){
    s=E.step(s,s.now+550);
    assert.equal(s.tag,'play');
    s=kind==='touch'?E.step(s,s.now,{index:tile}):keyboard(s,tile);
    assert.equal(s.tag,i+1===path.length?'feedback':'play');
  }
  assert.equal(s.outcome,'clear');assert.equal(s.run.wins,1);
  assert.equal(scene(entry,s.round.state).meter,1);
  assert(scene(entry,s.round.state).buttons.every(x=>x.disabled));
  assert(s.resolvedAt<entry.game.seconds*1000,'the launch fits the real nominal time');
  assert.equal(E.step(s,s.now+E.feedbackDuration(s)+1).tag,'results');
  return path.length;
}
assert.deepEqual(Object.keys(campaigns),['lab/pocket-wax-tracks','music/pocket-orchestra-case']);
assert(E.ARDUBOY_CATALOG.some(g=>g.id==='Puzzle/PawnPath.hex'&&g.title==='Pawn Path'));
assert(E.ARDUBOY_CATALOG.some(g=>g.id==='Puzzle/chiemagari.hex'&&g.title==='Chie Magari Ita'));
const evidence=[];
for(const base of [wax,packing]){
  const m=base.game.mechanic, starts=new Set(), variants=new Set();
  for(let seed=0;seed<32;seed++){
    const s=m.initialFor(seed,0);
    assert.deepEqual(s,m.initialFor(seed,0));
    starts.add(s.join(','));
    assert.equal(s.length>0,true);
    assert(bfs(base,s).length<=7,'the scene fits a short Rush round');
  }
  assert(starts.size>=4);
  const levels=campaigns[base.key].stages;
  assert.equal(levels.length,6);
  assert.equal(levels[0].configure,undefined);
  const minimums=levels.map(stage=>{
    assert(stage.title.every(Boolean)&&stage.title.length===3&&stage.summary.every(Boolean)&&stage.summary.length===3);
    const e=stage.configure?.(base)??base;
    assert.equal(e.key,base.key);
    const c=E.controlsFor(e);
    assert.equal(c.scheme,'select');assert.equal(c.columns,3);
    const s=e.game.mechanic.initialFor(stage.seed,0), visible=scene(e,s);
    assert(visible.buttons.length===9 && visible.buttons.some(x=>x.disabled) && visible.buttons.some(x=>!x.disabled));
    variants.add(JSON.stringify([visible.buttons,visible.props]));
    const touches=play(e,stage.seed,'touch');
    assert.equal(play(e,stage.seed,'keys'),touches);
    return touches;
  });
  assert.equal(variants.size,6);
  evidence.push(minimums);
}

const repairStage=campaigns[wax.key].stages[2], repair=repairStage.configure(wax).game.mechanic;
let s=repair.initial;
for(const i of [4,1,4])s=repair.tap(s,i,zero);
assert.equal((s[4]>>>8)&3,1,'returning to the 2-use junction keeps just one trip');
s=repair.tap(s,7,zero);
assert.equal((s[4]>>>8)&3,2,'the station restores the junior junction');
assert.equal((s[3]&(1<<7))!==0,true,'a station cannot supply unlimited repairs');
assert.equal(repair.tap(s,3,zero),undefined,'cannot skip across diagonal');
const jug=campaigns[wax.key].stages[1].configure(wax).game.mechanic;
let limited=jug.initial;
for(const i of[4,1,4,5])limited=jug.tap(limited,i,zero);
assert.equal((limited[4]>>>8)&3,0,'departing twice spends both trips');
assert.equal(jug.result(limited),'clear');

const shapes=packing.game.mechanic,p0=shapes.initial, rotated=shapes.tap(p0,8,zero);
assert.notEqual(scene(packing,p0).props[1].text[0],scene(packing,rotated).props[1].text[0]);
const first=shapes.tap(p0,0,zero);
assert.equal(first.length,2);
const afterLift=shapes.tap(first,0,zero);
assert.deepEqual(afterLift,p0,'touch alone supports lifting the last piece');
assert.equal(shapes.tap(p0,6,zero),undefined,'outside-board placement is not queued');
const mounts=campaigns[packing.key].stages[3].configure(packing).game.mechanic;
assert.equal(mounts.tap(mounts.initial,0,zero),undefined,'moving a shape away from its mount is rejected even if it fits');

// Verify shared progress storage can recognize the new keys without unlocking them early.
const keys=Object.keys(campaigns), memory=new Map(), store={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
assert.deepEqual(E.advancePocketProgress({},keys,wax.key,{kind:'result',stage:1,score:10},store),{});
assert.deepEqual(E.advancePocketProgress({},keys,wax.key,{kind:'encounter',mode:'practice'},store),{});
let progress=E.advancePocketProgress({},keys,wax.key,{kind:'encounter',mode:'rush'},store);
progress=E.advancePocketProgress(progress,keys,wax.key,{kind:'result',stage:6,score:900},store);
assert.deepEqual(E.readPocketProgress(keys,store),progress);
assert(!progress[packing.key]);

console.log('PASS: exact catalog IDs; 12 complete campaign scenes (24 input clears); 64 short seed paths; repair/decay, pad rotation/fit/mount/lift, and encounter-only progress. Canonical minimums: '+JSON.stringify(evidence));
