import assert from 'node:assert/strict';
import {build} from 'esbuild';
const buildResult=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandOutdoorEdit';
export * from './src/mini-games/gakuro-island/islandOutdoorTopology';
export * from './src/mini-games/gakuro-island/islandPondTopology';
export * from './src/mini-games/gakuro-island/islandPondEdit';
export * from './src/mini-games/gakuro-island/islandBridgePreview';
export * from './src/mini-games/gakuro-island/islandBridgeTopology';
export * from './src/mini-games/gakuro-island/fossils';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(buildResult.outputFiles[0].text).toString('base64'));
const key=({x,z})=>x+','+z;
const around=({x,z})=>[{x:x+1,z},{x:x-1,z},{x,z:z+1},{x,z:z-1}];
const at=(s,{x,z})=>({...s,position:{x,z}});
const edit=m.applyIslandOutdoorEdit;
const envelope=state=>JSON.parse(m.writeIslandSave(state));
const read=raw=>m.readIslandSave(JSON.stringify(raw));
const reject=(state,action,code)=>{const r=edit(state,action);assert.equal(r.code,code);assert.strictEqual(r.state,state);};
const flood=(ctx,state)=>{
 const queue=[ctx.walk.spawn],seen=new Set([key(ctx.walk.spawn)]);
 for(let i=0;i<queue.length;i++)for(const p of around(queue[i])){
  if(!seen.has(key(p))&&m.canWalk(ctx.walk,p)&&!m.isIslandOutdoorOccupied(state,p)){seen.add(key(p));queue.push(p);}
 }
 return seen;
};
// Direct articulation-cell fixture: a corridor with no bypass to the far end.
const corridor={width:7,height:5,spawn:{x:1,z:2},entities:[],
 tiles:Array.from({length:35},(_,i)=>({x:i%7,z:Math.floor(i/7),terrain:'grass'}))};
const corridorCtx={base:corridor,walk:corridor,protectedKeys:new Set(),canWalk:(_,p)=>p.z===2&&p.x>=1&&p.x<=5};
assert.equal(m.islandOutdoorSiteIssue(corridorCtx,null,[],{x:2,z:2}),'invalid-tile');
assert.equal(m.islandOutdoorSiteIssue(corridorCtx,{x:3,z:2},[],{x:2,z:2}),'would-block');
assert.equal(m.islandOutdoorSiteIssue(corridorCtx,{x:5,z:2},[],{x:4,z:2}),null);
let dualPond=0,futureFossils=0,bridgeCases=0,blockedCases=0,capped=0;
for(let i=0;i<60;i++){
 const state=m.createIsland({seed:'bridge-save-'+i,name:'庭',playerName:'試験',mode:i%2===0?'play':'real'},0);
 const base={...state,energy:90,coins:35,fishLog:{suzuki:3},inventory:{...state.inventory,wood:80,stone:61}};
 const ctx=m.islandOutdoorContext(base),beforeReach=flood(ctx,base);
 const fixture=Object.keys(m.OUTDOOR_FIXTURE_COSTS)[i%3];
 assert.equal(read(envelope(base)).outdoorFixtures,undefined);
 let setup;
 for(const tile of ctx.base.tiles){
  if(tile.terrain!=='grass')continue;
  const neighbor=around(tile).find(p=>beforeReach.has(key(p)));
  if(!neighbor)continue;
  const before=at(base,neighbor),op={kind:'place',point:tile,fixture},result=edit(before,op);
  if(result.code==='would-block')blockedCases++;
  if(result.code==='placed'){setup={before,tile,op,result};break;}
 }
 assert(setup);
 const {before,tile,op,result}=setup,placed=result.state;
 assert.equal(placed.energy,89);assert.equal(placed.coins,35);assert.strictEqual(placed.fishLog,base.fishLog);
 const cost=m.OUTDOOR_FIXTURE_COSTS[fixture];
 assert.equal(placed.inventory.wood,80-cost.wood);assert.equal(placed.inventory.stone,61-cost.stone);
 assert.equal(placed.outdoorFixtures[0].fixture,fixture);
 const move=s=>m.movePlayer(s,tile.x-before.position.x,tile.z-before.position.z);
 assert.strictEqual(move(placed),placed);
 assert.equal(key(move(before).position),key(tile));
 const afterReach=flood(ctx,placed);
 for(const id of beforeReach)assert(id===key(tile)||afterReach.has(id));
 assert(m.wouldPreserveIslandOutdoorFixtures(placed));
 assert(identityAtWorld(ctx,tile));
 reject(placed,op,'occupied');
 reject(at(before,tile),op,'too-far');
 reject({...before,energy:0},op,'need-energy');
 reject({...before,inventory:{...before.inventory,wood:0}},op,'need-material');
 reject({...before,bambooExpedition:{lastDay:1,maxDay:1,active:{}}},op,'away');
 const rotate={kind:'rotate',point:tile},remove={kind:'remove',point:tile};
 let rotated=placed;
 for(let j=1;j<=4;j++){
  const r=edit(rotated,rotate);assert.equal(r.code,'rotated');rotated=r.state;
  assert.equal(rotated.outdoorFixtures[0].rotation,j%4);assert.strictEqual(rotated.inventory,placed.inventory);
 }
 assert.equal(rotated.energy,85);
 const removed=edit(rotated,remove);assert.equal(removed.code,'removed');assert.equal(removed.state.energy,84);
 assert.strictEqual(removed.state.inventory,placed.inventory);assert.equal(removed.state.outdoorFixtures,undefined);
 assert.equal(key(move(removed.state).position),key(tile));
 assert.equal(read(envelope(removed.state)).outdoorFixtures,undefined);
 const raw=envelope(placed);raw.state.outdoorFixtures.unshift(null,{x:tile.x,z:tile.z,fixture:'fake',rotation:0},
  {x:tile.x,z:tile.z,fixture,rotation:-1},{x:Infinity,z:1,fixture,rotation:0});
 raw.state.outdoorFixtures.push(raw.state.outdoorFixtures.at(-1));
 assert.deepEqual(read(raw).outdoorFixtures,placed.outdoorFixtures);
 assert.deepEqual(m.readIslandSaveWithBackup('malformed',m.writeIslandSave(placed)).outdoorFixtures,placed.outdoorFixtures);
 raw.state.position={x:tile.x,z:tile.z};const recovered=read(raw);
 assert.deepEqual(recovered.position,raw.state.position);assert.equal(recovered.outdoorFixtures,undefined);
 const path={...placed,customPaths:{[key(tile)]:'stone'}};
 assert(!m.wouldPreserveIslandOutdoorFixtures(path));assert.throws(()=>m.writeIslandSave(path),/fixture occupancy/);
 reject({...before,customPaths:path.customPaths},op,'occupied');
 const mixed=envelope(placed);mixed.state.customPaths=path.customPaths;
 const pathLoad=read(mixed);assert.equal(pathLoad.customPaths[key(tile)],'stone');assert.equal(pathLoad.outdoorFixtures,undefined);
 const pond=m.applyIslandPondEdit(before,tile,'dig');
 if(pond.code==='dug'){
   dualPond++;
   reject(pond.state,op,'occupied');assert.equal(m.applyIslandPondEdit(placed,tile,'dig').state,placed);
   const invalid={...placed,customPonds:pond.state.customPonds};
   assert(!m.wouldPreserveIslandOutdoorFixtures(invalid));
   assert.throws(()=>m.writeIslandSave(invalid),/fixture occupancy/);
   const pondMixed=envelope(placed);pondMixed.state.customPonds=pond.state.customPonds;
   const pondLoad=read(pondMixed);assert.equal(pondLoad.customPonds.length,1);assert.equal(pondLoad.outdoorFixtures,undefined);
 }
 const bridgeFixture=ctx.base.tiles.flatMap(p=>{
   const spanning=m.previewIslandBridge(at(base,p),p,{x:p.x+4,z:p.z});
   return spanning.code==='preview'?[spanning]:[];
 })[0];
 if(bridgeFixture){
   bridgeCases++;
   const {start,end}=bridgeFixture;
   const bad=envelope(base);bad.state.customBridges=[{start,end}];
   bad.state.outdoorFixtures=[{...start,fixture,rotation:1}];
   const rescued=read(bad);assert.equal(rescued.customBridges.length,1);assert.equal(rescued.outdoorFixtures,undefined);
 }
 for(let day=1;day<150;day++){
   const shift={...before,clockMinutes:day*1440};
   if(!m.fossilSites(shift).some(p=>key(p)===key(tile)))continue;
   futureFossils++;
   reject(shift,op,'occupied');
   const withFixture={...placed,clockMinutes:day*1440};
   assert(!m.fossilSites(withFixture).some(p=>key(p)===key(tile)));
   assert.equal(m.fossilSites(withFixture).length,3);
   assert.deepEqual(read(envelope(withFixture)).outdoorFixtures,placed.outdoorFixtures);
   break;
 }
 if(i===0){
   let staged=base;
   for(const tile of ctx.base.tiles){
     const visit=around(tile).find(p=>beforeReach.has(key(p))&&!m.isIslandOutdoorOccupied(staged,p));
     if(!visit)continue;
     const result=edit(at(staged,visit),{kind:'place',point:tile,fixture:'low-fence'});
     if(result.code==='placed')staged=result.state;
     if(staged.outdoorFixtures?.length===m.MAX_ISLAND_OUTDOOR_FIXTURES)break;
   }
   assert.equal(staged.outdoorFixtures.length,12);
   const probe=ctx.base.tiles.find(p=>!m.isIslandOutdoorOccupied(staged,p)&&Math.abs(p.x-staged.position.x)+Math.abs(p.z-staged.position.z)===1);
   reject(staged,{kind:'place',point:probe,fixture:'low-fence'},'limit');
   const still=flood(ctx,staged);for(const id of beforeReach)assert(staged.outdoorFixtures.some(q=>key(q)===id)||still.has(id));
   capped++;
 }
}
function identityAtWorld(ctx,tile){return m.getTile(ctx.base,tile.x,tile.z)===tile;}
assert(dualPond>0&&futureFossils>0&&bridgeCases===60&&capped===1);
console.log('PASS 60 islands: outdoor fixtures placement/rotation/removal, cap, collision and connectivity, costs, v1/backup, live/saved conflicts; '+JSON.stringify({dualPond,futureFossils,bridgeCases,blockedCases,capped}));
