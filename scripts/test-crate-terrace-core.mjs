import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {boards} from './fixtures/crate-terrace-workshop-levels.mjs';
const [native,wasm]=process.argv.slice(2);
assert.ok(native&&wasm);
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(wasm),{});
const axis=[[-1,0],[1,0],[0,-1],[0,1]];
let board,v,commands=[],expected=[];
function pos(x,y){let n=board.rows.length;return x>=0&&y>=0&&x<n&&y<n?y*n+x:-1;}
function xy(i){const n=board.rows.length;return [i%n,Math.floor(i/n)]}
function z(i){if(i<0||i>=board.rows.length**2)return -1;let [x,y]=xy(i);return board.rows[y][x]==='#'?-1:Number(board.rows[y][x]);}
function shift(i,d){const [x,y]=xy(i),[dx,dy]=axis[d];return pos(x+dx,y+dy);}
function walk(a,b){return z(a)>=0&&z(b)>=0&&Math.abs(z(a)-z(b))<=1}
function push(a,b){return z(a)>=0&&z(b)>=0&&z(a)>=z(b)&&z(a)-z(b)<=1}
function reversePossible(goal){
 // Independent search from every possible floor using a bare-board crate graph.
 const n=board.rows.length,ok=new Set();
 for(let start=0;start<n*n;start++){
  if(z(start)<0)continue;let frontier=[start],seen=new Set(frontier);
  for(let i=0;i<frontier.length;i++){
   let here=frontier[i];if(here===goal){ok.add(start);break;}
   for(let d=0;d<4;d++){
    const after=shift(here,d),before=shift(here,d^1);
    if(walk(before,here)&&push(here,after)&&!seen.has(after)){seen.add(after);frontier.push(after);}
   }
  }
 }
 return ok;
}
function snap(){const n=board.rows.length;let a=[v.phase,v.p,v.rotation,v.moves,v.pushes,v.matched,board.boxes.length,n,n,v.boxes[0],v.boxes[1]??-1,board.goals[0],board.goals[1]??-1,v.score,-1,v.untimed,v.level,v.reason,v.actions];
 while(a.length<32)a.push(-1);for(let i=0;i<36;i++)a.push(z(i));return a;}
function record(line){commands.push(line);const a=snap();expected.push(a.join(','));assert.deepEqual(Array.from({length:68},(_,i)=>e.terrace_get(i)),a,'WASM '+line+' state '+commands.length);}
function begin(which,trial,untimed){const level=trial?8:which;board=boards[level];v={p:board.p,boxes:board.boxes.slice(),rotation:0,moves:0,pushes:0,phase:0,matched:0,score:0,level,untimed,reason:0,actions:0,allowed:board.goals.map(reversePossible)};e.terrace_begin(which,trial,untimed);record('0 '+[which,trial,untimed].join(' '));}
function actual(mask){
 if(!v.phase){
  const d=mask&15;
  if(mask&16){if(!d){v.rotation=(v.rotation+1)%4;v.actions++;}}
  else if(d&&!(d&(d-1))){
   // View directions -> world with a direct lookup (not the core's loop).
   const rotation=[[0,1,2,3],[3,2,0,1],[1,0,3,2],[2,3,1,0]][v.rotation];
   const world=rotation[Math.log2(d)],n=shift(v.p,world),b=v.boxes.indexOf(n);
   if(walk(v.p,n)&&(b<0||((mask&32)&&push(n,shift(n,world))&&!v.boxes.includes(shift(n,world))))){
    if(b>=0){v.boxes[b]=shift(n,world);v.pushes++;}
    v.p=n;v.moves++;v.actions++;
    v.matched=v.boxes.filter((x,i)=>x===board.goals[i]).length;
    if(v.matched===board.boxes.length){v.phase=1;v.score=Math.max(10,250+50*(v.matched-1)-2*v.moves-v.pushes);}
    else if(v.boxes.some((x,i)=>!v.allowed[i].has(x))){v.phase=2;v.reason=1;}
   }
  }
 }
 assert.equal(e.terrace_step(mask),v.phase);
 record('1 '+mask);
}
function maskForWorld(world){
 const inverse=[[0,1,2,3],[2,3,1,0],[1,0,3,2],[3,2,0,1]][v.rotation];
 return (1<<inverse[world])|32;
}
let downhill=0;
for(let level=0;level<9;level++){
 begin(level,+(level===8),1);let before=v.p;
 actual(16);actual(16);actual(16);actual(16);assert.equal(v.rotation,0);assert.equal(v.p,before);assert.equal(v.moves,0);
 actual(32);assert.equal(v.moves,0);actual(3);assert.equal(v.moves,0);
 for(const [i,d] of boards[level].win.entries()){
  if(i===2||i===4)actual(16);
  const old=v.boxes.map(z);actual(maskForWorld(d));downhill+=v.boxes.filter((x,j)=>z(x)<old[j]).length;
 }
 assert.equal(v.phase,1,'solvable '+level);assert.ok(v.pushes>0&&v.moves===boards[level].win.length);assert.equal(v.matched,v.boxes.length);
 const frozen=snap();actual(16);actual(33);assert.deepEqual(snap(),frozen);
 begin(level,+(level===8),0);
 for(const d of boards[level].loss)actual(maskForWorld(d));
 assert.equal(v.phase,2,'native stuck loss '+level);assert.equal(v.reason,1);assert.equal(v.score,0);
}
assert.ok(downhill>=9);
let seed=48621;function random(n){seed=(Math.imul(seed,1103515245)+12345)>>>0;return (seed>>>9)%n;}
for(let k=0;k<650;k++){
 begin(random(8),+(k%11===0),k%2);
 for(let i=0;i<48;i++)actual([0,1,2,4,8,16,32,33,34,36,40,3,48][random(13)]);
}
const result=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(result.status,0,result.stderr);const rows=result.stdout.trim().split('\n');assert.equal(rows.length,expected.length);
for(let i=0;i<rows.length;i++)assert.equal(rows[i],expected[i],'native state '+i);
console.log('Terrace: '+rows.length+' exact native / WASM / independent 68-field states; all 9 win + jam witnesses; '+downhill+' genuine downhill pushes; rotate/input/frozen terminal parity.');
