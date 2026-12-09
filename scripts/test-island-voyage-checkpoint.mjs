import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdtemp} from 'node:fs/promises';
const cacheDir=await mkdtemp('/tmp/island-voyage-unit-');
const vite=await createServer({configFile:false,cacheDir,logLevel:'error',optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,watch:null}});
try{
 const e=await vite.ssrLoadModule('/src/mini-games/gakuro-island/engine.ts');
 const v=await vite.ssrLoadModule('/src/mini-games/gakuro-island/islandVoyages.ts');
 const when=new Date(2026,11,5,11).valueOf();
 const fresh=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Test',avatar:'magic-minato'},when);
 const dock=e.getIslandForState(fresh).entities.find(row=>row.id==='dock');
 const home={...fresh,position:{x:dock.x,z:dock.z}};
 assert.equal(e.readIslandSave(e.writeIslandSave(fresh)).voyages,undefined);
 assert.equal(v.voyageGate(fresh,'tropical'),'unavailable');
 assert.equal(v.voyageGate(home,'tropical'),'ready');
 assert.equal(v.voyageGate(home,'snow'),'unavailable');
 let s=v.departVoyage(home,'tropical');
 const map=v.voyageMap(s.voyages.active),site=map.sites[0],id=p=>p.x+','+p.z;
 const act=cmd=>v.actOnVoyage(s,s.voyages.active,cmd);
 function go(goal){
  const start=s.voyages.active.position,q=[[start,[]]],visited=new Set([id(start)]);
  while(q.length){
   const [p,steps]=q.shift();
   if(id(p)===id(goal)){for(const next of steps){const r=act({move:next});assert.equal(r.code,'moved');s=r.state;}return;}
   for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){const n={x:p.x+dx,z:p.z+dz};if(!visited.has(id(n))&&v.voyageWalkable(map,n)){visited.add(id(n));q.push([n,[...steps,n]]);}}
  }
  assert.fail('Could not reach '+id(goal));
 }
 assert.equal(act({gather:site.id}).code,'blocked');
 for(const marker of map.sites)go(marker.approach);
 go(site.approach);
 const full={...s,inventory:{...s.inventory,shell:e.INVENTORY_LIMIT}};
 assert.equal(v.actOnVoyage(full,s.voyages.active,{gather:site.id}).code,'full');
 s=act({gather:site.id}).state;
 assert.equal(act({gather:site.id}).code,'blocked');
 assert.equal(act({return:true}).code,'blocked');
 assert.equal(s.inventory.shell,home.inventory.shell);
 s=e.readIslandSave(e.writeIslandSave(s));
 assert.equal(id(s.voyages.active.position),id(site.approach));
 assert.deepEqual(s.voyages.active.picked,[site.id]);
 go(v.LANDING);
 const done=act({return:true});assert.equal(done.code,'returned');
 assert.equal(done.state.inventory.shell,home.inventory.shell+1);
 assert.deepEqual(done.state.position,home.position);
 assert.deepEqual(done.state.voyages.stamps,['tropical']);
 assert.equal(v.actOnVoyage(done.state,s.voyages.active,{return:true}).code,'stale');
 assert.equal(v.voyageGate(e.readIslandSave(e.writeIslandSave(done.state)),'tropical'),'used');
 console.log('PASS allows wharf only; saves compatible; realistic movement; blocks duplicate/overflow; cargo and position restored; grants once; exact landing restored');
}finally{await vite.close();}
