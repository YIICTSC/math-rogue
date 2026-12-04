import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-fantasia/fantasiaVillageRequestData';
export * from './src/mini-games/gakuro-fantasia/fantasiaEngine';
export * from './src/mini-games/gakuro-fantasia/fantasiaSave';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const {villageRequest:q,nearbyRequestTarget:near,advanceVillageRequest:act}=m;
const pose=({x,z},grounded=true)=>({position:{x,z,yaw:0,pitch:0},grounded});
const spawn=pose(m.FANTASIA_SPAWN),resident=pose(q.resident),lantern=pose(q.lantern);
assert.equal(near('offered',spawn),null);assert.equal(near('offered',resident),'resident');
assert.equal(near('offered',lantern),null);assert.equal(near('accepted',lantern),'lantern');
assert.equal(near('accepted',pose(q.lantern,false)),null);
assert.equal(m.fantasiaLocation(q.resident.x,q.resident.z),'village');
assert.equal(m.fantasiaLocation(q.lantern.x,q.lantern.z),'village');
assert.equal(near('offered',pose({...q.resident,z:q.resident.z+2.449})),'resident');
assert.equal(near('offered',pose({...q.resident,z:q.resident.z+2.451})),null);
for(const [stage,action,at,result] of [
 ['offered','accept',resident,'accepted'],['accepted','inspect',lantern,'inspected'],
 ['inspected','report',resident,'completed'],['completed','report',resident,'completed'],
 ['offered','inspect',lantern,'offered'],['offered','accept',spawn,'offered'],
 ['accepted','report',resident,'accepted'],['accepted','inspect',resident,'accepted'],
 ['accepted','inspect',pose(q.lantern,false),'accepted'],['inspected','report',lantern,'inspected'],
 ['offered','accept',null,'offered'],['completed','accept',resident,'completed'],
]) assert.equal(act(stage,action,at),result,stage+':'+action);
for(const [index,lang] of ['JAPANESE','ENGLISH','HIRAGANA'].entries()){
 const labels=[q.title,q.resident.name,q.lantern.name,...Object.values(q.prompts),...Object.values(q.notes)];
 for(const label of labels)assert.equal(m.requestWords(label,lang),label[index]);
}
const legacy={version:1,position:{x:2,z:6,yaw:.5,pitch:-.1},view:'first',hero:'high-school-warrior',worldMinute:840};
const parse=value=>m.parseFantasiaSave(JSON.stringify(value));
assert.deepEqual(parse(legacy),legacy);
for(const stage of ['accepted','inspected','completed'])assert.deepEqual(parse({...legacy,villageRequest:stage}),{...legacy,villageRequest:stage});
for(const bad of ['offered','reported',[],{},7,null,'__proto__'])assert.deepEqual(parse({...legacy,villageRequest:bad}),legacy);
assert.equal(parse({...legacy,position:{},villageRequest:'accepted'}),null);
assert.equal(parse({...legacy,version:2,villageRequest:'accepted'}),null);
console.log('PASS village request transitions, proximity, repeat guards, three locales, malformed/v1 save compatibility');
