import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {wordRiddles as words} from './fixtures/word-window-riddles.mjs';
const [wasm,native]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:e}=await WebAssembly.instantiate(mod),commands=[],frames=[],v=k=>e.word_get(k);
function go(c,a=0,b=0){commands.push([c,a,b].join(' '));if(c==='B')e.word_begin(a,b);else e.word_tick(a,b);
 frames.push(Array.from({length:20},(_,k)=>v(k)).join(' '));}
const stay=n=>{for(let i=0;i<n;i++)go('T');};
function press(m,duration=1){for(let i=0;i<duration;i++)go('T',m,i?0:m);go('T');}
function aim(k){const x=k%4,y=k/4|0;while(v(3)!==x)press(v(3)<x?2:1);while(v(4)!==y)press(v(4)<y?8:4);assert.equal(v(18),k);}
function guess(k,duration=1){aim(k);press(16,duration);}
for(const [i,row] of words.entries()){
 const short=i===8;go('B',i%8,+short);
 assert.equal(new Set(row.order).size,12);assert.equal(row.answer.length,[...row.word].length);assert.equal(row.answer.map(k=>row.order[k]).join(''),row.word);
 assert.equal(v(15),row.answer.length);assert.equal(v(7),row.cap);
 let revealed=0;
 for(const k of new Set(row.answer)){
  const prev=v(11);aim(k);assert.equal(v(5),revealed,'cursor does not reveal');
  guess(k,prev===0?17:1);
  revealed|=row.answer.reduce((bits,letter,index)=>letter===k?bits|1<<index:bits,0);
  assert.equal(v(5),revealed);assert.equal(v(11),prev+1);assert.equal(v(7),row.cap);
  if(!v(0)){guess(k);assert.equal(v(5),revealed);assert.equal(v(11),prev+1);assert.equal(v(16),3);}
 }
 assert.equal(v(0),1);assert.equal(v(5),(1<<row.answer.length)-1);assert(v(17)>=row.answer.length*30);
}
// Hint is an accessible real second clue, not a free reveal or repeated charge.
go('B',0,1);press(32);assert.equal(v(9),1);assert.equal(v(7),3);assert.equal(v(5),0);press(32);
assert.equal(v(7),3);assert.equal(v(5),0);assert.equal(v(16),5);
const short=words[8];const miss=short.order.map((_,k)=>k).filter(k=>!short.answer.includes(k));
guess(miss[0],21);assert.equal(v(7),2);assert.equal(v(10),1);guess(miss[0]);assert.equal(v(7),2);assert.equal(v(10),1);
guess(miss[1]);assert.equal(v(7),1);press(32);assert.equal(v(7),1);assert.equal(v(16),5);
guess(miss[2]);assert.equal(v(7),0);assert.equal(v(5),0);assert.equal(v(0),2);
// Never lose the last ink to a new B hint either.
go('B',0,1);for(const k of miss.slice(0,3))guess(k);press(32);
assert.equal(v(7),1);assert.equal(v(9),0);assert.equal(v(0),0);assert.equal(v(5),0);
// Repeated kana reveals both occurrences, but the word is only partially discovered.
go('B',0,1);guess(short.answer[0]);assert.equal(v(5),9);
guess(short.answer[1]);assert.equal(v(5),11);assert.equal(v(0),0);stay(720);assert.equal(v(0),3);
go('B',0,1);press(48);assert.equal(v(5),0);assert.equal(v(6),0);assert.equal(v(9),1);
go('B',0,1);stay(719);assert.equal(v(0),0);assert.equal(v(8),1);stay(1);assert.equal(v(0),3);
let rng=88324;const held=[0,0,0,1,2,4,8,16,32,48,18,24];
for(let i=0;i<20;i++){go('B',i%8,i%3===0?1:0);let prev=0;
 for(let t=0;t<675;t++){
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;const m=held[(rng>>>11)%held.length];go('T',m,m&~prev);prev=m;
  assert(v(3)>=0&&v(3)<4&&v(4)>=0&&v(4)<3&&v(7)>=0&&v(7)<=v(19)&&v(6)<4096);
 }}
const n=spawnSync(native,{encoding:'utf8',input:commands.join('\n')+'\n',maxBuffer:15e6});
assert.equal(n.status,0,n.stderr);assert.deepEqual(n.stdout.trim().split('\n'),frames);
console.log('PASS',frames.length,'identical native/WASM frames: actual kana windows, repeats, clue trade, duplicate/held guards, finite ink and a true short deadline');
