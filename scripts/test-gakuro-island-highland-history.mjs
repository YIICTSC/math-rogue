import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandHighlandHistory';
export * from './src/mini-games/gakuro-island/islandHighlandEdit';
export * from './src/mini-games/gakuro-island/islandHighlandTopology';
export * from './src/mini-games/gakuro-island/islandPondEdit';
export * from './src/mini-games/gakuro-island/islandOutdoorEdit';
export * from './src/mini-games/gakuro-island/fossils';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const key=({x,z})=>x+','+z;
const at=(s,{x,z})=>({...s,position:{x,z}});
const near=({x,z})=>[{x:x+1,z},{x:x-1,z},{x,z:z-1},{x,z:z+1}];
const {editIslandHighland:edit,undoIslandHighland:undo,redoIslandHighland:redo}=m;
const rejected=(f,state,history,code)=>{
 const result=f(state,history);assert.equal(result.code,code);assert.strictEqual(result.state,state);assert.strictEqual(result.history,history);
};
const replayClock=5;
let ponds=0,outdoor=0,fossils=0;
for(let i=0;i<60;i++){
 const fresh=m.createIsland({seed:'bridge-save-'+i,name:'高台',playerName:'試験',mode:i%2?'play':'real'},0);
 const base={...fresh,energy:80,inventory:{...fresh.inventory,wood:12,stone:12}};
 const ctx=m.islandHighlandContext(base), walk=m.islandHighlandReach(ctx,[]), empty=m.createIslandHighlandHistory();
 let setup;
 for(const point of ctx.base.tiles){
  if(point.terrain!=='grass')continue;
  const anchor=near(point).find(p=>walk.has(key(p)));
  if(!anchor)continue;
  const before=at(base,anchor),action={kind:'raise',point},raised=edit(before,empty,action);
  if(raised.code!=='raised')continue;
  // For cross-feature replay, choose a real legal site at the same clock used
  // after undo. Seasonal pickups vary with the runner's local time zone.
  const replaySite={...before,clockMinutes:replayClock};
  if(m.applyIslandPondEdit(replaySite,point,'dig').code!=='dug'||
    m.applyIslandOutdoorEdit(replaySite,{kind:'place',point,fixture:'low-fence'}).code!=='placed')continue;
  setup={point,anchor,before,action,raised};break;
 }
 assert(setup,`bridge-save-${i}: expected a legal highland, pond and fence replay site`);
 const {point,anchor,before,action,raised}=setup,lower={kind:'lower',point};
 rejected(undo,before,empty,'no-history');
 assert.equal(raised.state.energy,79);
 assert(m.canUndoIslandHighland(raised.history)&&!m.canRedoIslandHighland(raised.history));
 const live={...raised.state,energy:18,coins:48,inventory:{...raised.state.inventory,pearl:3},fishLog:{suzuki:2},clockMinutes:replayClock};
 rejected(undo,{...live,energy:Number.MAX_SAFE_INTEGER},raised.history,'energy-full');
 rejected(undo,at(live,ctx.base.spawn),raised.history,'too-far');
 rejected(undo,{...live,seed:'another'},raised.history,'history-conflict');
 rejected(undo,{...live,bambooExpedition:{...live.bambooExpedition,active:{}}},raised.history,'away');
 rejected(undo,{...live,raisedTerrain:undefined},raised.history,'history-conflict');
 const undone=undo(live,raised.history);
 assert.equal(undone.code,'undone');assert.equal(undone.state.energy,19);assert.equal(undone.state.raisedTerrain,undefined);
 assert.strictEqual(undone.state.inventory,live.inventory);assert.strictEqual(undone.state.fishLog,live.fishLog);
 assert.equal(undone.state.coins,48);assert.equal(undone.state.clockMinutes,replayClock);
 assert.equal(key(m.movePlayer(undone.state,point.x-anchor.x,point.z-anchor.z).position),key(point));
 rejected(redo,{...undone.state,energy:0},undone.history,'need-energy');
 rejected(redo,at(undone.state,point),undone.history,'too-far');
 rejected(redo,{...undone.state,customPaths:{[key(point)]:'stone'}},undone.history,'occupied');
 const pond=m.applyIslandPondEdit(undone.state,point,'dig');
 assert.equal(pond.code,'dug');ponds++;rejected(redo,pond.state,undone.history,'occupied');
 const fixture=m.applyIslandOutdoorEdit(undone.state,{kind:'place',point,fixture:'low-fence'});
 assert.equal(fixture.code,'placed');outdoor++;rejected(redo,fixture.state,undone.history,'occupied');
 for(let day=1;day<150;day++){
  const shifted={...undone.state,clockMinutes:day*1440};
  if(m.fossilSites(shifted).some(p=>key(p)===key(point))){fossils++;rejected(redo,shifted,undone.history,'occupied');break;}
 }
 const failed=edit(undone.state,undone.history,lower);
 assert.equal(failed.code,'not-found');assert.strictEqual(failed.history,undone.history);
 assert(!m.canRedoIslandHighland(edit(undone.state,undone.history,action).history));
 const redone=redo(undone.state,undone.history);
 assert.equal(redone.code,'redone');assert.deepEqual(redone.state,live);
 assert.strictEqual(m.movePlayer(redone.state,point.x-anchor.x,point.z-anchor.z),redone.state);
 const lowered=edit(redone.state,redone.history,lower);
 assert.equal(lowered.code,'lowered');assert.equal(lowered.state.energy,17);
 rejected(undo,at(lowered.state,point),lowered.history,'too-far');
 const nowZero={...lowered.state,energy:0};
 const restored=undo(nowZero,lowered.history);
 assert.equal(restored.code,'undone');assert.equal(restored.state.energy,1);assert.deepEqual(restored.state.raisedTerrain,live.raisedTerrain);
 assert.deepEqual(redo(restored.state,restored.history).state,nowZero);
 const record=m.writeIslandSave(restored.state);
 assert(!record.includes('"past"')&&!record.includes('"future"'));
 assert.deepEqual(m.readIslandSave(record).raisedTerrain,restored.state.raisedTerrain);
 if(i===0){
  let progress=raised;
  for(let j=0;j<30;j++)progress=edit(progress.state,progress.history,j%2? action:lower);
  assert.equal(progress.history.past.length,20);
  for(let j=0;j<20;j++){progress=undo(progress.state,progress.history);assert.equal(progress.code,'undone');}
  rejected(undo,progress.state,progress.history,'no-history');
  for(let j=0;j<20;j++){progress=redo(progress.state,progress.history);assert.equal(progress.code,'redone');}
  rejected(redo,progress.state,progress.history,'no-history');
  // Other valid edits can fill all 12 physical sites before a replay.
  let filled=undone.state;
  for(const other of ctx.base.tiles){
    if(key(other)===key(point)||key(other)===key(anchor))continue;
    const nextTo=near(other).find(p=>walk.has(key(p))&&!m.isIslandHighlandTile(filled,p));
    if(!nextTo)continue;
    const proposal=m.applyIslandHighlandEdit(at(filled,nextTo),{kind:'raise',point:other});
    if(proposal.code==='raised')filled=proposal.state;
    if(filled.raisedTerrain?.length===12)break;
  }
  assert.equal(filled.raisedTerrain?.length,12);
  rejected(redo,at(filled,anchor),undone.history,'limit');
 }
}
assert(ponds===60&&outdoor===60&&fossils>0);
console.log('PASS 60 islands: raised/lowered Undo/Redo, exact energy only, stale state, capacity, foot position, paths, v1 unchanged, retained progress; '+JSON.stringify({ponds,outdoor,fossils}));
