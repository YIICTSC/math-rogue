import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {boards} from './fixtures/canal-colorworks-boards.mjs';
const [native,wasm]=process.argv.slice(2);
const module=await WebAssembly.compile(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const g=(await WebAssembly.instantiate(module)).exports;
const rows=[],out=[];
const emit=(op,a,b=0)=>{
 rows.push([op,a,b].join(' '));if(op)g.canal_tick(a);else g.canal_begin(a,b);
 const v=Array.from({length:16},(_,i)=>g.canal_get(i));
 const tile=Array.from({length:35},(_,i)=>g.canal_tile(i));out.push([...v,...tile].join(' '));return {v,tile};
};
const press=n=>emit(1,n);
const go=(old,now)=>{
 let t=old;for(;t!==now;t=(t+1)&3)press(2);
 return press(16);
};
for(const [i,b] of boards.entries()){
 assert.equal(b.rows.length,5);assert(b.rows.every(l=>l.length===7));assert(b.sol.length<=b.budget);
 const front=emit(0,i<8?i:0,+(i===8));assert.equal(front.v[10],b.s);assert.equal(front.v[9],b.star);
 assert.equal(front.v[7],b.initial);assert.equal(front.v[8],b.n);assert.equal(front.v[6],b.budget);assert.equal(front.v[11],0);
 assert.equal(front.tile[b.star],b.goalNum);assert.equal(front.tile[b.s],4);assert.equal(front.tile.filter(k=>k<0).length,35-b.n);
 let chosen=0;
 for(let n=0;n<b.sol.length;n++){
  const d=Number(b.sol[n]);const {v,tile}=go(chosen,d);chosen=d;
  assert.equal(v[7],b.hist[n+1],i+' correct absorption at '+(n+1));
  assert.equal(v[11],+(n+1>=b.mark.length));
  assert.equal(tile.filter(t=>t>=4).length,v[7]);
  assert.equal(v[0],+(n===b.sol.length-1));assert.equal(v[5],n+1);
 }
 assert.equal(g.canal_get(14),300+(b.budget-b.sol.length)*25);
}
const start=emit(0,0,1),same=press(16);
assert.equal(same.v[5],0);assert.equal(same.v[7],start.v[7]);assert.equal(same.v[11],0);
const dry=go(0,3);assert.equal(dry.v[7],3);assert.equal(dry.v[5],1);assert.equal(dry.v[11],0);
const before=go(3,1);assert.equal(before.v[7],7);assert.equal(before.v[5],2);assert.equal(before.v[11],0);
const undo=press(32);assert.equal(undo.v[7],3);assert.equal(undo.v[5],2);assert.equal(undo.v[4],3);assert.equal(undo.v[15],0);
assert.deepEqual(press(32).tile,undo.tile);assert.equal(g.canal_get(5),2);
emit(0,0,1);let last=0;
for(const c of '303030'){go(last,Number(c));last=Number(c);}
assert.equal(g.canal_get(0),3);assert.equal(g.canal_get(11),0);
emit(0,0,1);go(0,1);go(1,2);assert.equal(g.canal_get(11),1);assert.ok(g.canal_tile(19)>=4);
for(let n=0;n<680;n++)press(0);
assert.equal(g.canal_get(0),2);assert.equal(g.canal_get(11),1);assert.equal(g.canal_get(2),0);
emit(0,0,1);for(let n=0;n<670;n++)press(0);
assert.equal(g.canal_get(0),2);assert.equal(g.canal_get(11),0);
let rnd=69284;for(let i=0;i<24;i++){emit(0,i%8,i%3===0?1:0);for(let n=0;n<271;n++){
 rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;press([0,1,2,4,8,16,32][(rnd>>>12)%7]);}}
const ex=spawnSync(native,[],{input:rows.join('\n')+'\n',encoding:'utf8',maxBuffer:8_000_000});
assert.equal(ex.status,0,ex.stderr);assert.equal(ex.stdout.trim(),out.join('\n'),'native/WASM states + cells match');
console.log('PASS '+out.length+' native/WASM exact frames & all 9 distinct shortest-route layouts, actual intake gate, exhausted, undo and wrong/idle');
