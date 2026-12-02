import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/home';
  export * from './src/mini-games/gakuro-island/islandPaths';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const key=p=>p.x+','+p.z,at=(state,{x,z})=>({...state,position:{x,z}});
const dirs=[[0,1],[1,0],[0,-1],[-1,0]];
const neighbors=p=>dirs.map(([dx,dz])=>({x:p.x+dx,z:p.z+dz}));
const reject=(state,fn,code)=>{const r=fn(state);assert.equal(r.state,state);assert.equal(r.code,code);};
for(let i=0;i<24;i++){
 const base=m.createIsland({seed:'path-'+i,name:'島',playerName:'みずき',mode:'play'});
 const world=m.getIsland(base.seed),near=tile=>neighbors(tile).find(p=>m.canWalk(world,p));
 const reach=new Set([key(world.spawn)]),queue=[world.spawn];
 for(let q=0;q<queue.length;q++)for(const n of neighbors(queue[q]))if(m.canWalk(world,n)&&!reach.has(key(n))){reach.add(key(n));queue.push(n);}
 const tile=world.tiles.find(t=>reach.has(key(t))&&!m.islandPathTileIssue(world,t));
 const empty=at(base,tile),funded={...empty,inventory:{...empty.inventory,stone:2,wood:1}};
 const location={x:tile.x,z:tile.z};
 for(const point of [...m.islandFarmSoil(world),world.spawn,m.homeEntrance(base)]) {
   assert.equal(m.previewIslandPath(at(funded,point),point,'wood').code,'occupied');
 }
 for(const terrain of ['bridge','sea','river','sand','path']){
   const other=world.tiles.find(p=>p.terrain===terrain&&near(p));
   assert(other,terrain);
   assert.equal(m.previewIslandPath(at(funded,near(other)),other,'stone').code,'invalid-tile');
 }
 const entity=world.entities.find(e=>['grass','plaza'].includes(m.getTile(world,e.x,e.z).terrain)&&near(e));
 assert.equal(m.previewIslandPath(at(funded,near(entity)),entity,'stone').code,'occupied');
 const preview=m.previewIslandPath(funded,location,'stone');
 assert.equal(preview.code,'placeable');assert.deepEqual(funded.customPaths,{});
 reject(funded,s=>m.placeIslandPath(s,location,'__proto__'),'unknown-style');
 reject(funded,s=>m.placeIslandPath(s,{x:NaN,z:tile.z},'stone'),'too-far');
 reject(at(funded,{x:0,z:0}),s=>m.placeIslandPath(s,location,'stone'),'too-far');
 reject(empty,s=>m.placeIslandPath(s,location,'stone'),'no-material');
 reject({...funded,energy:0},s=>m.placeIslandPath(s,location,'stone'),'need-energy');
 const placed=m.placeIslandPath(at(funded,near(tile)),location,'stone');
 assert.equal(placed.code,'placed');assert.equal(placed.state.energy,funded.energy-1);
 assert.equal(placed.state.inventory.stone,1);assert.equal(placed.state.inventory.wood,1);
 assert.equal(m.getIsland(base.seed),world);assert.equal(m.getTile(world,tile.x,tile.z),tile);assert(m.canWalk(world,tile));
 const raw=m.writeIslandSave(placed.state),loaded=m.readIslandSave(raw);
 assert.deepEqual(loaded,placed.state);
 assert.deepEqual(m.islandPaths(loaded),[{...location,id:key(tile),style:'stone'}]);
 reject(loaded,s=>m.placeIslandPath(s,location,'wood'),'already-paved');
 reject({...loaded,energy:0},s=>m.removeIslandPath(s,location),'need-energy');
 assert.equal(m.previewIslandPath(loaded,location,null).code,'removable');
 const removed=m.removeIslandPath(loaded,location);
 assert.equal(removed.code,'removed');assert.equal(removed.state.energy,loaded.energy-1);assert.equal(removed.state.inventory,loaded.inventory);
 reject(removed.state,s=>m.removeIslandPath(s,location),'no-path');
 const wood=m.placeIslandPath(removed.state,location,'wood');
 assert.equal(wood.code,'placed');assert.equal(wood.state.inventory.wood,0);
 const brick=m.placeIslandPath(funded,location,'brick');
 assert.equal(brick.code,'placed');assert.equal(brick.state.inventory.stone,funded.inventory.stone-1);
 assert.equal(brick.state.energy,funded.energy-1);assert.equal(brick.state.customPaths[key(tile)],'brick');
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(brick.state)),brick.state);
 reject(empty,s=>m.placeIslandPath(s,location,'brick'),'no-material');
 const dirt=m.placeIslandPath(empty,location,'dirt');
 assert.equal(dirt.code,'placed');assert.equal(dirt.state.energy,empty.energy-1);
 assert.equal(dirt.state.inventory,empty.inventory);assert.equal(dirt.state.customPaths[key(tile)],'dirt');
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(dirt.state)),dirt.state);
 const cleared=m.removeIslandPath(dirt.state,location);
 assert.equal(cleared.code,'removed');assert.equal(cleared.state.inventory,empty.inventory);
 assert.equal(cleared.state.energy,empty.energy-2);
 reject({...empty,energy:0},s=>m.placeIslandPath(s,location,'dirt'),'need-energy');
 const old=JSON.parse(m.writeIslandSave(base));delete old.state.customPaths;
 assert.deepEqual(m.readIslandSave(JSON.stringify(old)),base);
 const corrupt=JSON.parse(raw);
 corrupt.state.customPaths[key(world.spawn)]='stone';
 corrupt.state.customPaths[key(m.homeEntrance(base))]='wood';
 corrupt.state.customPaths[key(m.islandFarmSoil(world)[0])]='stone';
 corrupt.state.customPaths['-1,-1']='wood';
 corrupt.state.customPaths['__proto__']={bad:1};
 assert.deepEqual(m.readIslandSave(JSON.stringify(corrupt)),placed.state);
 assert.deepEqual(m.readIslandSaveWithBackup('broken',raw),placed.state);
}
console.log('PASS 24 seeds: paint preview/commit, energy/material accounting, protected tiles, unchanged terrain, reload and legacy saves');
