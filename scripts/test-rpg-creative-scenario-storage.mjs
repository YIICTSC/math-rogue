import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../src/rpg/creativeScenarioStorage.ts', import.meta.url));
const bundle = await build({entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env':'{}'}});
const {
  CREATIVE_SCENARIO_STORAGE_KEY:key,
  CREATIVE_SCENARIO_MAX_PROJECTS:countLimit,
  CREATIVE_SCENARIO_MAX_STORAGE_BYTES:byteLimit,
  CREATIVE_SCENARIO_MAX_NAME_LENGTH:nameLimit,
  listCreativeScenarioProjects:list,
  loadCreativeScenarioProject:load,
  saveCreativeScenarioProject:save,
  duplicateCreativeScenarioProject:duplicate,
  deleteCreativeScenarioProject:remove,
} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const project = (seed=35) => ({
  version:1,world:{seed,start:{x:10,y:3,z:10},edits:[{x:20,y:2,z:19,block:'stone'}]},
  rules:{materials:'gather',allowFlight:false,goal:null,combat:'off'},
});
const standardKey = 'normal-rpg-save';
function fakeStorage() {
  const values = new Map([[standardKey, 'existing private RPG save']]);
  const storage = {
    readFail:false, writeFail:false, writes:0,
    getItem(k){assert.equal(k,key);if(this.readFail)throw Error('read failed'); return values.get(k)??null;},
    setItem(k,v){assert.equal(k,key); if(this.writeFail)throw Error('quota exceeded'); this.writes++;values.set(k,v);},
  };
  return {storage,values};
}
const {storage,values} = fakeStorage();
const ok=result=>{assert.equal(result.ok,true,JSON.stringify(result));return result.value;};
const fail=(result,reason)=>assert.deepEqual(result,{ok:false,reason});
const missing = '0'.repeat(32);

assert.deepEqual(ok(list(storage)),[]);
assert.equal(storage.writes,0);
const scenario=project();
const first=ok(save({name:'  迷路の島  ',scenario},storage));
assert.equal(first.name,'迷路の島');
assert.equal(first.createdAt,first.updatedAt);
assert.notEqual(first.scenario,scenario);
assert.equal(JSON.parse(values.get(key)).version,1);
scenario.world.seed=999;
assert.equal(ok(load(first.id,storage)).scenario.world.seed,35);
const copy=ok(duplicate(first.id,'迷路の島のコピー',storage));
assert.notEqual(copy.id,first.id);
assert.deepEqual(copy.scenario,first.scenario);
assert.equal(copy.name,'迷路の島のコピー');
const changed=ok(save({id:copy.id,name:'  変更  ',scenario:scenario},storage));
assert.equal(changed.id,copy.id);
assert.equal(changed.createdAt,copy.createdAt);
assert(changed.updatedAt>=copy.updatedAt);
assert.equal(ok(load(first.id,storage)).scenario.world.seed,35);
assert.equal(ok(load(copy.id,storage)).scenario.world.seed,999);
assert.deepEqual(ok(list(storage)).map(p=>p.updatedAt),ok(list(storage)).map(p=>p.updatedAt).sort((a,b)=>b-a));
ok(remove(copy.id,storage));
fail(load(copy.id,storage),'missing');
fail(remove(copy.id,storage),'missing');
assert.equal(ok(list(storage)).length,1);
assert.equal(values.get(standardKey),'existing private RPG save');

const stable=values.get(key), writes=storage.writes;
const privateCopy=project();
privateCopy.world.players={peer:{name:'private'}};
fail(save({name:'Valid',scenario:privateCopy},storage),'invalid');
for(const name of ['', ' \n ', 'a\u202eb', 'a\tb', '🍉'.repeat(nameLimit+1)])fail(save({name,scenario:project()},storage),'invalid');
fail(save({id:'__proto__',name:'Valid',scenario:project()},storage),'invalid');
fail(duplicate('invalid',undefined,storage),'invalid');
fail(save({id:missing,name:'Valid',scenario:project()},storage),'missing');
fail(load(missing,storage),'missing');
fail(duplicate(missing,undefined,storage),'missing');
storage.readFail=true;
fail(list(storage),'unavailable');
fail(save({name:'Valid',scenario:project()},storage),'unavailable');
storage.readFail=false;
storage.writeFail=true;
fail(save({id:first.id,name:'new',scenario:project()},storage),'write');
fail(duplicate(first.id,undefined,storage),'write');
fail(remove(first.id,storage),'write');
storage.writeFail=false;
assert.equal(values.get(key),stable);
assert.equal(storage.writes,writes);

for(const raw of ['broken', '{"version":2,"projects":[]}', JSON.stringify({version:1,projects:[first,first]}),
  JSON.stringify({version:1,projects:[{...first,player:'private'}]}),
  JSON.stringify({version:1,projects:[{...first,scenario:privateCopy}]}), ' '.repeat(byteLimit+1)]) {
  values.set(key,raw);
  fail(list(storage),'corrupt');
  fail(save({name:'Valid',scenario:project()},storage),'corrupt');
  fail(duplicate(first.id,undefined,storage),'corrupt');
  fail(remove(first.id,storage),'corrupt');
  assert.equal(values.get(key),raw,'malformed storage must never be overwritten');
}
assert.equal(storage.writes,writes);

const count = fakeStorage();
const ids=[];
for(let i=0;i<countLimit;i++) ids.push(ok(save({name:'🍉'.repeat(nameLimit),scenario:project(i)},count.storage)).id);
fail(save({name:'new',scenario:project()},count.storage),'limit');
fail(duplicate(ids[0],undefined,count.storage),'limit');
ok(save({id:ids[0],name:'Existing project can still be edited',scenario:project()},count.storage));
ok(remove(ids[1],count.storage));
ok(save({name:'Space restored',scenario:project()},count.storage));

const bytes=fakeStorage();
const large=project();
large.world.edits=Array.from({length:4096},(_,i)=>({x:i%96,y:20,z:Math.floor(i/96),block:'luminous_tile',rotation:3}));
let hitByteLimit=false;
for(let i=0;i<countLimit;i++){
  const before=bytes.values.get(key);
  const result=save({name:'🍉'.repeat(nameLimit),scenario:large},bytes.storage);
  if(result.ok===false){
    fail(result,'limit');
    assert.equal(bytes.values.get(key),before);
    assert(i>0,'at least one maximum-sized portable scenario should fit');
    assert(i<countLimit,'byte cap must reject below count cap');
    assert(new TextEncoder().encode(before).byteLength<=byteLimit);
    hitByteLimit=true;
    break;
  }
}
assert(hitByteLimit);
assert.equal(values.get(standardKey),'existing private RPG save');
console.log('PASS: local project CRUD, isolated key, canonical scenarios, UTF-8/count caps, corrupt/version handling and read/write-error safety.');
