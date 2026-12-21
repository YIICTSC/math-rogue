import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {boards} from './fixtures/orbit-ledger-routes.mjs';
const [native,wasm]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const g=(await WebAssembly.instantiate(mod)).exports,v=i=>g.ledger_get(i),actRows=[],frames=[];
function act(op,a,b=0){actRows.push([op,a,b].join(' '));if(op)g.ledger_tick(a);else g.ledger_begin(a,b);
 frames.push([...Array.from({length:22},(_,i)=>v(i)),...Array.from({length:8},(_,i)=>g.ledger_card(i))].join(' '));}
const press=x=>act(1,x);
function choose(i){for(let j=0;j<8&&v(3)!==i;j++)press(2);assert.equal(v(3),i);}
function put(bay,index){press(bay===0?4:8);choose(index);press(16);}
for(const [i,b] of boards.entries()){
 act(0,i===8?0:i,i===8?1:0);assert.deepEqual([v(5),v(6)],b.base);assert.deepEqual([v(9),v(10)],b.limits);
 assert.deepEqual(Array.from({length:b.tokens.length},(_,i)=>g.ledger_card(i)),b.tokens);assert.equal(v(15),0);
 for(const [bay,pattern] of b.plans.entries()){
  let sum=b.base[bay];
  for(const i of pattern){assert(!(v(11)&(1<<i)));put(bay,i);sum+=b.tokens[i];assert.equal(v(5+bay),sum);assert(v(11)&(1<<i));}
  assert.equal(sum,bay?31:15);assert.equal(v(14),bay?3:1);assert.equal(v(15),bay?3:1);
 }
 assert.equal(v(0),1);assert.equal(v(21),b.score);
}
act(0,0,1);put(0,0);assert.equal(v(5),9);assert.equal(v(12),1);
put(0,1);assert.equal(v(5),9);assert.equal(v(12),1);assert.equal(v(17),16);assert.equal(v(18),3);assert.equal(v(15),0);
press(32);assert.equal(v(5),0);assert.equal(v(12),0);assert.equal(v(16),0);assert.equal(v(11),0);
press(32);assert.equal(v(12),0);assert.equal(v(18),4);
act(0,0,1);put(0,1);put(0,5);assert.equal(v(5),13);assert.equal(v(0),3);assert.equal(v(15),0);
act(0,0,1);choose(3);press(8);for(let n=0;n<615;n++)press(0);assert.equal(v(0),2);assert.equal(v(15),0);
act(0,0,1);put(0,1);put(0,3);assert.equal(v(15),1);
for(let n=0;n<615;n++)press(0);assert.equal(v(0),2);assert.equal(v(15),1);
act(0,0,1);put(0,1);put(0,3);press(32);assert.equal(v(14),0);assert.equal(v(15),1,'a real first seal stays discovered even after undo');
let rnd=19178;
for(let j=0;j<25;j++){act(0,j%8,j%5===0?1:0);for(let n=0;n<260;n++){rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;press([0,1,2,4,8,16,32][(rnd>>>11)%7]);}}
const run=spawnSync(native,[],{input:actRows.join('\n')+'\n',encoding:'utf8',maxBuffer:6_000_000});
assert.equal(run.status,0,run.stderr);assert.equal(run.stdout.trim(),frames.join('\n'));
console.log('PASS '+frames.length+' exact native/WASM state frames; nine original solvable ledgers, real seals, overflow refusal, reserved slots, non-refunded undo use and wrong/idle');
