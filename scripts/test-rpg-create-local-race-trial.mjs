import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({stdin:{contents:`
export * from './src/rpg/createMode2/raceTrial';
export {createModeTemplate} from './src/rpg/createMode2/templateCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env':'{}'}});
const {createLocalGoalRaceTrial,createLocalRaceTrial,createModeTemplate}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));

const source=createModeTemplate('sky-athletics');
const sourceBefore=JSON.stringify(source);
const open=createLocalGoalRaceTrial(source,10_000);
assert(open.ok, `unable to start sample A: ${open.reason}`);
const race=open.value;
const p=race.world.players[race.selfId];
const pos=()=>({x:p.position3D.x,y:p.position3D.y,z:p.position3D.z});
const [spawn,...rest]=race.markers;
const [blue,yellow,goal]=rest;
assert.deepEqual(pos(),spawn.at);
assert(!race.submit({type:'voxel-creative-flight'},10_050));
assert(!race.submit({type:'voxel-transport',command:'glide',heading:0},10_050));
assert(!race.submit({type:'voxel-place',x:47,y:89,z:35,block:'plank'},10_050));
assert(!race.submit({type:'voxel-break',x:46,y:88,z:35},10_050));
assert(!p.creativeFlight);

// A test-only relocation feeds the world state directly. It is not a gameplay
// action and verifies that even a valid goal position is insufficient.
p.position3D={...goal.at,surface2D:true,layered2D:true};
assert(race.tick(10_050));
assert(!race.snapshot().finished);
assert.equal(race.snapshot().passedCheckpoints,0);
p.position3D={...yellow.at,surface2D:true,layered2D:true};
race.tick(10_100);
assert.equal(race.snapshot().passedCheckpoints,0);

// Walking off from the real blue checkpoint uses RPG physics to move/fall
// rather than supplying an explicit defeat message to the reducer.
p.position3D={...blue.at,surface2D:true,layered2D:true};
race.tick(10_150);
assert.equal(race.snapshot().passedCheckpoints,1);
let now=10_150;
for(let i=0;i<40&&race.snapshot().falls===0;i++){
  now+=50;race.submit({type:'voxel-move',dx:0,dy:.45},now);race.tick(now);
}
assert.equal(race.snapshot().falls,1);
assert.deepEqual(pos(),blue.at);
assert.equal(p.position3D.vy,undefined);
assert.equal(race.snapshot().passedCheckpoints,1);

// A retried session does not share trial state with the original or the source.
const retry=race.restart(20_000);
assert(retry.ok, `unable to retry: ${retry.reason}`);
assert.notEqual(retry.value.world,race.world);
assert.deepEqual((({x,y,z})=>({x,y,z}))(retry.value.world.players[retry.value.selfId].position3D),spawn.at);
assert.equal(retry.value.snapshot().elapsedMs,0);
assert.equal(retry.value.snapshot().passedCheckpoints,0);
assert.equal(retry.value.snapshot().falls,0);
assert.equal(JSON.stringify(source),sourceBefore);

const walkthrough=createLocalRaceTrial(30_000);
assert(walkthrough.ok, `unable to start built-in sample: ${walkthrough.reason}`);
const timed=walkthrough.value;
const jumper=timed.world.players[timed.selfId];
let time=30_000;
const cross=(target,jumpAt)=>{
  let jumped=false;
  for(let step=0;step<95&&jumper.position3D.x<target;step++){
    if(jumpAt!==undefined&&!jumped&&jumper.position3D.x>=jumpAt){
      assert(timed.submit({type:'voxel-jump'},time),`jump did not start at ${jumper.position3D.x}`);
      jumped=true;
    }
    timed.tick(time+45);
    time+=50;
    timed.submit({type:'voxel-move',dx:.45,dy:0},time);
    if(timed.snapshot().finished)break;
  }
  assert(jumper.position3D.x>=target||timed.snapshot().finished,
    `stopped at ${JSON.stringify(jumper.position3D)}, target ${target}, falls ${timed.snapshot().falls}`);
};
for(const [target,jumpAt] of [[51.3,48.48],[55,51.48],[60.3,56.48],[65,60.48],[70.3,66.48],[74,70.48]])cross(target,jumpAt);
assert.equal(timed.snapshot().passedCheckpoints,2);
assert.equal(timed.snapshot().falls,0);
assert(timed.snapshot().finished);
assert(timed.snapshot().elapsedMs>2000);
assert.equal(timed.snapshot().match.result.endedAt-30_000,timed.snapshot().elapsedMs);
assert(!timed.submit({type:'voxel-move',dx:.45,dy:0},time+200));
assert(!timed.tick(time+100));
assert.equal(JSON.stringify(source),sourceBefore);
assert.equal(JSON.stringify(createModeTemplate('sky-athletics')),sourceBefore);

// No-movement tick still completes an ordinary jump and does not toggle flight.
const parked=timed.restart(50_000).value;
assert(parked.submit({type:'voxel-jump'},50_000));
for(let step=1;step<=40;step++)parked.tick(50_000+step*50);
assert.equal(parked.world.players[parked.selfId].position3D.y,spawn.at.y);
assert.equal(parked.world.players[parked.selfId].position3D.vy,undefined);
console.log('PASS: real-engine complete jumps and ordered finish; rewind to last blue pad on fall; flight/build/break rejected; retry, timer and template isolation');
