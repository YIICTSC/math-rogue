import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {decode,count,split,areaActions,shortWin,shortLose,FIELDS} from './fixtures/size-matters-area-driver.mjs';
const native=process.argv[2]??'./area-native',wasmPath=process.argv[3];
function trace(ops){const r=spawnSync(native,[],{input:ops.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:70*1024*1024});assert.equal(r.status,0,r.stderr);const rows=r.stdout.trim().split('\n').map(x=>x.split(',').map(Number));assert.equal(rows.length,ops.length);rows.forEach(r=>assert.equal(r.length,FIELDS));return rows;}
const live=(start,commands)=>trace([start,...commands.map(x=>[1,x])]).at(-1);
const all=[];
function save(start,commands){const ops=[start,...commands.map(x=>[1,x])];all.push(...ops);return trace(ops).at(-1);}
function bounds(shape){const cells=shape.flatMap((v,i)=>v?[i]:[]),x=cells.map(i=>i%6),y=cells.map(i=>i/6|0);return (Math.max(...x)-Math.min(...x)+1)*(Math.max(...y)-Math.min(...y)+1);}
function connected(shape){const cells=shape.flatMap((v,i)=>v?[i]:[]);if(!cells.length)return;const seen=new Set([cells[0]]),queue=[cells[0]];while(queue.length){const p=queue.shift(),x=p%6,y=p/6|0;for(const q of [x?p-1:-1,x<5?p+1:-1,y?p-6:-1,y<5?p+6:-1])if(q>=0&&shape[q]&&!seen.has(q)){seen.add(q);queue.push(q);}}assert.equal(seen.size,cells.length,'connected occupied shape');}
function valid(s){assert.equal(s.left,-1);assert.ok(s.life>=0&&s.life<=3);assert.equal(s.done+s.wrong,s.answers);assert.deepEqual(s.areas,s.cells.map(count));s.cells.forEach(shape=>{assert.equal(shape.length,36);assert.ok(shape.every(v=>v===0||v===1));connected(shape);});
 if(s.kind===0)assert.ok(s.areas[0]>0&&s.areas[1]>0&&s.areas[0]!==s.areas[1]&&s.areas[2]===0);
 if(s.kind===1){assert.ok(s.areas[0]>0&&s.areas[0]%2===0&&s.areas[1]===0&&s.areas[2]===0);let ok=false;for(let a=0;a<2;a++)for(let c=1;c<6;c++){const [l,r]=split(s.cells[0],a,c);if(l>0&&l===r)ok=true;}assert.ok(ok,'actual valid equal cut');}
 if(s.kind===2){assert.ok(s.areas.every(n=>n>0));assert.equal(new Set(s.areas).size,2,'exact one equal pair');}
}
function check(p,q,mask){
 const prev=decode(p),next=decode(q);valid(next);
 if(prev.phase){assert.deepEqual(q,p,'terminal freeze');return;}
 assert.equal(next.ticks,prev.ticks+1);assert.equal(next.goal,prev.goal);assert.equal(next.left,-1);
 if(prev.feedback){
  assert.equal(next.answers,prev.answers);assert.equal(next.life,prev.life);assert.equal(next.score,prev.score);assert.equal(next.done,prev.done);
  if(mask&48&&prev.feedback===1){assert.equal(next.number,prev.number+1);assert.equal(next.feedback,0);}
  else{assert.equal(next.number,prev.number);assert.deepEqual(next.cells,prev.cells);if(mask&48)assert.equal(next.feedback,0);}
  return;
 }
 assert.equal(next.number,prev.number);assert.deepEqual(next.cells,prev.cells);
 let submitted=false,ok=false;
 if(prev.kind===0&&mask&16){submitted=true;ok=prev.areas[next.selA]>prev.areas[next.selB];}
 if(prev.kind===1&&mask&16){submitted=true;const [a,b]=split(prev.cells[0],next.axis,next.cutAt);assert.deepEqual([next.subLeft,next.subRight],[a,b]);ok=a>0&&a===b;}
 if(prev.kind===2&&mask&16&&!(mask&32)&&prev.picked>=0&&next.cursor!==prev.picked){submitted=true;ok=prev.areas[prev.picked]===prev.areas[next.cursor];}
 if(!submitted){assert.equal(next.answers,prev.answers);assert.equal(next.life,prev.life);assert.equal(next.done,prev.done);assert.equal(next.score,prev.score);return;}
 assert.equal(next.answers,prev.answers+1);assert.equal(next.done,prev.done+Number(ok));assert.equal(next.life,prev.life-Number(!ok));assert.equal(next.wrong,prev.wrong+Number(!ok));assert.equal(next.feedback,ok?1:2);
 const phase=next.life===0?2:next.done===next.goal?1:0;assert.equal(next.phase,phase);assert.equal(next.score,prev.score+(ok?100+(prev.trial?0:prev.level*10)+(phase===1?next.life*40:0):0));
}
for(let stage=0;stage<8;stage++){
 const start=[0,stage,0,0],cmd=[];let s=decode(live(start,cmd));
 let guard=0;while(!s.phase&&guard++<100){const plan=areaActions(s);assert.ok(plan.length);cmd.push(...plan);s=decode(live(start,cmd));}
 assert.equal(s.phase,1);assert.equal(s.done,3+stage);assert.equal(s.life,3);assert.equal(s.score,(3+stage)*(100+stage*10)+120);
 save(start,cmd);console.log('full',stage+1,s.done,'correct',s.score,'score',s.ticks,'ticks');
}
const start=[0,0,1,1],initial=decode(live(start,[]));assert.deepEqual(initial.areas,[8,9,0]);assert.ok(bounds(initial.cells[0])>bounds(initial.cells[1])&&initial.areas[0]<initial.areas[1]);
const ring=decode(live([0,3,0,0],[]));assert.deepEqual(ring.areas,[12,13,0]);assert.equal(bounds(ring.cells[0]),bounds(ring.cells[1]));assert.equal(ring.cells[0][2*6+2],0);assert.equal(ring.cells[0][1*6+2],1);
const win=decode(save(start,shortWin));assert.equal(win.phase,1);assert.equal(win.done,3);assert.equal(win.life,3);assert.equal(win.score,420);
const lose=decode(save(start,shortLose));assert.equal(lose.phase,2);assert.equal(lose.life,0);assert.equal(lose.wrong,3);assert.equal(lose.done,0);
const late=decode(save(start,[...Array(315).fill(0),...shortWin]));assert.equal(late.phase,1);assert.equal(late.ticks,315+shortWin.length);assert.equal(late.life,3);
const idle=decode(save(start,Array(1200).fill(0)));assert.equal(idle.phase,0);assert.equal(idle.life,3);assert.equal(idle.answers,0);
for(const mode of [1,2]){
 const cmd=[];let s=decode(live(start,cmd));
 while(s.kind!==mode||s.feedback){cmd.push(...areaActions(s));s=decode(live(start,cmd));}
 for(let i=0;i<3;i++){
  cmd.push(...areaActions(s,false));s=decode(live(start,cmd));
  if(i<2){assert.equal(s.feedback,2);cmd.push(16);s=decode(live(start,cmd));}
 }
 assert.equal(s.phase,2);assert.equal(s.wrong,3);assert.equal(s.life,0);save(start,cmd);
}
const cut=decode(save(start,[2,16,16,4,16]));assert.equal(cut.kind,1);assert.equal(cut.axis,1);assert.equal(cut.done,2);assert.equal(cut.subLeft,4);assert.equal(cut.subRight,4);
const pair=decode(save(start,[2,16,16,16,16,16,32]));assert.equal(pair.kind,2);assert.equal(pair.phase,0);assert.equal(pair.picked,-1);assert.equal(pair.answers,2);
for(let level=0;level<8;level++){
 let r=0x4ce389ab+level;all.push([0,level,0,level%2]);for(let j=0;j<1200;j++){r=(Math.imul(r,1664525)+1013904223)>>>0;all.push([1,(r>>>12)%64]);}
}
const rows=trace(all);
for(let i=0;i<all.length;i++){if(all[i][0]===0)valid(decode(rows[i]));else check(rows[i-1],rows[i],all[i][1]);}
if(wasmPath){const {instance}=await WebAssembly.instantiate(readFileSync(wasmPath),{}),w=instance.exports;for(let i=0;i<all.length;i++){const a=all[i];a[0]===0?w.area_begin(...a.slice(1)):w.area_tick(a[1]);assert.deepEqual(Array.from({length:FIELDS},(_,j)=>w.area_get(j)),rows[i],'exact wasm trace '+i);}console.log('Native/WASM exact fields',rows.length*FIELDS);}
else console.log('Native-only run; WASM parity requires compiler');
console.log('Area studio',rows.length,'observations; real-cell (not bbox), internal hole, straight cuts in both axes, equal area pair, bounded mistakes, idle-free late win and eight full true wins.');
