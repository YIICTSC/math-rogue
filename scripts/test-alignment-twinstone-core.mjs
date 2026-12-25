import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {plannedBatch,plannedPair,lateBatch,LCD_FIELDS} from './fixtures/alignment-twinstone-driver.mjs';
const native=process.argv[2]??'./alignment-native',wasmPath=process.argv[3];
function trace(ops){
 const r=spawnSync(native,[],{input:ops.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:40*1024*1024});
 assert.equal(r.status,0,r.stderr);const rows=r.stdout.trim().split('\n').map(x=>x.split(',').map(Number));assert.equal(rows.length,ops.length);rows.forEach(x=>assert.equal(x.length,LCD_FIELDS));return rows;
}
const board=s=>Array.from({length:4},(_,c)=>s.slice(32+c*5,32+c*5+s[52+c]));
const sameFields=(a,b,ids)=>ids.forEach(i=>assert.equal(a[i],b[i],'field '+i));
function check(prev,next,mask){
 if(prev[0]){assert.deepEqual(next,prev,'terminal state must freeze');return;}
 const expected=prev.slice(),rack=board(prev);expected[1]++;
 if(mask&1&&!(mask&2))expected[2]=Math.max(0,expected[2]-1);
 if(mask&2&&!(mask&1))expected[2]=Math.min(2,expected[2]+1);
 if(mask&20){let i=expected[2];[rack[i],rack[i+1]]=[rack[i+1],rack[i]];expected[10]++;expected[14]=i;}
 if(mask&40)expected[24]++;
 const land=!!(mask&40)||prev[3]+1>=prev[4];
 if(land){expected[12]=expected[13]=0;
  for(let j=0;j<2;j++){const i=prev[20+j],g=prev[22+j],stack=rack[i];
   if(stack.at(-1)===g){stack.pop();expected[7]++;expected[12]|=1<<i;}
   else if(stack.length===5){stack.length=0;expected[5]--;expected[11]++;expected[13]|=1<<i;}
   else{assert.ok(g>=1&&g<=4);stack.push(g);}
  }
  expected[5]=Math.max(0,expected[5]);expected[9]++;expected[3]=0;expected[8]=expected[7]*100;
  if(!expected[5]){expected[0]=2;expected[19]=1;}
  else if(expected[7]>=expected[6]){expected[0]=1;expected[8]+=expected[5]*60+Math.max(0,200-expected[9]*5);}
 }else expected[3]++;
 for(let i=0;i<4;i++){expected[52+i]=rack[i].length;for(let k=0;k<5;k++)expected[32+i*5+k]=rack[i][k]??0;}
 sameFields(next,expected,[...Array.from({length:20},(_,i)=>i),24,...Array.from({length:24},(_,i)=>32+i)]);
 if(!land)sameFields(next,prev,[20,21,22,23]);
 assert.ok(next[20]>=0&&next[20]<4&&next[21]>=0&&next[21]<4&&next[20]!==next[21]);assert.ok(next[22]>=1&&next[22]<=4&&next[23]>=1&&next[23]<=4);
}
let ops=[],index=0;function group(start,steps){const off=ops.length;ops.push(start,...steps.map(x=>[1,x]));return {off,n:steps.length+1};}
const clears=Array.from({length:8},(_,stage)=>group([0,stage,0,0],plannedBatch(stage)));
const short=group([0,0,1,1],plannedBatch(0,true));
const late=group([0,0,1,1],lateBatch());
const idle=group([0,0,1,1],Array(2000).fill(0));
const gravity=group([0,0,1,0],Array(18).fill(0));
for(let s=0;s<8;s++){let z=0x12345678+s;group([0,s,s===7?1:0,s%2],Array.from({length:1000},()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z%64;}));}
const rows=trace(ops);
for(let i=1;i<ops.length;i++)if(ops[i][0]===1)check(rows[i-1],rows[i],ops[i][1]);
for(const [i,g] of [...clears,short].entries()){const r=rows[g.off+g.n-1];assert.equal(r[0],1,'real canonical win '+i+' '+r);assert.equal(r[5],3);assert.ok(r[7]>=r[6]);assert.ok(r[10]>0);assert.equal(r[18],-1);console.log('clear',i,'pairs',r[9],'matches',r[7],'goal',r[6],'score',r[8]);}
const lateEnd=rows[late.off+late.n-1];assert.equal(lateEnd[0],1);assert.equal(lateEnd[5],1);assert.equal(lateEnd[7],6);assert.equal(lateEnd[9],12);assert.equal(lateEnd[1],192);assert.equal(lateEnd[24],0);console.log('Late real gravity clear',lateEnd[1]*120,'ms');
const end=rows[idle.off+idle.n-1];console.log('idle terminal',end.slice(0,20));assert.equal(end[0],2);assert.equal(end[5],0);assert.ok(end[11]>=3);
// First untouched gravity wave lands together, and no external fixed timer.
assert.equal(rows[gravity.off+15][9],0);assert.equal(rows[gravity.off+16][9],1);assert.equal(rows[gravity.off+16][18],-1);
const initial=rows[short.off],afterMove=rows[short.off+1],afterSwap=rows[short.off+2],afterDrop=rows[short.off+3];
assert.equal(afterMove[2],1);assert.equal(afterSwap[10],1);assert.deepEqual(board(afterSwap)[1],board(initial)[2]);assert.deepEqual(board(afterSwap)[2],board(initial)[1]);assert.equal(afterDrop[9],1);assert.equal(afterDrop[7],2);assert.equal(afterDrop[12],6);
if(wasmPath){const {instance}=await WebAssembly.instantiate(readFileSync(wasmPath),{}),w=instance.exports;
 for(let i=0;i<ops.length;i++){const op=ops[i];op[0]===0?w.alignment_begin(...op.slice(1)):w.alignment_tick(op[1]);const x=Array.from({length:LCD_FIELDS},(_,j)=>w.alignment_get(j));assert.deepEqual(x,rows[i],'native/WASM operation '+i);}
 console.log('WASM/native exact '+(ops.length*LCD_FIELDS)+' fields');
}else console.log('Local native/reference proof only; clang/WASM parity to be checked by formal CI');
console.log('Alignment core: 8 full, short, two-drop, stack swap, overflow, locked terminal, gravity and exhaustive transition invariants',ops.length,'observations');
