import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles} = await build({
  stdin:{contents:`export * from './src/mini-games/gakuro-fantasia/fantasiaSave';
    export * from './src/mini-games/gakuro-fantasia/fantasiaRegions';`,resolveDir:process.cwd()},
  bundle:true, write:false, platform:'node', format:'esm'
});
const {parseFantasiaSave,writeOwnedFantasiaSave,FANTASIA_SAVE_KEY,SALT_MARSH_SPAWN,SALT_MARSH_SITES} =
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const legacy={version:1,position:{x:1,z:1,yaw:0,pitch:0},view:'third'};
const parse = value => parseFantasiaSave(JSON.stringify(value));
assert.deepEqual(parse(legacy),legacy);
const ids = SALT_MARSH_SITES.map(site => site.id);
const marsh = {...legacy,region:'salt-marsh',position:SALT_MARSH_SPAWN,marshDiscoveries:ids};
assert.deepEqual(parse(marsh),marsh);
assert.deepEqual(parse({...marsh,marshDiscoveries:[null,'foreign',{},ids[0],...ids]}),marsh);
assert.deepEqual(parse({...legacy,region:'heartland',marshDiscoveries:ids}).marshDiscoveries,ids);
assert.equal(parse({...legacy,marshDiscoveries:'bell'}).marshDiscoveries,undefined);
for(const region of ['elsewhere',null,0,{}]) assert.equal(parse({...marsh,region}),null);
for(const axis of ['x','z']) for(const outside of [-89,89])
  assert.equal(parse({...marsh,position:{...marsh.position,[axis]:outside}}),null);

const slot=new Map([[FANTASIA_SAVE_KEY,JSON.stringify(legacy)]]);
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>slot.get(key)??null,setItem:(key,value)=>slot.set(key,value)
}});
const before=slot.get(FANTASIA_SAVE_KEY);
assert.equal(writeOwnedFantasiaSave(marsh,undefined).status,'failed');
assert.equal(writeOwnedFantasiaSave({...marsh,region:'unknown'},before).status,'failed');
assert.equal(slot.get(FANTASIA_SAVE_KEY),before);
const result=writeOwnedFantasiaSave(marsh,before);
assert.equal(result.status,'saved');
assert.equal(writeOwnedFantasiaSave(legacy,before).status,'foreign');
assert.deepEqual(parseFantasiaSave(slot.get(FANTASIA_SAVE_KEY)),marsh);
console.log('Region save, discoveries, legacy and write guards passed');
