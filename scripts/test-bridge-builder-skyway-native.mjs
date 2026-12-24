import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [native,wasm]=process.argv.slice(2);
const c=(await WebAssembly.instantiate(await readFile(wasm),{})).instance.exports;
const commands=[],rows=[];
const row=()=>Array.from({length:20},(_,i)=>c.bridge_get(i));
const add=(command,a,b)=>{commands.push(`${command} ${a} ${b}`);if(command==='B')c.bridge_begin(a,b);else c.bridge_tick(a,b);rows.push(row());return row()};
const begin=(short,seed)=>add('B',short,seed),tick=(mask=0,expired=0)=>add('T',mask,expired);
const A=16,CANCEL=256,gaps=[16,24,19,29,22,31,25,34],widths=[14,11,10,8,12,9,7,6];
function target(v){return v[6]+Math.floor(v[7]/2)-v[5]+1}
function hold(n){
 tick(A);for(let i=0;i<150&&c.bridge_get(4)<n;i++)tick(A);
 assert.equal(c.bridge_get(4),n);assert.equal(c.bridge_get(3),1);
}
function settle(){for(let i=0;i<180&&(c.bridge_get(0)===0&&c.bridge_get(3)!==0);i++)tick();assert(c.bridge_get(0)||c.bridge_get(3)===0)}
function place(n){
 const before=row(),tip=before[5]+n-1,short=tip<before[6],long=tip>=before[6]+before[7],center=!short&&!long&&tip===before[6]+Math.floor(before[7]/2);
 hold(n);tick();assert.equal(c.bridge_get(13),short?1:long?2:0);settle();
 const after=row();
 if(short||long){assert.equal(after[0],2);assert.equal(after[2],before[2]);assert.equal(after[11],before[11]);}
 else{assert.equal(after[2],before[2]+1);assert.equal(after[11],before[11]+100+(center?50:0));assert.equal(after[12],before[12]+Number(center));assert.equal(after[0],after[2]===after[1]?1:0);}
 return after;
}
// Every possible hold length for every starting span. Independent interval/tip oracle.
for(let s=0;s<8;s++)for(let length=1;length<=42;length++){
 const v=begin(1,s);assert.equal(v[6]-v[5],gaps[s]);assert.equal(v[7],widths[s]);place(length);
}
for(let s=0;s<8;s++){
 begin(0,s);
 for(let k=0;k<8;k++){const before=row();assert.equal(before[6]-before[5],gaps[(s+k)%8]);assert.equal(before[7],widths[(s+k)%8]);place(target(before));}
 assert.deepEqual(row().slice(0,3),[1,8,8]);assert.equal(c.bridge_get(11),1200);assert.equal(c.bridge_get(12),8);
 begin(1,s);place(target(row()));place(target(row()));assert.equal(c.bridge_get(0),1);assert.equal(c.bridge_get(2),2);assert.equal(c.bridge_get(11),300);
 begin(1,s);place(target(row()));place(1);assert.equal(c.bridge_get(0),2);assert.equal(c.bridge_get(2),1);
}
begin(1,0);hold(12);tick(A|CANCEL);assert.equal(c.bridge_get(3),0);assert.equal(c.bridge_get(4),0);for(let i=0;i<10;i++)tick(A);assert.equal(c.bridge_get(3),0);
tick();hold(15);tick(0,1);assert.equal(c.bridge_get(0),3);assert.equal(c.bridge_get(2),0);
begin(1,0);tick(0,1);assert.equal(c.bridge_get(0),3);
const result=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:128*1024*1024});
assert.equal(result.status,0,result.stderr);
const nativeRows=result.stdout.trim().split('\n').map(line=>line.split(',').map(Number));
assert.equal(nativeRows.length,rows.length);
for(let i=0;i<rows.length;i++)assert.deepEqual(nativeRows[i],rows[i],'native/WASM frame '+i);
console.log('PASS '+rows.length+' exact native/WASM transitions; all '+(8*42)+' interval boundaries including exact center; eight complete runs, short wins and losses, canceled hold and host timeout.');
