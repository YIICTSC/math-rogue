import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/fossils';
export * from './src/mini-games/gakuro-island/islandSeasonalPickups';
export {isStaleIslandSeasonalLedger} from './src/mini-games/gakuro-island/islandSeasonalLedger';
export * from './src/mini-games/gakuro-island/islandPondTopology';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const get=m.getIslandSeasonalPickups,collect=m.collectIslandSeasonalPickup;
const key=p=>p.x+','+p.z;
const reset=s=>m.readIslandSave(m.writeIslandSave(s));
const at=(s,p)=>({...s,position:{x:p.x,z:p.z}});
const denied=(s,p,code)=>{const r=collect(s,p);assert.equal(r.code,code);assert.strictEqual(r.state,s);};
const scan=(s,kind)=>{
  for(let d=21;d<28;d++)for(let hour=0;hour<24;hour+=4){
    const candidate={...s,clockMinutes:d*1440+hour*60};
    if(get(candidate).some(p=>p.kind===kind))return candidate;
  }
};
const reachable=s=>{
  const spawn=m.getIsland(s.seed).spawn,seen=new Set([key(spawn)]),q=[spawn];
  for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const p={x:q[i].x+dx,z:q[i].z+dz};
    if(!seen.has(key(p))&&m.canStepIslandSurface(s,q[i],p)){seen.add(key(p));q.push(p);}
  }
  return seen;
};
const stale=m.isStaleIslandSeasonalLedger;
assert(stale({day:2,collected:[]},{day:1,collected:[]}));
assert(stale({day:2,collected:['1,1']},{day:2,collected:[]}));
assert(stale({day:2,collected:['1,1']},undefined));
assert(!stale({day:1,collected:['1,1']},{day:2,collected:[]}));
assert(!stale({day:2,collected:['1,1']},{day:2,collected:['1,1']}));
let starSeeds=0,snowSeeds=0,adjacent=0;
for(let i=0;i<60;i++){
  const initial=m.createIsland({seed:'seasonal-pickup-'+i,name:'島',playerName:'試験',mode:'play'},0);
  assert.equal(initial.inventory.snowflake,0);assert.equal(initial.inventory['star-fragment'],0);
  assert.deepEqual(get({...initial,clockMinutes:12*60}),[]);
  for(const kind of ['snowflake','star-fragment']){
    const s=scan(initial,kind);
    if(!s)continue;
    if(kind==='snowflake')snowSeeds++;else starSeeds++;
    const picks=get(s),point=picks[0],cond=m.getConditions(s),world=m.getIsland(s.seed);
    assert(picks.length<=3&&new Set(picks.map(key)).size===picks.length);
    assert.equal(point.kind,kind);
    if(kind==='snowflake'){assert.equal(cond.season,'winter');assert.equal(cond.weather,'snow');}
    else {assert.equal(cond.weather,'clear');assert(cond.hour>=20||cond.hour<6);}
    assert.deepEqual(get(reset(s)),picks);
    const reserved=m.islandTerrainReservations(s).occupied,reach=reachable(s),fossils=new Set(m.fossilSites(s).map(key));
    for(const p of picks){
      assert.equal(m.getTile(world,p.x,p.z).terrain,'grass');
      assert(!reserved.has(key(p))&&!fossils.has(key(p))&&reach.has(key(p)));
      for(const changed of [
        {...s,customPonds:[p]}, {...s,raisedTerrain:[p]}, {...s,customPaths:{[key(p)]:'stone'}},
        {...s,outdoorFixtures:[{x:p.x,z:p.z,fixture:'low-fence',rotation:0}]},
      ]){
        const remaining=get(changed);
        assert(!remaining.some(x=>key(x)===key(p)));
        assert(remaining.every(x=>picks.some(prev=>key(x)===key(prev))));
      }
    }
    const stand=at(s,point);
    if(Math.abs(s.position.x-point.x)+Math.abs(s.position.z-point.z)>1)denied(s,point,'too-far');
    denied(stand,{x:point.x+0.5,z:point.z},'unavailable');
    denied({...stand,energy:0},point,'need-energy');
    denied({...stand,inventory:{...stand.inventory,[kind]:m.INVENTORY_LIMIT}},point,'full');
    const trip={...stand,bambooExpedition:{...stand.bambooExpedition,active:{}}};
    assert.deepEqual(get(trip),[]);denied(trip,point,'unavailable');
    const neighbor=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:point.x+dx,z:point.z+dz}))
      .find(p=>reach.has(key(p))&&m.canStepIslandSurface(s,p,point));
    if(neighbor){assert.equal(collect(at(s,neighbor),point).code,'collected');adjacent++;}
    const r=collect(stand,point);
    assert.equal(r.code,'collected'); assert.equal(r.state.energy,stand.energy-1);
    assert.equal(r.state.inventory[kind],1);assert.equal(r.state.coins,s.coins);assert.strictEqual(r.state.fossilDays,s.fossilDays);
    assert(!m.isIslandSeasonalPickupTile(r.state,point));
    denied(reset(r.state),point,'unavailable');
    denied({...r.state,clockMinutes:r.state.clockMinutes-1440},point,'unavailable');
    const tick=(state,days)=>m.tickIsland(state,0,days*1440*1500);
    const advanced=tick(r.state,1);
    assert.equal(advanced.seasonalPickups.day,cond.day+1);
    const rolled={...reset(advanced),clockMinutes:s.clockMinutes};
    assert.deepEqual(get(rolled),[]);
    denied({...r.state,customPonds:[point]},point,'unavailable');
    const malformed=JSON.parse(m.writeIslandSave(r.state));
    malformed.state.seasonalPickups.collected.push(key(point),'__proto__','999,1000',null);
    assert.deepEqual(m.readIslandSave(JSON.stringify(malformed)).seasonalPickups.collected,[key(point)]);
    delete malformed.state.seasonalPickups;delete malformed.state.inventory.snowflake;delete malformed.state.inventory['star-fragment'];
    const legacy=m.readIslandSave(JSON.stringify(malformed));
    assert.equal(legacy.inventory[kind],0);assert.equal(legacy.seasonalPickups,undefined);
  }
}
assert(starSeeds>=45&&snowSeeds>=50&&adjacent>=95);
const real=m.createIsland({seed:'seasonal-real-test',name:'島',playerName:'よる'},new Date(2026,11,2,23).getTime());
const seen=m.tickIsland(real,new Date(2026,11,4,0).getTime());
const rollback=m.tickIsland(seen,new Date(2026,11,2,23).getTime());
assert.equal(rollback.seasonalPickups.day,3);
assert.deepEqual(get(reset(rollback)),[]);
console.log('PASS: 60 islands; snow seeds='+snowSeeds+', star seeds='+starSeeds+', adjacent interactions='+adjacent+'; placement, exclusions, exact cost, rollback, v1 migration, roundtrip and immutable rejections');
