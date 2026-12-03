import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandPondTopology';
export * from './src/mini-games/gakuro-island/islandPondEdit';
export * from './src/mini-games/gakuro-island/islandBridgeTopology';
export * from './src/mini-games/gakuro-island/fossils';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const key=({x,z})=>x+','+z;
const around=({x,z})=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
const at=(s,{x,z})=>({...s,position:{x,z}});
const edit=m.applyIslandPondEdit;
const old=state=>JSON.parse(m.writeIslandSave(state));
const read=env=>m.readIslandSave(JSON.stringify(env));
const fail=(state,tile,action,code)=>{
 const r=edit(state,tile,action);assert.strictEqual(r.state,state);assert.equal(r.code,code);
};
let overlaps=0;
for(let i=0;i<60;i++){
 const s=m.createIsland({seed:'bridge-save-'+i,name:'池',playerName:'試験',mode:i%2?'play':'real'},0);
 const initial={...s,coins:21,fishLog:{suzuki:2}};
 assert.equal(Object.hasOwn(old(initial).state,'customPonds'),false);
 assert.equal(read(old(initial)).customPonds,undefined);
 const world=m.getIsland(s.seed), reachable=m.bridgeReachable(world,world.spawn);
 let setup;
 for(const t of world.tiles){
  if(t.terrain!=='grass')continue;
  const bank=around(t).find(p=>reachable.has(key(p)));
  if(!bank)continue;
  const before=at(initial,bank), dug=edit(before,t,'dig');
  if(dug.code==='dug'){setup={t,bank,before,dug};break;}
 }
 assert(setup);
 const {t,bank,before,dug}=setup, wet=dug.state;
 assert.strictEqual(wet.inventory,before.inventory);assert.strictEqual(wet.fishLog,before.fishLog);
 assert.equal(wet.coins,21);assert.equal(wet.energy,19);
 assert.strictEqual(m.movePlayer(wet,t.x-bank.x,t.z-bank.z),wet);
 assert.strictEqual(m.getTile(world,t.x,t.z),t);
 assert.equal(m.getTile(dug.world,t.x,t.z).terrain,'river');
 assert(m.isIslandPondTile(wet,t));assert(m.wouldPreserveIslandPonds(wet));
 fail(wet,t,'dig','already-dug');fail({...wet,energy:0},t,'fill','need-energy');
 fail({...before,energy:0},t,'dig','need-energy');
 assert.deepEqual(old(wet).state.customPonds,[{x:t.x,z:t.z}]);
 assert.deepEqual(read(old(wet)).customPonds,wet.customPonds);
 assert.deepEqual(m.readIslandSaveWithBackup('not json',m.writeIslandSave(wet)).customPonds,wet.customPonds);
 const futureDay=Array.from({length:244},(_,day)=>day+1).find(day=>m.fossilSites({...wet,customPonds:undefined,clockMinutes:day*1440}).some(site=>key(site)===key(t)));
 for(const offset of [1440, 15*1440, 120*1440, (futureDay??0)*1440,0]){
  const shifted={...wet,clockMinutes:offset};
  assert.deepEqual(read(old(shifted)).customPonds,wet.customPonds);
  const fossils=m.fossilSites({...shifted,customPonds:undefined});
  const withPond=m.fossilSites(shifted);
  assert.equal(withPond.length,3);assert(withPond.every(site=>key(site)!==key(t)));
  assert.deepEqual(m.fossilSites({...shifted,customPonds:undefined}),fossils);
  if(fossils.some(site=>key(site)===key(t)))overlaps++;
  assert(m.availableIslandPondTerrain(shifted,fossils).every(site=>key(site)!==key(t)));
 }
 const forged=old(wet);forged.state.customPonds=[[t.x,t.z],null,{x:999,z:0},{x:t.x+0.5,z:t.z},{x:t.x,z:t.z,terrain:'sea'},{x:t.x,z:t.z}];
 assert.deepEqual(read(forged).customPonds,wet.customPonds);
 forged.state.position={x:t.x,z:t.z};
 const safe=read(forged);
 assert.deepEqual(safe.position,forged.state.position);assert.equal(safe.customPonds,undefined);
 const pathConflict={...wet,customPaths:{[key(t)]:'stone'}};
 assert.equal(m.wouldPreserveIslandPonds(pathConflict),false);
 assert.throws(()=>m.writeIslandSave(pathConflict),/Invalid island pond occupancy/);
 const bad=old(wet);bad.state.customPaths=pathConflict.customPaths;
 assert.equal(read(bad).customPonds,undefined);assert.equal(read(bad).customPaths[key(t)],'stone');
 const occupied={...wet,bambooExpedition:{...wet.bambooExpedition,active:{}}};
 fail(occupied,t,'fill','away');
 const filled=edit(wet,t,'fill');
 assert.equal(filled.code,'filled');assert.equal(filled.state.energy,18);
 assert.strictEqual(filled.state.inventory,before.inventory);
 assert.equal(filled.state.customPonds,undefined);assert.equal(old(filled.state).state.customPonds,undefined);
 assert.deepEqual(m.movePlayer(filled.state,t.x-bank.x,t.z-bank.z).position,{x:t.x,z:t.z});
 fail(filled.state,t,'fill','not-found');
}
assert(overlaps>0);
console.log('PASS 60 islands: paid edit/re-fill, collision, v1/backup recovery, stable day shifts, conflict fail-closed, no unrelated changes; natural fossil schedules overlapping a preserved pond: '+overlaps);
