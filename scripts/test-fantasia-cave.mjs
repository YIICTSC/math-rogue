import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles} = await build({
  entryPoints:['src/mini-games/gakuro-fantasia/fantasiaCave.ts'],
  bundle:true, write:false, platform:'node', format:'esm',
});
const {advanceCave, caveAction, isCaveStage, normalizeCaveStage, CAVE_POINTS: p} =
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
for(const invalid of [undefined,null,{},[],true,1.01,-1,5,'4',NaN,Infinity]){
  assert.equal(isCaveStage(invalid),false);
  assert.equal(normalizeCaveStage(invalid),0);
}
for(const stage of [0,1,2,3,4]){
  assert.equal(normalizeCaveStage(stage),stage);
  assert.equal(caveAction(stage,{x:0,z:15}),null);
  assert.equal(advanceCave(stage,{x:NaN,z:4}),stage);
  assert.equal(advanceCave(stage,p.reward),stage===3 ? 4 : stage);
}
for(const [first,second,half] of [['east','west',2],['west','east',1]]){
  assert.equal(advanceCave(0,p[first]),half);
  assert.equal(advanceCave(half,p[first]),half);
  assert.equal(advanceCave(half,p[second]),3);
  assert.equal(advanceCave(3,p.reward),4);
  for(const point of Object.values(p)) assert.equal(advanceCave(4,point),4);
}
assert.equal(caveAction(0,{x:4,z:6.41}),null);
assert.equal(caveAction(0,{x:4,z:6.39}),'east');
console.log('Cave: both orders, proximity, malformed stages and terminal claim passed.');

const integration = await build({stdin:{contents:`
  export {createFantasiaMotion,advanceFantasia} from './src/mini-games/gakuro-fantasia/fantasiaEngine';
  export {parseFantasiaSave} from './src/mini-games/gakuro-fantasia/fantasiaSave';
`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {createFantasiaMotion,advanceFantasia,parseFantasiaSave} =
  await import('data:text/javascript;base64,'+Buffer.from(integration.outputFiles[0].contents).toString('base64'));
const base={version:1,position:{x:0,z:15,yaw:0,pitch:-.1},view:'third',villageRequest:'accepted'};
assert.deepEqual(parseFantasiaSave(JSON.stringify(base)),base);
for(const region of ['heartland','salt-marsh','tide-cavern']){
  const progress={...base,region,caveStage:4};
  assert.deepEqual(parseFantasiaSave(JSON.stringify(progress)),progress);
  assert.equal(parseFantasiaSave(JSON.stringify({...progress,caveStage:7})),null);
}
const region='tide-cavern';
const m=createFantasiaMotion(undefined,region);
assert.equal(m.z,15);
for(const target of [p.west,p.east,p.reward,{x:0,z:17}]){
  for(let i=0;i<200&&Math.hypot(m.x-target.x,m.z-target.z)>.25;i++){
    const dx=target.x-m.x,dz=m.z-target.z,h=Math.hypot(dx,dz);
    advanceFantasia(m,dx/h,dz/h,false,.04,region);
  }
  assert(Math.hypot(m.x-target.x,m.z-target.z)<=.25);
}
for(let i=0;i<100;i++)advanceFantasia(m,1,0,true,.05,region);
assert(m.x<=8-.31&&m.x>7);
console.log('Cave: legacy save, saved stage across regions, walkable route and cave-wall collision passed.');
