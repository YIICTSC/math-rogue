import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {boards,start,move,slide,score,preview,rand,searchWin,searchLoss,directions} from './fixtures/tres-number-tile-driver.mjs';
const [native,wasm]=process.argv.slice(2),
 c=(await WebAssembly.instantiate(await readFile(wasm))).instance.exports;
const chunks=[],expected=[];let s,n=0,level=0,invalids=0,merged=0,spawned=0;
function endless(seed){let pos=Array.from({length:16},(_,i)=>i),rng=rand((seed^0xa53125f1)>>>0);for(let i=15;i>0;i--){rng=rand(rng);const j=rng%(i+1);[pos[i],pos[j]]=[pos[j],pos[i]];}const board=Array(16).fill(0);for(let i=0;i<9;i++)board[pos[i]]=preview((seed^0xa617d5c3)>>>0,i);return {target:0,seed,board};}
function read(){return Array.from({length:48},(_,i)=>c.tm_get(i));}
function snapshot(){
 const max=Math.max(...s.board),empty=s.board.filter(x=>!x).length,legal=directions.reduce((mask,k)=>mask|(slide(s.board,k).changed.length?k:0),0),mask=s.merged.reduce((m,k)=>m|(1<<k),0),fields=[s.phase,level,s.age,s.target,max,s.moves,Math.min(9999999,score(s.board)),preview(s.seed,s.index),s.spawn,s.last,mask,s.event,s.left,s.help,legal,s.index,s.rng|0,s.seed|0,empty,s.lastSpawn];
 const oracle=[...fields,...Array(12).fill(0),...s.board],got=read();assert.deepEqual(got,oracle,'independent one-cell shift/deck oracle state '+n);
 const b=Buffer.alloc(48*4);got.forEach((v,i)=>b.writeInt32LE(v,4*i));expected.push(b);n++;
}
function begin(i,short=0,timed=0,seed=1502027){
 level=short?9:i;const b=level===8?endless(seed):boards[short?8:i];
 s={...start(b),age:0,left:short&&timed?540:-1,help:0};c.tm_begin(i,+short,+timed,seed);chunks.push('b '+i+' '+(+short)+' '+(+timed)+' '+seed);snapshot();
}
function press(k){const old=s;chunks.push('p '+k);c.tm_press(k);
 if(!s.phase){if(k===16)s={...s,help:s.help?0:1,event:3};else if(k===32)s={...s,help:0,event:4};else{
  s=move(s,k);
  if(s.moves===old.moves){invalids++;assert.deepEqual(s.board,old.board);assert.equal(s.index,old.index);assert.equal(s.rng,old.rng);}
  else {spawned++;const pre=slide(old.board,k);assert(pre.changed.includes(s.spawn));assert.equal(s.board[s.spawn],preview(old.seed,old.index));assert.equal(s.index,old.index+1);assert.equal(s.moves,old.moves+1);merged+=s.merged.length;}
 }}
 snapshot();
}
function advance(n){chunks.push('t '+n);for(let i=0;i<n;i++){c.tm_clock();if(!s.phase){s={...s,age:s.age+1,left:s.left>0?s.left-1:s.left};if(s.left===0)s.phase=3;}snapshot();}}
function cut(){chunks.push('c');c.tm_cut();if(!s.phase)s={...s,phase:3};snapshot();}
for(const [i,b]of boards.entries()){
 const sh=+(i===8),idx=sh?0:i;const w=searchWin(b,8),l=searchLoss(b,b.seed,30);assert(w&&l&&w.length>=4);
 begin(idx,sh);press(16);assert.equal(s.help,1);press(32);assert.equal(s.help,0);
 for(const k of w)press(k);assert.equal(s.phase,1);assert(Math.max(...s.board)>=b.target);const terminal=read();press(2);advance(3);assert.deepEqual(read(),terminal);
 begin(idx,sh);for(const k of l)press(k);assert.equal(s.phase,2);assert.equal(read()[14],0);
 // Authored witness and independently searched routes must actually finish under both kernels.
 begin(idx,sh);for(const k of b.win)press(k);assert.equal(s.phase,1);
 begin(idx,sh);for(const k of b.loss)press(k);assert.equal(s.phase,2);
 console.log('PASS board',i,'actual target rank',b.target,'solver win',w.length,'genuine jam',l.length);
}
begin(0,1,0);press(boards[8].win[0]);advance(1320);assert.equal(s.phase,0);assert.equal(s.left,-1);for(const k of boards[8].win.slice(1))press(k);assert.equal(s.phase,1);
begin(0,1,1);advance(539);assert.equal(s.phase,0);assert.equal(s.left,1);advance(1);assert.equal(s.phase,3);
begin(0,1,0);advance(600);assert.equal(s.phase,0);cut();assert.equal(s.phase,3);
let seed=0x4f150124;const next=()=>{seed=rand(seed);return seed;};
for(let run=0;run<170;run++){
 const i=run%9;begin(i,+(run%11===0),run%3===0,next());for(let j=0;j<60&&!s.phase;j++){
  if(j%8===0)advance(4);else press([1,2,4,8,16,32][next()%6]);}
}
assert(invalids>50&&merged>80&&spawned>300);
begin(8,0,0,1502027);const boardOne=[...s.board];assert.equal(s.target,0);assert.equal(s.board.filter(Boolean).length,9);
let path=[];for(let i=0;i<250&&!s.phase;i++){const legal=directions.filter(k=>slide(s.board,k).changed.length);assert(legal.length);const d=legal[next()%legal.length];path.push(d);press(d);}
assert.equal(s.phase,2);assert(score(s.board)>0);console.log('PASS endless actual jam and high score, moves '+s.moves+'; seed '+s.seed);
begin(8,0,0,1502028);assert.notDeepEqual(s.board,boardOne);
const trace=Buffer.concat(expected),got=spawnSync(native,{input:chunks.join('\n')+'\n',maxBuffer:trace.length+1024*1024});assert.equal(got.status,0,got.stderr?.toString());assert.equal(got.stdout.length,trace.length);assert(got.stdout.equals(trace),'exact native/WASM 48-field trace');
console.log('PASS '+n+' independent oracle/native/WASM states ×48; '+spawned+' genuine entries, '+merged+' mergers, '+invalids+' non-moving attempts; no compress-to-wall, no false win, deadlines, and endless.');
