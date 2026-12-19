import assert from 'node:assert/strict';
import {build} from 'esbuild';
const contents="export * from './src/mini-games/after-school-rush/engine';export * from './src/mini-games/after-school-rush/catalog';export * from './src/mini-games/after-school-rush/rushRotation';export * from './src/mini-games/after-school-rush/originals/signalLens';";
const bundle=await build({stdin:{contents,resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
assert.equal(E.CATALOG.length,240);
assert.equal(E.RUSH_ENTRIES.length,251);
assert.equal(E.RUSH_ORIGINAL_ENTRIES.length,21);
assert.equal(new Set([...E.CATALOG,...E.RUSH_ORIGINAL_ENTRIES].map(e=>e.key)).size,261);

const tick=(s,t)=>E.step(s,s.since+t/s.round.speed);
const begin=s=>E.step(s,s.since+E.readyDuration(s));
const advance=s=>{
 let next=E.step({...s,tag:'feedback',outcome:'clear'},s.since+E.feedbackDuration({...s,outcome:'clear'})+1);
 if(s.run.number%8===0){
  assert.equal(next.tag,'study');assert.equal(next.last.key,s.round.entry.key);
  assert.equal(E.step(next,99999999),next);
  next=E.resumeAfterStudy(next,s.now+2000);
 }
 return next;
};
function timeline(seed,blocks){
 let s=E.start({kind:'rush'},0,seed),lastFamily,lastAction,lastTag,seen=new Set(),actions=new Set(),seq=[],currentSet=new Set();
 for(let i=0;i<blocks*8;i++){
  assert.equal(s.tag,'ready');assert.equal(s.run.number,i+1);
  const e=s.round.entry,f=e.game.action&&E.rushActionRuleGroup(e.game.action.family),tag=e.game.boss?'boss':E.rushCategory(e),slot=i%8;
  assert.equal(tag==='boss',slot===7);
  assert.equal(tag==='action',slot%2===0);
  assert.notEqual(tag,lastTag);
  if(f){assert.notEqual(f,lastFamily);if(tag==='action'){assert.notEqual(f,lastAction);lastAction=f;actions.add(e.key);}lastFamily=f;}
  else {assert(!currentSet.has(tag));currentSet.add(tag);seen.add(e.key);assert(s.round.duration/s.round.speed>=5000);}
  if(slot===7){assert.equal(currentSet.size,3);currentSet=new Set();}
  lastTag=tag;seq.push(e.key);s=advance(s);
 }
 return {seq,seen,actions};
}
// Three appearances per category in each four-block cycle.
const largestCategory=Math.max(...['observation','memory','timing','planning'].map(category=>E.RUSH_ORIGINAL_ENTRIES.filter(e=>E.rushCategory(e)===category).length));
const coverageBlocks=4*Math.ceil(largestCategory/3);
// First-block coverage is separate from eventual full-cycle coverage. In particular,
// never make an existing title disappear from ordinary new-game seeds.
const early=new Map(),earlyCategory=new Map();
for(let seed=0;seed<512;seed++)for(const slot of [1,3,5]){
 const entry=E.rushSpecial(seed,0,slot),key=entry.key,category=E.rushCategory(entry);
 early.set(key,(early.get(key)??0)+1);earlyCategory.set(category,(earlyCategory.get(category)??0)+1);
}
for(const entry of E.RUSH_ORIGINAL_ENTRIES){
 const category=E.rushCategory(entry);
 const perTitle=earlyCategory.get(category)/E.rushTitleDeck(category,0,0).length;
 const minimum=Math.floor(Math.min(32,perTitle*.62));
 assert((early.get(entry.key)??0)>=minimum,`Insufficient first-block reach: ${entry.key} (${early.get(entry.key)??0} of 512; minimum ${minimum})`);
}
console.log('PASS first block title reach across 512 consecutive seeds',Object.fromEntries(early));
const added=new Set(['lab/pocket-light-greenhouse','roof/pocket-starcross','yard/pocket-research-rally']);
for(let i=0;i<256;i++)for(const category of ['observation','memory','timing','planning'])for(let cycle=0;cycle<3;cycle++){
 const seed=Math.imul(i,2654435761)>>>0;
 assert.deepEqual(E.rushTitleDeck(category,seed,cycle).filter(e=>!added.has(e.key)).map(e=>e.key),
  E.rushTitleDeck(category,seed,cycle,false).map(e=>e.key),'new titles may not reorder old titles');
}
const broad=new Map(),oldBroad=new Map(),byCategory=new Map();
for(let i=0;i<32768;i++)for(const slot of [1,3,5]){
 const seed=Math.imul(i,2654435761)>>>0, entry=E.rushSpecial(seed,0,slot),category=E.rushCategory(entry);
 const old=E.rushTitleDeck(category,seed,0,false)[0];
 byCategory.set(category,(byCategory.get(category)??0)+1);
 broad.set(entry.key,(broad.get(entry.key)??0)+1);
 oldBroad.set(old.key,(oldBroad.get(old.key)??0)+1);
}
for(const entry of E.RUSH_ORIGINAL_ENTRIES){
 const category=E.rushCategory(entry), all=E.rushTitleDeck(category,0,0).length, old=E.rushTitleDeck(category,0,0,false).length;
 const expected=byCategory.get(category)/all, observed=broad.get(entry.key)??0;
 if(category==='observation'||category==='memory'){
  assert.equal(observed,oldBroad.get(entry.key),'unaffected category may not change');
  continue;
 }
 assert(Math.abs(observed-expected)/expected<.06,`biased first-block selection: ${entry.key}, observed ${observed}, expected ${expected}`);
 if(!added.has(entry.key)){
  const normalizedOld=(oldBroad.get(entry.key)??0)/(byCategory.get(category)/old);
  assert(Math.abs(observed/expected-normalizedOld)<.08,'old normalized share shifted: '+entry.key);
 }
}
for(const category of ['timing','planning']){
 const skew=(entries, observed)=>{
  const counts=entries.map(e=>observed.get(e.key)??0),mean=counts.reduce((sum,n)=>sum+n,0)/counts.length;
  return (Math.max(...counts)-Math.min(...counts))/mean;
 };
 const before=skew(E.rushTitleDeck(category,0,0,false),oldBroad);
 const after=skew(E.rushTitleDeck(category,0,0),broad);
 assert(after<=before,`First-block ${category} relative spread increased: ${before} → ${after}`);
 console.log('PASS distribution spread did not grow:',category,before,after);
}
console.log('PASS old title order and category-normalized first-block share',Object.fromEntries(broad));
for(let seed=0;seed<64;seed++){
 const {seq,seen}=timeline(seed,coverageBlocks);assert.deepEqual([...seen].sort(),E.RUSH_ORIGINAL_ENTRIES.map(e=>e.key).sort());
 if(seed<4)assert.deepEqual(timeline(seed,coverageBlocks).seq,seq);
 if(seed>0)assert.notDeepEqual(timeline(seed-1,coverageBlocks).seq,seq);
}
// Run through 1,000 slots. Sequencing and reachability remain testable
// without depending on real-time UI or marking the games as played.
const batting=E.CATALOG.find(e=>e.game.action.family==='bat');
const rally=E.CATALOG.find(e=>e.game.action.family==='rally');
const run=E.CATALOG.find(e=>e.game.action.family==='run');
assert.equal(E.takeRushAction([rally,run],E.CATALOG,1,false,[batting.game.action.family]).key,run.key);
assert.equal(E.takeRushAction([batting,run],E.CATALOG,2,false,[rally.game.action.family]).key,run.key);
assert.equal(timeline(0xCAFEBABE,125).actions.size,230,'The old action pool is not truncated or starved');

const winning=(id,state,display)=>{
 const label=display.buttons.map(b=>b.text?.[0]);
 if(id==='keyhole')return label.indexOf('■□■□□');
 if(id==='lost-name')return label.indexOf('★ △');
 if(id==='after-class-roll')return label.indexOf('2');
 if(id==='memory-cover')return display.buttons.findIndex(b=>b.art==='gem');
 if(id==='high-five'||id==='lens-focus')return 0;
 if(id==='quiet-zone')return [1,2,1][state[0]];
 if(id==='bar-count')return state.length===0?0:2;
 throw Error(id);
};
const casePlans={
 keyhole:[600], 'lost-name':[600], 'after-class-roll':[2750], 'memory-cover':[1800],
 'high-five':[475,1325], 'quiet-zone':[900,1750,2500], 'bar-count':[900,1750],
};
const wrongPlans={
 keyhole:[600,0], 'lost-name':[600,0], 'after-class-roll':[2750,0], 'memory-cover':[1800,0],
 'high-five':[120,0], 'quiet-zone':[700,0], 'bar-count':[1600,0],
};
const display=(s,now)=>s.round.entry.game.mechanic.display(s.round.state,{now,before:now,dt:0});
for(const seed of [0,1,12345,0xffffffff])for(const tierFloor of [1,33]){
 let ready=E.start({kind:'rush'},0,seed),seen=new Set();
 // Advanced tiers may enter mid-deck. Two complete category windows bound
 // the scan without weakening the first-block reach assertion above.
 for(let j=0;j<tierFloor+coverageBlocks*16&&seen.size<8;j++,ready=advance(ready)){
  const e=ready.round.entry,id=e.game.id;
  if(ready.run.number<tierFloor||e.game.action||seen.has(id)||['roof/hopper-spire-pilot','gym/pocket-breakout-v','lab/pocket-hollow-seeker','roof/pocket-flappy-ball','lab/pocket-waterline','yard/pocket-pawn-path','roof/pocket-rooftop-rescue','yard/pocket-cloudgarden','yard/pocket-maze-rider','lab/pocket-joinery','lab/pocket-light-greenhouse','roof/pocket-starcross','yard/pocket-research-rally'].includes(e.key))continue;
  seen.add(id);const playing=begin(ready);
  assert.equal(playing.tag,'play');
  assert.equal(tick(playing,ready.round.duration+1).outcome,'time','No-input never wins: '+id);
  const end=Math.min(5000,ready.round.duration);
  if(id==='lens-focus'){
   assert.equal(tick(playing,4651).outcome,'mistake','No input must miss one real press, even after correctly waiting');
   assert.equal(E.control(tick(playing,120),playing.since+120/playing.round.speed,'a').outcome,'mistake');
   let s=playing;
   for(let round=0;round<2;round++){
    const w=E.signalLensWindow(s.round.state);
    s=tick(s,w.start+100);
    if(w.requiresPress)s=E.control(s,s.now,'a');
    s=tick(s,w.end+1);
   }
   assert.equal(s.outcome,'clear');assert.equal(s.run.wins,playing.run.wins+1);
   assert(s.run.score>playing.run.score&&s.points>0);
   continue;
  }
  let p=playing;for(let i=50;i<end;i+=50){p=tick(p,i);assert.equal(p.tag,'play');}
  if(E.rushCategory(e)==='memory'){
   assert(display(playing,100).buttons.every(b=>b.disabled));
   assert(display(playing,100).props.length>0);
   assert(display(playing,2800).buttons.every(b=>!b.disabled));
   assert.equal(E.control(playing,playing.since+100,'a').tag,'play');
  }
  let s=playing;
  for(const time of casePlans[id]){
   s=tick(s,time);
   const first=winning(id,s.round.state,display(s,time));assert(first>=0);
   if(display(s,time).buttons.length>1){
    const count=display(s,time).buttons.length;
    for(let moves=0;(s.round.cursor??0)!==first;moves++){
     assert(moves<count);
     s=E.control(s,s.now,'right');
    }
   }
   s=E.control(s,s.now,'a');
  }
  assert.equal(s.outcome,'clear',id+' controller path should clear');
  const [time,suggested]=wrongPlans[id];s=tick(playing,time);
  if(id==='bar-count')s=E.step(s,s.now-0,{index:0});
  const list=display(s,time).buttons,correct=winning(id,s.round.state,display(s,time));
  const wrong=list.length===1||id==='quiet-zone'||id==='bar-count'?suggested:(correct+1)%list.length;
  s=E.step(s,s.now,{index:wrong});
  assert.equal(s.outcome,'mistake',id+' wrong choice/mistimed input should fail');
 }
 assert.equal(seen.size,8);
}
console.log('PASS 64 deterministic Rush schedules, all 230 normal actions reachable, 8 distinct originals: controller clear, wrong inputs, hidden memory, no idle clear, five-tier duration, boss/study and no near-identical batting/rally and family repeats');
