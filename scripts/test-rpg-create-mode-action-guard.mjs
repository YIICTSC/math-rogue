import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const contents = [
  "export * from './src/rpg/createMode2/actionPolicy.ts'",
  "export * from './src/rpg/createMode2/actionGuard.ts'",
].join('\n');
const bundle = await build({ stdin:{contents,resolveDir:fileURLToPath(new URL('..',import.meta.url))},
  bundle:true,write:false,platform:'node',format:'esm' });
const { CREATE_ACTION_IDS, createActionPolicy, createProjectActionAllowed, createProjectEffectAllowed } =
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const off=createActionPolicy();
const all=createActionPolicy(Object.fromEntries(CREATE_ACTION_IDS.map(id=>[id,true])));
const check=(policy,type,fields={},motion)=>createProjectActionAllowed(policy,{type,...fields},motion);
for(const [type,flag] of [
  ['voxel-creative-flight','flight'], ['voxel-place','blockPlace'], ['voxel-sign','blockPlace'],
  ['life-work','itemGather'], ['life-hit','itemGather'], ['life-cast','itemGather'],
  ['life-craft','itemCraft'], ['voxel-craft','itemCraft'], ['voxel-potion','itemUse'],
  ['voxel-storage','itemTransfer'], ['voxel-jump','jump'],
]){
  assert(!check(off,type));
  assert(check(createActionPolicy({[flag]:true}),type));
}
const allowBreak=createActionPolicy({blockBreak:true,itemGather:true});
assert(check(allowBreak,'voxel-break'));
assert(!check(createActionPolicy({blockBreak:true}),'voxel-break'),'existing drop-producing break also needs gathering');
assert(!check(createActionPolicy({itemGather:true}),'voxel-break'),'gathering does not imply breaking');
assert(!check(allowBreak,'voxel-place'));

assert(check(off,'move'));
assert(check(off,'voxel-move'));
assert(!check(off,'voxel-move',{groundDash:true}));
assert(check(createActionPolicy({dash:true}),'voxel-move',{groundDash:true}));
assert(!check(all,'voxel-move',{groundDash:1}));
assert(!check(all,'move',{groundDash:true}));
assert(!check(all,'voxel-move',{flightDash:true}),'cannot assert flight over the wire');
assert(!check(off,'voxel-move',{}, {flying:true}));
assert(!check(createActionPolicy({flight:true}),'move',{flightDash:true},{flying:true}));
assert(check(createActionPolicy({flight:true,dash:true}),'move',{flightDash:true},{flying:true}));
assert(check(createActionPolicy({flight:true}),'voxel-jump',{}, {flying:true}),'same key ascends in flight');
assert(!check(createActionPolicy({jump:true}),'voxel-jump',{}, {jumping:true}));
assert(check(createActionPolicy({jump:true,doubleJump:true}),'voxel-jump',{}, {jumping:true}));

assert(check(createActionPolicy({vehicleUse:true}),'voxel-transport',{command:'board'}));
assert(!check(createActionPolicy({vehicleUse:true}),'voxel-transport',{command:'glide'}));
assert(!check(createActionPolicy({vehicleUse:true,flight:true,itemUse:true}),'voxel-transport',{command:'boost'}));
assert(check(all,'voxel-transport',{command:'boost'}));
assert(!check(all,'voxel-transport',{command:'unknown'}));
assert(!check(all,'voxel-transport'));

for(const type of [
  'future-edit','voxel-admin','voxel-blueprint','voxel-device','code-lab',
  'native-damage','native-finish','duel-state','native-learning','rpg-start',
])assert(!check(all,type),type);
assert(!check({},'move'),'invalid new policy cannot default to ordinary gameplay');
assert(!createProjectActionAllowed(all,Object.create({type:'move'})));
assert(!createProjectActionAllowed(all,Object.defineProperty({type:'voxel-move'},'groundDash',{
  enumerable:true,get(){throw Error('getter');},
})));
assert(!createProjectActionAllowed(all,'move'));

for(const [effect,capability] of [
  ['enemyDamage','enemyCombat'],['fallDamage','fallDamage'],['waterDamage','waterDamage'],
  ['environmentDamage','environmentDamage'],['naturalRecovery','naturalRecovery'],['respawn','respawn'],
  ['learningCredit','learning'],
]){
  assert(!createProjectEffectAllowed(off,effect));
  assert(createProjectEffectAllowed(createActionPolicy({[capability]:true}),effect));
}
const pvp=createActionPolicy({playerCombat:true});
assert(createProjectEffectAllowed(pvp,'playerDamage',{sameTeam:false}));
assert(!createProjectEffectAllowed(pvp,'playerDamage',{sameTeam:true}));
assert(!createProjectEffectAllowed(pvp,'playerDamage'));
assert(createProjectEffectAllowed(all,'playerDamage',{sameTeam:true}));
assert(!createProjectEffectAllowed(all,'__proto__'));
console.log('PASS Create Mode 2.0 action guard: real action variants, authoritative motion, denied unknown mutations and effect policies');
