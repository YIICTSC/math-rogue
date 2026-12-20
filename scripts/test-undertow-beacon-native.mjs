
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {beaconSnapshot,referenceReach,winBeacon,loseBeacon} from './fixtures/undertow-beacon-tape.mjs';
const [native,wasmPath,upstream]=process.argv.slice(2),vendor='vendor/bitb4nger-undertow/';
const md=JSON.parse(readFileSync(vendor+'UPSTREAM.json','utf8'));
const source=readFileSync(upstream+'/Undertow.ino'),license=readFileSync(upstream+'/LICENSE');
function gitBlob(b){return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
assert.equal(gitBlob(source),md.gameBlob);assert.equal(gitBlob(license),md.licenseBlob);
assert.deepEqual(readFileSync(vendor+'COPYING.txt'),license);assert.deepEqual(readFileSync('public/arcade/undertow-beacon/COPYING.txt'),license);
for(const [file,[lo,hi]] of Object.entries(md.slices))assert.equal(readFileSync(vendor+file,'utf8'),source.toString().split('\n').slice(lo-1,hi).join('\n')+'\n');
const module=await WebAssembly.compile(readFileSync(wasmPath));assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:c}=await WebAssembly.instantiate(module);
const trial=winBeacon(c,0,true);assert(trial.moves>=2&&trial.turn<=3&&trial.lamps===1);
const all=Array.from({length:8},(_,i)=>winBeacon(c,i,false)),failure=loseBeacon(c);
console.log('Genuine trial completed in',trial.turn,'turns;',trial.moves,'moves; failure at the native turn limit.');
console.log('Every independently designed map reached its objective:',all.map(a=>a.turn).join(', '),'turns.');
function checkReach(whose){
 const a=referenceReach(c,whose);
 assert.deepEqual(Array.from({length:63},(_,i)=>c.ut_cost(i%9,Math.floor(i/9))),a);
 return a;
}
for(let n=0;n<9;n++){
 c.ut_begin(n,n===8?1:0);c.ut_input(5);assert.equal(c.ut_get(0),1);checkReach(0);
 c.ut_input(6);while(c.ut_get(1)!==c.ut_unit(1,0))c.ut_input(c.ut_get(1)<c.ut_unit(1,0)?2:1);
 while(c.ut_get(2)!==c.ut_unit(1,1))c.ut_input(c.ut_get(2)<c.ut_unit(1,1)?4:3);
 c.ut_input(5);assert.equal(c.ut_get(0),1);checkReach(1);
}
c.ut_begin(0,1);const none=beaconSnapshot(c);for(let i=0;i<1000;i++)c.ut_tick();
assert.deepEqual(beaconSnapshot(c),none,'an idle position does not progress');
c.ut_input(5);assert.equal(c.ut_get(14),0,'selecting a piece just to see reach does not qualify');
assert.equal(c.ut_cost(4,3),127,'an enemy blocks the directly visible raised bridge');
assert.equal(c.ut_cost(4,5),127,'the south bridge is just beyond the first move');
assert.equal(c.ut_cost(1,5),2,'ally tile is traversable in the weighted reach calculation');
c.ut_input(4);c.ut_input(4);c.ut_input(5);assert.equal(c.ut_get(18),7);assert.equal(c.ut_get(0),1,'cannot stop on an ally');
c.ut_input(2);c.ut_input(5);assert.equal(c.ut_get(0),2);assert.equal(c.ut_unit(0,0),2);c.ut_input(6);
assert.equal(c.ut_unit(0,0),1);assert.equal(c.ut_unit(0,1),3);assert.equal(c.ut_get(0),1,'undo restores position and reach');
let start=938171;const trace=[],answer=[];
function send(cmd,a=0,b=0){
 trace.push([cmd,a,b].join(' '));
 if(cmd==='s')c.ut_begin(a,b);else if(cmd==='m')c.ut_input(a);else c.ut_tick();
 answer.push(beaconSnapshot(c).join(',')+',');
}
function real(route,i,trial){
 send('s',i,trial);
 for(const m of route){if(m)send('m',m);else for(let n=0;n<30&&c.ut_get(0)===4;n++)send('t');}
}
real(trial.tape,0,1);real(failure,0,1);all.forEach((a,i)=>real(a.tape,i,0));
for(let i=0;i<48;i++){send('s',i%8,i%16===0?1:0);
 for(let j=0;j<105;j++){start=(Math.imul(start,1664525)+1013904223)>>>0;
  if((start>>>27)%3===0)send('t');else send('m',1+((start>>>24)%6));}
}
const result=spawnSync(native,[],{input:trace.join('\n')+'\n',encoding:'utf8',maxBuffer:8*1024*1024});
assert.equal(result.status,0,result.stderr);assert.deepEqual(result.stdout.trimEnd().split('\n'),answer);
console.log(answer.length,'matching browser/native snapshots; independent Dijkstra reference for pricing, move budget and foe-blockage, exact MIT licensing verified.');
