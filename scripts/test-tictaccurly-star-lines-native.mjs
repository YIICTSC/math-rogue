import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [native,wasm]=process.argv.slice(2),c=(await WebAssembly.instantiate(await readFile(wasm),{})).instance.exports;
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function result(b){const l=lines.find(q=>b[q[0]]&&q.every(i=>b[i]===b[q[0]]));return l?{status:b[l[0]],mask:l.reduce((n,i)=>n|(1<<i),0)}:{status:b.every(Boolean)?3:0,mask:0};}
function winning(b,side){return b.flatMap((v,i)=>{if(v)return[];const x=[...b];x[i]=side;return result(x).status===side?[i]:[];});}
function minimax(b,turn,depth=0){const w=result(b).status;if(w===2)return 10-depth;if(w===1)return depth-10;if(w===3)return 0;
 const options=b.flatMap((x,i)=>{if(x)return[];const n=[...b];n[i]=turn;return [minimax(n,3-turn,depth+1)]});return turn===2?Math.max(...options):Math.min(...options);}
const commands=[],rows=[],get=i=>c.curly_get(i),state=()=>Array.from({length:22},(_,i)=>get(i)),board=()=>state().slice(13);
function act(op,a=0,b=0,d=0,e=0){commands.push(`${op} ${a} ${b} ${d} ${e}`);const r=op==='B'?c.curly_begin(a,b,d,e):op==='K'?c.curly_key(a):c.curly_tick(a);const v=state();rows.push(v.join(','));return r;}
const begin=(trial,seed,mode,first)=>act('B',trial,seed,mode,first),key=n=>act('K',n),tick=(e=0)=>act('T',e);
let aiCases=0,winPriority=0,blockPriority=0;
function place(target){
 assert(!get(0));assert(!board()[target]);
 while(get(2)%3<target%3)assert.equal(key(2),1);while(get(2)%3>target%3)assert.equal(key(1),1);
 while(Math.floor(get(2)/3)<Math.floor(target/3))assert.equal(key(8),1);while(Math.floor(get(2)/3)>Math.floor(target/3))assert.equal(key(4),1);
 const who=get(1),n=get(5);assert.equal(key(16),2);assert.equal(get(5),n+1);assert.equal(board()[target],who);const w=result(board());assert.equal(get(0),w.status);assert.equal(get(8),w.mask);
 if(w.status){assert.equal(get(10),w.status===1?2:w.status===2?1:3-get(3));assert.equal(key(16),0);assert.equal(get(5),n+1);}
}
function ai(){
 if(get(0)||get(1)!==2||get(4)===3)return;
 const before=board(),diff=get(4),wins=winning(before,2),blocks=winning(before,1),n=get(5),delay=get(7);
 assert.equal(delay,18);const oldCursor=get(2);assert.equal(key(16),0);assert.equal(key(1),0);assert.equal(get(2),oldCursor);
 for(let i=0;i<delay-1;i++){tick();assert.deepEqual(board(),before);}
 tick();assert.equal(get(5),n+1);const at=get(9),after=board();assert(!before[at]&&after[at]===2);assert.equal(after.filter((v,i)=>v!==before[i]).length,1);
 if(wins.length){assert(wins.includes(at));winPriority++;}
 else if(diff>=1&&blocks.length){assert(blocks.includes(at));blockPriority++;}
 if(diff===2){const all=before.flatMap((v,i)=>{if(v)return[];const q=[...before];q[i]=2;return [minimax(q,1,1)]});assert.equal(minimax(after,1,1),Math.max(...all),'hard optimal');}
 const w=result(after);assert.equal(get(0),w.status);assert.equal(get(8),w.mask);aiCases++;
}
function human(target){place(target);ai();}
function transform(cell,v){let x=cell%3,y=(cell/3)|0;if(v&4)x=2-x;for(let i=0;i<(v&3);i++)[x,y]=[2-y,x];return y*3+x;}
for(let variant=0;variant<8;variant++){
 begin(1,variant,0,2);assert.equal(get(1),1);assert.equal(get(3),1);assert.equal(get(4),1);assert.equal(get(5),4);assert.equal(get(12),0);
 const initial=board(),defense=winning(initial,2);assert.deepEqual(defense,[transform(2,variant)]);
 // Occupied center cannot be overwritten and direction alone does not start qualification.
 assert.equal(key(16),0);assert.equal(get(5),4);
 human(defense[0]);assert.equal(get(0),0);assert.equal(get(12),1);assert.equal(get(5),6);
 const own=winning(board(),1);assert.equal(own.length,1);human(own[0]);assert.equal(get(0),1);assert.equal(get(5),7);assert.equal(get(10),2);
 begin(1,variant,1,1);const wrong=board().findIndex((x,i)=>!x&&i!==defense[0]);human(wrong);assert.equal(get(0),2);assert.equal(get(10),1);
}
begin(1,0,1,1);human(2);human(7);human(3);assert.equal(get(0),3);assert.equal(get(5),9);assert.equal(get(10),2);
// Every horizontal, vertical, and diagonal line for either mark and both handoff directions.
for(const l of lines)for(const side of [1,2]){
 begin(0,0,3,side);const others=[0,1,2,3,4,5,6,7,8].filter(i=>!l.includes(i));for(let i=0;i<2;i++){place(l[i]);place(others[i]);}place(l[2]);assert.equal(get(0),side);assert.equal(get(8),l.reduce((n,i)=>n|(1<<i),0));assert.equal(get(10),3-side);
 begin(0,1,3,get(10));assert.equal(get(1),3-side);assert.equal(get(5),0);
}
for(const starting of [1,2]){begin(0,4,3,starting);for(const i of [0,1,2,4,3,5,7,6,8])place(i);assert.equal(get(0),3);assert.equal(get(8),0);assert.equal(get(10),3-starting);}
begin(1,0,1,1);tick(1);assert.equal(get(0),4);assert.equal(get(5),4);assert.equal(get(12),0);
begin(1,0,1,1);place(2);tick(1);assert.equal(get(0),4);assert.equal(get(5),5);
for(let mode=0;mode<2;mode++)for(let seed=0;seed<70;seed++){
 begin(0,seed,mode,seed%2+1);ai();let picks=0;
 while(!get(0)){const options=board().flatMap((v,i)=>v?[]:[i]);human(options[(seed+picks++*17)%options.length]);}
 assert.equal(result(board()).status,get(0));
}
// All reachable human decision boards against the completed hard AI, starting both sides.
let hardBoards=0,hardTerminals=0;
for(const first of [1,2]){
 const seen=new Set();
 function explore(path){
  begin(0,43,2,first);ai();for(const cell of path){if(get(0))assert.fail('terminal path');human(cell);}
  const status=get(0),b=board();assert.notEqual(status,1,'hard AI must never lose from an empty board');
  if(status){hardTerminals++;return;}
  const id=b.join('')+get(1);if(seen.has(id))return;seen.add(id);hardBoards++;
  for(let i=0;i<9;i++)if(!b[i])explore([...path,i]);
 }
 explore([]);
}
assert(hardBoards>100&&hardTerminals>100&&winPriority>10&&blockPriority>10);
const p=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:256*1024*1024});
assert.equal(p.status,0,p.stderr);const nativeRows=p.stdout.trim().split('\n');assert.equal(nativeRows.length,rows.length);
for(let i=0;i<rows.length;i++)assert.equal(nativeRows[i],rows[i],'native/WASM transition '+i);
console.log('PASS '+rows.length+' exact native/WASM transitions across 22 fields; '+aiCases+' verified AI decisions, '+winPriority+' immediate wins, '+blockPriority+' mandatory blocks; '+hardBoards+' hard human boards and '+hardTerminals+' terminal paths; no hard loss, all 8 lines and both handoffs, real trial wins/losses/draws and host timeout.');
