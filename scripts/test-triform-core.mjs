import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {routes} from './fixtures/tri-form-relay-routes.mjs';
const [native,wasm]=process.argv.slice(2);
const c=(await WebAssembly.instantiate(readFileSync(wasm),{})).instance.exports;
const records=[],nativeInput=[];
function emit(op,args){
 nativeInput.push([op,...args].join(' '));if(op===0)c.triform_begin(...args);else c.triform_tick(...args);
 const s=Array.from({length:224},(_,i)=>c.triform_get(i));records.push(s);
 assert.ok([0,1,2].includes(s[0]));assert.ok(s[1]>=0&&s[1]<s[11]);assert.ok(s[6]>=0&&s[6]<=2);
 assert.ok(s[7]>=0&&s[7]<=s[8]);assert.ok(s[9]>=0&&s[9]<=s[10]);assert.equal(s[13],-1);
 const floor=s.slice(32,96),gate=s.slice(96,160),item=s.slice(160,224);
 assert.ok(floor.every(x=>[-9,0,1,2].includes(x)));assert.ok(gate.every(x=>x>=0&&x<=6));assert.ok(item.every(x=>x>=0&&x<=3));
 assert.equal(s[7]+item.filter(x=>x>0).length,s[8]);assert.equal(gate.filter(x=>x>3).length,s[9]);assert.equal(gate.filter(x=>x>0).length,s[10]);
 if(s[4])assert.equal(floor[s[1]],s[2]);
 return s;
}
const begin=(i,untimed=1)=>emit(0,[i===8?0:i,+(i===8),untimed]),tick=k=>emit(1,[k]);
for(let i=0;i<9;i++){
 let s=begin(i);assert.equal(s[15],i);
 for(let j=0;j<routes[i].win.length;j++){s=tick(routes[i].win[j]);assert.equal(s[0],j===routes[i].win.length-1?1:0,'course '+i+' tick '+j);}
 assert.equal(s[7],s[8]);assert.equal(s[9],s[10]);assert.ok(s[12]>0&&s[19]>=2&&s[20]>=2&&s[23]>=4);
 assert.deepEqual(tick(50),s,'terminal immutable');
}
{
 let s=begin(8);
 s=tick(34);assert.equal(s[6],1);s=tick(2);assert.equal(s[1],3);assert.equal(s[7],0);assert.ok(s[22]>0);
 s=tick(2);assert.equal(s[1],4);s=tick(2);assert.equal(s[1],4);assert.equal(s[9],0);assert.ok(s[21]>0);
 s=tick(32);s=tick(32);assert.equal(s[6],0);s=tick(1);assert.equal(s[7],1);s=tick(2);s=tick(2);assert.equal(s[9],1);
}
{
 let s=begin(8);for(let i=0;i<6;i++)s=tick(2);assert.equal(s[1],7);assert.equal(s[6],0);
 s=tick(18);assert.equal(s[2],1);assert.equal(s[1],7);assert.ok(s[21]>0);
 s=tick(0);s=tick(0);assert.equal(s[4],1);assert.equal(s[2],0);
 s=tick(50);assert.equal(s[6],1);assert.equal(s[1],8);assert.equal(s[2],2);
}
{
 let s=begin(8);for(const k of routes[8].gapPrefix)s=tick(k);
 assert.equal(s[1],14);assert.equal(s[4],1);assert.equal(s[6],1);s=tick(18);
 for(let i=0;i<8&&!s[0];i++)s=tick(2);assert.equal(s[0],2,'spring cannot clear the long gorge');assert.equal(s[16],1);
}
{
 let s=begin(8);for(let i=0;i<routes[8].loss.length;i++){s=tick(routes[8].loss[i]);assert.equal(s[0],i===routes[8].loss.length-1?2:0);}assert.equal(s[16],1);assert.equal(s[12],0);assert.deepEqual(tick(2),s);
}
{
 let s=begin(8);for(let i=0;i<315;i++){s=tick(0);assert.equal(s[0],0);assert.equal(s[1],1);assert.equal(s[18],0);}
 for(const k of routes[8].win)s=tick(k);assert.equal(s[0],1);assert.equal(s[12],505,'idle is not a score penalty');
}
let seed=0x1928ab57;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};
for(let j=0;j<140;j++){
 let old=begin(j%9,j%2);
 for(let i=0;i<115;i++){
  const k=[0,1,2,4,8,16,32,18,50,34,10,3,48][rnd()%13],s=tick(k);
  for(const a of [7,9,17,18,19,20,21,22,23])assert.ok(s[a]>=old[a]);
  if(old[0])assert.deepEqual(s,old);old=s;
 }
}
const r=spawnSync(native,[],{input:nativeInput.join('\n')+'\n',encoding:'utf8',maxBuffer:96*1024*1024});
assert.equal(r.status,0,r.stderr);const lines=r.stdout.trim().split('\n');assert.equal(lines.length,records.length);
for(let i=0;i<lines.length;i++)assert.deepEqual(lines[i].split(',').map(Number),records[i],'native/WASM step '+i);
console.log(records.length+' exact native/WASM states × 224 fields, 8 full + short true clears, wrong form gate/item, roller cannot climb high step, spring cannot cross long gap, true fall and 315-idle-beat Jikkuri win.');
