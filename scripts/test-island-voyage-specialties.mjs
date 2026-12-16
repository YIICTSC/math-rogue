import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdtemp} from 'node:fs/promises';
const vite=await createServer({configFile:false,cacheDir:await mkdtemp('/tmp/island-voyage-specialties-'),logLevel:'error',optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,watch:null}});
try{
 const e=await vite.ssrLoadModule('/src/mini-games/gakuro-island/engine.ts');
 const v=await vite.ssrLoadModule('/src/mini-games/gakuro-island/islandVoyages.ts');
 const {voyageSpecialty}=await vite.ssrLoadModule('/src/mini-games/gakuro-island/islandVoyageSpecialties.ts');
 const when=new Date(2026,11,5,14).valueOf(),home=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Test',playerName:'Traveler'},when);
 const dock=e.getIslandForState(home).entities.find(row=>row.id==='dock');home.position={x:dock.x,z:dock.z};
 const id=p=>p.x+','+p.z;
 assert.equal(v.DESTINATIONS.length,15);
 const specialtyIds=new Set();
 for(const destination of ['orchard','insects','flowers','minerals','mushrooms']){
  const profile=voyageSpecialty(destination);
  assert(profile);
  specialtyIds.add(profile.item);
  assert(e.ISLAND_ITEMS[profile.item]&&e.ISLAND_ITEMS[profile.badge],destination+' new real inventory items');
  let state=v.departVoyage(home,destination);
  const act=action=>v.actOnVoyage(state,state.voyages.active,action);
  const map=()=>v.voyageMap(state.voyages.active);
  const walk=goal=>{
   const world=map(),start=state.voyages.active.position,seen=new Set([id(start)]),q=[[start,[]]];
   while(q.length){const [p,steps]=q.shift();
    if(id(p)===id(goal)){for(const n of steps){const r=act({move:n});assert.equal(r.code,'moved');state=r.state;}return;}
    for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const n={x:p.x+x,z:p.z+z};if(v.voyageWalkable(world,n)&&!seen.has(id(n))){seen.add(id(n));q.push([n,[...steps,n]]);}
    }
   }
   assert.fail('unreachable '+destination+' target '+id(goal));
  };
  const special=map().specialty;
  assert.equal(act({gather:special.id}).code,'blocked','cannot collect from dock');
  assert.equal(act({hostCheck:true,tick:0,reduced:true}).code,'blocked','cannot register before obtaining it');
  const legacy=e.readIslandSave(e.writeIslandSave(state));
  assert.deepEqual(legacy.voyages.active,state.voyages.active);
  function finishWork(expectTag,verifyFailure=false){
   const ordinary=map().sites[0];walk(ordinary.approach);state=act({gather:ordinary.id}).state;
   walk(special.approach);
   if(verifyFailure){
    const full={...state,inventory:{...state.inventory,[profile.item]:e.INVENTORY_LIMIT}};
    assert.equal(v.actOnVoyage(full,state.voyages.active,{gather:special.id}).code,'full');
   }
   const ready=act({gather:special.id});assert.equal(ready.code,'picked');state=ready.state;
   assert.equal(act({gather:special.id}).code,'blocked');
   assert.equal(state.inventory[profile.item],expectTag?0:1,'not granted until landing');
   const currentPos=state.voyages.active.position;
   assert.equal(act({return:true}).code,'blocked','cannot grant remotely');
   state=e.readIslandSave(e.writeIslandSave(state));assert.deepEqual(state.voyages.active.position,currentPos);
   assert(state.voyages.active.picked.includes(ordinary.id)&&state.voyages.active.picked.includes(special.id));
   const guide=v.voyageActors(state.voyages.active)(e.getConditions(state).hour,0,true).find(actor=>actor.kind==='resident');
   walk({x:Math.round(guide.position.x),z:Math.round(guide.position.z)});
   assert.equal(act({hostCheck:true,tick:Infinity,reduced:true}).code,'blocked');
   const checked=act({hostCheck:true,tick:0,reduced:true});assert.equal(checked.code,'observed');state=checked.state;
   assert.equal(act({hostCheck:true,tick:0,reduced:true}).code,'blocked');
   state=e.readIslandSave(e.writeIslandSave(state));assert.equal(state.voyages.active.hostChecked,true);
   walk(v.LANDING);
   const returned=act({return:true});assert.equal(returned.code,'returned');assert.equal(returned.count,1,'home notification counts ordinary loot only');
   assert.equal(returned.state.inventory[profile.item],expectTag?1:2);
   assert.equal(returned.state.inventory[profile.badge],1);
   assert(returned.state.voyages.hostTags.includes(destination));
   assert.deepEqual(returned.state.position,home.position);
   assert.equal(v.actOnVoyage(returned.state,state.voyages.active,{return:true}).code,'stale');
   return returned.state;
  }
  const done=finishWork(true,true);
  state=v.departVoyage(e.tickIsland(done,new Date(2026,11,6,14).valueOf(),1000),destination);
  finishWork(false);
 }
 assert.equal(specialtyIds.size,5);
 console.log('PASS 5 unique specimen + resident pairs; protected return, carrying normal and specialty before reload, single permanent tag, accurate ordinary count, and same-lot legacy loads');
}finally{await vite.close();}
