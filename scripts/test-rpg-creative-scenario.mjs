import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../src/rpg/creativeScenario.ts', import.meta.url));
const bundle = await build({ entryPoints:[entry], bundle:true, write:false, platform:'node', format:'esm', define:{'import.meta.env':'{}'} });
const {
  parseCreativeScenario: parse,
  creativeScenarioVoxelSnapshot: snapshot,
  createCreativeScenarioMatch: match,
  advanceCreativeScenarioMatch: step,
  CREATIVE_SCENARIO_MAX_EDITS: cap,
} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const at = (x, y=0, z=20) => ({x,y,z});
const fixture = () => ({
  version:1,
  world:{seed:523,start:at(12.5),edits:[{...at(14),block:'stone',rotation:1},{...at(13),block:null}]},
  rules:{materials:'gather',allowFlight:false,goal:{position:at(17.5),mode:'first'},combat:'off'},
});
const basic = parse(fixture());
assert(basic);
assert.deepEqual(basic.rules, fixture().rules);
assert.deepEqual(snapshot(basic), {
  edits:{'13,0,20':null,'14,0,20':'stone'}, rotations:{'14,0,20':1},
  revision:1,terrainVersion:2,
});
const different = fixture();
different.world.edits.reverse();
assert.deepEqual(parse(different),basic,'ordering is canonical');
const privateSave = fixture();
privateSave.world.players = {host:{name:'Hidden'}};
assert.equal(parse(privateSave),null,'do not accept a private WorldSave by accident');
assert.equal(parse({creative:true}),null,'normal creative does not become a scenario');
for (const mutate of [
  f => { f.version = 2; }, f => { f.world.seed = -1; }, f => { f.world.seed = 1.25; },
  f => { f.rules.allowFlight = 'false'; }, f => { f.rules.materials = 'free'; },
  f => { f.rules.combat = 'unknown'; }, f => { f.rules.goal.mode = 'sometimes'; },
  f => { f.rules.goal.position = f.world.start; },
  f => { f.world.start.x = Infinity; }, f => { f.world.start.z = 88; },
  f => { f.world.edits[0].x = 0.2; }, f => { f.world.edits[0].y = -18; },
  f => { f.world.edits[0].block = 'door-top'; }, f => { f.world.edits[0].rotation = 8; },
  f => { f.world.edits[1].rotation = 0; }, f => { f.world.edits.push(f.world.edits[0]); },
  f => { f.world.edits = Array(cap + 1); }, f => { f.world.edits = Array(1); },
  f => { Object.defineProperty(f.world.edits,0,{get(){throw Error('accessor read');}}); },
  f => { Object.defineProperty(f.world,'__proto__',{value: {},enumerable:true}); },
  f => { Object.defineProperty(f.rules,'combat',{get(){throw Error('accessor read');},enumerable:true}); },
]) {
  const invalid = fixture();
  mutate(invalid);
  assert.equal(parse(invalid),null,String(mutate));
}
assert.equal(basic.rules.allowBuild !== false,true,'old v1 keeps building enabled');
assert.equal(basic.rules.allowBreak !== false,true,'old v1 keeps breaking enabled');
const starterFixture = () => {
  const f = fixture();
  Object.assign(f.rules, {
    materials:'starter',allowBuild:false,allowBreak:true,
    startingItems:[{item:'wood',quantity:512},{item:'stone',quantity:1}],
  });
  return f;
};
const starter = parse(starterFixture());
assert.deepEqual(starter.rules.startingItems,[{item:'stone',quantity:1},{item:'wood',quantity:512}]);
assert.equal(starter.rules.allowBuild,false);
assert.equal(starter.rules.allowBreak,true);
const defaultStarter = starterFixture();
delete defaultStarter.rules.startingItems;
assert.equal(parse(defaultStarter).rules.startingItems,undefined);
for (const mutate of [
  r => { r.materials = 'gather'; }, r => { r.materials = 'infinite'; },
  r => { r.allowBuild = 'false'; }, r => { r.allowBreak = null; },
  r => { r.startingItems = {}; }, r => { r.startingItems = Array(65); },
  r => { r.startingItems = Array(1); }, r => { r.startingItems[0].item = '__proto__'; },
  r => { r.startingItems[0].item = 'unknown-item'; }, r => { r.startingItems[0].quantity = 0; },
  r => { r.startingItems[0].quantity = 1.5; }, r => { r.startingItems[0].quantity = 513; },
  r => { r.startingItems[0].quantity = '4'; }, r => { r.startingItems[0].quantity = Infinity; },
  r => { r.startingItems[0].owner = 'host'; }, r => { r.startingItems.push(r.startingItems[0]); },
]) {
  const invalid = starterFixture();
  mutate(invalid.rules);
  assert.equal(parse(invalid),null,String(mutate));
}
assert.equal(match(basic,['a','a']),null);
assert.equal(match(basic,[]),null);
const initial = match(basic,['b','a','c']);
const one = step(basic,initial,1,[{id:'a',position:at(17.5,5)}]);
assert.deepEqual(one.finishes,[],'not an overhead 2D trigger');
const reached = [{id:'b',position:at(17.6)},{id:'a',position:at(17.4)}];
const tied = step(basic,one,2,reached);
assert.deepEqual(tied,step(basic,one,2,[...reached].reverse()));
assert.deepEqual(tied.finishes,[{tick:2,ids:['a','b']}]);
assert.equal(step(basic,tied,2,[{id:'c',position:at(17.5)}]),tied,'duplicate tick cannot mutate result');
assert.deepEqual(step(basic,tied,3,[{id:'c',position:at(17.5)}]).finishes,tied.finishes);
assert.equal(step(basic,tied,3,[{id:'spectator',position:at(17.5)}]),tied);
assert.equal(step(basic,tied,3,[reached[0],reached[0]]),tied);

const allInput = fixture();
allInput.rules.goal.mode = 'all';
const all = parse(allInput);
const first = step(all,match(all,['a','b']),0,[reached[1]]);
const both = step(all,first,1,reached);
assert.deepEqual(both.finishes,[{tick:0,ids:['a']},{tick:1,ids:['b']}]);

const combatInput = fixture();
combatInput.rules.goal = null;
combatInput.rules.combat = 'last-standing';
const combat = parse(combatInput);
assert.equal(match(combat,['a']),null);
const round = match(combat,['a','b','c']);
const two = step(combat,round,1,[{id:'a',eliminated:true}]);
assert.equal(two.survivalResult,null);
const won = step(combat,two,2,[{id:'b',eliminated:true}]);
assert.deepEqual(won.survivalResult,{tick:2,winner:'c'});
assert.deepEqual(step(combat,won,3,[{id:'c',eliminated:true}]).eliminated,['a','b'],'result is frozen');
const draw = step(combat,two,2,[{id:'c',eliminated:true},{id:'b',eliminated:true}]);
assert.deepEqual(draw.survivalResult,{tick:2,winner:null});
const ordinaryPvP = parse({...combatInput,rules:{...combatInput.rules,combat:'pvp'}});
assert.deepEqual(step(ordinaryPvP,match(ordinaryPvP,['a','b']),0,[{id:'a',eliminated:true}]).eliminated,[]);
console.log('Creative scenario validation, portable map snapshot, race and survival outcomes passed');
