import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/diving';
export * from './src/mini-games/gakuro-island/islandPaths';
export * from './src/mini-games/gakuro-island/islandBridgePreview';
export * from './src/mini-games/gakuro-island/islandBridgeTopology';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const k=p=>p.x+','+p.z;
const at=(state,p)=>({...state,position:{x:p.x,z:p.z}});
for(let i=0;i<60;i++){
 const before=m.createIsland({seed:'bridge-save-'+i,name:'島',playerName:'テスト',mode:'real'},0);
 const state={...before,inventory:{...before.inventory,wood:12,stone:6},energy:11};
 const base=m.getIsland(state.seed);
 const reachable=m.bridgeReachable(base,base.spawn);
 const banks=[...base.entities.filter(e=>!e.item),...m.islandFarmSoil(base),m.islandHomeEntrance(base)];
 const baselineBridges=base.tiles.filter(t=>t.terrain==='bridge');
 let span;
 for(const p of base.tiles){
  if(!reachable.has(k(p)))continue;
  const maybe=m.previewIslandBridge(at(state,p),p,{x:p.x+4,z:p.z});
  if(maybe.code==='preview'){span=maybe;break;}
 }
 assert(span,'sample includes a reachable build site');
 const {start,end,water,id}=span,ground=at(state,start);
 assert.equal(m.previewIslandBridge(at(state,end),end,start).id,id);
 assert.equal(m.movePlayer(ground,Math.sign(water[0].x-start.x),Math.sign(water[0].z-start.z)),ground);
 const paid=m.placeIslandBridge(ground,start,end);
 assert.equal(paid.code,'placed');
 const {state:built}=paid;
 assert.equal(built.energy,state.energy-4);
 assert.equal(built.inventory.wood,state.inventory.wood-6);
 assert.equal(built.inventory.stone,state.inventory.stone-3);
 assert.deepEqual(built.customBridges,[{start,end}]);
 assert.equal(m.placeIslandBridge(built,start,end).state,built);
 assert.equal(m.placeIslandBridge(at(built,end),end,start).code,'overlap');
 assert.equal(m.placeIslandBridge({...ground,energy:0},start,end).code,'not-enough');
 const projected=m.getIslandTraversal(built);
 assert.strictEqual(m.getIslandTraversal({...built}),projected);
 assert(Object.isFrozen(projected)&&Object.isFrozen(projected.tiles));
 assert.strictEqual(m.getIsland(state.seed),base);
 for(const p of water)assert.equal(m.getTile(base,p.x,p.z).terrain,'river');
 for(const p of water)assert.equal(m.getTile(projected,p.x,p.z).terrain,'bridge');
 for(const p of baselineBridges) assert.strictEqual(m.getTile(projected,p.x,p.z),p);
 assert(m.bridgeWorldServes(projected,end,banks));
 const middle=m.movePlayer(built,Math.sign(water[0].x-start.x),Math.sign(water[0].z-start.z));
 assert.deepEqual(middle.position,water[0]);
 assert.equal(m.removeIslandBridge(middle,id).code,'on-bridge');
 assert.equal(m.removeIslandBridge(built,'natural:bridge').code,'not-found');
 assert.equal(m.beginDive(middle),null,'river bridge is not a shore');
 const shore=base.tiles.find(tile=>m.beginDive(at(state,tile)));
 assert(shore,'generated sea still has a natural shore');
 assert.deepEqual(m.beginDive(at(built,shore)),m.beginDive(at(state,shore)));
 assert.equal(m.previewIslandPath(built,start,'dirt').code,'occupied');
 const raw=m.writeIslandSave(middle);assert.deepEqual(m.readIslandSave(raw),middle);
 const loaded=JSON.parse(raw);
 const t=base.tiles.find(c=>c.terrain==='sea');
 loaded.state.customBridges=[null,{start:t,end:{x:t.x+2,z:t.z}}, {start:{x:-1,z:0},end:{x:2,z:0}},
   {start:{x:start.x+.1,z:start.z},end},{start:end,end:start,water:[t]},...built.customBridges];
 assert.deepEqual(m.readIslandSave(JSON.stringify(loaded)),middle);
 delete loaded.state.customBridges;
 assert.deepEqual(m.readIslandSave(JSON.stringify(loaded)).customBridges,[]);
 assert.deepEqual(m.readIslandSave(JSON.stringify(loaded)).position,base.spawn);
 const banned=JSON.parse(raw);
 if(!m.islandPathTileIssue(base,start)) {
   banned.state.customPaths[k(start)]='stone';
   const parsed=m.readIslandSave(JSON.stringify(banned));
   assert.equal(parsed.customPaths[k(start)],'stone');assert.deepEqual(parsed.customBridges,[]);
   const blocked=m.placeIslandBridge({...ground,customPaths:{[k(start)]:'stone'}},start,end);
   assert.equal(blocked.code,'reserved');
 }
 const arrived=at(built,end);
 const removed=m.removeIslandBridge(arrived,id);
 assert.equal(removed.code,'removed');
 assert.strictEqual(removed.state.inventory,arrived.inventory);
 assert.equal(removed.state.energy,arrived.energy-1);
 assert.strictEqual(m.removeIslandBridge(removed.state,id).state,removed.state);
 assert.strictEqual(m.getIslandTraversal(removed.state),base);
 assert.deepEqual(m.getResidents(removed.state),m.getResidents(arrived));
 assert(m.bridgeWorldServes(base,end,banks));
}
console.log('PASS 60 seeds: paid canonical placement, old/malformed saves, walking and reload on span, guarded removal, natural bridges, paths and map anchors');
