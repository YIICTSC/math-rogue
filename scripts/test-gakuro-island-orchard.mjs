import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/IslandOrchardGuide';
export * from './src/mini-games/gakuro-island/orchardActions';
export * from './src/mini-games/gakuro-island/orchardData';
export * from './src/mini-games/gakuro-island/farm';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',jsx:'automatic'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const time=new Date(2026,11,5,11).valueOf(),counter={x:5,z:3},bed={x:3,z:5};
for(const mode of ['real','play'])for(let i=0;i<8;i++)for(const fruit of m.FRUITS){
 const s=m.createIsland({seed:'test-orchard-'+i,name:'試験島',playerName:'旅人',mode},time);
 const world=m.getIslandForState(s),h=world.entities.find(e=>e.id==='hall');
 const p=world.tiles.find(p=>Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1&&m.canWalk(world,p));
 s.position={x:p.x,z:p.z};s.coins=100;
 const day=m.getConditions(s).day,f=m.FRUIT[fruit],key=f.sapling,withDay=(s,n)=>({...s,clockMinutes:s.clockMinutes+n*1440});
 assert(m.orchardEntrance(s));assert.equal(m.orchardWalkable({x:3,z:4}),false);
 assert.equal(m.tendOrchard(s,m.ORCHARD_ENTRY,{kind:'buy',day,fruit}).code,'far');
 assert.equal(m.tendOrchard(s,counter,{kind:'buy',day,fruit:'__proto__'}).code,'unavailable');
 assert.equal(m.tendOrchard({...s,coins:0},counter,{kind:'buy',day,fruit}).code,'money');
 const bought=m.tendOrchard(s,counter,{kind:'buy',day,fruit}).state;
 assert.equal(bought.inventory[key],1);assert.equal(bought.coins,100-f.cost);
 assert.equal(m.tendOrchard(bought,bed,{kind:'plant',site:5,day,fruit}).code,'far');
 const planted=m.tendOrchard(bought,bed,{kind:'plant',site:4,day,fruit}).state;
 assert.equal(planted.inventory[key],0);assert.equal(m.tendOrchard(planted,bed,{kind:'water',site:4,day}).code,'tool');
 const w=m.tendOrchard({...planted,inventory:{...planted.inventory,wateringCan:1}},bed,{kind:'water',site:4,day}).state;
 assert.equal(m.tendOrchard(w,bed,{kind:'water',site:4,day}).code,'wait');
 const w2=m.tendOrchard(withDay(w,1),bed,{kind:'water',site:4,day:day+1}).state;
 assert.equal(m.tendOrchard(w2,bed,{kind:'harvest',site:4,day:day+1}).code,'wait');
 const ripe=withDay(w2,1);
 assert.equal(m.tendOrchard({...ripe,inventory:{...ripe.inventory,[fruit]:998}},bed,{kind:'harvest',site:4,day:day+2}).code,'space');
 const collected=m.tendOrchard(ripe,bed,{kind:'harvest',site:4,day:day+2}).state;
 const reload=m.readIslandSave(m.writeIslandSave(collected));
 assert.deepEqual(reload.orchard,collected.orchard);assert.equal(reload.inventory[fruit],3);
 assert.deepEqual(reload.position,s.position);assert.equal(reload.energy,s.energy);
 assert.equal(m.tendOrchard(reload,bed,{kind:'harvest',site:4,day:day+2}).code,'wait');
 assert.equal(m.tendOrchard(withDay(reload,-1),counter,{kind:'buy',day:day+1,fruit}).code,'unavailable');
 const extra=m.tendOrchard(reload,counter,{kind:'propagate',day:day+2,fruit}).state;
 assert.equal(extra.inventory[fruit],1);assert.equal(extra.inventory[key],1);assert.equal(extra.coins,reload.coins);
 const regrown=m.tendOrchard(withDay(extra,f.wait),bed,{kind:'harvest',site:4,day:day+2+f.wait}).state;
 assert.equal(regrown.inventory[fruit],4);
 const cleared=m.tendOrchard(regrown,bed,{kind:'clear',site:4,day:day+2+f.wait}).state;
 assert.equal(cleared.orchard.trees[4],undefined);assert.equal(cleared.inventory[key],1);
 const bad=JSON.parse(m.writeIslandSave(regrown));bad.state.orchard.trees['9']=bad.state.orchard.trees['4'];
 assert.equal(m.readIslandSave(JSON.stringify(bad)),null);
 const old=JSON.parse(m.writeIslandSave(s));delete old.state.inventory[fruit];delete old.state.inventory[key];
 assert.equal(m.readIslandSave(JSON.stringify(old)).inventory[key],0);
}
console.log('PASS orchard 16 seeded slots × 4 fruit: nursery, separate growth, two watering days, regrowth, propagation, bounds, rollback and v1 saves.');

for(let hour=0;hour<24;hour++)assert.equal(m.orchardGuideOpen(hour),hour>=8&&hour<18);
assert.deepEqual(Object.keys(m.ORCHARD_GUIDE),['spring','summer','autumn','winter']);
for(const card of Object.values(m.ORCHARD_GUIDE)){
 assert.equal(card.choices.length,3);assert(card.choices[card.correct]);
 for(const lang of [0,1,2]){
  assert(card.prompt[lang]&&card.tip[lang]);
  assert.equal(new Set(card.choices.map(words=>words[lang])).size,3);
 }
}
console.log('PASS optional orchard guide: 24 hours, four seasons × three languages, stable nursery transactions.');
