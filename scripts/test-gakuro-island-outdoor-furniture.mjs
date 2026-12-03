import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandOutdoorEdit';
export * from './src/mini-games/gakuro-island/islandOutdoorHistory';
export * from './src/mini-games/gakuro-island/islandOutdoorTopology';
export * from './src/mini-games/gakuro-island/islandSeasonalPickups';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const {editIslandOutdoor:edit,undoIslandOutdoor:undo,redoIslandOutdoor:redo,applyIslandOutdoorEdit:apply}=m;
const createHistory=m.createIslandOutdoorHistory;
const key=p=>p.x+','+p.z,at=(s,p)=>({...s,position:{x:p.x,z:p.z}});
const rowAt=(s,p)=>s.outdoorFixtures?.find(f=>key(f)===key(p));
const neighbors=p=>[{x:p.x-1,z:p.z},{x:p.x+1,z:p.z},{x:p.x,z:p.z-1},{x:p.x,z:p.z+1}];
const raw=s=>JSON.parse(m.writeIslandSave(s));
const decode=s=>m.readIslandSave(JSON.stringify(s));
const reject=(run,s,h,code)=>{const r=run(s,h);assert.equal(r.code,code);assert.strictEqual(r.state,s);assert.strictEqual(r.history,h);};
function legal(s,fixture){
 const world=m.getIsland(s.seed);
 for(const p of world.tiles){
  if(p.terrain!=='grass'||rowAt(s,p))continue;
  for(const foot of neighbors(p)){
   if(!m.canWalk(world,foot)||m.isIslandOutdoorOccupied(s,foot))continue;
   const state=at(s,foot),action={kind:'place',point:p,fixture};
   if(apply(state,action).code==='placed')return {p,foot,state,action};
  }
 }
 throw Error('No legal placement');
}
assert.deepEqual(m.OUTDOOR_FIXTURE_COSTS['outdoor-bench'],{wood:3,stone:1});
assert.deepEqual(m.OUTDOOR_FIXTURE_COSTS['outdoor-lantern'],{wood:1,stone:2});
assert.equal(m.MAX_ISLAND_OUTDOOR_FIXTURES,12);
let seasonalBlocked=0,errors=0;
for(let i=0;i<60;i++){
 const fresh=m.createIsland({seed:'bridge-save-'+i,name:'島',playerName:'試験',mode:'play'},0);
 const base={...fresh,energy:30,inventory:{...fresh.inventory,wood:31,stone:30,bench:1,lantern:1}};
 const bench=legal(base,'outdoor-bench'),empty=createHistory();
 const builtBench=edit(bench.state,empty,bench.action);
 assert.equal(builtBench.code,'placed');
 assert.equal(builtBench.state.energy,29);
 assert.equal(builtBench.state.inventory.wood,28);assert.equal(builtBench.state.inventory.stone,29);
 assert.equal(builtBench.state.inventory.bench,1);
 assert.equal(m.movePlayer(builtBench.state,bench.p.x-bench.foot.x,bench.p.z-bench.foot.z),builtBench.state);
 reject((s,h)=>edit(s,h,{kind:'toggle-light',point:bench.p}),builtBench.state,builtBench.history,'not-lantern');
 const back=undo(builtBench.state,builtBench.history);
 assert.equal(back.code,'undone');assert.deepEqual(back.state,bench.state);
 const forth=redo(back.state,back.history);
 assert.equal(forth.code,'redone');assert.deepEqual(forth.state,builtBench.state);

 // Another lit lantern must not be changed by the target's history replay.
 const other=legal(forth.state,'outdoor-lantern');
 const builtOther=edit(other.state,forth.history,other.action);
 const otherLit=edit(builtOther.state,builtOther.history,{kind:'toggle-light',point:other.p});
 assert.equal(otherLit.code,'lit');assert.strictEqual(otherLit.history,builtOther.history);
 assert.equal(rowAt(otherLit.state,other.p).lit,true);
 const lantern=legal(otherLit.state,'outdoor-lantern');
 const built=edit(lantern.state,otherLit.history,lantern.action);
 const {state:s,history:h}=built;
 assert.equal(built.code,'placed');assert.equal(s.energy,otherLit.state.energy-1);
 assert.equal(s.inventory.wood,otherLit.state.inventory.wood-1);assert.equal(s.inventory.stone,otherLit.state.inventory.stone-2);
 assert.equal(s.inventory.lantern,1);assert.equal(rowAt(s,lantern.p).lit,undefined);
 assert.equal(m.movePlayer(s,lantern.p.x-lantern.foot.x,lantern.p.z-lantern.foot.z),s);
 const point=lantern.p,toggle={kind:'toggle-light',point},rotate={kind:'rotate',point},remove={kind:'remove',point};
 for(const hour of [11,23]){
  const zero={...s,energy:0,clockMinutes:hour*60};
  const on=edit(zero,h,toggle);
  assert.equal(on.code,'lit');assert.equal(on.state.energy,0);assert.equal(on.state.coins,zero.coins);
  assert.strictEqual(on.state.inventory,zero.inventory);assert.strictEqual(on.history,h);
  assert.equal(rowAt(on.state,point).lit,true);assert.equal(rowAt(on.state,other.p).lit,true);
  const saved=decode(raw(on.state));assert.deepEqual(saved,on.state);
  const off=edit(saved,h,toggle);
  assert.equal(off.code,'unlit');assert(!Object.hasOwn(rowAt(off.state,point),'lit'));
  assert.equal(off.state.energy,0);assert.strictEqual(off.history,h);
  assert.equal(rowAt(off.state,other.p).lit,true);
 }
 const on=edit(s,h,toggle);
 reject((s,h)=>edit(s,h,toggle),at(on.state,point),on.history,'too-far');
 reject((s,h)=>edit(s,h,toggle),{...on.state,bambooExpedition:{active:{}}},on.history,'away');
 const rawSave=raw(on.state);
 assert.equal(rawSave.version,1);
 const malformed=structuredClone(rawSave);const fixtures=malformed.state.outdoorFixtures;
 fixtures.find(p=>key(p)===key(point)).lit='true';
 fixtures.find(p=>key(p)===key(bench.p)).lit=true;
 fixtures.push({...fixtures.find(p=>key(p)===key(other.p)),lit:false});
 const reversed=structuredClone(malformed);reversed.state.outdoorFixtures.reverse();
 const decoded=decode(malformed);assert.deepEqual(decoded,decode(reversed));
 for(const p of [point,other.p,bench.p])assert(!Object.hasOwn(rowAt(decoded,p),'lit'));
 const legacy=structuredClone(rawSave);
 legacy.state.outdoorFixtures=[{...rowAt(on.state,bench.p),fixture:'low-fence'}];
 assert.deepEqual(decode(legacy).outdoorFixtures,legacy.state.outdoorFixtures);

 const rotateOn=edit(on.state,on.history,rotate);assert.equal(rotateOn.code,'rotated');
 assert.equal(rotateOn.state.energy,on.state.energy-1);
 const turnedOff=edit(rotateOn.state,rotateOn.history,toggle);
 const undone=undo(turnedOff.state,turnedOff.history);assert.equal(undone.code,'undone');
 assert.deepEqual([rowAt(undone.state,point).rotation,rowAt(undone.state,point).lit],[0,undefined]);
 const freshOn=edit(undone.state,undone.history,toggle);
 assert.strictEqual(freshOn.history,undone.history);
 const redone=redo(freshOn.state,freshOn.history);
 assert.deepEqual([rowAt(redone.state,point).rotation,rowAt(redone.state,point).lit],[1,true]);
 const gone=edit(redone.state,redone.history,remove);assert.equal(gone.code,'removed');
 assert.equal(gone.state.energy,redone.state.energy-1);assert.strictEqual(gone.state.inventory,redone.state.inventory);
 assert(!rowAt(gone.state,point));assert.notStrictEqual(m.movePlayer(gone.state,point.x-lantern.foot.x,point.z-lantern.foot.z),gone.state);
 const restored=undo(gone.state,gone.history);assert.equal(restored.code,'undone');
 assert.deepEqual(rowAt(restored.state,point),rowAt(redone.state,point));assert.equal(rowAt(restored.state,other.p).lit,true);
 const changed=edit(restored.state,restored.history,toggle);
 const goneAgain=redo(changed.state,changed.history);assert.equal(goneAgain.code,'redone');
 const freshRestore=undo(goneAgain.state,goneAgain.history);
 assert.equal(rowAt(freshRestore.state,point).lit,undefined);
 assert.equal(rowAt(freshRestore.state,other.p).lit,true);
 const placedUndo=undo(on.state,on.history);assert.equal(placedUndo.code,'undone');
 const placedRedo=redo(placedUndo.state,placedUndo.history);assert.equal(placedRedo.code,'redone');
 assert.equal(rowAt(placedRedo.state,point).lit,true);
 assert.equal(rowAt(placedRedo.state,other.p).lit,true);

 const lacking={...lantern.state,inventory:{...lantern.state.inventory,stone:1}};
 reject((s,h)=>edit(s,h,lantern.action),lacking,h,'need-material');
 reject((s,h)=>edit(s,h,lantern.action),{...lantern.state,energy:0},h,'need-energy');
 errors+=2;
 // A visible seasonal spot is never a candidate for construction even if its grass is clear.
 for(let day=21;day<28;day++){
  const winter={...base,clockMinutes:day*1440+240};
  const pickup=m.getIslandSeasonalPickups(winter)[0];
  if(!pickup)continue;
  const ctx=m.islandOutdoorContext(winter);
  const foot=neighbors(pickup).find(n=>m.canStepIslandSurface(winter,n,pickup)&&!m.islandOutdoorSiteIssue(ctx,pickup,[],n));
  if(!foot)continue;
  const standing=at(winter,foot),blocked=apply(standing,{kind:'place',point:pickup,fixture:'outdoor-lantern'});
  assert.equal(blocked.code,'occupied');assert.strictEqual(blocked.state,standing);
  seasonalBlocked++;break;
 }
}
assert(seasonalBlocked>=10);
console.log('PASS 60 islands: bench + lantern solid placements, exact costs/no indoor item debit, free day/night lights, canonical v1 and rollback-safe local history, unrelated lights preserved; blocked seasonal cells='+seasonalBlocked+', immutable balance rejections='+errors);
