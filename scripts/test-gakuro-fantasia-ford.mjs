import {build} from 'esbuild';

const code=`import assert from 'node:assert/strict';
import {advanceFantasia,createFantasiaMotion,fantasiaSurface} from './src/mini-games/gakuro-fantasia/fantasiaEngine';
import {REED_FORD_BANKS,REED_FORD_WADE_SPEED,reedFordPoint,reedFordState} from './src/mini-games/gakuro-fantasia/fantasiaReedFord';
import {SALT_MARSH_ROADS,SALT_MARSH_GATE} from './src/mini-games/gakuro-fantasia/fantasiaRegions';
const region='salt-marsh', {height,blocked}=fantasiaSurface(region);
const pose=({x,z})=>({x,z,yaw:Math.atan2(4,33.79),pitch:-.11});
const A=REED_FORD_BANKS[0], B=REED_FORD_BANKS[1], center=reedFordPoint(.5);
assert(height(A.x,A.z)>1);assert(height(B.x,B.z)>1);assert(height(center.x,center.z)<-.12);
for(let i=0;i<=100;i++){
 for(const side of [-1,0,1]) {
  const {x,z}=reedFordPoint(i/100,side);
  assert(!blocked(x,z,height(x,z)),JSON.stringify({i,side,x,z}));
 }
}
for(let i=25;i<=75;i++){
 for(const side of [-3,3]){
  const {x,z}=reedFordPoint(i/100,side);
  assert(blocked(x,z,30),'deep shoulder cannot be passed even by jumping');
 }
}
const move=createFantasiaMotion(pose(A),region);
let wet=0;
const drive=(direction,goal)=>{
 for(let i=0;i<285&&Math.hypot(move.x-goal.x,move.z-goal.z)>.20;i++){
  const before={x:move.x,z:move.z};
  const wade=reedFordState(before.x,before.z,height(before.x,before.z))==='wade';
  advanceFantasia(move,0,direction,true,.05,region);
  if(wade){
   ++wet;
   assert(!move.sprinting);
   assert(Math.abs(Math.hypot(move.x-before.x,move.z-before.z)-5.35*REED_FORD_WADE_SPEED*.05)<.0001);
  }
 }
 assert(Math.hypot(move.x-goal.x,move.z-goal.z)<=.20);
};
drive(1,B);drive(-1,A);assert(wet>100);
const reload=createFantasiaMotion(pose(center),region);
assert.equal(reload.x,center.x);assert.equal(reload.z,center.z);
const deep=createFantasiaMotion(pose(reedFordPoint(.5,3)),region);
assert.equal(deep.x,SALT_MARSH_GATE.x);assert.equal(deep.z,SALT_MARSH_GATE.z);
for(const path of SALT_MARSH_ROADS)for(const {x,z} of path)assert.equal(height(x,z),1.3);
console.log('PASS: 303 ford lane positions; deep shoulders; speed; both directions; dry entrances and saved positions');`;
const result=await build({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
