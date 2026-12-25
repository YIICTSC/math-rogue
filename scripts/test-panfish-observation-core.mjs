import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {decodePanfish,visitFish,shortFirst,shortWin,shortLose,duplicateRoute,FIELDS} from './fixtures/panfish-observation-driver.mjs';
const native=process.argv[2]??'./panfish-native',wasmPath=process.argv[3];
function trace(ops){const r=spawnSync(native,[],{input:ops.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:50*1024*1024});assert.equal(r.status,0,r.stderr);const rows=r.stdout.trim().split('\n').map(x=>x.split(',').map(Number));assert.equal(rows.length,ops.length);rows.forEach(x=>assert.equal(x.length,FIELDS));return rows;}
const asOps=(start,cmd)=>[start,...cmd.map(x=>[1,x])];
const live=(start,cmd)=>decodePanfish(trace(asOps(start,cmd)).at(-1));
const all=[];function save(start,cmd){const ops=asOps(start,cmd);all.push(...ops);return decodePanfish(trace(ops).at(-1));}
function check(prevRow,nextRow,mask){
 const p=decodePanfish(prevRow),q=decodePanfish(nextRow);
 if(p.phase){assert.deepEqual(nextRow,prevRow);return;}
 const e=JSON.parse(JSON.stringify(p));e.ticks++;e.lastEvent=0;e.moved=0;
 if(mask&16){e.slow=1-e.slow;e.delay=0;}
 const penalty=why=>{e.integrity--;e.depth=0;e.delay=0;e.still=0;e.motion=4;e.lastEvent=why;if(!e.integrity){e.phase=2;e.reason=why;}};
 function observe(){
  e.reactMask=0;
  for(const [i,f] of e.fish.entries()){
   if(e.phase)break;
   if(f.latch){if(e.depth!==f.depth||Math.abs(e.x-f.x)>1)f.latch=0;f.interest=0;continue;}
   const correct=e.depth===f.depth&&Math.abs(e.x-f.x)<=4&&e.motion===f.need;
   if(!correct){f.interest=Math.max(0,f.interest-1);continue;}
   f.interest=Math.min(3,f.interest+1);e.reactMask|=1<<i;
   if(f.interest<(f.need===0?2:1))continue;
   f.x+=Math.sign(e.x-f.x);if(f.x!==e.x||f.depth!==e.depth)continue;
   f.latch=1;f.interest=0;e.lastFish=i;
   if(e.observed&(1<<i)){e.duplicates++;penalty(2);return;}
   e.observed|=1<<i;e.found++;e.score=e.found*100;e.lastEvent=1;
  }
  if(e.found===e.count&&!e.phase){e.phase=1;e.score+=e.integrity*50;}
 }
 if(mask&32){e.depth=0;e.delay=0;e.still=0;e.motion=4;e.retracts++;observe();}
 else{
  let dx=+!!(mask&2)-+!!(mask&1),dy=+!!(mask&8)-+!!(mask&4);
  const nx=Math.min(14,Math.max(1,e.x+dx)),nd=Math.min(6,Math.max(0,e.depth+dy));
  if(e.slow&&e.delay){e.delay--;}
  else if((dx||dy)&&(nx!==e.x||nd!==e.depth)){e.moved=1;if(e.slow){e.delay=1;e.slowMoves++;}e.still=0;e.motion=e.slow?2:nd!==e.depth?3:1;e.x=nx;e.depth=nd;}
  if(!e.moved){e.still++;e.motion=e.still>=3?0:4;}
  if(e.weeds[e.x]>0&&e.depth>=e.weeds[e.x]){e.obstructions++;e.lastFish=-1;e.reactMask=0;penalty(3);}
  else observe();
 }
 assert.deepEqual(q,e,'independent transition '+p.level+' '+p.ticks+' input '+mask);
 assert.equal(q.found,q.observed.toString(2).replace(/0/g,'').length);assert.ok(q.integrity>=0&&q.integrity<=3);assert.equal(q.left,-1);
}
for(let stage=0;stage<8;stage++){
 const start=[0,stage,0,0],cmd=[];let s=live(start,cmd),guard=0;
 while(!s.phase&&guard++<16){
  const next=s.fish.findIndex((_,i)=>!(s.observed&(1<<i)));assert.ok(next>=0);
  const before=s.found;cmd.push(...visitFish(s,next));s=live(start,cmd);assert.ok(s.phase===1||s.found>before,'record new species '+stage+'/'+next+' '+JSON.stringify(s));
 }
 assert.equal(s.phase,1);assert.equal(s.found,s.count);assert.equal(s.integrity,3);assert.equal(s.score,s.count*100+150);save(start,cmd);console.log('full',stage+1,'species',s.count,'score',s.score,'ticks',s.ticks);
}
const start=[0,0,1,1],first=save(start,shortFirst);assert.equal(first.found,1);assert.equal(first.observed,1);assert.equal(first.x,5);assert.equal(first.depth,2);assert.equal(first.motion,1);assert.equal(first.lastEvent,1);assert.equal(first.fish[0].latch,1);
const short=save(start,shortWin);assert.equal(short.phase,1);assert.equal(short.found,2);assert.equal(short.integrity,3);assert.equal(short.score,350);
const lose=save(start,shortLose);assert.equal(lose.phase,2);assert.equal(lose.obstructions,3);assert.equal(lose.integrity,0);assert.equal(lose.reason,3);
const duplicate=save(start,duplicateRoute);assert.equal(duplicate.phase,2);assert.equal(duplicate.duplicates,3);assert.equal(duplicate.found,1);assert.equal(duplicate.reason,2);
const wrongMotion=save(start,[1,1,8,8,...Array(6).fill(0)]);assert.equal(wrongMotion.x,5);assert.equal(wrongMotion.depth,2);assert.equal(wrongMotion.found,0);assert.equal(wrongMotion.motion,0);
const horizontal=save(start,[1,1,8,8,...Array(6).fill(0),2]);assert.equal(horizontal.found,1);
const slowStart=[0,0,0,0],unmatched=save(slowStart,[2,8,8,8,8,2]);assert.equal(unmatched.x,9);assert.equal(unmatched.depth,4);assert.equal(unmatched.motion,1);assert.equal(unmatched.found,0);
const slow=save(slowStart,[2,8,8,8,8,2,16,1]);assert.equal(slow.found,1);assert.equal(slow.observed,2);assert.equal(slow.motion,2);assert.ok(slow.slowMoves>0);
const verticalStart=[0,1,0,0],vertical=save(verticalStart,[...Array(6).fill(2),...Array(5).fill(8)]);assert.equal(vertical.observed,4);assert.equal(vertical.motion,3);
const late=save(start,[...Array(315).fill(0),...shortWin]);assert.equal(late.phase,1);assert.equal(late.integrity,3);assert.ok(late.ticks>315);
const stillLatch=save(start,[...shortFirst,...Array(100).fill(0)]);assert.equal(stillLatch.found,1);assert.equal(stillLatch.duplicates,0);
const idle=save(start,Array(1200).fill(0));assert.equal(idle.phase,0);assert.equal(idle.integrity,3);assert.equal(idle.found,0);
for(let s=0;s<9;s++){let r=0x18ad731f+s;all.push([0,s,s===8?1:0,s%2]);for(let i=0;i<1000;i++){r=(Math.imul(r,1664525)+1013904223)>>>0;all.push([1,(r>>>15)%64]);}}
const rows=trace(all);for(let i=1;i<all.length;i++)if(all[i][0]===1)check(rows[i-1],rows[i],all[i][1]);
if(wasmPath){const {instance}=await WebAssembly.instantiate(readFileSync(wasmPath),{}),w=instance.exports;for(let i=0;i<all.length;i++){const a=all[i];a[0]===0?w.panfish_begin(...a.slice(1)):w.panfish_tick(a[1]);assert.deepEqual(Array.from({length:FIELDS},(_,j)=>w.panfish_get(j)),rows[i],'WASM/native exact '+i);}console.log('Native/WASM exact fields',rows.length*FIELDS);}
else console.log('Native-only; WASM compiler needed for exact parity.');
console.log('Panfish',rows.length,'observations; movement and depth-specific reactions, actual contact records, cable and duplicate true losses, no accidental repeat, late real clear and all 8 full stages.');
