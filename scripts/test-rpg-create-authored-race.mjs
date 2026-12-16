import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
export {deriveAuthoredGoalRaceTemplate} from './src/rpg/createMode2/authoredRace';
export {createLocalGoalRaceTrial} from './src/rpg/createMode2/raceTrial';
export {createWorld} from './src/rpg/engine';
export {protectedVoxel} from './src/rpg/voxel';
export {createActionPolicy} from './src/rpg/createMode2/actionPolicy';
export {parseCreateProjectDefinition} from './src/rpg/createMode2/projectDefinition';
`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env':'{}'}});
const {deriveAuthoredGoalRaceTemplate:derive,createLocalGoalRaceTrial:run,createWorld,protectedVoxel,
  createActionPolicy,parseCreateProjectDefinition}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const seed=2026, y=37;
const base=createWorld(seed,undefined,0,10_000,'COOP');
let origin;
outer:for(let z=9;z<60;z++)for(let x=9;x<50;x++){
  for(let dz=-1;dz<=1;dz++)for(let dx=0;dx<=13;dx++)if(protectedVoxel(base,x+dx,z+dz))continue outer;
  origin={x,z};break outer;
}
assert(origin);
const at=(dx,dz=0,dy=0)=>({x:origin.x+dx+.5,y:y+dy,z:origin.z+dz+.5});
const edits=[];
for(let dz=-1;dz<=1;dz++)for(let dx=0;dx<=13;dx++)
  edits.push({x:origin.x+dx,y:y-1,z:origin.z+dz,block:dx%2?'bluewool':'skyshale',rotation:0});
const route={start:at(12),checkpoints:[at(8),at(4)],goal:at(1)};
const source=parseCreateProjectDefinition({version:2,metadata:{version:1,title:'北校舎 逆走レース',description:'西向きの手作りコース',
  thumbnailKey:null,genre:'race',minPlayers:1,maxPlayers:9,timeLimitSeconds:null},
  actionPolicy:createActionPolicy({flight:true,blockPlace:true,blockBreak:true}),
  scenario:{version:1,world:{seed,start:at(0),edits},
    rules:{materials:'infinite',allowFlight:true,allowBuild:true,allowBreak:true,goal:null,combat:'off'}}});
assert(source);
const persisted=parseCreateProjectDefinition(JSON.parse(JSON.stringify({...source,raceCourse:route})));
assert(persisted?.raceCourse);
const freeze=value=>{
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    for(const v of Object.values(value))freeze(v);
    Object.freeze(value);
  }
  return value;
};
freeze(source.scenario);freeze(route);
const sources=JSON.stringify(source),originalRoute=JSON.stringify(route);
const result=derive(source,route);
assert(result.ok, JSON.stringify(result));
assert.deepEqual(derive(persisted),result);
assert.deepEqual(derive(source),{ok:false,reason:'route'});
assert.equal(result.template.title.ja,'北校舎 逆走レース');
assert.equal(result.template.scenario.world.seed,seed);
assert.deepEqual(result.template.scenario.world.start,route.start);
assert.deepEqual(result.template.scenario.rules.goal,{position:route.goal,mode:'all'});
assert.equal(result.template.participants.maximum,1);
assert.equal(result.template.respawn.fallBelow,y-8);
assert.deepEqual(result.template.objects.map(o=>o.at),[route.start,...route.checkpoints,route.goal]);
assert.deepEqual(result.template.scenario.world.edits,source.scenario.world.edits);
assert.notEqual(result.template.scenario.world.edits,source.scenario.world.edits);
assert.equal(result.template.scenario.rules.allowFlight,false);
assert.equal(result.template.scenario.rules.allowBuild,false);
assert.equal(result.template.scenario.rules.allowBreak,false);
assert.equal(result.template.scenario.rules.materials,'gather');

assert.deepEqual(derive(source,{start:null,checkpoints:[],goal:null}),{ok:false,reason:'spawn'});
assert.deepEqual(derive(source,{...route,checkpoints:[]}),{ok:false,reason:'checkpoint'});
assert.deepEqual(derive(source,{...route,goal:null}),{ok:false,reason:'goal'});
assert.equal(derive(source,{...route,goal:{...route.goal,y:y+.5}}).ok,false);
assert.equal(derive(source,{...route,start:{...route.start,x:-.5}}).ok,false);
assert.equal(derive(source,{...route,checkpoints:new Array(2)}).ok,false);
assert.equal(derive(source,{...route,checkpoints:Array.from({length:13},()=>route.start)}).ok,false);
assert.equal(derive(source,{...route,checkpoints:[route.start,...route.checkpoints]}).reason,'marker-overlap');
assert.equal(derive(source,{...route,goal:route.checkpoints[1]}).reason,'marker-overlap');
assert.equal(derive({...source,metadata:{...source.metadata,minPlayers:2}},route).reason,'unsupported');
assert.equal(derive({...source,metadata:{...source.metadata,timeLimitSeconds:30}},route).reason,'unsupported');
assert.equal(derive({...source,privateMember:'secret'},route).reason,'project');
const unread=Object.defineProperty({...route},'goal',{get(){throw new Error('do not run getters');},enumerable:true});
assert.equal(derive(source,unread).ok,false);

// Structural validation deliberately does not assume a marker's landing exists.
// The regular race runner performs every physical floor and body clearance check.
const risk=derive(source,{...route,checkpoints:[at(8,0,3),at(4)]});
assert(risk.ok);
assert.deepEqual(run(risk.template,20_000),{ok:false,reason:'spawn'});

const open=run(result.template,30_000);
assert(open.ok, JSON.stringify(open));
const race=open.value;
const p=race.world.players[race.selfId];
assert.deepEqual(({x:p.position3D.x,y:p.position3D.y,z:p.position3D.z}),route.start);
assert(!race.submit({type:'voxel-creative-flight'},30_005));
assert(!race.submit({type:'voxel-place',x:origin.x+11,y,z:origin.z,block:'plank'},30_005));
let now=30_000;
for(let i=0;i<120&&!race.snapshot().finished;i++){
  now+=45;
  race.tick(now-1);
  race.submit({type:'voxel-move',dx:-.45,dy:0},now);
}
assert(race.snapshot().finished);
assert.equal(race.snapshot().passedCheckpoints,2);
assert.equal(race.snapshot().falls,0);
assert.equal(race.snapshot().match.result.reason,'all-finished');
assert(race.snapshot().elapsedMs>1000);
assert.equal(JSON.stringify(source),sources);
assert.equal(JSON.stringify(route),originalRoute);
const retry=race.restart(50_000);
assert(retry.ok);
assert.equal(retry.value.snapshot().elapsedMs,0);
assert.equal(retry.value.snapshot().passedCheckpoints,0);
assert.deepEqual(retry.value.markers.map(m=>m.at),[route.start,...route.checkpoints,route.goal]);
console.log('PASS: author map and non-sample route projection + validation, real engine traversal, original source isolation and clean retry');
