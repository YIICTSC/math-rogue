import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'gakuro-highland-batch-'));
try{
 const out=await build({stdin:{contents:['engine','islandHighlandEdit','islandHighlandHistory','islandHighlandTopology'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
 const file=join(dir,'test.mjs');await writeFile(file,out.outputFiles[0].contents);const m=await import(pathToFileURL(file).href);
 const dirs=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
 const id=p=>p.x+','+p.z;
 let count=0;
 for(const seed of ['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:21},(_,i)=>'hill-range-'+i)]){
  const fresh=m.createIsland({seed,mode:'real',name:'Island',playerName:'batch'},0),w=m.getIslandForState(fresh),h=m.createIslandHighlandHistory();
  let sample;
  for(const {x,z} of w.tiles.slice(0,1000)){
   const state={...fresh,position:{x,z},energy:11};
   if(!m.canWalk(w,state.position))continue;
   const candidates=dirs.map(([dx,dz])=>({x:x+dx,z:z+dz})).filter(point=>m.applyIslandHighlandEdit(state,{kind:'raise',point},true).code==='raised');
   for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){
    if(![candidates[i],candidates[j]].some(p=>p.x!==x&&p.z!==z))continue;
    const points=[candidates[i],candidates[j]],r=m.editIslandHighlands(state,h,points,'raise');
    if(r.code==='raised'){sample={state,points,r};break;}
   }
   if(sample)break;
  }
  assert(sample,seed);
  const {state,points,r}=sample,old=m.writeIslandSave(state);
  assert.equal(r.count,2);assert.equal(r.history.past.length,1);assert.equal(r.state.energy,9);assert.deepEqual(r.state.position,state.position);
  assert.equal(m.writeIslandSave(state),old);assert.strictEqual(r.state.inventory,state.inventory);
  assert.equal(m.readIslandSave(m.writeIslandSave(r.state)).raisedTerrain.length,2);
  const low={...state,energy:1},blocked={...state,customPaths:{[id(points[1])]:'stone'}};
  for(const [s,list,expect] of [[low,points,'need-energy'],[blocked,points,'occupied'],[state,[points[0],points[0]],'invalid-batch'],[state,[points[0],state.position],'too-far']]){
   const x=m.editIslandHighlands(s,h,list,'raise');assert.equal(x.code,expect);assert.strictEqual(x.state,s);assert.strictEqual(x.history,h);
  }
  const applied={...r.state,coins:42};const u=m.undoIslandHighland(applied,r.history);
  assert.equal(u.count,2);assert.equal(u.state.raisedTerrain,undefined);assert.equal(u.state.energy,11);assert.equal(u.state.coins,42);
  const redone=m.redoIslandHighland(u.state,u.history);assert.deepEqual(redone.state,applied);
  const lower=m.editIslandHighlands(redone.state,redone.history,[...points].reverse(),'lower');
  assert.equal(lower.code,'lowered');assert.equal(lower.state.energy,7);assert.equal(lower.state.raisedTerrain,undefined);
  assert.deepEqual(m.undoIslandHighland(lower.state,lower.history).state,applied);
  count++;
 }
 console.log('PASS',count,'islands: big-grid raise/lower, diagonal but not occupied player tile, topology and paid/stale rejection, all-or-nothing undo/redo and v1 reload.');
}finally{await rm(dir,{recursive:true,force:true});}
