import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({
  stdin:{contents:`
    export * from './src/rpg/createMode2/projectStorage';
    export {importLegacyCreativeProject} from './src/rpg/createMode2/projectDefinition';
  `,resolveDir:process.cwd(),loader:'ts'},
  bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env':'{}'},
});
const {
  CREATE_PROJECT_STORAGE_KEY:key,
  CREATE_PROJECT_MAX_SAVES:max,
  CREATE_PROJECT_MAX_STORAGE_BYTES:bytes,
  CREATE_PROJECT_MAX_REVISION:maxRev,
  listCreateProjects:list,loadCreateProject:load,saveCreateProject:save,
  duplicateCreateProject:duplicate,deleteCreateProject:remove,importLegacyCreativeProject:importV1,
}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const legacyKey='rpg-creative-scenario-projects-v1';
const legacyBytes='a legacy project is not fetched, rewritten, removed or lazily migrated';
const failure=reason=>({ok:false,reason});
class Memory {
  data=new Map([[legacyKey,legacyBytes]]);
  writeCount=0;
  getItem(key){ return this.data.get(key)??null; }
  setItem(key,value){ this.writeCount++; if(this.unwritable)throw Error('simulated quota');this.data.set(key,value); }
}
function definition(title,edits=[]){
  const value=importV1({version:1,world:{seed:523,start:{x:12.5,y:2,z:20.5},edits},
    rules:{materials:'gather',allowFlight:false,combat:'off',goal:null}},title);
  assert(value);
  return value;
}
function value(result){
  assert.equal(result.ok,true,JSON.stringify(result));return result.value;
}
const memory=new Memory();
const raw=()=>memory.getItem(key);
const state=()=>JSON.parse(raw());
assert.deepEqual(value(list(memory)),[]);
assert.equal(memory.writeCount,0);
const first=value(save({definition:definition('元の渓谷')},memory));
assert.match(first.id,/^[0-9a-f]{32}$/);
assert.equal(first.revision,1);
assert.equal(state().version,2);
assert.deepEqual(value(load(first.id,memory)),first);
assert.deepEqual(load('bad id',memory),failure('invalid'));
assert.deepEqual(load('a'.repeat(32),memory),failure('missing'));

const update=value(save({id:first.id,expectedRevision:1,definition:definition('改訂した渓谷')},memory));
assert.equal(update.id,first.id);
assert.equal(update.revision,2);
assert.equal(update.createdAt,first.createdAt);
assert(update.updatedAt>=first.updatedAt);
assert.equal(value(list(memory))[0].definition.metadata.title,'改訂した渓谷');
const afterUpdate=raw();
assert.deepEqual(save({id:first.id,definition:first.definition},memory),failure('invalid'));
assert.deepEqual(save({id:first.id,expectedRevision:1,definition:first.definition},memory),failure('conflict'));
assert.deepEqual(remove(first.id,1,memory),failure('conflict'));
assert.equal(raw(),afterUpdate);

const copy=value(duplicate(first.id,'交流用の渓谷',memory));
assert.notEqual(copy.id,first.id);
assert.equal(copy.revision,1);
assert.equal(copy.definition.metadata.title,'交流用の渓谷');
assert.deepEqual(copy.definition.scenario,update.definition.scenario);
assert.equal(value(load(first.id,memory)).definition.metadata.title,'改訂した渓谷');
assert.deepEqual(duplicate(first.id,' ',memory),failure('invalid'));
assert.deepEqual(save({definition:{...copy.definition,onlineRoom:{players:[]}}},memory),failure('invalid'));

const beforeFailure=raw();
memory.unwritable=true;
assert.deepEqual(save({id:first.id,expectedRevision:2,definition:definition('書き込み失敗')},memory),failure('write'));
assert.deepEqual(remove(copy.id,1,memory),failure('write'));
assert.deepEqual(duplicate(first.id,undefined,memory),failure('write'));
assert.equal(raw(),beforeFailure);
memory.unwritable=false;
value(remove(copy.id,1,memory));
assert.deepEqual(load(copy.id,memory),failure('missing'));
assert.equal(value(list(memory)).length,1);

const saved=raw();
for(const corrupted of ['bad json',JSON.stringify({...state(),version:3}),
  JSON.stringify({version:2,projects:[...state().projects,...state().projects]}),
  JSON.stringify({version:2,projects:state().projects.map(p=>({...p,revision:0}))}),
  JSON.stringify({version:2,projects:state().projects.map(p=>({...p,createdAt:p.updatedAt+1}))}),
  JSON.stringify({version:2,projects:state().projects.map(p=>({...p,definition:{...p.definition,players:{private:{}}}}))}),
  '界'.repeat(Math.floor(bytes/3)+1),
]) {
  memory.data.set(key,corrupted);
  assert.deepEqual(list(memory),failure('corrupt'));
  assert.deepEqual(save({definition:first.definition},memory),failure('corrupt'));
  assert.deepEqual(remove(first.id,2,memory),failure('corrupt'));
  assert.equal(raw(),corrupted);
  memory.data.set(key,saved);
}
const racing=new Memory();
let reads=0;
racing.getItem=function(k){return k===key&&++reads===2?saved:Memory.prototype.getItem.call(this,k);};
assert.deepEqual(save({definition:first.definition},racing),failure('conflict'));
assert.equal(racing.writeCount,0);
assert.deepEqual(list({getItem(){throw Error('not accessible');}}),failure('unavailable'));

memory.data.set(key,JSON.stringify({version:2,projects:state().projects.map(p=>({...p,revision:maxRev}))}));
const saturated=raw();
assert.deepEqual(save({id:first.id,expectedRevision:maxRev,definition:first.definition},memory),failure('limit'));
assert.equal(raw(),saturated);

const byCount=new Memory();
for(let i=0;i<max;i++)value(save({definition:definition('プロジェクト'+i)},byCount));
const fullByCount=byCount.getItem(key);
assert.deepEqual(save({definition:first.definition},byCount),failure('limit'));
assert.deepEqual(duplicate(value(list(byCount))[0].id,undefined,byCount),failure('limit'));
assert.equal(byCount.getItem(key),fullByCount);

const large=definition('大きい地図',Array.from({length:4096},(_,i)=>({x:i%128+1,y:Math.floor(i/128),z:50,block:'stone',rotation:3})));
const byBytes=new Memory();
let accepted=0;
for(let i=0;i<max;i++){
  const before=byBytes.getItem(key);
  const result=save({definition:large},byBytes);
  if(!result.ok){assert.equal(result.reason,'limit');assert.equal(byBytes.getItem(key),before);break;}
  accepted++;
}
assert(accepted>0&&accepted<max);
assert(new TextEncoder().encode(byBytes.getItem(key)).byteLength<=bytes);
for(const storage of [memory,racing,byCount,byBytes])assert.equal(storage.data.get(legacyKey),legacyBytes);
console.log('PASS: Create project storage create/list/read/update/duplicate/remove, version and revision caps, UTF-8 quota, stale editors, key isolation, failed-write preservation and corruption refusal');
