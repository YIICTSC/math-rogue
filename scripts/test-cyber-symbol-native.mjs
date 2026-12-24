import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {boards,matches,solve,verifyPath} from './fixtures/cyber-grid-driver.mjs';
const [native,wasm]=process.argv.slice(2);if(!native||!wasm)throw Error('native + WASM paths required');
const e=(await WebAssembly.instantiate(await readFile(wasm))).instance.exports;let chunks=[],states=[],frames=0;
function snapshot(){const a=Buffer.alloc(132*4);for(let i=0;i<132;i++)a.writeInt32LE(e.sg_get(i),4*i);states.push(a);frames++;}
function begin(i,short=0,timed=0){chunks.push('b '+i+' '+short+' '+timed);e.sg_begin(i,short,timed);snapshot();}
function press(k){chunks.push('p '+k);e.sg_press(k);snapshot();}
function advance(n){chunks.push('t '+n);for(let i=0;i<n;i++){e.sg_clock();snapshot();}}
function cut(){chunks.push('c');e.sg_cut();snapshot();}
const field=i=>e.sg_get(i);
function route(b,path){
 for(const at of path){
  if(field(0))break;let from=field(5),axis=field(4);
  for(let j=0;j<b.size&&field(5)!==at;j++){const c=field(5);press(axis?(at<c?4:8):(at<c?1:2));}
  assert.equal(field(5),at);assert.equal(field(68+at),0);const before=field(7);press(16);assert.equal(field(7),before+1);assert.equal(field(68+at),before+1);
  if(!field(0))assert.equal(field(4),1-axis);
  assert.notEqual(from,undefined);
 }
}
for(const [i,b]of boards.entries()){
 assert.equal(verifyPath(b,b.witness).score,b.target,'construction guarantees a legal win path');
 const found=solve(b),loss=solve(b,'loss');assert(found&&loss,'independent exhaustive path search for win and actual loss');
 assert.equal(verifyPath(b,found).score,b.target);assert(verifyPath(b,loss).score<b.target);
 const short=+(i===10),stage=short?0:i;
 begin(stage,short);assert.equal(field(3),b.size);assert.equal(field(8),b.cap);assert.equal(field(10),b.target);
 for(let k=0;k<b.cells.length;k++)assert.equal(field(32+k),b.cells[k]);
 // Wrong axis, open/close goals, and A while reviewing cannot add a symbol.
 press(4);assert.equal(field(5),0);press(32);assert.equal(field(6),1);press(16);
 assert.equal(field(7),0);press(8);press(32);assert.equal(field(6),0);
 route(b,found.slice(0,1));const before=field(7);press(16);assert.equal(field(7),before,'used cell cannot be inserted twice');assert.equal(field(13),4);
 route(b,found.slice(1));assert.equal(field(0),1);assert.equal(field(18),b.target);
 assert.equal(field(9),b.target+10*(b.cap-field(7))+(short?0:5*i));
 const score=field(9),n=field(7);press(16);advance(5);assert.equal(field(7),n);assert.equal(field(9),score,'terminal immutable');
 begin(stage,short);route(b,loss);assert.equal(field(0),2,'real buffer/dead-end loss');assert(field(18)<b.target);
 // A distinct board for each of ten levels and genuine short route.
 console.log('PASS board '+i+' '+b.size+'x'+b.size+' capacity '+b.cap+' scored '+score+' alternate win and buffer loss');
}
const short=boards[10];
begin(0,1);route(short,short.witness.slice(0,3));assert.equal(field(0),0);assert.equal(field(11),1);assert.equal(field(18),90);
press(32);const held=field(7);press(16);assert.equal(field(7),held);press(32);advance(1320);assert.equal(field(0),0);assert.equal(field(15),-1);
route(short,short.witness.slice(3));assert.equal(field(0),1,'late actual clear after 44 seconds');
begin(0,1,1);advance(779);assert.equal(field(0),0);assert.equal(field(15),1);advance(1);assert.equal(field(0),3);
begin(0,1);advance(950);assert.equal(field(0),0);cut();assert.equal(field(0),3);assert.equal(field(18),0);
let seed=0x739061af;const rnd=n=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)%n;};
for(let i=0;i<128;i++){begin(i%10,+(i%7===0),i%2);for(let j=0;j<64;j++){
 if(j%9===0)advance(4);else press([1,2,4,8,16,32][rnd(6)]);
 const count=field(7),used=Array.from({length:field(3)**2},(_,k)=>field(68+k)).filter(x=>x>0);
 assert.equal(used.length,count);assert.equal(new Set(used).size,count);assert(count<=field(8));
 const b=boards[field(1)],seq=Array.from({length:count},(_,k)=>field(104+k)),q=matches(b,seq);
 assert.equal(field(11),q.mask);assert.equal(field(18),q.score);
 if(field(0))break;
 }}
const expected=Buffer.concat(states);const got=spawnSync(native,{input:chunks.join('\n')+'\n',maxBuffer:expected.length+1024*1024});
assert.equal(got.status,0,got.stderr?.toString());assert.equal(got.stdout.length,expected.length);
assert(got.stdout.equals(expected),'native and WASM exact full 132-field transition trace');
console.log('PASS '+frames+' native/WASM snapshots ×132 observable fields; independently solvable 11 original boards, no reuse, row/column, partial match, real win/loss, managed and native time, untimed.');
