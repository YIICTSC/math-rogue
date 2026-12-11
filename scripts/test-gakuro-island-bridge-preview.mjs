import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/islandBridgePreview';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const list=(x)=>[[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dz])=>({x:x.x+dx,z:x.z+dz}));
const key=(p)=>p.x+','+p.z;
for(let i=0;i<60;i++){
 const s=m.createIsland({seed:'bridge-survey-'+i,name:'島',playerName:'テスト',mode:i%2?'real':'play'},0);
 s.inventory.wood=10;s.inventory.stone=10;s.energy=10;
 const w=m.getIsland(s.seed);
 const queue=[s.position], seen=new Set([key(s.position)]);
 for(let j=0;j<queue.length;j++)for(const p of list(queue[j]))if(!seen.has(key(p))&&m.canWalk(w,p)){seen.add(key(p));queue.push(p);}
 const cases=[];
 for(const start of queue)for(const end of [{x:start.x+4,z:start.z},{x:start.x-4,z:start.z}]){
   if(!seen.has(key(end)))continue;
   const current={...s,position:start};
   const r=m.previewIslandBridge(current,start,end);
   if(r.code==='preview')cases.push({start,end,current,r});
 }
 assert(cases.length>=1,'reachable river crossing for '+s.seed);
 const {start,end,current,r}=cases[0];
 const before=JSON.stringify(current);
 assert.equal(r.water.length,3);
 assert(r.water.every(p=>m.getTile(w,p.x,p.z).terrain==='river'));
 assert.equal(m.previewIslandBridge({...current,position:end},end,start).code,'preview');
 assert.equal(m.previewIslandBridge({...current,position:end},start,end).code,'not-at-bank');
 assert.equal(m.previewIslandBridge({...current,energy:0},start,end).code,'not-enough');
 assert.equal(m.previewIslandBridge({...current,customPaths:{[key(start)]:'stone'}},start,end).code,'reserved');
 assert.equal(m.previewIslandBridge(current,start,{x:end.x,z:end.z+1}).code,'invalid-span');
 assert.equal(m.previewIslandBridge(current,{x:0,z:0},{x:2,z:0}).code,'no-safe-bank');
 assert.equal(JSON.stringify(current),before);
 assert.strictEqual(m.getIsland(s.seed),w);
 for(const bridge of w.tiles.filter(t=>t.terrain==='bridge'))assert.equal(m.getTile(w,bridge.x,bridge.z).terrain,'bridge');
}
console.log('PASS 60 seeds: river-only span previews, protected banks, no debit or terrain changes.');
