import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {shadowLayouts as l} from './fixtures/komorebi-shadow-layouts.mjs';
const [wasm,native]=process.argv.slice(2),module=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const {exports:e}=await WebAssembly.instantiate(module),cmd=[],frames=[],v=f=>e.press_get(f);
const go=(c,a=0,b=0)=>{cmd.push([c,a,b].join(' '));if(c==='B')e.press_begin(a,b);else e.press_tick(a,b);frames.push(Array.from({length:18},(_,i)=>v(i)).join(' '));};
const hold=(k,count=1)=>{for(let i=0;i<count;i++)go('T',k,i?0:k);go('T');};
const stay=n=>{for(let i=0;i<n;i++)go('T');};
const m=(x,y,b)=>{let f=0;for(const[a,c]of(b?[[0,0],[1,1],[1,-1],[-1,1],[-1,-1]]:[[0,0],[1,0],[-1,0],[0,1],[0,-1]])){
 const i=x+a,j=y+c;if(i>=0&&i<5&&j>=0&&j<4)f|=1<<(i+j*5);
 }return f;};
const goto=(x,y)=>{while(v(3)!==x)hold(v(3)<x?2:1);while(v(4)!==y)hold(v(4)<y?8:4);};
const at=(x,y,b)=>{goto(x,y);if(v(5)!==b)hold(32);assert.equal(v(15),m(x,y,b));};
for(const [idx,row] of l.entries()){
 go('B',idx%8,idx===8?1:0);
 const shape=[...row.rows.join('')].reduce((val,c,i)=>c==='#'?val|1<<i:val,0);
 assert.equal(v(6),row.start);assert.equal(v(7),shape);assert.equal(v(10),row.cap);assert(v(11)<20);
 for(const [i,[x,y,b]] of row.route.entries()){
  at(x,y,b);const paper=v(6);assert.equal(v(9),i);assert.notEqual(paper,shape,'no incidental exact prototype before stamping');
  hold(16,i===0?17:1);assert.equal(v(9),i+1);assert.equal(v(6),paper^m(x,y,b));
 }
 assert.equal(v(0),1);assert.equal(v(11),20);assert.equal(v(16),3);assert(v(17)>=315);
}
// No amount of cursor preview or brush switching helps; dual contact only selects, doesn't stamp.
go('B',0,1);const first=v(6);at(1,0,0);hold(32);go('T',48,48);stay(12);
assert.equal(v(6),first);assert.equal(v(9),0);assert.equal(v(0),0);
hold(1,40);hold(4,41);assert.equal(v(3),0);assert.equal(v(4),0);assert.equal(v(15),m(0,0,v(5)));
// Correct preview and two real marks are still insufficient.
go('B',0,1);for(const [x,y,b] of l[8].route.slice(0,2)){at(x,y,b);hold(16);}
assert.equal(v(9),2);assert(v(11)<20);stay(750);assert.equal(v(0),3);
go('B',0,1);for(let i=0;i<l[8].cap;i++)hold(16,18);
assert.equal(v(0),2);assert.equal(v(9),4);assert(v(11)<20);assert.equal(v(6),first);
go('B',0,1);stay(749);assert.equal(v(0),0);assert.equal(v(8),1);stay(1);assert.equal(v(0),3);
for(let b=0;b<2;b++){
 const masks=Array.from({length:20},(_,k)=>m(k%5,(k/5)|0,b)),delta=l[8].art^l[8].start;
 const search=(i,bits,left)=>bits===delta||(left>0&&masks.slice(i).some((v,j)=>search(i+j+1,bits^v,left-1)));
 assert.equal(search(0,0,4),false,'single stencil cannot make the 25-second short image within four impressions');
}
let seed=7921735;const masks=[0,0,1,2,4,8,16,32,48,17,10,31];
for(let i=0;i<18;i++){go('B',i%8,i%3===0?1:0);
 for(let f=0,prev=0;f<720;f++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const k=masks[(seed>>>9)%masks.length];go('T',k,k&~prev);prev=k;
 assert(v(3)>=0&&v(3)<5&&v(4)>=0&&v(4)<4&&v(9)<=v(10)&&v(11)>=0&&v(11)<=20);}
}
const n=spawnSync(native,{encoding:'utf8',input:cmd.join('\n')+'\n',maxBuffer:14e6});
assert.equal(n.status,0,n.stderr);assert.deepEqual(n.stdout.trim().split('\n'),frames);
console.log('PASS',frames.length,'identical native/WASM frames: actual dual-stencil art, verified short difficulty, clipped exact edges, no preview/held-input discovery, finite moves and real time-out');
