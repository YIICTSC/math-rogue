import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [exe,wasm,author,terms]=process.argv.slice(2);
const upstream=(await readFile(author,'utf8')).split(/\r?\n/);
assert(upstream.slice(114,122).join('\n').includes('GameState::PlayerOneReady'));
assert(upstream.slice(114,122).join('\n').includes('GameState::PlayerTwoReady'));
assert(upstream.slice(1762,1768).join('\n').includes('P2score += 1'));
assert(upstream.slice(1782,1788).join('\n').includes('P1score += 1'));
const exact=await readFile(terms);
assert((await readFile('vendor/poevoid-spark-chime/COPYING.txt')).equals(exact));
assert((await readFile('public/arcade/spark-chime-school/COPYING.txt')).equals(exact));
const bytes=await readFile(wasm),module=await WebAssembly.compile(bytes),{exports:c}=await WebAssembly.instantiate(module);
assert.equal(WebAssembly.Module.imports(module).length,0);
const trace=[],expect=[],get=i=>c.sc_get(i),state=()=>Array.from({length:18},(_,i)=>get(i)).join(' ');
function begin(course,mode,wide){c.sc_begin(course,mode,wide);trace.push([0,course,mode,wide]);expect.push(state());}
function step(mask=0,count=1){
 for(let i=0;i<count;i++)c.sc_step(mask);
 trace.push([1,mask,count,0]);expect.push(state());
}
function until(phase){for(let i=0;i<900;i++){if(get(0)===phase)return;step();}throw Error('Phase not reached: '+phase+' from '+get(0));}
const p1=[4,1,8],p2=[16,2,32];
for(let bits=0;bits<=63;bits++)for(let picked=-2;picked<5;picked++)for(let correct=0;correct<3;correct++){
 const expectedClaim=(bits&1)?((bits&32)?3:1):(bits&32)?2:0;
 assert.equal(c.sc_claim(bits),expectedClaim);
 const expectedPoint=Number(picked>=0&&picked<3&&picked===correct);
 assert.equal(c.sc_point(picked,correct),expectedPoint);
 trace.push([2,bits,picked,correct]);expect.push(expectedClaim+' '+expectedPoint);
}
for(let course=0;course<6;course++)for(let wide=0;wide<2;wide++){
 begin(course,0,wide);assert.equal(get(4),8);assert.equal(get(16),wide);
 for(let i=0;i<8;i++){
  until(1);step(1);assert.equal(get(7),1);assert.equal(get(12),i===0?0:1);
  until(3);step(p1[(i*2+course)%3]);assert.equal(get(10),i+1);assert.equal(get(9),(i*2+course)%3);
  if(i<7)until(0);
 }
 until(5);assert.equal(get(13),8);assert.equal(get(11),0);
}
begin(0,1,1);assert.equal(get(16),0);step(1,60);assert.equal(get(0),1);assert.equal(get(7),-1);step();step(1);assert.equal(get(2),1);assert.equal(get(13),0);
until(3);step(1|4);assert.equal(get(13),0);step();step(p1[1]);assert.equal(get(10),1);
until(0);until(1);step(1);until(3);step(p1[0]);assert.equal(get(10),2);
until(0);until(1);step(1);until(3);step(p1[2]);until(5);assert.equal(get(10),3);
begin(0,1,0);until(6);assert.equal(get(12),0);assert.equal(get(13),0);assert.equal(get(11),2);
begin(1,2,1);until(1);step(1|32);assert.equal(get(7),-1);assert.equal(get(14),4);
step(1|32,20);assert.equal(get(7),-1);step();step(32);assert.equal(get(7),2);
until(3);step(4);assert.equal(get(13),0,'the opposing seat buttons cannot answer');step();step(p2[1]);assert.equal(get(11),1);
until(0);until(1);step(1);until(3);step(2);assert.equal(get(13),1);
until(4);assert.equal(get(14),8,'timeout is neutral, not a repeated deduction');assert.equal(get(10),0);assert.equal(get(11),1);
const native=spawnSync(exe,[],{input:trace.map(a=>a.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:14*1024*1024});
assert.equal(native.status,0,native.stderr);assert.deepEqual(native.stdout.trimEnd().split('\n'),expect);
console.log('PASS pinned Spark Chime '+bytes.length+' bytes, zero imports; '+expect.length+' native/WASM states, timed solo, true unqualified idle, six 8-question sets in two pace settings, no held/stolen/ambiguous buzz.');
