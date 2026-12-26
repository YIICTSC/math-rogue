import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {beginDice,oracleDice,planDice,diceCommands,pickCommands,destinationCommands,restoreOracle,decodeDice,assertDice} from './fixtures/dice-archive-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const {instance:{exports:c}}=await WebAssembly.instantiate(readFileSync(wasm),{});
const lines=[],expected=[];let s;
function setup(level,trial=0,untimed=0){s=beginDice(level,trial,untimed);lines.push('B '+level+' '+(+!!trial)+' '+(+!!untimed));expected.push(s);}
function step(k){s=oracleDice(s,k);assertDice(s,assert);lines.push('T '+k);expected.push(s);return s;}
function stream(seq){for(const k of seq)step(k);}
function pick(src,pos){stream(pickCommands(s,src,pos).seq);}
function dest(dst,place=true){stream(destinationCommands(s,dst,place).seq);}
function moves(seq){stream(diceCommands(s,seq).seq);}
const solutions=[];
for(let level=0;level<8;level++){
 setup(level);assert.equal(s.archives,0);const p=planDice(s);assert(p.moves&&p.moves.length>=3&&p.moves.length<s.limit,'authored solvable board '+level);
 moves(p.moves);assert.equal(s.phase,1);assert.equal(s.archives,2);assert.equal(s.active,0);assert.equal(s.moves,p.moves.length);
 solutions.push({level:level+1,transfers:s.moves,explored:p.explored,mixed:s.mixed,score:s.score});for(let j=0;j<10;j++)step(63);
}
// First two real transfers archive a six-cube B sequence, leaving A6/A5 on the same shelf.
setup(0,1,1);for(let i=0;i<480;i++)step(0);assert.equal(s.started,0);assert.equal(s.left,-1);
pick(2,1);assert.deepEqual(s.held,[11,10]);assert.deepEqual(s.piles[2],[1]);const before=s.moves;dest(1);assert.equal(s.badMismatch,1);assert.equal(s.moves,before);step(32);assert.deepEqual(s.piles[2],[1,11,10]);assert.equal(s.cancels,1);
moves([[2,1,0],[3,0,0]]);assert.equal(s.archives,1);assert.deepEqual(s.piles[0],[6,5]);assert.equal(s.marks[0],2);
const checkpoint={stage:0,moves:s.moves,mixed:s.mixed,marks:s.marks.slice(),piles:s.piles.map(a=>a.slice())};
moves([[0,0,3]]);assert.deepEqual(s.piles[0],[]);assert.equal(s.marks[0],2);
pick(3,0);dest(0);assert.equal(s.badArchive,1);assert.equal(s.moves,3);step(32);assert.deepEqual(s.piles[3],[6,5]);moves(planDice(s).moves);assert.equal(s.phase,1);
// B cancels an actual held bundle; maximum shelf capacity remains real.
setup(4);pick(2,0);dest(0);assert.equal(s.badCapacity,1);assert.equal(s.moves,0);step(32);assert.deepEqual(s.piles[2],[9,8,7]);
moves([[0,0,3]]);assert.equal(s.mixed,1);moves(planDice(s).moves);assert.equal(s.phase,1);
// An actual no-legal-transfer game over, not time or artificial wrong-input judgment.
setup(7,1,1);moves([[0,0,3],[1,0,3],[2,2,0],[3,2,1]]);assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.legal,0);assert.equal(s.moves,4);assert.equal(s.left,-1);
// Move exhaustion remains natural even without the time limit.
setup(0,1,1);moves([[2,1,0],[3,0,0],[0,0,3]]);
while(!s.phase)moves([[s.piles[3].length?3:4,0,s.piles[3].length?4:3]]);
assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.moves,14);assert(s.legal>0);
setup(0,1,0);for(let i=0;i<375;i++)step(0);assert.equal(s.phase,3);assert.equal(s.reason,3);assert.equal(s.started,0);
// Restore actual committed board using validated native and WASM checkpoint input.
setup(0,0,0);lines.push('S '+checkpoint.moves+' '+checkpoint.mixed);expected.push(s);
for(let i=0;i<5;i++){let p=checkpoint.piles[i];lines.push('R '+[i,checkpoint.marks[i],p.length,...p,...Array(8-p.length).fill(0)].join(' '));expected.push(s);}
lines.push('F');s=restoreOracle(s,checkpoint);expected.push(s);assertDice(s,assert);assert.equal(s.resumed,1);moves(planDice(s).moves);assert.equal(s.phase,1);
let seed=103123;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
for(let i=0;i<65;i++){setup(i%8,i%3===0,i%2);for(let j=0;j<220;j++){step((rand()>>>12)%64);if(s.phase)break;}}
const proc=spawnSync(native,[],{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});assert.equal(proc.status,0,proc.stderr);
const actual=proc.stdout.trim().split('\n');assert.equal(actual.length,lines.length);
for(let i=0;i<lines.length;i++){
 const [op,...rest]=lines[i].split(' '),a=rest.map(Number);
 if(op==='B')c.dice_begin(...a);else if(op==='T')c.dice_tick(...a);else if(op==='S')assert.equal(c.dice_restore_begin(...a),1);else if(op==='R')assert.equal(c.dice_restore_row(...a),1);else assert.equal(c.dice_restore_finish(),1);
 const w=Array.from({length:96},(_,k)=>c.dice_get(k)),n=actual[i].split(' ').map(Number);assert.deepEqual(n,w,'native/WASM exact '+i);assert.deepEqual(decodeDice(w),expected[i],'independent array rule '+i+' '+lines[i]);
}
c.dice_begin(0,0,0);assert.equal(c.dice_restore_begin(2,0),1);
for(let i=0;i<5;i++){let p=checkpoint.piles[i].slice();if(i===2)p=[6];assert.equal(c.dice_restore_row(i,checkpoint.marks[i],p.length,...p,...Array(8-p.length).fill(0)),1);}
assert.equal(c.dice_restore_finish(),0,'duplicate/missing cube rejected');assert.deepEqual(decodeDice(Array.from({length:96},(_,k)=>c.dice_get(k))),beginDice(0,0,0));
console.log(JSON.stringify({transitions:lines.length,fields:96,solutions},null,2));
