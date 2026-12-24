import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {masks,pop,flip,solveLights,generateLights} from './fixtures/nightlight-solver.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm);
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(wasm),{});
let v,commands=[],expected=[],unique=new Set();
const snapshot=()=>[v.phase,v.cursor,v.board,pop(v.board),v.moves,v.budget,v.budget-v.moves,v.minimum,v.preview,v.score,-1,v.untimed,v.level,v.reason,v.actions,v.seed,v.initial,masks[v.cursor]];
function record(line){commands.push(line);const a=snapshot();expected.push(a.join(','));assert.deepEqual(Array.from({length:18},(_,i)=>e.nightlight_get(i)),a,'WASM state '+commands.length);}
function begin(stage,trial,untimed,serial){const level=trial?8:stage,seed=trial?160:serial>0?serial:1,minimum=level===8?3:level+3,board=generateLights(level,seed);v={phase:0,cursor:12,board,moves:0,budget:minimum+[3,3,3,2,2,2,1,0,2][level],minimum,preview:0,score:0,untimed,level,reason:0,actions:0,seed,initial:board};assert.ok(board!==0&&solveLights(board)?.min===minimum);unique.add(board);e.nightlight_begin(stage,trial,untimed,serial);record('0 '+[stage,trial,untimed,serial].join(' '));}
function action(k){if(v.phase===0){
 if(k===16){v.board^=masks[v.cursor];v.moves++;v.actions++;if(!v.board){v.phase=1;v.score=Math.max(10,300-8*v.moves+3*(v.budget-v.moves));}else if(v.moves>=v.budget){v.phase=2;v.reason=1;}}
 else if(k===32){v.preview^=1;v.actions++;}
 else{let old=v.cursor;if(k===1&&v.cursor%5)v.cursor--;else if(k===2&&v.cursor%5<4)v.cursor++;else if(k===4&&v.cursor>=5)v.cursor-=5;else if(k===8&&v.cursor<20)v.cursor+=5;if(v.cursor!==old)v.actions++;}
 }assert.equal(e.nightlight_step(k),v.phase);record('1 '+k);
}
function go(n){while(v.cursor%5>n%5)action(1);while(v.cursor%5<n%5)action(2);while(Math.floor(v.cursor/5)>Math.floor(n/5))action(4);while(Math.floor(v.cursor/5)<Math.floor(n/5))action(8);}
for(let level=0;level<=8;level++){
 begin(level,+(level===8),1,42+level);
 const board=v.board;action(32);assert.equal(v.preview,1);assert.equal(v.board,board);assert.equal(v.moves,0);action(32);assert.equal(v.preview,0);
 const sol=solveLights(v.board);assert.ok(sol&&flip(sol.mask)===v.board);
 for(let i=0;i<25;i++)if(sol.mask&(1<<i)){go(i);action(16);}
 assert.equal(v.phase,1);assert.equal(v.moves,v.minimum);assert.equal(v.board,0);
 const frozen=snapshot();action(16);action(32);assert.deepEqual(snapshot(),frozen);
 begin(level,+(level===8),0,42+level);
 const n=v.budget;for(let i=0;i<n;i++)action(16);
 assert.equal(v.phase,2);assert.equal(v.reason,1);assert.equal(v.moves,n);assert.equal(v.score,0);
}
for(let level=0;level<8;level++){
 const generated=new Set();
 for(let seed=1;seed<=128;seed++){begin(level,0,seed%2,seed);generated.add(v.board);}
 assert.ok(generated.size>=80,'varied generated boards '+level+' '+generated.size);
}
let random=0x4491;function rng(m){random=(Math.imul(random,1103515245)+12345)>>>0;return (random>>>10)%m;}
for(let i=0;i<600;i++){begin(rng(8),+(i%17===0),i%2,1+rng(999999));for(let n=0;n<40;n++)action([0,1,2,4,8,16,32,3,48][rng(9)]);}
const result=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(result.status,0,result.stderr);const rows=result.stdout.trim().split('\n');assert.equal(rows.length,expected.length);for(let i=0;i<rows.length;i++)assert.equal(rows[i],expected[i],'native row '+i);
console.log('Nightlight: '+rows.length+' exact native/WASM/GF(2) reference 18-field states, '+unique.size+' actual generated boards; 9 exact-minimum wins and budget losses, preview-only, terminal freeze.');
