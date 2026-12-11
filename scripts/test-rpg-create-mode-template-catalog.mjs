import assert from 'node:assert/strict';
import {build} from 'esbuild';

const result=await build({stdin:{contents:`
export * from './src/rpg/createMode2/templateCatalog';
export {parseCreativeScenario} from './src/rpg/creativeScenario';
export {buildCreativeScenarioWorld} from './src/rpg/creative';
export {bodyClear,blockAt,floorAt,naturalVoxelWater} from './src/rpg/voxel';
`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env':'{}'}});
const {
  CREATE_MODE_TEMPLATE_IDS:ids, createModeTemplate:template, validateCreateModeTemplate:validate, parseCreativeScenario:parse,
  buildCreativeScenarioWorld:buildWorld,bodyClear,blockAt,floorAt,naturalVoxelWater,
}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));

assert.deepEqual(ids,['sky-athletics','castaway-island','gakuro-arena','gakuro-tournament','math-dungeon-escape','red-blue-flag-capture','learning-build-grand-prix']);
assert.equal(template('__proto__'),null);
assert.throws(()=>ids.push('filler'),TypeError);
for(const id of ids){
  const source=template(id);
  assert.deepEqual(validate(source),[],id);
  assert.deepEqual(validate({...source,id:'teacher-authored-map'}),[],id+' is not checked by template name');
  const scenario=parse(JSON.parse(JSON.stringify(source.scenario)));
  assert(scenario,id+' must pass the existing scenario validator');
  // The current Phase 1 engine can validate terrain/spawn safety, not game completion.
  const w=buildWorld({...scenario,rules:{...scenario.rules,goal:null,combat:'off'}},undefined,0);
  for(const o of source.objects) {
    const x=Math.floor(o.at.x),z=Math.floor(o.at.z),y=o.at.y;
    if(o.kind==='chest'){assert.equal(blockAt(w,x,y,z),'chest');continue;}
    if(o.kind==='learning-gate'||o.kind==='locked-gate'){assert.equal(blockAt(w,x,y,z),'steel');continue;}
    assert.equal(floorAt(w,x,z,y+.001,y-.001),y,id+'/'+o.id+' must have authored floor support');
    assert(bodyClear(w,x,z,y),id+'/'+o.id+' must not be blocked');
  }
  const copy=template(id);
  copy.scenario.world.edits[0].block=null;
  copy.objects[0].at.x=0;
  copy.title.ja='modified';
  assert.deepEqual(template(id),source,'caller edits must not affect the catalog');
  assert.ok(source.scenario.world.edits.length>100);
}
const a=template(ids[0]),b=template(ids[1]),c=template(ids[2]);
assert.notDeepEqual(a.scenario.world.edits,b.scenario.world.edits);
assert.notDeepEqual(b.scenario.world.edits,c.scenario.world.edits);
assert.deepEqual(a.objective.checkpoints,['blue-pad','yellow-pad']);
assert.equal(a.respawn.kind,'checkpoint');
for(const permission of ['allowFlight','allowBuild','allowBreak'])assert.equal(a.scenario.rules[permission],false);
assert.equal(b.environment.daylight,'cycle');
assert.equal(b.objective.kind,'survive-duration');
assert.equal(b.scenario.rules.materials,'gather');
assert.equal(b.scenario.rules.startingItems,undefined);
assert.equal(b.scenario.rules.allowBuild,true);
assert.equal(b.scenario.rules.allowBreak,true);
const shore=buildWorld(b.scenario,undefined,0);
assert([80,81,84,85,86,87].some(z=>!!naturalVoxelWater(shore,96,z)),'sample B uses an actual water-adjacent location');
for(const material of ['wood','stone','herb'])assert(b.scenario.world.edits.some(edit=>edit.block===material));
assert.equal(b.objects.filter(o=>o.kind==='enemy-spawner').length,2);
assert.equal(c.scenario.rules.combat,'last-standing');
assert.equal(c.scenario.rules.materials,'starter');
assert.deepEqual(c.scenario.rules.startingItems,[{item:'herb',quantity:1}]);
assert.deepEqual(c.startingEquipment,[{tool:'axe',tier:'stone'}]);
assert.deepEqual(b.startingEquipment,[]);
assert.equal(c.respawn.kind,'spectate');
assert.equal(c.objects.filter(o=>o.kind==='chest').length,4);
assert.equal(c.objects.filter(o=>o.kind==='spawn').length,4);

assert(validate({...a,objective:{...a.objective,checkpoints:['missing']}}).includes('checkpoint-reference'));
assert(validate({...a,objective:{...a.objective,goal:'start'}}).includes('goal-reference'));
assert(validate({...a,respawn:{...a.respawn,fallBelow:100}}).includes('checkpoint-respawn'));
assert(validate({...b,environment:{...b.environment,daylight:'fixed-day'}}).includes('enemy-spawner'));
assert(validate({...c,participants:{...c.participants,minimum:1}}).includes('last-standing'));
assert(validate({...c,respawn:{kind:'spectate',at:'missing'}}).includes('spectator-reference'));
assert(validate({...c,objects:[...c.objects,{...c.objects[0]}]}).includes('object-id'));
assert(validate({...c,objects:[...c.objects,{...c.objects[0],id:'out',at:{x:-1,y:55,z:0}}]}).includes('out-of-bounds'));
const [d,e,f,g]=ids.slice(3).map(template);
const byId=(sample,id)=>sample.objects.find(o=>o.id===id);
const makeTerrain=sample=>buildWorld({...sample.scenario,rules:{...sample.scenario.rules,goal:null,combat:'off'}},undefined,0);
/** Walkable authored path at one floor level, selectively opening the two collision gates. */
function path(sample,w,from,to,opened=[],permit=()=>true){
  if(from.y!==to.y)return false;
  const y=from.y, entry=[Math.floor(from.x),Math.floor(from.z)], exit=[Math.floor(to.x),Math.floor(to.z)];
  const edits={...w.voxels.edits};
  for(const object of opened)for(let dy=0;dy<object.height;dy++){
    const at=object.at;edits[[Math.floor(at.x),at.y+dy,Math.floor(at.z)].join(',')]=null;
  }
  w={...w,voxels:{...w.voxels,edits}};
  const {min,max}=sample.bounds, visited=new Set(), queue=[entry];
  for(let i=0;i<queue.length;i++){
    const [x,z]=queue[i], key=x+','+z;
    if(visited.has(key)||x<min.x||x>max.x||z<min.z||z>max.z||!permit(x,z))continue;
    visited.add(key);
    if(floorAt(w,x,z,y+.001,y-.001)!==y||!bodyClear(w,x,z,y))continue;
    if(x===exit[0]&&z===exit[1])return true;
    queue.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);
  }
  return false;
}
{
  const w=makeTerrain(d), [west,east]=d.objective.duelistSpawns.map(id=>byId(d,id).at);
  assert.equal(d.objective.resetHp,true);
  assert.equal(d.objective.resetEquipment,true);
  assert(path(d,w,west,east),'opposite duel starts connect across the court');
  assert(!path(d,w,west,byId(d,d.respawn.at).at),'spectators are separated from the duel surface');
  assert(validate({...d,objective:{...d.objective,duelistSpawns:['duelist-west','stands']}}).includes('tournament'));
}
{
  const w=makeTerrain(e), start=e.scenario.world.start, exit=byId(e,'exit').at, key=byId(e,'vault-key').at;
  const [learning,locked]=e.objective.gates.map(id=>byId(e,id));
  assert(!path(e,w,start,key),'the learning gate cannot be bypassed');
  assert(path(e,w,start,key,[learning]),'a correct answer opens a route to the key');
  assert(!path(e,w,start,exit,[learning]),'the exit cannot be reached without unlocking the second gate');
  assert(path(e,w,start,exit,[learning,locked]),'both gates open a walkable route to the exit');
  assert.equal(locked.key,'vault-key');
  assert(validate({...e,objects:e.objects.filter(o=>o.id!=='vault-key')}).includes('key-reference'));
}
{
  const w=makeTerrain(f);
  const red=byId(f,f.objective.teams.red.flag).at,blue=byId(f,f.objective.teams.blue.flag).at;
  const base=byId(f,f.objective.teams.red.deposit).at;
  assert.equal(red.x+blue.x,2*f.scenario.world.start.x);
  assert(path(f,w,base,blue,[],(x,z)=>x<117||x>131||z<72),'north return lane');
  assert(path(f,w,base,blue,[],(x,z)=>x<117||x>131||z>75),'south return lane');
  assert.equal(f.objective.friendlyFire,false);
  assert.equal(f.objective.autoBalance,true);
  assert(validate({...f,objective:{...f.objective,teams:{...f.objective.teams,red:f.objective.teams.blue}}}).includes('team-reference'));
}
{
  const w=makeTerrain(g), entry=g.scenario.world.start, quiz=byId(g,g.objective.learningReward);
  assert.equal(g.objective.selfVoting,false);
  assert(path(g,w,entry,quiz.at),'the central learning reward is accessible');
  assert(quiz.items.length>0);
  for(const id of g.objective.zones){
    const plot=byId(g,id);
    assert.equal(plot.area.max.x-plot.area.min.x,8);
    assert.equal(plot.area.max.z-plot.area.min.z,7);
    assert(path(g,w,entry,plot.at),id+' is reachable from the main aisle');
  }
  const shared=byId(g,g.objective.zones[0]);
  assert(validate({...g,objects:g.objects.map(o=>o.id===g.objective.zones[1]?
    {...o,at:shared.at,area:shared.area}:o)}).includes('contest-zones'));
}
console.log('PASS: seven editable sample prototypes, Phase 1 terrain and physical routes, portable rules, isolation and invalid references.');
