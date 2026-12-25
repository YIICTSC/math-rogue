import assert from 'node:assert/strict';
import {build} from 'esbuild';

const compiled = await build({stdin:{resolveDir:process.cwd(),contents:`
export * from './src/components/school-dungeon/autoRoute';
export {canMelee,hasTrapVision} from './src/components/school-dungeon/adventure';
export * from './src/components/school-dungeon/equipmentDelta';
`},bundle:true,write:false,platform:'node',format:'esm'});
const {canMelee,hasTrapVision,nextStep,townGoal,getEquipmentSwitchDiffLabel:delta} =
  await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].contents).toString('base64'));

const buildings=[{x:8},{x:2},{x:12}];
assert.equal(townGoal(3,1,buildings),8);
assert.equal(townGoal(8,-1,buildings),2);
assert.equal(townGoal(12,1,buildings),8);

const map=Array.from({length:5},()=>Array(7).fill('FLOOR'));
map[1][5]='STAIRS';
const player={x:1,y:1}, next={x:2,y:1};
const route={player,map,known:()=>true,items:[],traps:[],trapSight:false,enemies:[],terrain:{},events:{}};
const east={dx:1,dy:0,stop:false};
assert.deepEqual(nextStep(route),east);
// A newly revealed pickup behind the party must not cause a U-turn.
const trail=new Set(['1,1','2,1']);
assert.deepEqual(nextStep({...route,player:{x:3,y:1},items:[next],trail}),east);
assert.equal(nextStep({...route,player:{x:3,y:1},map:[[],['WALL','FLOOR','FLOOR','FLOOR','WALL']],items:[next],trail}),null);
assert.deepEqual(nextStep({...route,items:[next]}),{...east,stop:true});
assert.deepEqual(nextStep({...route,player:{x:4,y:1}}),{...east,stop:true});
assert.equal(nextStep({...route,enemies:[{x:3,y:3}]}),null);
assert.equal(nextStep({...route,enemies:[next],items:[next]}),null);
assert.deepEqual(nextStep({...route,traps:[next]}),east);
for(const patch of [{traps:[next],trapSight:true},{traps:[{...next,visible:true}]},
 {terrain:{'2,1':'HOLE'}},{events:{'2,1':{done:false}}},{facilities:[next]}]){
 assert.equal(nextStep({...route,...patch}).dy,1);
}
assert.deepEqual(nextStep({...route,known:x=>x>=0&&x<4}),east);
assert.equal(nextStep({...route,map:[['FLOOR']],player:{x:0,y:0}}),null);
const weapon={category:'WEAPON',power:5,plus:1,type:'STAINLESS_PEN'};
assert.equal(delta({...weapon,power:9,plus:2},{weapon}),'+5');
assert.equal(delta(weapon,{weapon}),'±0');
assert.equal(delta({...weapon,type:'OTHER'},{weapon,armor:{type:'NAME_TAG'}}),'A-2 D-2');
assert.equal(delta({category:'ACCESSORY',type:'RING_POWER',power:3},{accessory:{type:'RING_GUARD',power:3}}),'A+3 D-3');
assert.equal(delta({category:'CONSUMABLE'}),null);
console.log('PASS: town, exploration, goals, danger, traps, equipment and set bonuses');
assert.equal(hasTrapVision({status:{trapSight:1}}),true);
assert.equal(hasTrapVision({status:{trapSight:0}}),false);
assert.equal(hasTrapVision({equipment:{accessory:{type:'RING_TRAP'}}}),true);
assert.equal(hasTrapVision({equipment:{accessory:{marks:['RING_TRAP']}}}),true);

const doorway=[['FLOOR','WALL'],['FLOOR','FLOOR']];
const a={x:0,y:0},b={x:1,y:1};
assert.ok(canMelee(doorway,a,b)&&canMelee(doorway,b,a));
doorway[1][0]='WALL';
assert.ok(!canMelee(doorway,a,b)&&!canMelee(doorway,b,a));
