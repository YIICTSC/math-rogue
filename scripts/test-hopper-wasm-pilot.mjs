import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const bytes=readFileSync(process.argv[2]);
const module=new WebAssembly.Module(bytes);
const im=WebAssembly.Module.imports(module);
assert.deepEqual(im.map(({module,name})=>[module,name]).sort(),[['env','host_atan2'],['env','host_cos'],['env','host_sin']]);
const {exports:c}=new WebAssembly.Instance(module,{env:{host_sin:Math.sin,host_cos:Math.cos,host_atan2:Math.atan2}});
const file=readFileSync(new URL('../vendor/obono-hopper/game.cpp',import.meta.url),'utf8');
const codeBytes=(identifier)=>{const payload=file.split(identifier)[1].split('{')[1].split('}')[0].replace(/\/\/[^\n]*/g,'');return Buffer.from([...payload.matchAll(/0x[0-9a-f]+|\d+/gi)].map(m=>Number(m[0])&255));};
for(const name of ['soundStart','soundJump','soundClear','soundOver','imgStart','imgOver','imgClear']){
 const run=codeBytes(name);assert(run.length>12,name);
 assert.equal(bytes.indexOf(run),-1,name+' media should not ship');
}
c.hopper_reset(23);assert.equal(c.hopper_read(0),0);
let n=0;while(c.hopper_read(0)===0&&n++<240)c.hopper_tick(0);
assert.equal(c.hopper_read(0),1);assert(c.hopper_read(5)>0);
const y=c.hopper_read(4);c.hopper_tick(3);assert.equal(c.hopper_read(4),y);c.hopper_tick(4);assert(c.hopper_read(4)<y);
c.hopper_tick(16);assert.equal(c.hopper_read(0),4);
const elapsed=c.hopper_read(7);for(let i=0;i<120;i++)c.hopper_tick(16);assert.equal(c.hopper_read(7),elapsed);
c.hopper_tick(0);c.hopper_tick(32);assert.equal(c.hopper_read(0),1);
console.log('PASS WASM import fence, original audio/letter data exclusions, core introduction/auto-spring/move/pause/resume');
