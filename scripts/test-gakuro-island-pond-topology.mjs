import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandBridgePreview';
export * from './src/mini-games/gakuro-island/islandBridgeTopology';
export * from './src/mini-games/gakuro-island/islandPondTopology';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const key=({x,z})=>x+','+z;
const adjacent=({x,z})=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
const at=(s,{x,z})=>({...s,position:{x,z}});
const same=(a,b)=>key(a)===key(b);
const reject=(state,ponds,tile,kind,code,reserved)=>{
 const r=m.editIslandPond(state,ponds,tile,kind,reserved);
 assert.equal(r.code,code);assert.strictEqual(r.ponds,ponds);
};
let caps=0, conflict=0, detours=0;
for(let i=0;i<60;i++){
 const state=m.createIsland({seed:'bridge-save-'+i,name:'3D',playerName:'test',mode:'play'},0);
 const base=m.getIsland(state.seed), originalPath=m.bridgeReachable(base,state.position);
 const dry=base.tiles.filter(t=>t.terrain==='grass'&&originalPath.has(key(t)));
 const snapshot=m.writeIslandSave(state);
 const sites=[];
 let landscape=base,ponds=[];
 for(const tile of dry){
  const bank=adjacent(tile).find(p=>m.canWalk(landscape,p)&&originalPath.has(key(p)));
  if(!bank)continue;
  const p=at(state,bank), res=m.editIslandPond(p,ponds,tile,'dig');
  if(res.code==='would-block')conflict++;
  if(res.code!=='dug')continue;
  sites.push({tile,bank});ponds=res.ponds;landscape=res.world;
  if(ponds.length===m.MAX_ISLAND_PONDS){caps++;break;}
 }
 assert(ponds.length>0,'each sampled island has a legal site');
 assert(Object.isFrozen(ponds)&&Object.isFrozen(ponds[0])&&Object.isFrozen(landscape.tiles));
 const after=m.bridgeReachable(landscape,state.position);
 const wet=new Set(ponds.map(key));
 for(const k of originalPath)assert(wet.has(k)||after.has(k),'only selected cells lose walkability');
 for(const old of base.tiles){
  const tile=m.getTile(landscape,old.x,old.z);
  if(wet.has(key(old))){assert.equal(old.terrain,'grass');assert.equal(tile.terrain,'river');}
  else assert.strictEqual(tile,old,'boat, coast, natural bridges and other ground unchanged');
 }
 // The original routes reserve their land. The six late arrivals instead
 // adapt to author-placed terrain so the pre-existing save stays valid.
 const withPonds=m.readIslandSave(m.writeIslandSave({...at(state,sites[0].bank),customPonds:ponds}));
 assert.deepEqual(withPonds.customPonds,ponds,'legally placed ponds survive reloading');
 for(let block=0;block<4;block++)for(let minute=0;minute<1440;minute+=2){
  const clockMinutes=block*1440+minute;
  const before=m.getResidents({...state,clockMinutes});
  const reserved=m.getResidents({...state,clockMinutes},'all-routes');
  const actual=m.getResidents({...withPonds,clockMinutes});
  assert.equal(actual.length,before.length,'a pond does not remove a resident');
  assert.deepEqual(actual.slice(0,reserved.length),reserved,'original reserved routes keep the same positions and schedules');
  for(const [index,resident] of actual.entries()){
   assert.equal(resident.id,before[index].id);
   assert(m.canWalk(landscape,resident)&&after.has(key(resident)),
    state.seed+': '+resident.id+' stands on reachable dry ground at minute '+clockMinutes);
   if(index>=reserved.length&&wet.has(key(before[index]))&&!same(resident,before[index]))detours++;
  }
 }
 const {tile,bank}=sites[0], p=at(state,bank);
 assert.deepEqual(m.normalizeIslandPonds(p,[...ponds].reverse()),ponds);
 assert.strictEqual(m.getIslandPondTraversal(p,undefined),base);
 assert.deepEqual(m.getIslandPondTraversal(p,ponds),landscape);
 assert.deepEqual(m.normalizeIslandPonds(p,[null,...ponds,{x:-1,z:1},ponds[0]]),ponds);
 assert.equal(m.normalizeIslandPonds(at(p,tile),ponds).some(t=>same(t,tile)),false,'never place pond under saved player');
 reject(p,ponds,tile,'dig','already-dug');
 reject(p,[...ponds,ponds[0]],tile,'fill','invalid-overlay');
 reject(at(p,tile),[],tile,'dig','too-far');
 reject(p,[],tile,'fill','not-found');
 reject(p,[],tile,'dig','occupied',[tile]);
 reject({...p,customPaths:{[key(tile)]:'stone'}},[],tile,'dig','occupied');
 const existingBridge=dry.flatMap(left=>{
  const preview=m.previewIslandBridge({...at(state,left),energy:9,inventory:{...state.inventory,wood:6,stone:3}},left,{x:left.x+4,z:left.z});
  return preview.code==='preview'?[preview]:[];
 })[0];
 if(existingBridge){
  const {start,end}=existingBridge;
  const s={...p,customBridges:[{start,end}]};
  const nearby=adjacent(start).find(pos=>m.canWalk(base,pos));
  if(nearby)reject(at(s,nearby),[],start,'dig','occupied');
 }
 const v=m.editIslandPond(p,ponds,tile,'fill');
 assert.equal(v.code,'filled');assert.strictEqual(m.getTile(v.world,tile.x,tile.z),tile);assert.equal(v.ponds.length,ponds.length-1);
 assert.equal(m.writeIslandSave(state),snapshot,'prototype has no save or shared-world side effects');
 assert.strictEqual(m.getIsland(state.seed),base);
}
assert(caps>=55);assert(conflict>0,'actual generated seeds exercise cut-tile rejection');
assert(detours>0,'actual new schedules are rerouted away from saved ponds');
console.log('PASS 60 islands: protected routes, baseline reach, blocked transitions, immutable topo/restore, canonical legacy and no save writes; caps '+caps+'/60; cut-tile rejections '+conflict+'; new resident detour samples '+detours);
