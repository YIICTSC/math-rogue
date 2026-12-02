import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({entryPoints:['src/mini-games/gakuro-island/engine.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const point=(x,z)=>({x,z});
const setup={seed:'こもれび 42',name:'学ロア',playerName:'みずき',mode:'play'};
const key=({x,z})=>x+','+z;
const near=(p)=>[point(p.x-1,p.z),point(p.x+1,p.z),point(p.x,p.z-1),point(p.x,p.z+1)];
const walk=(world,from)=>{
  const queue=[from],visited=new Set([key(from)]);
  for(let i=0;i<queue.length;i++)for(const p of near(queue[i]))if(m.canWalk(world,p)&&!visited.has(key(p))){
    visited.add(key(p));queue.push(p);
  }
  return visited;
};
const layouts=new Set();
for(let i=0;i<60;i++){
  const seed='island-'+i,world=m.getIsland(seed),{width,height,spawn,tiles,entities}=world;
  assert.equal(world,m.getIsland(seed));
  assert(Object.isFrozen(world)&&Object.isFrozen(tiles[0])&&Object.isFrozen(entities[0]));
  assert.equal(tiles.length,width*height);
  assert(tiles.every((t,i)=>t.x===i%width&&t.z===Math.floor(i/width)));
  assert(m.canWalk(world,spawn));
  const reachable=walk(world,spawn);
  const bridgeRows=new Set(tiles.filter(t=>t.terrain==='bridge').map(t=>t.z));
  assert.equal(bridgeRows.size,2);
  for(const z of bridgeRows)assert(tiles.filter(t=>t.z===z&&t.terrain==='bridge').every(t=>reachable.has(key(t))));
  assert(tiles.filter(t=>t.terrain==='river'||t.terrain==='sea').every(t=>!m.canWalk(world,t)));
  assert.equal(new Set(entities.map(e=>e.id)).size,entities.length);
  for(const entity of entities){
    assert(['grass','sand','path','plaza','bridge'].includes(m.getTile(world,entity.x,entity.z).terrain),seed+' '+entity.id);
    assert(near(entity).some(p=>reachable.has(key(p)))||reachable.has(key(entity)),seed+' '+entity.id);
  }
  assert.equal(entities.filter(e=>e.kind==='house').length,4);
  assert(entities.some(e=>e.kind==='dock'));
  for(const item of ['wood','stone','flower','shell'])assert(entities.some(e=>e.item===item),seed+' '+item);
  for(const time of [360,510,780,1060,1250])for(const npc of m.getResidents({...m.createIsland({...setup,seed}),clockMinutes:time})){
    assert(m.canWalk(world,npc)&&reachable.has(key(npc)),seed+' '+npc.name);
  }
  layouts.add(tiles.map(t=>t.terrain).join('|'));
}
assert.equal(layouts.size,60);
const world=m.getIsland(setup.seed),start=m.createIsland(setup);
const json=JSON.stringify(world);
for(let i=0;i<14;i++) m.getIsland('evict-'+i);
assert.equal(JSON.stringify(m.getIsland(setup.seed)),json,'World regenerates identically after cache eviction');
const edge=world.tiles.find(t=>t.terrain==='river'&&near(t).some(p=>m.canWalk(world,p)));
const old=near(edge).find(p=>m.canWalk(world,p));
assert.equal(m.movePlayer({...start,position:old},edge.x-old.x,edge.z-old.z).position,old);
assert.equal(m.movePlayer(start,Infinity,0),start);
const zAt=new Date(2026,11,2,23,59,0).getTime();
const real=m.createIsland({...setup,mode:'real'},zAt);
assert.deepEqual({hour:23,minute:59,season:'winter',day:1},(({hour,minute,season,day})=>({hour,minute,season,day}))(m.getConditions(real)));
const tomorrow=m.tickIsland(real,zAt+60000);
assert.equal(m.getConditions(tomorrow).day,2);
assert.equal(m.getConditions(tomorrow).hour,0);
assert.equal(m.getConditions(m.tickIsland(start,zAt,90000)).hour,9,'Play mode accelerates independently of date');
assert.equal(m.getConditions({...start,clockMinutes:7*1440}).season,'summer');
const residentOf=state=>m.getResidents(state).find(n=>n.id==='komugi');
assert.notEqual(residentOf({...start,clockMinutes:350}).schedule,residentOf({...start,clockMinutes:550}).schedule);
const npc=residentOf(start);
assert(m.interact({...start,position:point(npc.x,npc.z)},npc.id).message.includes(npc.name));
const flower=world.entities.find(e=>e.item==='flower');
const atEntity=(state,entity)=>({...state,position:near(entity).find(p=>m.canWalk(world,p))});
const flowerState=atEntity(start,flower);
assert.equal(m.interact({...start,position:{x:-100,z:-100}},flower.id).state.inventory.flower,0);
assert.equal(m.interact(flowerState,flower.id).code,'gathered');
const harvested=m.interact(flowerState,flower.id).state;
assert.equal(harvested.inventory.flower,1);
assert.equal(m.interact(harvested,flower.id).state,harvested);
const nextDay={...harvested,clockMinutes:harvested.clockMinutes+1440};
assert.equal(m.interact(nextDay,flower.id).state.inventory.flower,2);
const hall=world.entities.find(e=>e.id==='hall'),shop=world.entities.find(e=>e.id==='shop');
assert.equal(m.craftItem(atEntity(harvested,hall),'bouquet').state.inventory.bouquet,0);
const built=m.craftItem(atEntity({...harvested,inventory:{...harvested.inventory,flower:3}},hall),'bouquet').state;
assert.equal(built.inventory.flower,0);
assert.equal(built.inventory.bouquet,1);
assert.equal(m.sellItem(atEntity(built,shop),'bouquet').code,'sold');
const sold=m.sellItem(atEntity(built,shop),'bouquet').state;
assert.equal(sold.inventory.bouquet,0);
assert.equal(sold.coins,m.ISLAND_ITEMS.bouquet.price);
const backup=m.writeIslandSave(sold);
assert.deepEqual(m.readIslandSave(backup),sold);
assert.deepEqual(m.readIslandSaveWithBackup('bad data',backup),sold);
const envelope=JSON.parse(backup);
assert.equal(m.readIslandSave(JSON.stringify({...envelope,version:99})),null);
envelope.state.position={x:-1,z:0};
assert.deepEqual(m.readIslandSave(JSON.stringify(envelope)).position,world.spawn);
envelope.state.inventory.shell=-100;
assert.equal(m.readIslandSave(JSON.stringify(envelope)),null);
console.log('PASS 60 deterministic island maps, both bridges, water/obstacles, scheduled villagers, time/weather, gather/craft/sell, and save/backup.');
