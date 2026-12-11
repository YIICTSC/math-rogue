import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandBambooLedger';
export * from './src/mini-games/gakuro-island/islandBambooExpedition';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const k=p=>p.x+','+p.z;
const around=p=>[{x:p.x+1,z:p.z},{x:p.x-1,z:p.z},{x:p.x,z:p.z+1},{x:p.x,z:p.z-1}];
const walk=(state,goal)=>{
 const map=m.bambooMap(state.bambooExpedition.active.key),start=state.bambooExpedition.active.position;
 const seen=new Set([k(start)]),queue=[[start,[]]];
 for(const [p,steps] of queue){
  if(k(p)===k(goal)){
   for(const step of steps){
    const moved=m.moveBambooExpedition(state,m.bambooTripReceipt(state),step);
    assert.equal(moved.code,'moved');state=moved.state;
   }
   return state;
  }
  for(const next of around(p))if(!seen.has(k(next))&&m.canWalkBamboo(map,next)){seen.add(k(next));queue.push([next,[...steps,next]]);}
 }
 assert.fail('reachable bamboo destination '+k(goal));
};
const reject=(x,code,state)=>{assert.equal(x.code,code);assert.strictEqual(x.state,state);};
const now=Date.UTC(2026,3,5,12),dayMs=86_400_000,elapsed=2*1440*1500;
for(let i=0;i<60;i++){
 const base=m.createIsland({seed:'bamboo-save-'+i,name:'島',playerName:'匿名',mode:i%2?'play':'real'},now);
 const world=m.getIsland(base.seed),dock=world.entities.find(e=>e.id==='dock');
 assert(dock);
 reject(m.departBambooExpedition(base),'need-home-dock',base);
 const ready={...base,position:{x:dock.x,z:dock.z}};
 const old=JSON.parse(m.writeIslandSave(ready));delete old.state.bambooExpedition;
 assert.deepEqual(m.readIslandSave(JSON.stringify(old)),ready);
 const depart=m.departBambooExpedition(ready);assert.equal(depart.code,'departed');
 assert.strictEqual(depart.state.inventory,ready.inventory);
 assert.equal(depart.state.energy,base.energy);
 assert.equal(depart.state.bambooExpedition.lastDay,1);
 reject(m.departBambooExpedition(depart.state),'active-trip',depart.state);
 const map=m.bambooMap(depart.receipt.key),site=map.harvests[0];
 assert.deepEqual(depart.state.bambooExpedition.active.position,map.dock);
 assert.strictEqual(m.movePlayer(depart.state,-1,0),depart.state);
 reject(m.gatherBambooExpedition(depart.state,depart.receipt,site.id),'not-gathered',depart.state);
 const visited=walk(depart.state,site.approach);
 reject(m.gatherBambooExpedition(visited,depart.receipt,site.id),'stale',visited);
 const gathered=m.gatherBambooExpedition(visited,m.bambooTripReceipt(visited),site.id);
 assert.equal(gathered.code,'gathered');assert.strictEqual(gathered.state.inventory,ready.inventory);
 assert.equal(gathered.state.bambooExpedition.active.picked.length,1);
 reject(m.gatherBambooExpedition(gathered.state,gathered.receipt,site.id),'not-gathered',gathered.state);
 reject(m.returnBambooExpedition(gathered.state,gathered.receipt),'need-island-dock',gathered.state);
 const saved=m.writeIslandSave(gathered.state),resumed=m.readIslandSave(saved);
 assert.deepEqual(resumed,gathered.state);
 reject(m.gatherBambooExpedition(resumed,gathered.receipt,site.id),'not-gathered',resumed);
 const malformed=JSON.parse(saved);Object.assign(malformed.state.bambooExpedition.active,{position:{x:-195,z:0},picked:[site.id,site.id,'fake']});
 const repaired=m.readIslandSave(JSON.stringify(malformed));
 assert.deepEqual(repaired.bambooExpedition.active.position,map.dock);assert.deepEqual(repaired.bambooExpedition.active.picked,[]);
 assert.equal(m.returnBambooExpedition(repaired,m.bambooTripReceipt(repaired)).wood,0);
 JSON.parse(saved);malformed.state.bambooExpedition.active.key='different-island';
 const dropped=m.readIslandSave(JSON.stringify(malformed));assert.equal(dropped.bambooExpedition.active,undefined);
 reject(m.departBambooExpedition(dropped),'already-sailed',dropped);
 const atDock=walk(resumed,map.dock),receipt=m.bambooTripReceipt(atDock);
 // Saving is a caller-side commit. A failed write or cancelled decision must
 // keep the same source reference; retry computes the same candidate snapshot.
 const before=m.writeIslandSave(atDock),pending=m.returnBambooExpedition(atDock,receipt);
 assert.equal(pending.code,'returned');assert.equal(pending.wood,1);assert.equal(pending.leftBehind,0);
 assert.equal(m.writeIslandSave(atDock),before);
 assert.deepEqual(m.returnBambooExpedition(atDock,receipt),pending);
 const returned=m.readIslandSave(m.writeIslandSave(pending.state));
 assert.equal(returned.inventory.wood,ready.inventory.wood+1);
 assert.equal(returned.bambooExpedition.active,undefined);
 reject(m.returnBambooExpedition(returned,receipt),'no-trip',returned);
 reject(m.departBambooExpedition(returned),'already-sailed',returned);
 const backup=m.readIslandSaveWithBackup('broken',m.writeIslandSave(returned));
 reject(m.returnBambooExpedition(backup,receipt),'no-trip',backup);
 const full={...atDock,inventory:{...atDock.inventory,wood:m.INVENTORY_LIMIT}};
 const fullReturn=m.returnBambooExpedition(full,receipt);
 assert.equal(fullReturn.code,'returned');assert.equal(fullReturn.wood,0);assert.equal(fullReturn.leftBehind,1);
 assert.strictEqual(fullReturn.state.inventory,full.inventory);
 const abandon=m.abandonBambooExpedition(resumed,gathered.receipt);
 assert.equal(abandon.code,'abandoned');assert.equal(abandon.wood,0);
 assert.strictEqual(abandon.state.inventory,resumed.inventory);
 reject(m.departBambooExpedition(abandon.state),'already-sailed',abandon.state);
 const advanced=m.tickIsland(atDock,now+2*dayMs,elapsed);
 assert.equal(advanced.bambooExpedition.maxDay,3);
 const unloaded=m.readIslandSave(m.writeIslandSave(advanced));
 assert.equal(unloaded.bambooExpedition.active.picked.length,1,'active travel after midnight is recoverable');
 reject(m.gatherBambooExpedition(unloaded,receipt,site.id),'expired',unloaded);
 const rolledBack={...unloaded,clockMinutes:atDock.clockMinutes};
 reject(m.gatherBambooExpedition(rolledBack,receipt,site.id),'clock-rollback',rolledBack);
 assert.equal(m.returnBambooExpedition(rolledBack,receipt).wood,1,'legitimate cargo is not thrown away on rollback');
 const laterReturn=m.returnBambooExpedition(unloaded,receipt);
 assert.equal(laterReturn.wood,1,'legitimate cargo survives next day');
 assert.equal(laterReturn.state.bambooExpedition.lastDay,1);
 assert.equal(laterReturn.state.bambooExpedition.maxDay,3);
 const oldTime={...laterReturn.state,clockMinutes:atDock.clockMinutes+1440};
 reject(m.departBambooExpedition(oldTime),'clock-rollback',oldTime);
 const next=m.departBambooExpedition(laterReturn.state);assert.equal(next.code,'departed');
 reject(m.returnBambooExpedition(next.state,receipt),'stale',next.state);
}
console.log('PASS 60 islands: same-day lock, immutable staging, trip interruption, one-time atomic wood transfer, legacy and hostile saves, next day and rollback, overflow and emergency return.');
