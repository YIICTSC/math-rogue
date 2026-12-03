import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandHighlandEdit';
export * from './src/mini-games/gakuro-island/islandHighlandTopology';
export * from './src/mini-games/gakuro-island/islandHighlandHistory';
export * from './src/mini-games/gakuro-island/islandHighlandRamp';
export * from './src/mini-games/gakuro-island/islandHighlandRampEdit';
export * from './src/mini-games/gakuro-island/islandOutdoorEdit';
export * from './src/mini-games/gakuro-island/islandPondEdit';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const key=({x,z})=>x+','+z;
const at=(s,{x,z})=>({...s,position:{x,z}});
const attempts=[[0,-1],[1,0],[0,1],[-1,0]];
const move=(s,a,b)=>m.movePlayer(s,b.x-a.x,b.z-a.z);
const raw=s=>JSON.parse(m.writeIslandSave(s));
const read=r=>m.readIslandSave(JSON.stringify(r));
const edit=m.applyIslandHighlandRampEdit;
const deny=(s,action,code)=>{const r=edit(s,action);assert.equal(r.code,code);assert.strictEqual(r.state,s);};
const shape={x:2,z:2,dx:1,dz:0};
const synthetic={highlandRamp:shape,raisedTerrain:[{x:3,z:2},{x:4,z:2},{x:2,z:3}]};
assert(m.canStepOnIslandSurface(synthetic,{x:3,z:2},{x:4,z:2},()=>true));
assert(!m.canStepOnIslandSurface(synthetic,{x:2,z:3},{x:2,z:2},()=>true));
assert(!m.canStepOnIslandSurface(synthetic,{x:1,z:2},{x:2,z:3},()=>true));
assert(!m.canStepOnIslandSurface(synthetic,{x:3,z:2},{x:3,z:1},()=>true));
const corridorWorld={width:5,height:5,spawn:{x:1,z:2},entities:[],
 tiles:Array.from({length:25},(_,i)=>({x:i%5,z:Math.floor(i/5),terrain:'grass'}))};
const safeCells=new Set(['1,2','2,2','3,2','2,1']);
const corridor={base:corridorWorld,world:corridorWorld,protectedKeys:new Set(),canWalk:p=>safeCells.has(key(p))};
assert.equal(m.islandHighlandRampIssue({raisedTerrain:[{x:3,z:2}]},corridor,shape,corridorWorld.spawn),'would-block');
let sideProof=0,physicalSecond=0;
for(let i=0;i<60;i++){
 const base=m.createIsland({seed:'bridge-save-'+i,name:'坂',playerName:'試験',mode:i%2?'play':'real'},0);
 const funded={...base,energy:34,coins:27,fishLog:{suzuki:2},inventory:{...base.inventory,wood:9,stone:9}};
 assert.equal(read(raw(funded)).highlandRamp,undefined);
 const world=m.getIsland(funded.seed);
 let sample;
 for(const top of world.tiles){
  if(top.terrain!=='grass')continue;
  for(const [dx,dz] of attempts){
   const point={x:top.x-dx,z:top.z-dz},foot={x:point.x-dx,z:point.z-dz};
   if(m.getTile(world,point.x,point.z)?.terrain!=='grass'||m.getTile(world,foot.x,foot.z)?.terrain!=='grass')continue;
   const before=at(funded,point), hAction={kind:'raise',point:top};
   const raised=m.editIslandHighland(before,m.createIslandHighlandHistory(),hAction);
   if(raised.code!=='raised')continue;
   const action={kind:'place',point,uphill:{dx,dz}},from=at(raised.state,foot);
   const result=edit(from,action);
   if(result.code==='placed'){sample={top,point,foot,dx,dz,from,action,result,raised};break;}
  }
  if(sample)break;
 }
 assert(sample,'each sampled island has an eligible approach');
 const {top,point,foot,dx,dz,from,action,result,raised}=sample,s=result.state;
 const remove={kind:'remove',point};
 assert.equal(s.energy,32);assert.strictEqual(s.inventory,funded.inventory);assert.strictEqual(s.fishLog,funded.fishLog);
 assert.equal(s.coins,27);
 assert.equal(m.islandSurfaceElevation(s,foot),0);
 assert(Math.abs(m.islandSurfaceElevation(s,point)-.3)<1e-8);
 assert.equal(m.islandSurfaceElevation(s,top),.6);
 assert(Math.abs(m.islandSurfaceElevation(s,{x:point.x+.49*dx,z:point.z+.49*dz})-.594)<1e-8);
 assert(!m.canStepIslandSurface(from,point,top),'legacy highland remains inaccessible without a slope');
 assert(m.canStepIslandSurface(s,foot,point)&&m.canStepIslandSurface(s,point,top));
 assert(!m.canStepIslandSurface(s,foot,top));
 const side={x:point.x-dz,z:point.z+dx};
 if(m.canWalk(world,side)){
  sideProof++;assert(!m.canStepIslandSurface(s,side,point)&&!m.canStepIslandSurface(s,point,side));
 }
 const halfway=move(s,foot,point),summit=move(halfway,point,top);
 assert.equal(key(halfway.position),key(point));assert.equal(key(summit.position),key(top));
 for(const pos of [s,halfway,summit]){
  const saved=read(raw(pos));assert.deepEqual(saved.highlandRamp,s.highlandRamp);
  assert.deepEqual(saved.raisedTerrain,s.raisedTerrain);
  assert.deepEqual(saved.position,pos.position);
 }
 deny({...from,energy:0},action,'need-energy');
 deny(s,action,'already-placed');deny(halfway,remove,'would-block');deny(summit,remove,'would-block');
 deny({...s,energy:0},remove,'need-energy');
 assert.strictEqual(m.applyIslandHighlandEdit(summit,{kind:'lower',point:top}).state,summit);
 const undo=m.undoIslandHighland(halfway,raised.history);assert.equal(undo.code,'would-block');assert.strictEqual(undo.state,halfway);
 const closed={...s,customPaths:{[key(point)]:'stone'}};
 assert.equal(m.wouldPreserveIslandHighlands(closed),false);
 assert.throws(()=>m.writeIslandSave(closed),/highland ramp/);
 const conflict=raw(summit);conflict.state.highlandRamp.dx=99;
 const rescued=read(conflict);assert(!rescued.highlandRamp);assert(!m.isIslandHighlandTile(rescued,rescued.position));assert.deepEqual(rescued.raisedTerrain,s.raisedTerrain);
 assert.strictEqual(m.applyIslandPondEdit(s,point,'dig').state,s);
 assert.strictEqual(m.applyIslandOutdoorEdit(s,{kind:'place',point,fixture:'low-fence'}).state,s);
 for(const [sx,sz] of attempts){
  const higher={x:top.x+sx,z:top.z+sz};
  if(key(higher)===key(point))continue;
  for(const shoulder of [{x:higher.x+sx,z:higher.z+sz},{x:higher.x-sz,z:higher.z+sx}]){
   if(!m.canWalk(world,shoulder))continue;
   const second=m.applyIslandHighlandEdit(at(s,shoulder),{kind:'raise',point:higher});
   if(second.code==='raised'){
    physicalSecond++;
    const fromTop=at(second.state,top),over=move(fromTop,top,higher);
    assert.equal(key(over.position),key(higher));assert.deepEqual(read(raw(over)).position,over.position);
    break;
   }
  }
 }
 const down=move(move(summit,top,point),point,foot);assert.deepEqual(down.position,foot);
 const removed=edit(down,remove);assert.equal(removed.code,'removed');assert.equal(removed.state.energy,31);
 assert(!read(raw(removed.state)).highlandRamp);
 const newLower=at(removed.state,point);
 assert.equal(m.applyIslandHighlandEdit(newLower,{kind:'lower',point:top}).code,'lowered');
}
assert(sideProof>0&&physicalSecond>0);
console.log('PASS 60 islands: ramp placement and axial ascend/descend, elevation, side/diagonal rejection, upper and ramp save positions, safe removal, history/pond/outdoor guards; '+JSON.stringify({sideProof,physicalSecond}));
