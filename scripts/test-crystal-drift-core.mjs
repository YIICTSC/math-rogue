import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {routes} from './fixtures/crystal-drift-routes.mjs';
const [native,wasm]=process.argv.slice(2);
const c=(await WebAssembly.instantiate(readFileSync(wasm),{})).instance.exports;
const records=[],nativeInput=[];
const snapshots=()=>Array.from({length:144},(_,i)=>c.drift_get(i));
function emit(op,args=[]){
 nativeInput.push([op,...args].join(' '));
 if(op===0)c.drift_begin(...args);else c.drift_tick(...args);
 const s=snapshots();records.push(s);
 assert.ok([0,1,2].includes(s[0]));assert.ok(s[1]>=16&&s[1]<96);assert.ok(s[3]>=0&&s[3]<=s[4]);
 assert.equal(s[5],16);assert.equal(s[6],7);assert.equal(s[8],-1);assert.equal(s[16],s.slice(32).filter(t=>t===5||t===6).length);
 assert.ok(s.slice(32).every(v=>v>=0&&v<=6));assert.equal(s[3]+s.slice(32).filter(t=>t===4).length,s[4]);
 assert.ok(s[32]+s[33]+s[34]===6);assert.ok(s.slice(32,48).every(t=>t===2));assert.ok(s.slice(128).every(t=>t===2));
 return s;
}
const begin=(i,untimed=1)=>emit(0,[i===8?0:i,+(i===8),untimed]);
const tick=m=>emit(1,[m]);
for(let i=0;i<9;i++){
 let s=begin(i);assert.equal(s[10],i);assert.ok(s[4]>=4);
 for(let j=0;j<routes[i].win.length;j++){
  s=tick(routes[i].win[j]);assert.equal(s[0],j===routes[i].win.length-1?1:0,'actual course '+i+' step '+j);
 }
 assert.equal(s[3],s[4]);assert.ok(s[7]>0);assert.ok(s[17]>0);
 assert.deepEqual(tick(2),s,'terminal state immutable');
}
for(const [name,path,why,object] of [
 ['stone',routes[8].rockLoss,1,3],['crystal',routes[8].gemLoss,1,4],['crawler',routes[8].crawler,2,null]
]){
 let s=begin(8);for(let i=0;i<path.length;i++){s=tick(path[i]);assert.equal(s[0],i===path.length-1?2:0,name);}
 assert.equal(s[11],why);if(object!==null){assert.equal(s[32+s[1]],object);assert.ok(s[14]>0);}
 assert.equal(s[7],0);assert.deepEqual(tick(4),s);
}
{
 let s=begin(8);const original=s.slice(32);
 for(let i=0;i<216;i++){s=tick(0);assert.equal(s[0],0);}
 assert.equal(s[12],216);assert.deepEqual(s.slice(32),original);assert.equal(s[2],0);
 for(const m of routes[8].win)s=tick(m);
 assert.equal(s[0],1);assert.equal(s[3],s[4]);
}
{
 let seed=0x9477ae23;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};
 for(let j=0;j<140;j++){
  let s=begin(j%9,j%2),moves=s[2],falls=s[14],digs=s[17],pushes=s[15];
  for(let i=0;i<110;i++){
   s=tick([0,1,2,4,8,3,12][rnd()%7]);
   assert.ok(s[2]>=moves&&s[14]>=falls&&s[17]>=digs&&s[15]>=pushes);
   moves=s[2];falls=s[14];digs=s[17];pushes=s[15];
  }
 }
}
const r=spawnSync(native,[],{input:nativeInput.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});
assert.equal(r.status,0,r.stderr);const lines=r.stdout.trim().split('\n');assert.equal(lines.length,records.length);
for(let i=0;i<lines.length;i++)assert.deepEqual(lines[i].split(',').map(Number),records[i],'native/WASM step '+i);
console.log(records.length+' exact native/WASM states × 144 fields, 8 full + short wins, stone and crystal crush, roaming collision, safe idle216 and late win, terminal immutability.');
