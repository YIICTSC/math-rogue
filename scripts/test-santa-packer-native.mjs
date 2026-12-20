import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const [native,wasm,original]=process.argv.slice(2),path='vendor/eried-happy-little-packer/';
const target=JSON.parse(readFileSync(path+'boards.json','utf8'));
const m=new WebAssembly.Module(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(m),[]);
const c=new WebAssembly.Instance(m).exports,g=c.sp_get;
const expected=[],calls=[];
const grid=()=>Array.from({length:5},(_,y)=>Array.from({length:7},(_,x)=>c.sp_cell(x,y))).flat();
const row=()=>Array.from({length:17},(_,i)=>g(i)).concat(grid()).join(',')+',';
function run(t,a=0,b=0){calls.push([t,a,b].join(' '));if(t==='s')c.sp_start(a,b);else if(t==='r')c.sp_release();else c.sp_tick(a);expected.push(row());}
const press=k=>{run('t',k);run('t',0);};
const L=1,R=2,U=4,D=8,A=16,B=32;
assert.equal(c.sp_start(-1,0),0);assert.equal(c.sp_start(12,0),0);
run('s',11,1);assert.equal(g(0),0);assert.equal(g(1),1);assert.equal(g(14),12);
press(A);
for(let i=0;i<12;i++){press(L);press(U);}
assert.equal(g(8),0);assert.equal(g(9),0);
for(let i=0;i<12;i++){press(R);press(D);}
assert.equal(g(8),1);assert.equal(g(9),1);
press(B);assert.equal(g(2),0);press(B);assert.equal(g(2),1);assert.equal(g(8),0);
press(A);assert.equal(g(10),3);assert.equal(g(11),2);
press(L);press(A);assert.equal(g(2),0);assert.equal(g(12),1,'used gift is rejected');
press(R);press(A);
const before=grid();assert.equal(g(15),0);
press(A);assert.equal(g(2),1);assert.equal(g(12),1);assert.deepEqual(grid(),before,'overlap is atomic');assert.equal(g(10),3);assert.equal(g(11),2);
press(A|B);assert.equal(g(2),0);assert.equal(g(10),0);assert.equal(g(11),3);
const solved=[];
for(let stage=0;stage<target.length;stage++){
 run('s',stage,0);const board=target[stage],w=board[0].length,h=board.length,done=new Set();
 assert.equal(g(3),w);assert.equal(g(4),h);
 const parts=[...new Set(board.join(''))].sort();assert.equal(g(5),parts.length);
 const occupied=board.flatMap((line,y)=>[...line].map((p,x)=>[p,x,y]));
 for(const [idx,letter] of parts.entries()){
   const shape=occupied.filter(([c])=>c===letter),x=Math.min(...shape.map(([,x])=>x)),y=Math.min(...shape.map(([,x,y])=>y));
   const adjacent=new Set([shape[0].slice(1).join()]);let n=99;
   while(n!==adjacent.size){n=adjacent.size;for(const [,x,y] of shape)if([[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(p=>adjacent.has(p.join())))adjacent.add([x,y].join());}
   assert.equal(adjacent.size,shape.length,'each independent gift is connected');
   assert.equal(idx,g(6));press(A);assert.equal(g(2),1);
   for(let n=0;n<x;n++)press(R);for(let n=0;n<y;n++)press(D);
   assert.equal(g(15),1);
   press(A);done.add(letter);
   for(const [pieceId,k,j] of occupied)assert.equal(c.sp_cell(k,j),done.has(pieceId)?pieceId.charCodeAt(0)-64:0);
   assert.equal(g(11),parts.length-done.size);assert.equal(g(16),done.size);
 }
 assert.equal(g(2),2);assert.equal(g(10),w*h);assert.equal(g(11),0);press(B);assert.equal(g(2),2);
 solved.push(parts.length);
}
let rnd=8103;
for(let i=0;i<24;i++){
 run('s',i%12,0);
 for(let j=0;j<96;j++){
  rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;run('t',(rnd>>>26)&63);
  assert.equal(grid().filter(v=>v>0).length,g(10));assert(g(11)>=0&&g(11)<=g(5));
  if(g(2)===1){const i=g(7);assert(g(8)>=0&&g(8)+c.sp_gift(i,0)<=g(3));assert(g(9)>=0&&g(9)+c.sp_gift(i,1)<=g(4));}
 }
}
const a=spawnSync(native,{input:calls.join('\n')+'\n',encoding:'utf8',maxBuffer:8e6,timeout:20_000});
assert.equal(a.status,0,a.stderr);assert.deepEqual(a.stdout.trim().split('\n'),expected);
const provenance=JSON.parse(readFileSync(path+'UPSTREAM.json','utf8'));
if(original){
 const ls=readFileSync(join(original,'xmasgame/game.ino'),'utf8').split('\n');
 for(const [name,[a,b]] of Object.entries(provenance.excerpts))assert.equal(readFileSync(path+name,'utf8'),ls.slice(a-1,b).join('\n')+'\n');
 assert.deepEqual(readFileSync(join(original,'LICENSE')),readFileSync(path+'COPYING.txt'));
 assert.deepEqual(readFileSync(join(original,'LICENSE')),readFileSync('public/arcade/santas-happy-little-packer/COPYING.txt'));
}
console.log('PASS 12 original tilings w/ nonrotating shapes, bounds, atomic overlap, used piece rejection, reset, no duplicate completion, '+expected.length+' native/WASM states. '+solved.join(','));
