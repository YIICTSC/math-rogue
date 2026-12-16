import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {terrainBridgeScenario} from './fixtures/island-terrain-bridge-scenario.mjs';

const bundle=await build({stdin:{contents:[
 'engine','islandPaths','islandPathInlays','islandPathHistory','islandPathStencil',
 'terrainPlanActions','islandTerrainPlanBridges',
].map(f=>"export * from './src/mini-games/gakuro-island/"+f+"';").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const A='1'.repeat(64)+'.'.repeat(960),B='4'.repeat(96)+'.'.repeat(928);
const k=p=>p.x+','+p.z;
const colors=(s,p)=>m.findPathInlay(s.pathInlays,k(p));
for(const seed of ['ribbon-river','sunrise-mile','clover-shores']){
 const {start,ops}=terrainBridgeScenario(m,m,m,seed,Date.UTC(2026,11,5,11));
 const p=ops[0].point;
 const square=[-1,0,1].flatMap(z=>[-1,0,1].map(x=>({x:start.position.x+x,z:start.position.z+z})));
 const b=square.find(q=>k(p)!==k(q)&&m.previewIslandPath(start,q,'dirt',true).code==='placeable');
 assert(b,seed);
 const old=m.readIslandSave(m.writeIslandSave(start));
 assert(!Object.hasOwn(old,'pathInlays'));
 const history=m.createIslandPathHistory();
 const cost=style=>m.editIslandPathBatch(start,history,[p],style);
 const normal=cost('stone'),laid=m.editIslandPathBatch(start,history,[p],'stone',A);
 assert.equal(laid.code,'placed',seed);
 assert.deepEqual(laid.state.inventory,normal.state.inventory);
 assert.equal(laid.state.energy,normal.state.energy);
 assert.equal(colors(laid.state,p),A);
 assert.deepEqual(m.islandPaths(laid.state).find(x=>k(x)===k(p))?.design,A);
 const undone=m.undoIslandPath(laid.state,laid.history);
 assert.deepEqual(undone.state,start);
 assert.deepEqual(m.redoIslandPath(undone.state,undone.history).state,laid.state);
 const corrupted={...laid.state,pathInlays:[{pixels:B,tiles:[k(p)]}]};
 assert.equal(m.undoIslandPath(corrupted,laid.history).code,'history-conflict');
 const removed=m.editIslandPathBatch(laid.state,laid.history,[p],null);
 assert.equal(removed.code,'removed');
 assert(!Object.hasOwn(removed.state,'pathInlays'));
 assert.deepEqual(m.undoIslandPath(removed.state,removed.history).state.pathInlays,laid.state.pathInlays);
 assert.equal(m.editIslandPathBatch(start,history,[p],'stone','invalid').code,'invalid-design');
 const poor={...start,energy:0};assert.equal(m.editIslandPathBatch(poor,history,[p],'stone',A).state,poor);
 const plan=m.stageTerrainPlan(laid.state,m.createTerrainPlanHistory(),[{kind:'path',point:b,style:'dirt',design:B}]);
 assert.equal(plan.code,'ready');
 assert.deepEqual(plan.state,m.readIslandSave(m.writeIslandSave(plan.state)));
 assert.equal(colors(plan.state,p),A);assert.equal(colors(plan.state,b),B);
 const undoPlan=m.replayTerrainPlan(plan.state,plan.history,'undo');
 assert.deepEqual(undoPlan.state,laid.state);
 assert.deepEqual(m.replayTerrainPlan(undoPlan.state,undoPlan.history,'redo').state,plan.state);
 const stencil=m.copyIslandPathRange(plan.state,p,p);
 assert.equal(stencil[0]?.design,A);
 const fromEmpty=m.pasteIslandPathStencil(start,history,stencil);
 assert.equal(fromEmpty.code,'placed');assert.equal(colors(fromEmpty.state,p),A);
 const malformed=JSON.parse(m.writeIslandSave(plan.state));
 malformed.state.pathInlays=[{pixels:A,tiles:[k(p),'__proto__','unknown']},{pixels:'bad',tiles:[k(b)]}];
 const normalized=m.readIslandSave(JSON.stringify(malformed));
 assert.deepEqual(normalized.customPaths,plan.state.customPaths);assert.equal(colors(normalized,p),A);assert.equal(colors(normalized,b),undefined);
 const maxed={...start,pathInlays:Array.from({length:24},(_,i)=>({pixels:i.toString(8).padStart(2,'0')+'.'.repeat(1022),tiles:[i+',0']}))};
 assert.equal(m.previewIslandPath(maxed,p,'stone',true,A).code,'design-limit');
}
console.log('PASS 3 islands: canonical inlay saves, old saves, same costs, undo/redo, stale protection, stencil and mixed-plan snapshots, corrupt-save repairs and resource/size guards.');
