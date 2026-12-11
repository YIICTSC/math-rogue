import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles}=await build({stdin:{contents:`
 export {canWalk,createIsland,getTile,getIslandForState,islandFarmSoil,islandHomeEntrance} from './src/mini-games/gakuro-island/engine';
 export {getIslandTraversal} from './src/mini-games/gakuro-island/islandBridgeTopology';
 export {islandTerrainReservations,isIslandPondTile} from './src/mini-games/gakuro-island/islandPondTopology';
 export {canStepOnIslandSurface} from './src/mini-games/gakuro-island/islandHighlandRamp';
 export {isIslandOutdoorOccupied} from './src/mini-games/gakuro-island/islandOutdoorTopology';
 export {planIslandLodgePlacement,assessIslandLodgePlacement} from './src/mini-games/gakuro-island/islandLodgePlacement';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',write:false});
const {
 canWalk,createIsland,getTile,getIslandForState,islandFarmSoil,islandHomeEntrance,getIslandTraversal,
 islandTerrainReservations,isIslandPondTile,canStepOnIslandSurface,isIslandOutdoorOccupied,
 planIslandLodgePlacement,assessIslandLodgePlacement,
}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const seed=s=>createIsland({seed:s,mode:'play',name:'Island in test',playerName:'Tester'},0);
const manhattan=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const k=p=>p.x+','+p.z;
const D4=[[1,0],[0,1],[-1,0],[0,-1]];
const independentReach=(s,world,blocked)=>{
 const open=p=>!blocked.has(k(p))&&canWalk(world,p)&&!isIslandPondTile(s,p)&&!isIslandOutdoorOccupied(s,p);
 const seen=new Set([k(world.spawn)]),queue=[world.spawn];
 for(let i=0;i<queue.length;i++){
  const p=queue[i];
  for(const [dx,dz] of D4){
   const next={x:p.x+dx,z:p.z+dz},id=k(next);
   if(seen.has(id)||!canStepOnIslandSurface(s,p,next,open))continue;
   seen.add(id);queue.push(next);
  }
 }
 return seen;
};
const seeds=['sunrise-mile','ribbon-river','clover-shores',...Array.from({length:72},(_,i)=>'lodge-survey-'+String(i).padStart(2,'0'))];
let accepted=0,unavailable=0,lastPlan;
const summary=[];
for(const name of seeds){
 const s=seed(name),snapshot=JSON.stringify(s),plan=planIslandLodgePlacement(Object.freeze(s));
 assert.deepEqual(planIslandLodgePlacement(s),plan);
 assert.equal(JSON.stringify(s),snapshot);
 if(plan.code!=='placeable'){
  assert.equal(plan.code,'no-site');summary.push({seed:name,code:plan.code});unavailable++;continue;
 }
 accepted++;lastPlan={s,plan:plan.plan};
 const {origin,facing,center,footprint,front,hallRoute}=plan.plan;
 assert.equal(facing,'south');
 assert.deepEqual(center,{x:origin.x+1,y:0,z:origin.z+.5});
 assert.deepEqual(front,{x:origin.x+1,z:origin.z+2});
 assert.deepEqual(assessIslandLodgePlacement(s,origin),plan);
 const world=getIslandTraversal(s),base=getIslandForState(s),hall=base.entities.find(e=>e.id==='hall');
 assert.equal(footprint.length,6);
 const blocked=new Set(footprint.map(k));
 assert.equal(blocked.size,6);
 assert.equal(blocked.has(k(s.position)),false);
 assert.equal(blocked.has(k(islandHomeEntrance(base))),false);
 for(const farm of islandFarmSoil(base))assert.equal(blocked.has(k(farm)),false);
 const reserved=islandTerrainReservations(s).occupied;
 for(const p of footprint){
  assert.equal(getTile(base,p.x,p.z).terrain,'grass');
  assert.equal(reserved.has(k(p)),false);
 }
 assert(manhattan(hallRoute[0],hall)===1);
 assert.deepEqual(hallRoute.at(-1),front);
 for(let i=0;i<hallRoute.length;i++){
  const p=hallRoute[i];
  assert(canWalk(world,p)&&getTile(world,p.x,p.z).terrain!=='bridge'&&!blocked.has(k(p)));
  if(i)assert.equal(manhattan(p,hallRoute[i-1]),1);
 }
 const after=independentReach(s,world,blocked);
 assert(after.has(k(front)));
 for(const tile of independentReach(s,world,new Set()))if(!blocked.has(tile))assert(after.has(tile),'previously reachable tile became disconnected '+name+' '+tile);
 assert.equal(JSON.stringify(s),snapshot);
 summary.push({seed:name,code:plan.code,origin,front,unobstructedRouteMoves:hallRoute.length-1});
}
assert(accepted>0,'simulation should provide at least one safe site, without lowering guards');
const {s,plan}=lastPlan,{origin,front,footprint}=plan,world=getIslandForState(s);
for(const bad of [null,[],{},'0,0',{x:'2',z:0},{x:1.02,z:0},{x:Infinity,z:2},{x:NaN,z:0},{x:-1,z:0},
 {x:Number.MAX_SAFE_INTEGER,z:3},{x:world.width-2,z:0},{x:0,z:world.height-2}]){
 assert.equal(assessIslandLodgePlacement(s,bad).code,'invalid-origin');
}
for(const state of [
 {...s,position:footprint[0]}, {...s,position:front},
 {...s,customPaths:{[k(footprint[0])]:'stone'}}, {...s,customPonds:[footprint[0]]}, {...s,raisedTerrain:[footprint[0]]},
 {...s,outdoorFixtures:[{...footprint[0],fixture:'outdoor-bench',direction:'north'}]},
]){
 const before=JSON.stringify(state);
 assert.notEqual(assessIslandLodgePlacement(state,origin).code,'placeable');
 assert.equal(JSON.stringify(state),before,'existing occupancies are not trimmed or reparsed away');
}
const saturated={...s,customPaths:Object.fromEntries(world.tiles.filter(p=>p.terrain==='grass').map(p=>[k(p),'stone']))};
const saturatedSnapshot=JSON.stringify(saturated);
assert.deepEqual(planIslandLodgePlacement(saturated),{code:'no-site'});
assert.equal(JSON.stringify(saturated),saturatedSnapshot);
assert.deepEqual(planIslandLodgePlacement({...s,bambooExpedition:{...s.bambooExpedition,active:{}}}),{code:'away'});
assert.deepEqual(planIslandLodgePlacement({...s,position:{x:NaN,z:1}}),{code:'invalid-island'});
assert.equal(typeof getTile(world,origin.x,origin.z).terrain,'string');
if(process.argv.includes('--json'))console.log(JSON.stringify({seeds:seeds.length,accepted,unavailable,summary},null,2));
else console.log(`PASS Island lodge survey: ${seeds.length} deterministic islands, ${accepted} safe plans, ${unavailable} safe no-sites; saved geometry and all non-footprint reachable cells preserved`);
