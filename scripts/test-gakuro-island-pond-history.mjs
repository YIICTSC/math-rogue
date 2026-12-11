import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/islandPondEdit';
`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const fail=(status,s,h,code)=>{assert.equal(status.code,code);assert.equal(status.state,s);assert.equal(status.history,h);};
const directions=[[0,1],[0,-1],[1,0],[-1,0]];
for(let i=0;i<16;i++){
 const newIsland=m.createIsland({seed:'pond-history-'+i,name:'テスト島',playerName:'旅人',mode:'real'},1);
 const world=m.getIsland(newIsland.seed);
 const initial=m.createIslandPondHistory();
 let point,base;
 for(const bank of world.tiles){
  if(!m.canWalk(world,bank))continue;
  for(const [dx,dz] of directions){
   const trial={x:bank.x+dx,z:bank.z+dz};
   const s={...newIsland,position:{x:bank.x,z:bank.z},energy:1};
   if(m.applyIslandPondEdit(s,trial,'dig').code==='dug'){base=s;point=trial;break;}
  }
  if(point)break;
 }
 assert(base&&point);
 fail(m.replayIslandPondEdit(base,initial,'undo'),base,initial,'no-history');
 const dug=m.recordIslandPondEdit(base,initial,point,'dig');
 assert.equal(dug.code,'dug');assert.equal(dug.state.energy,0);assert.equal(dug.history.past.length,1);
 const altered={...dug.state,coins:13,energy:3};
 const undo=m.replayIslandPondEdit(altered,dug.history,'undo');
 assert.equal(undo.code,'undone');assert.equal(undo.state.energy,4);assert.equal(undo.state.coins,13);
 assert.deepEqual(undo.state.customPonds,undefined);assert.equal(undo.state.inventory,altered.inventory);
 const redo=m.replayIslandPondEdit(undo.state,undo.history,'redo');assert.deepEqual(redo.state,altered);
 const emptyEnergy={...undo.state,energy:0};
 fail(m.replayIslandPondEdit(emptyEnergy,undo.history,'redo'),emptyEnergy,undo.history,'need-energy');
 const overflow={...dug.state,energy:Number.MAX_SAFE_INTEGER};
 fail(m.replayIslandPondEdit(overflow,dug.history,'undo'),overflow,dug.history,'energy-full');
 const foreign={...dug.state,seed:'another-island'};
 fail(m.replayIslandPondEdit(foreign,dug.history,'undo'),foreign,dug.history,'history-conflict');
 const filled=m.recordIslandPondEdit(altered,dug.history,point,'fill');assert.equal(filled.code,'filled');
 assert.deepEqual(m.replayIslandPondEdit(filled.state,filled.history,'undo').state,altered);
 const conflict={...filled.state,customPaths:{[point.x+','+point.z]:'dirt'}};
 fail(m.replayIslandPondEdit(conflict,filled.history,'undo'),conflict,filled.history,'occupied');
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(dug.state)),dug.state);
 assert(!Object.hasOwn(JSON.parse(m.writeIslandSave(dug.state)).state,'pondHistory'));
}
console.log('PASS 16 seeds: pond editing and exact refund/replay without altering unrelated state, stale history, costs, obstruction and v1 compatibility');
