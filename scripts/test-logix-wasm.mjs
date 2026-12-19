import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {module,instance}=await WebAssembly.instantiate(await readFile(process.argv[2]??'public/arcade/logix-pilot/core.wasm'),{});
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=instance.exports,r=c.logix_read,tap=k=>{c.logix_tick(k);c.logix_tick(0);};
const check=()=>{while(r(3)!==12)tap(2);tap(16);tap(16);assert.equal(r(0),4);};
const solutions=[
 [],[],[ [4,0] ],[ [4,1] ],[ [3,4] ],[ [5,5] ],[ [3,4],[4,0] ],[], [ [3,4],[6,4] ],
 [ [3,0],[4,2] ],[ [4,0],[7,5] ],[ [3,4],[6,4],[7,5] ]
];
const gateCount=[0,0,1,1,1,1,2,0,2,2,2,3];
const edges=[
 [ [1,4,1] ],
 [ [0,3,0],[3,9,0] ],
 [ [0,4,0],[1,4,1],[4,9,0] ], [ [0,4,0],[1,4,1],[4,9,0] ],
 [ [0,3,0],[1,3,1],[3,9,0] ], [ [0,5,0],[1,5,1],[5,9,0] ],
 [ [0,3,0],[1,3,1],[0,4,0],[1,4,1],[3,9,0],[4,10,0] ],
 [ [0,3,0],[1,3,1],[3,6,0],[2,6,1],[6,9,0] ],
 [ [0,3,0],[1,3,1],[3,6,0],[2,6,1],[6,9,0] ],
 [ [0,3,0],[1,3,1],[0,4,0],[1,4,1],[3,9,0],[4,10,0],[4,6,0],[6,11,0] ],
 [ [0,4,0],[1,4,1],[0,7,0],[2,7,1],[4,9,0],[7,10,0] ],
 [ [0,3,0],[1,3,1],[3,6,0],[2,6,1],[3,7,0],[2,7,1],[6,9,0],[7,10,0] ],
];
const edgeCount=[1,2,3,3,3,3,6,5,5,8,6,8];

c.logix_reset(1);assert.equal(c.logix_open(1),0);tap(16);tap(16);
assert.equal(r(3),4);c.logix_tick(16);c.logix_tick(17);assert.deepEqual([r(5),r(6),r(18)],[1,4,1]);c.logix_tick(0);check();
assert.deepEqual([r(7),r(16),r(2)],[4,1,2]);
c.logix_reset(1);c.logix_open(0);check();assert.deepEqual([r(7),r(16),r(2)],[3,0,1]);
let total=0;
for(let i=0;i<12;i++){
 c.logix_reset(13);assert(c.logix_open(i));
 for(let j=0;j<gateCount[i];j++)assert(c.logix_gate(...solutions[i][j]));
 for(let j=0;j<edgeCount[i];j++)assert(c.logix_wire(...edges[i][j]));
 check();assert.equal(r(16),1,'lesson '+(i+1));
 for(let row=0;row<r(8);row++){assert.equal(r(100+row),1);assert.equal(r(112+row),r(80+row));total++;}
}
tap(16);assert.equal(r(0),6);
console.log('WASM source rules: 12 authored puzzles, '+total+' complete truth table rows, wrong check, replay and unlock');
