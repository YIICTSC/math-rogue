import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {routes} from './fixtures/prism-cargo-routes.mjs';
const [native,wasm]=process.argv.slice(2);
const c=(await WebAssembly.instantiate(readFileSync(wasm),{})).instance.exports;
const records=[],nativeInput=[];
function emit(op,args){
 nativeInput.push([op,...args].join(' '));if(op===0)c.prism_begin(...args);else c.prism_step(...args);
 const s=Array.from({length:272},(_,i)=>c.prism_get(i));records.push(s);
 const grid=s.slice(32,144),trace=s.slice(160,272);
 assert.ok([0,1,2].includes(s[0]));assert.ok(s[1]>16&&s[1]<96);assert.ok(s[2]>=0&&s[2]<4);
 assert.equal(s[7],16);assert.equal(s[8],7);assert.equal(s[10],-1);
 assert.equal(s[5],grid.filter(v=>v===3).length);assert.equal(s[20],grid.filter(v=>v===4).length);
 assert.equal(s[5]+s[20],s[6],'cargo is conserved');
 assert.ok(s[17]<=448&&trace.every(v=>v>=0&&v<16));assert.ok(grid.every(v=>v>=0&&v<=8));
 assert.ok(grid.slice(0,16).concat(grid.slice(96)).every(v=>v===1));
 return s;
}
const begin=(i,untimed=1)=>emit(0,[i===8?0:i,+(i===8),untimed]),press=k=>emit(1,[k]);
for(let i=0;i<9;i++){
 let s=begin(i);assert.equal(s[12],i);
 for(let j=0;j<routes[i].win.length;j++){
  s=press(routes[i].win[j]);assert.equal(s[0],j===routes[i].win.length-1?1:0,'actual course '+i+' step '+j);
 }
 assert.equal(s[5],s[6]);assert.ok(s[9]>0);assert.ok(s[19]>=s[6]);
 if(i===6)assert.equal(s[19],2);if(i===7)assert.equal(s[19],4);
 assert.deepEqual(press(16),s,'terminal state immutable');
}
{
 let s=begin(8);
 for(const k of routes[8].win.slice(0,7))s=press(k);
 assert.equal(s[2],2);assert.equal(s[5],0);const grid=s.slice(32,144);
 s=press(32);assert.equal(s[18],1);assert.equal(s[16],1);assert.equal(s[4],0);assert.equal(s[5],0);assert.deepEqual(s.slice(32,144),grid);
 assert.ok(s[17]>0&&s.slice(160).some(x=>x>0));s=press(32);assert.equal(s[18],0);assert.equal(s[17],0);
 s=press(16);assert.equal(s[18],0);assert.equal(s[16],1);assert.equal(s[4],1);assert.equal(s[5],1);assert.equal(s[15],1);
 assert.equal(s[32+3*16+8],3);
 for(const k of routes[8].win.slice(8))s=press(k);
 assert.equal(s[0],1);
}
{
 let s=begin(1);
 for(const k of routes[1].win.slice(0,7))s=press(k);
 assert.equal(s[4],1);assert.equal(s[5],0);assert.equal(s[32+4*16+8],4);
 s=press(16);assert.equal(s[4],2);assert.equal(s[5],1);assert.equal(s[32+4*16+9],3);
}
{
 let s=begin(8);for(let i=0;i<routes[8].loss.length;i++){s=press(routes[8].loss[i]);assert.equal(s[0],i===routes[8].loss.length-1?2:0);}
 assert.equal(s[13],1);assert.equal(s[32+s[1]],2);assert.equal(s[9],0);assert.deepEqual(press(2),s);
}
let seed=0x37f5c9bd;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};
for(let j=0;j<140;j++){
 let old=begin(j%9,j%2);
 for(let i=0;i<105;i++){
  const k=[0,1,2,4,8,16,32,3,12,48][rnd()%10],s=press(k);
  assert.ok(s[3]>=old[3]&&s[4]>=old[4]&&s[5]>=old[5]&&s[15]>=old[15]&&s[19]>=old[19]);
  if(old[0])assert.deepEqual(s,old);
  else if(k===32){assert.deepEqual(s.slice(32,144),old.slice(32,144));assert.equal(s[4],old[4]);assert.equal(s[5],old[5]);}
  old=s;
 }
}
const r=spawnSync(native,[],{input:nativeInput.join('\n')+'\n',encoding:'utf8',maxBuffer:96*1024*1024});
assert.equal(r.status,0,r.stderr);const lines=r.stdout.trim().split('\n');assert.equal(lines.length,records.length);
for(let i=0;i<lines.length;i++)assert.deepEqual(lines[i].split(',').map(Number),records[i],'native/WASM step '+i);
console.log(records.length+' exact native/WASM states × 272 fields, 8 full + short clears, true canal fall, preview no mutation, reflected cargo, multi-pulse + two-bend chain, immutable terminal state.');
