import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandBridgePreview';
export * from './src/mini-games/gakuro-island/islandBridgeTopology';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
for(let n=1;n<=4;n++){
 const width=n+2,world={width,height:1,spawn:{x:0,z:0},entities:[],tiles:Array.from({length:width},(_,x)=>({x,z:0,terrain:x===0||x===width-1?'grass':'river'}))};
 const span=m.spanFromEndpoints({x:width-1,z:0},world.spawn);
 assert.equal(span.water.length,n);
 assert(m.bridgeConnectsBanks(world,span));
 const view=m.projectIslandBridges(world,[span]);
 assert(m.bridgeReachable(view,world.spawn).has((width-1)+',0'));
 assert(!m.bridgeReachable(world,world.spawn).has((width-1)+',0'));
}
assert.equal(m.spanFromEndpoints({x:0,z:0},{x:1,z:0}),null);
assert.equal(m.spanFromEndpoints({x:0,z:0},{x:6,z:0}),null);
for(let i=0;i<60;i++){
 const state=m.createIsland({seed:'bridge-topology-'+i,name:'島',playerName:'テスト'},0);
 state.inventory.wood=6;state.inventory.stone=3;state.energy=4;
 const w=m.getIsland(state.seed),reach=m.bridgeReachable(w,w.spawn),known=w.entities.filter(x=>!x.item);
 const anchors=[...known,...m.islandFarmSoil(w),m.islandHomeEntrance(w)];
 assert(m.bridgeWorldServes(w,w.spawn,anchors),'default island serves the core places');
 let span;
 for(const p of w.tiles){
  if(!reach.has(p.x+','+p.z))continue;
  const a=m.previewIslandBridge({...state,position:p},p,{x:p.x+4,z:p.z});
  if(a.code==='preview'){span=a;break;}
 }
 assert(span&&m.bridgeConnectsBanks(w,span),'safe planned span is a true crossing');
 assert.equal(m.bridgeId(span.start,span.end),m.bridgeId(span.end,span.start));
 const next=m.projectIslandBridges(w,[span]);
 assert.equal(next.entities,w.entities);
 assert(m.bridgeWorldServes(next,w.spawn,anchors));
 assert(m.bridgeWorldServes(next,span.water[0],anchors));
 assert(!m.bridgeWorldServes(m.projectIslandBridges(w,[]),span.water[0],anchors),'reject removal beneath a player');
 assert(m.bridgeWorldServes(w,span.start,anchors),'left bank remains accessible after bridge removal');
 assert(m.bridgeWorldServes(w,span.end,anchors),'right bank remains accessible after bridge removal');
 for(const p of span.water){assert.equal(m.getTile(w,p.x,p.z).terrain,'river');assert.equal(m.getTile(next,p.x,p.z).terrain,'bridge');}
 assert(!m.bridgeConnectsBanks(w,{...span,water:span.water.slice(1)}),'reject a gap');
 assert(!m.bridgeConnectsBanks(w,{...span,water:[...span.water].reverse()}),'reject out-of-order water cells');
 assert.strictEqual(m.projectIslandBridges(w,[]),w);
}
console.log('PASS 60 seeds: bridged geometry, unchanged base and landmarks, safe removal, no player stranding.');
