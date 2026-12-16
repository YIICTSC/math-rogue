import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/diving';
  export * from './src/mini-games/gakuro-island/seaCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const key=p=>p.x+','+p.z;
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const nearby=(world,p,terrain)=>dirs.some(([x,z])=>m.getTile(world,p.x+x,p.z+z)?.terrain===terrain);

for(let i=0;i<20;i++){
  const base=m.createIsland({seed:'diving-'+i,name:'うみ島',playerName:'みずき',mode:'play'});
  const world=m.getIsland(base.seed);
  assert.equal(m.beginDive(base),null,'Central mainland tiles cannot start swimming');
  const riverBank=world.tiles.find(t=>m.canWalk(world,t)&&nearby(world,t,'river')&&!nearby(world,t,'sea'));
  assert.equal(m.beginDive({...base,position:riverBank}),null,'Rivers are not swim entrances');
  const shore=world.tiles.find(t=>t.terrain==='sand'&&m.canWalk(world,t)&&nearby(world,t,'sea'));
  const state={...base,position:{x:shore.x,z:shore.z}};
  const dive=m.beginDive(state);
  assert(dive&&m.getTile(world,dive.position.x,dive.position.z).terrain==='sea');
  const spots=m.seaSpots(state,dive);
  assert(spots.length);
  assert.deepEqual(spots,m.seaSpots(state,m.beginDive(state)));
  const pending=[dive], visited=new Set([key(dive.position)]);
  const routes=new Map([[key(dive.position),dive]]);
  for(let q=0;q<pending.length;q++){
    const here=pending[q];
    assert(Math.abs(here.position.x-shore.x)+Math.abs(here.position.z-shore.z)<=5);
    assert.equal(m.getTile(world,here.position.x,here.position.z).terrain,'sea');
    for(const [x,z] of dirs){
      const next=m.moveDive(state,here,x,z),id=key(next.position);
      if(!visited.has(id)){pending.push(next);visited.add(id);routes.set(id,next);}
    }
  }
  assert(spots.every(p=>visited.has(p.id)),'Spots must be connected through water to entry');
  const target=routes.get(spots[0].id);
  assert.equal(m.collectDive(state,target,100).code,'surface');
  const submerged=m.submergeDive(state,target,100);
  assert.equal(m.moveDive(state,submerged,1,0),submerged,'No drift while searching');
  assert.equal(m.collectDive(state,submerged,101).code,'searching');
  assert.equal(m.collectDive(state,submerged,5000).code,'surfaced');
  assert.equal(m.tickDive(submerged,5000).submergedAt,null);
  assert.equal(m.collectDive({...state,seed:'other'},submerged,650).code,'lost');
  const caught=m.collectDive(state,submerged,650);
  assert.equal(caught.code,'collected');
  assert.equal(caught.state.inventory[caught.catch],1);
  assert.equal(caught.state.seaLog[caught.catch],1);
  assert.equal(caught.dive.submergedAt,null);
  assert.deepEqual(caught.state.position,state.position);
  assert.equal(m.finishDive(caught.state,caught.dive),caught.state);
  const retry=m.submergeDive(caught.state,caught.dive,800);
  assert.equal(m.collectDive(caught.state,retry,1500).code,'collected-today');
  const nextDay={...caught.state,clockMinutes:caught.state.clockMinutes+1440};
  assert.equal(m.collectDive(nextDay,m.submergeDive(nextDay,caught.dive,2000),2600).code,'collected');
  const atCapacity={...state,inventory:{...state.inventory,[caught.catch]:999}};
  assert.equal(m.collectDive(atCapacity,submerged,650).code,'full');
  assert.deepEqual(m.readIslandSave(m.writeIslandSave(caught.state)),caught.state);
  const shop=world.entities.find(e=>e.id==='shop');
  const shopTile=dirs.map(([x,z])=>({x:shop.x+x,z:shop.z+z})).find(p=>m.canWalk(world,p));
  const sale=m.sellItem({...caught.state,position:shopTile},caught.catch);
  assert.equal(sale.code,'sold');
  assert.equal(sale.state.coins,m.SEA_CATALOG[caught.catch].price);
  assert.equal(sale.state.seaLog[caught.catch],1,'Selling keeps the discovery log');
}
const base=m.createIsland({seed:'diving',name:'うみ島',playerName:'みずき',mode:'play'});
const prior=JSON.parse(m.writeIslandSave(base));
for(const id of m.SEA_IDS)delete prior.state.inventory[id];
delete prior.state.seaLog;delete prior.state.seaDays;
assert.deepEqual(m.readIslandSave(JSON.stringify(prior)),base);
const pool=new Set();
for(const season of ['spring','summer','autumn','winter'])for(const hour of [8,22]){
  const species=m.seaSpecies({day:1,minute:0,weather:'clear',season,hour});
  for(const id of species)pool.add(id);
  assert(species.length>=2);
  assert.equal(species.includes('seaStar'),hour===8);
  assert.equal(species.includes('octopus'),hour===22);
  assert.equal(species.includes('scallop'),season==='autumn'||season==='winter');
  assert.equal(species.includes('abalone'),season==='spring'||season==='summer');
}
assert.deepEqual([...pool].sort(),[...m.SEA_IDS].sort());
console.log('PASS 20 coastlines: water-only range, diving window, all seasonal sea creatures, daily access, shore return and legacy saves');
