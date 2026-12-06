import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'gakuro-island-stencil-'));
try{
 const out=await build({stdin:{contents:['engine','islandPaths','islandPathHistory','islandPathStencil'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
 const file=join(dir,'test.mjs');await writeFile(file,out.outputFiles[0].contents);
 const m=await import(pathToFileURL(file).href);
 const ids=p=>p.map(m.pathPointKey);
 const space=p=>m.islandPathRange(p,{x:p.x-1,z:p.z-1},{x:p.x+1,z:p.z+1});
 let count=0;
 for(const seed of ['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:21},(_,i)=>'path-stencil-'+i)]){
  const state=m.createIsland({seed,mode:'real',name:'Path',playerName:'test'},0),history=m.createIslandPathHistory();
  state.energy=40;state.inventory.wood=12;state.inventory.stone=10;
  const w=m.getIslandForState(state);
  const choices=w.tiles.filter(p=>m.canWalk(w,p)&&space(p).every(t=>m.previewIslandPath({...state,position:p},t,'dirt',true).code==='placeable'));
  const source=choices[0],destination=choices.find(p=>Math.max(Math.abs(p.x-source.x),Math.abs(p.z-source.z))>3);
  assert(source&&destination,seed);
  const from={...state,position:{x:source.x,z:source.z}},dst={x:destination.x,z:destination.z},sourceGrid=space(source);
  assert.equal(m.previewIslandPath(from,sourceGrid[0],'dirt').code,'too-far');
  assert.equal(m.islandPathRange(source,sourceGrid[8],sourceGrid[0]).length,9);
  assert.deepEqual(m.islandPathRange(source,{x:source.x+2,z:source.z},source),[]);
  const input={...from,customPaths:{[m.pathPointKey(sourceGrid[0])]:'brick',[m.pathPointKey(sourceGrid[4])]:'wood',[m.pathPointKey(sourceGrid[8])]:'dirt'}};
  const shape=m.copyIslandPathRange(input,sourceGrid[8],sourceGrid[0]);
  assert.equal(m.copyIslandPathRange(from,sourceGrid[0],sourceGrid[8]).length,0);
  assert.deepEqual(shape,[{dx:-1,dz:-1,style:'brick'},{dx:0,dz:0,style:'wood'},{dx:1,dz:1,style:'dirt'}]);
  assert(Object.isFrozen(shape)&&shape.every(Object.isFrozen));
  const dest={...input,position:dst},before=m.writeIslandSave(dest);
  const target=space(dst),stamp=m.pasteIslandPathStencil(dest,history,shape);
  assert.equal(stamp.code,'placed');assert.equal(stamp.count,3);assert.equal(stamp.history.past.length,1);
  assert.equal(stamp.state.customPaths[m.pathPointKey(target[0])],'brick');assert.equal(stamp.state.customPaths[m.pathPointKey(target[4])],'wood');
  assert.equal(stamp.state.customPaths[m.pathPointKey(target[8])],'dirt');assert.equal(stamp.state.customPaths[m.pathPointKey(target[1])],undefined);
  assert.deepEqual(stamp.state.position,dst);assert.equal(stamp.state.energy,37);assert.equal(stamp.state.inventory.wood,11);assert.equal(stamp.state.inventory.stone,9);
  assert.equal(m.writeIslandSave(dest),before);
  assert.deepEqual(m.readIslandSave(m.writeIslandSave(stamp.state)).customPaths,stamp.state.customPaths);
  const rejects=[ [{...dest,energy:2},shape,'need-energy'], [{...dest,inventory:{...dest.inventory,wood:0}},shape,'no-material'],
   [{...dest,customPaths:{...dest.customPaths,[m.pathPointKey(target[8])]:'wood'}},shape,'already-paved'],
   [dest,[...shape,shape[0]],'invalid-batch'], [dest,[{dx:2,dz:0,style:'wood'}],'invalid-batch'],
   [dest,[{dx:0,dz:0,style:'seaglass'}],'locked-style']];
  for(const [before,s,code] of rejects){const r=m.pasteIslandPathStencil(before,history,s);assert.equal(r.code,code);assert.equal(r.state,before);assert.equal(r.history,history);}
  const other={...stamp.state,coins:99};const undo=m.undoIslandPath(other,stamp.history);
  assert.equal(undo.count,3);assert.deepEqual(undo.state.customPaths,dest.customPaths);assert.equal(undo.state.coins,99);
  assert.equal(undo.state.energy,dest.energy);assert.deepEqual(undo.state.inventory,dest.inventory);
  const redo=m.redoIslandPath(undo.state,undo.history);
  assert.deepEqual(redo.state.customPaths,stamp.state.customPaths);assert.equal(redo.state.coins,99);
  const remove=m.editIslandPathBatch(redo.state,redo.history,[target[0],target[4],target[8]],null);
  assert.equal(remove.count,3);assert.deepEqual(remove.state.customPaths,dest.customPaths);assert.deepEqual(remove.state.inventory,redo.state.inventory);
  assert.deepEqual(m.undoIslandPath(remove.state,remove.history).state.customPaths,redo.state.customPaths);
  const whole=m.editIslandPathBatch(from,history,sourceGrid,'dirt');
  assert.equal(whole.count,9);assert.equal(whole.state.energy,31);assert.deepEqual(Object.keys(whole.state.customPaths).sort(),ids(sourceGrid).sort());
  assert.equal(m.undoIslandPath(whole.state,whole.history).state.energy,40);
  count++;
 }
 console.log('PASS',count,'seeds: 3x3 corners, mixed stencil without overwrite, nine-tile edit, pure preview, spend/refund, reuse, v1 reload, no collateral changes.');
}finally{await rm(dir,{recursive:true,force:true});}
