import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandLodgePlacement';
export * from './src/mini-games/gakuro-island/islandLodgeConstruction';
export * from './src/mini-games/gakuro-island/islandLodgeMoveActions';
export * from './src/mini-games/gakuro-island/islandLodgeRuntimeSafety';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
let moved=0,built=0,blocked=0,first;
const pos=p=>p.x+','+p.z;
for(const seed of ['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:18},(_,i)=>'move-island-'+i)]){
 const s=m.createIsland({mode:'real',seed,name:'島',playerName:'旅人'},new Date(2026,11,4,11).valueOf());
 const world=m.getIslandForState(s),hall=world.entities.find(p=>p.id==='hall');
 const q=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 s.position={x:q.x,z:q.z};s.coins=93;s.energy=19;s.inventory.wood=3;
 const draft=m.planIslandLodgePlacement(s);if(draft.code!=='placeable')continue;
 built++;
 const s0={...s,lodgeConstruction:{version:1,origin:draft.plan.origin},lodgeBookmark:draft.plan.origin,
  lodgeStay:{day:1,theme:'lamplight'},lodgeStayHistory:[{day:1,theme:'lamplight'}]};
 const h=m.newLodgeMoveHistory(),view=m.surveyIslandLodgeMoves(s0);
 assert(view);
 if(!view.choices.length){blocked++;continue;}
 first??=seed;
 assert(view.choices.length<=3);
 for(const candidate of view.choices){
  const a=m.lodgeMoveChoice(s0,view.before.origin,candidate.origin);
  const outcome=m.prepareLodgeMove(s0,h,a);
  assert.equal(outcome.code,'moved');assert.equal(outcome.history.past.length,1);
  assert.equal(m.prepareLodgeMove(outcome.next,outcome.history,a).code,'stale');
  assert.equal(m.prepareLodgeMove(s0,h,{...a,step:{...a.step,owner:{...a.step.owner,seed:'different'}}}).code,'stale');
  const occupied={...s0,customPaths:{[pos(candidate.footprint[0])]:'dirt'}};
  assert.equal(m.prepareLodgeMove(occupied,h,a).code,'blocked');
  const saved=m.readIslandSave(m.writeIslandSave(outcome.next));
  assert.deepEqual(saved.lodgeConstruction.origin,candidate.origin);
  for(const f of ['coins','energy','position','inventory','lodgeStay','lodgeStayHistory','lodgeBookmark','customPaths','customBridges'])assert.deepEqual(saved[f],s0[f],f);
  const runtime=m.createIslandLodgeTraversal(saved);
  assert(runtime.blocks(candidate.footprint[0]));
  assert(!runtime.blocks(view.before.footprint[0]));
  assert(m.isLodgeConstructionEntrance(runtime.view,candidate.front));
  assert(!m.isLodgeConstructionEntrance(runtime.view,view.before.front));
  assert.equal(m.prepareLodgeMove(saved,h,{kind:'undo',step:a.step}).code,'stale');
  const undone=m.prepareLodgeMove(saved,outcome.history,{kind:'undo',step:a.step});
  assert.equal(undone.code,'undone');
  assert.deepEqual(undone.next.lodgeConstruction,s0.lodgeConstruction);
  assert.equal(m.prepareLodgeMove({...saved,customPaths:{[pos(view.before.footprint[0])]:'dirt'}},outcome.history,{kind:'undo',step:a.step}).code,'blocked');
  const redone=m.prepareLodgeMove(undone.next,undone.history,{kind:'redo',step:a.step});
  assert.equal(redone.code,'redone');assert.deepEqual(redone.next.lodgeConstruction.origin,candidate.origin);
  assert.equal(redone.history.future.length,0);
 }
 moved++;
}
assert(moved>=2);
console.log({built,moved,blocked,first});
console.log('PASS lodge relocation: preview, layout and entrance protection, no-site, stale, occupied old/new sites, undo/redo, v1, balances and stay preservation.');
