import assert from 'node:assert/strict';
import {build} from 'esbuild';

const contents="export * from './src/mini-games/gakuro-island/engine';export * from './src/mini-games/gakuro-island/islandBridgeTopology';";
const result=await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const e=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const context={mode:'play',name:'こもれび島',playerName:'テストのみ'};
const key=({x,z})=>x+','+z;
const presets=['sunrise-mile','ribbon-river','clover-shores'];
const originalWidth=33, originalHeight=27;
const seeds=[...presets,...Array.from({length:80},(_,i)=>'door-reach-'+i)];
for(const seed of seeds){
 const fresh=e.createIsland({...context,seed}),world=e.getIslandForState(fresh);
 assert.equal(world.width,49,seed);
 assert.equal(world.height,originalHeight,seed);
 assert.equal(world.tiles.length,world.width*world.height);
 assert.ok(Object.isFrozen(world)&&Object.isFrozen(world.tiles)&&Object.isFrozen(world.entities));
 const original=world.entities.filter(p=>p.kind!=='facility');
 assert.ok(original.every(p=>p.x<originalWidth&&p.z<originalHeight));
 const facilities=world.entities.filter(p=>p.kind==='facility');
 assert.deepEqual(facilities.map(p=>p.id),e.ISLAND_LEGACY_FACILITY_IDS);
 const reach=e.bridgeReachable(world,world.spawn);
 assert.ok(world.tiles.filter(p=>p.x>=originalWidth&&reach.has(key(p))).length>100,seed);
 const approaches=world.civicCauseway;
 assert.ok(approaches?.length>0);
 assert.ok(approaches.every(p=>p.x<originalWidth&&reach.has(key(p))&&e.getTile(world,p.x,p.z).terrain==='bridge'));
 const expectedBridge=approaches[0];
 const historicSea={...fresh,seaDays:{[key(expectedBridge)]:1}};
 const migratedSea=e.readIslandSave(e.writeIslandSave(historicSea));
 assert.equal(migratedSea.seaDays[key(expectedBridge)],1);
 for(const building of facilities){
  const id=building.id,door=e.islandFacilityDoor(world,id);
  assert.ok(building.x>=originalWidth);
  assert.equal(e.canWalk(world,building),false);
  assert.equal(e.canWalk(world,door),true);
  assert.deepEqual(door,{x:building.x,z:building.z+1});
  assert.ok(reach.has(key(door)),seed+' '+id);
  assert.equal(e.islandFacilityAt(world,door),id);
  assert.equal(e.islandFacilityAt(world,building),undefined);
  assert.equal(e.islandFacilityAt(world,world.spawn),undefined);
  const save=e.readIslandSave(e.writeIslandSave({...fresh,position:door,coins:61,energy:12,inventory:{...fresh.inventory,wood:7}}));
  assert.deepEqual(save.position,door);
  assert.equal(save.inventory.wood,7);assert.equal(save.coins,61);assert.equal(save.energy,12);
  assert.equal(e.islandFacilityAt(e.getIslandForState(save),save.position),id);
 }
}
console.log('PASS 83 seeds; eighteen legacy non-overlapping building entrances physically reachable; eastern boardwalk, original coordinates, old sea logs and v1 restart at each door.');
