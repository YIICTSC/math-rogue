import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdtemp} from 'node:fs/promises';
const vite=await createServer({configFile:false,cacheDir:await mkdtemp('/tmp/island-voyage-landmark-'),logLevel:'error',optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,watch:null}});
try{
 const e=await vite.ssrLoadModule('/src/mini-games/gakuro-island/engine.ts');
 const v=await vite.ssrLoadModule('/src/mini-games/gakuro-island/islandVoyages.ts');
 const a=await vite.ssrLoadModule('/src/mini-games/gakuro-island/islandFacilityConstructionActions.ts');
 const {DISH_IDS}=await vite.ssrLoadModule('/src/mini-games/gakuro-island/farmCatalog.ts');
 const {FISH_IDS}=await vite.ssrLoadModule('/src/mini-games/gakuro-island/fishCatalog.ts');
 const when=new Date(2026,11,5,14).valueOf(),airport='facility-airport';
 let s=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Traveler',avatar:'magic-minato'},when);
 const world=e.getIslandForState(s),hall=world.entities.find(x=>x.id==='hall');
 const approach=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(hall.x-p.x)+Math.abs(hall.z-p.z)===1);
 s.position={x:approach.x,z:approach.z};s.coins=500;s.energy=30;s.gathered=Object.fromEntries(world.entities.filter(x=>x.item).slice(0,6).map(x=>[x.id,1]));
 s.recipeJournal={version:1,made:DISH_IDS.slice(0,12)};s.fishLog=Object.fromEntries(FISH_IDS.slice(0,6).map(id=>[id,1]));
 s=e.readIslandSave(e.writeIslandSave(s));
 assert.equal(v.voyageGate(s,'dinosaurs'),'unavailable','Cannot fly from an unbuilt airport');
 const plot=a.listConstructionParcels(s,airport).find(p=>a.prepareFacilityConstruction(s,a.constructionChoice(s,airport,p.lot)).code==='built');
 const built=a.prepareFacilityConstruction(s,a.constructionChoice(s,airport,plot.lot));assert.equal(built.code,'built');
 const home={...built.next,position:built.door};
 assert.equal(v.voyageGate(home,'dinosaurs'),'ready');
 const night=e.tickIsland(home,new Date(2026,11,5,21).valueOf(),1000);assert.equal(v.voyageGate(night,'dinosaurs'),'closed');
 const id=p=>p.x+','+p.z;
 for(const d of ['dinosaurs','magic','stars','dungeon','startide']){
  s=v.departVoyage(home,d);
  const map=v.voyageMap(s.voyages.active),marks=map.landmarks,award=v.ROUTES[d].keepsake;
  assert.equal(marks.length,2);assert.notEqual(marks[0].kind,marks[1].kind);assert(award);
  const act=action=>v.actOnVoyage(s,s.voyages.active,action);
  const go=goal=>{
   const start=s.voyages.active.position,q=[[start,[]]],seen=new Set([id(start)]);
   while(q.length){const [p,route]=q.shift();
    if(id(p)===id(goal)){for(const point of route){const r=act({move:point});assert.equal(r.code,'moved');s=r.state;}return;}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,z:p.z+dz};
     if(!seen.has(id(n))&&v.voyageWalkable(v.voyageMap(s.voyages.active),n)){seen.add(id(n));q.push([n,[...route,n]]);}}
   }
   assert.fail('Invalid route to landmark '+d+' '+id(goal));
  };
  assert.equal(act({inspect:marks[0].id,answer:marks[0].answer}).code,'blocked','Distance matters');
  const original=act({return:true});assert.equal(original.state.inventory[award],0,'No prize for boarding only');
  const legacy=s;
  s=e.readIslandSave(e.writeIslandSave(legacy));assert.deepEqual(s.voyages.active,legacy.voyages.active);
  for(const mark of marks){
   go(mark.approach);
   assert.equal(act({inspect:mark.id,answer:1-mark.answer}).code,'blocked','Wrong choice never marks study done');
   const correct=act({inspect:mark.id,answer:mark.answer});assert.equal(correct.code,'observed');s=correct.state;
   assert.equal(act({inspect:mark.id,answer:mark.answer}).code,'blocked','Duplicate submission blocked');
   s=e.readIslandSave(e.writeIslandSave(s));assert(s.voyages.fieldNotes.includes(mark.id)&&s.voyages.active.inspected.includes(mark.id));
  }
  go(v.LANDING);
  const returned=act({return:true});assert.equal(returned.code,'returned');assert.equal(returned.state.inventory[award],1);
  assert.deepEqual(returned.state.position,built.door);
  assert.equal(v.actOnVoyage(returned.state,s.voyages.active,{return:true}).code,'stale');
  const revisit=v.departVoyage(e.tickIsland(returned.state,new Date(2026,11,6,14).valueOf(),1000),d);
  assert(revisit.voyages.active,'Next-day route reopens');
  s=revisit;
  for(const mark of marks){go(mark.approach);s=act({inspect:mark.id,answer:mark.answer}).state;}
  go(v.LANDING);
  assert.equal(act({return:true}).state.inventory[award],1,'Exact one limited item even if revisited and fully restudied');
 }
 console.log('PASS five special air routes, 10 reachable landmarks, closed-night gate, wrong/distant/duplicate checks, saved field notes, and once-only survey keepsakes');
}finally{await vite.close();}
