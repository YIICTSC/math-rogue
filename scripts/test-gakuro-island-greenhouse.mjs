import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/greenhouseActions';
export * from './src/mini-games/gakuro-island/islandGreenhouseData';
export * from './src/mini-games/gakuro-island/freeMovement';
export * from './src/mini-games/gakuro-island/farm';
export * from './src/mini-games/gakuro-island/farmCatalog';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=p=>p.x+','+p.z;
const room=[m.GREENHOUSE_ENTRY],visible=new Set([key(room[0])]);
for(let i=0;i<room.length;i++)for(const [dx,dz] of dirs){
 const from=room[i],to={x:from.x+dx,z:from.z+dz};
 const real=m.sweepFreeMovement(from,dx,dz,m.greenhouseWalkable);
 if(m.greenhouseWalkable(to)&&!visible.has(key(to))){visible.add(key(to));room.push(to);}
 assert(m.greenhouseWalkable(m.movementCell(real)));
}
for(const bed of m.GREENHOUSE_BEDS){
 assert(!visible.has(key(bed)));
 assert(room.some(p=>m.greenhouseNearby(p).some(x=>x.id===bed.id)));
}
assert.equal(visible.size,38); // 7×6 floor minus its four solid beds.
const cost=m.GREENHOUSE_COST;
for(let seed=0;seed<18;seed++){
 const initial=m.createIsland({seed:'glass-house-'+seed,name:'温室の島',playerName:'試験',mode:'play'},0);
 const world=m.getIslandForState(initial),hall=world.entities.find(e=>e.id==='hall');
 const bank=dirs.map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>m.canWalk(world,p));
 const out=m.islandFarmSoil(world)[0],state={...initial,position:bank,coins:cost.coins,inventory:{...initial.inventory,wood:cost.wood,stone:cost.stone,wateringCan:1,
  potatoSeed:1,strawberrySeed:1,pumpkinSeed:1,sweetCornSeed:1},
  farmDay:1,farmPlants:{[out.id]:{crop:'tomato',waterings:0,plantedDay:1,lastWaterDay:0}}};
 assert.equal(m.buildIslandGreenhouse({...state,position:hall}).code,'need-hall');
 assert.equal(m.buildIslandGreenhouse({...state,coins:cost.coins-1}).code,'greenhouse-materials');
 const built=m.buildIslandGreenhouse(state);
 assert.equal(built.code,'greenhouse-built');assert.equal(built.state.coins,0);assert.equal(built.state.inventory.wood,0);assert.equal(built.state.inventory.stone,0);
 assert.equal(built.state.energy,state.energy,'only UI pays energy upon successful save');
 assert.strictEqual(m.buildIslandGreenhouse(built.state).state,built.state);
 let current=m.readIslandSave(m.writeIslandSave(built.state));assert(current.greenhouse);
 assert.equal(m.greenhousePlots(current).length,4);assert.deepEqual(current.position,state.position);
 for(const [i,bed] of m.GREENHOUSE_BEDS.entries()){
  const crop=['potato','strawberry','pumpkin','sweetCorn'][i],config=m.CROP_CATALOG[crop];
  const foot=room.find(p=>m.greenhouseNearby(p).some(x=>x.id===bed.id));
  const away={...current,position:hall};
  assert.equal(m.useGreenhouseBed(away,foot,bed.id,{kind:'sow',crop}).code,'need-hall');
  assert.equal(m.useGreenhouseBed(current,bed,bed.id,{kind:'sow',crop}).code,'too-far');
  assert.equal(m.useGreenhouseBed(current,m.GREENHOUSE_ENTRY,bed.id,{kind:'sow',crop}).code,'too-far');
  const sow=m.useGreenhouseBed(current,foot,bed.id,{kind:'sow',crop});assert.equal(sow.code,'sown');current=sow.state;
  assert.equal(current.inventory[config.seedItem],0);
  for(let d=0;d<config.wateringDays;d++){
   if(d)current={...current,clockMinutes:current.clockMinutes+1440};
   const water=m.useGreenhouseBed(current,foot,bed.id,{kind:'water'});assert.equal(water.code,'watered');current=m.readIslandSave(m.writeIslandSave(water.state));
   if(d+1<config.wateringDays)assert.equal(m.useGreenhouseBed(current,foot,bed.id,{kind:'water'}).code,'already-watered');
  }
  const back={...current,clockMinutes:current.clockMinutes-1440};
  assert.strictEqual(m.useGreenhouseBed(back,foot,bed.id,{kind:'harvest'}).state,back);
  assert.equal(m.waterCrop({...back,position:{x:out.x,z:out.z}},out.id).code,'clock-rollback');
  const fresh=m.useGreenhouseBed(current,foot,bed.id,{kind:'harvest'});assert.equal(fresh.code,'harvested');assert.equal(fresh.state.inventory[crop],1);current=fresh.state;
  assert.equal(m.useGreenhouseBed(current,foot,bed.id,{kind:'harvest'}).code,'empty');
 }
 const encoded=JSON.parse(m.writeIslandSave(current));
 assert.deepEqual(encoded.state.farmPlants,state.farmPlants);assert.deepEqual(encoded.state.farmWatered,state.farmWatered);
 encoded.state.greenhouse.plants.bad={crop:'pumpkin',plantedDay:1,waterings:3,lastWaterDay:3};
 encoded.state.greenhouse.plants['north-west']={crop:'potato',plantedDay:2,waterings:2,lastWaterDay:2};
 const repaired=m.readIslandSave(JSON.stringify(encoded));assert.deepEqual(repaired.greenhouse.plants,{});
 encoded.state.greenhouse.version=999;
 const recovered=m.readIslandSave(JSON.stringify(encoded));assert.equal(recovered.greenhouse,undefined);assert.deepEqual(recovered.farmPlants,state.farmPlants);
}
console.log('PASS 18 islands: four reachable indoor beds, isolated production/old saves, clock rollback, proximity and four distinct completed crops.');
