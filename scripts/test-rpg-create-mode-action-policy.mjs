import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../src/rpg/createMode2/actionPolicy.ts', import.meta.url));
const bundle = await build({ entryPoints:[entry], bundle:true, write:false, platform:'node', format:'esm' });
const { CREATE_ACTION_IDS, createActionPolicy, createActionAllowed, parseCreateActionPolicy } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

assert.equal(CREATE_ACTION_IDS.length,20);
assert.equal(new Set(CREATE_ACTION_IDS).size,20);
const defaults=createActionPolicy();
assert.deepEqual(Object.keys(defaults.actions),CREATE_ACTION_IDS);
assert(CREATE_ACTION_IDS.every(id=>!createActionAllowed(defaults,id)));
assert(Object.isFrozen(defaults) && Object.isFrozen(defaults.actions));
assert.strictEqual(parseCreateActionPolicy(defaults),defaults);

for (const id of CREATE_ACTION_IDS) {
  const enabled=createActionPolicy({[id]:true});
  assert(CREATE_ACTION_IDS.every(other=>createActionAllowed(enabled,other)===(other===id)));
  assert.deepEqual(parseCreateActionPolicy(JSON.parse(JSON.stringify(enabled))),enabled);
}
const orderedA=parseCreateActionPolicy({version:1,actions:{jump:true,flight:false,itemCraft:true}});
const orderedB=parseCreateActionPolicy({actions:{itemCraft:true,flight:false,jump:true},version:1});
assert.equal(JSON.stringify(orderedA),JSON.stringify(orderedB),'stable wire format across editor/host order');
assert(createActionAllowed(orderedA,'jump'));
assert(!createActionAllowed(orderedA,'doubleJump'));
assert(!createActionAllowed(createActionPolicy({playerCombat:true}),'friendlyFire'));
assert(!createActionAllowed(orderedA,'missing'));
assert(!createActionAllowed(orderedA,'__proto__'));
assert(!createActionAllowed(orderedA,{}));

const sanitized=parseCreateActionPolicy({
  version:1,actions:Object.assign(Object.create(null),{blockPlace:true}),
});
assert(createActionAllowed(sanitized,'blockPlace'));
assert(!createActionAllowed(sanitized,'blockBreak'));

let invoked=0;
const unsafeFlags=Object.defineProperty({},'flight',{enumerable:true,get(){invoked++;return true;}});
const unsafeVersion=Object.defineProperty({actions:{flight:true}},'version',{enumerable:true,get(){invoked++;return 1;}});
const polluted=JSON.parse('{"version":1,"actions":{"__proto__":{"flight":true}}}');
const revoked=Proxy.revocable({},{});revoked.revoke();
for(const value of [
  undefined,null,[],{},'policy',{version:'1',actions:{}},{version:0,actions:{}},{version:2,actions:{}},
  {version:1},{version:1,actions:null},{version:1,actions:[]},{version:1,actions:{flight:'false'}},
  {version:1,actions:{flight:1}},{version:1,actions:{flight:undefined}},
  {version:1,actions:{flight:true,ignored:false}},{version:1,actions:{flight:true,[Symbol()]:false}},
  {version:1,actions:{flight:true},token:'private'},polluted,
  {version:1,actions:Object.create({flight:true})},
  {version:1,actions:Object.defineProperty({},'flight',{value:true})},
  {version:1,actions:unsafeFlags},unsafeVersion,revoked.proxy,
]) {
  assert.equal(parseCreateActionPolicy(value),null);
  assert(!createActionAllowed(value,'flight'));
}
assert.equal(invoked,0,'accessors are never evaluated');
const mutable={version:1,actions:{flight:true}};
const parsed=parseCreateActionPolicy(mutable);
mutable.actions.flight=false;
assert(createActionAllowed(parsed,'flight'));
assert(!createActionAllowed(mutable,'flight'));
assert.throws(()=>{parsed.actions.flight=false;},TypeError);
console.log('PASS Create Mode 2.0 versioned action policy: 20 switches, stable roundtrip, fail-closed parsing and immutable rules');
