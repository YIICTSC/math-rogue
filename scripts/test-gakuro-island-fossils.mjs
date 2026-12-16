import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/fossils';
  export * from './src/mini-games/gakuro-island/fossilCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const dirs=[[0,1],[1,0],[0,-1],[-1,0]],key=p=>p.x+','+p.z;
const neighbor=(world,p)=>dirs.map(([dx,dz])=>({x:p.x+dx,z:p.z+dz})).find(p=>m.canWalk(world,p));
const at=(state,p)=>({...state,position:{x:p.x,z:p.z}});
const seen=new Set();
for(let i=0;i<24;i++){
  const base=m.createIsland({seed:'fossil-'+i,name:'こはく島',playerName:'みずき',mode:'play'});
  const world=m.getIsland(base.seed),hall=world.entities.find(e=>e.id==='hall'),shop=world.entities.find(e=>e.id==='shop');
  const hallPos=neighbor(world,hall),shopPos=neighbor(world,shop);
  const queue=[world.spawn],reached=new Set([key(world.spawn)]);
  for(let q=0;q<queue.length;q++)for(const [dx,dz] of dirs) {
    const p={x:queue[q].x+dx,z:queue[q].z+dz};
    if(m.canWalk(world,p)&&!reached.has(key(p))){reached.add(key(p));queue.push(p);}
  }
  const sites=m.fossilSites(base);
  assert.equal(sites.length,m.FOSSILS_PER_DAY);
  assert.deepEqual(sites,m.fossilSites(m.readIslandSave(m.writeIslandSave(base))));
  for(const s of sites) {
    assert(s.available&&reached.has(key(s)));
    assert(['grass','sand'].includes(m.getTile(world,s.x,s.z).terrain));
    assert(!world.entities.some(e=>key(e)===key(s)));
  }
  const target=sites[0],start=at(base,target);
  assert.equal(m.digFossil(start).code,'need-shovel');
  assert.equal(m.identifyFossil(at(base,hallPos)).code,'no-fossil');
  const crafted=m.craftItem({...at(base,hallPos),inventory:{...base.inventory,wood:1,stone:1}},'shovel');
  assert.equal(crafted.code,'crafted');
  assert.equal(m.digFossil(at(crafted.state,{x:-4,z:-1}),target.id).code,'too-far');
  let state=crafted.state;
  for(const s of sites) {
    const dig=m.digFossil(at(state,s),s.id);
    assert.equal(dig.code,'dug');
    state=dig.state;
    assert.equal(state.energy,base.energy);
    assert.equal(m.digFossil(at(state,s),s.id).code,'already-dug');
  }
  assert.equal(state.inventory[m.UNASSESSED_FOSSIL],3);
  assert(m.fossilSites(state).every(s=>!s.available));
  assert.equal(m.identifyFossil(at(state,{x:-4,z:-1})).code,'need-hall');
  assert.notEqual(m.sellItem(at(state,shopPos),m.UNASSESSED_FOSSIL).code,'sold');
  const saved=m.readIslandSave(m.writeIslandSave(at(state,hallPos)));
  const expected=m.identifyFossil(at(state,hallPos)),revealed=m.identifyFossil(saved);
  assert.deepEqual(revealed,expected,'Reload cannot reroll the fossil');
  assert.equal(revealed.code,'identified');
  assert.equal(revealed.state.fossilLog[revealed.fossil],1);
  assert.equal(revealed.state.inventory[m.UNASSESSED_FOSSIL],2);
  assert.equal(revealed.state.energy,base.energy);
  assert.equal(m.identifyFossil({...saved,inventory:{...saved.inventory,[revealed.fossil]:999}}).code,'full');
  const sale=m.sellItem(at(revealed.state,shopPos),revealed.fossil);
  assert.equal(sale.code,'sold');
  assert.equal(sale.state.coins,m.FOSSIL_CATALOG[revealed.fossil].price);
  assert.equal(sale.state.fossilLog[revealed.fossil],1);
  seen.add(revealed.fossil);
  const next={...state,clockMinutes:state.clockMinutes+1440};
  assert(m.fossilSites(next).every(s=>s.available));
  const newSite=m.fossilSites(next)[0];
  const nextDig=m.digFossil(at(next,newSite)).state;
  assert(m.fossilSites({...nextDig,clockMinutes:state.clockMinutes}).every(s=>!s.available),'Moving the clock back cannot re-open an earlier site after digging forward');
  const old=JSON.parse(m.writeIslandSave(base));
  for(const field of ['fossilQueue','fossilLog','fossilDays'])delete old.state[field];
  for(const id of [...m.FOSSIL_IDS,m.UNASSESSED_FOSSIL,'shovel'])delete old.state.inventory[id];
  assert.deepEqual(m.readIslandSaveWithBackup('broken',JSON.stringify(old)),base);
}
assert(seen.size>=5);
assert([...seen].every(id=>m.FOSSIL_IDS.includes(id)));
console.log('PASS 24 seeds: three reachable daily sites, shovel, deterministic queue, appraisal/sale, energy neutrality, legacy saves');
