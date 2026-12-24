import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {networks} from './fixtures/keyway-archive-networks.mjs';
import {reference,direction,L,R,U,D,A,B,FLOOR,HIGH} from './fixtures/keyway-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm);
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(wasm),{});
let m,s,commands=[],expected=[],finishing=false;
function record(line){commands.push(line);const a=m.snapshot();expected.push(a.join(','));assert.deepEqual(Array.from({length:28},(_,i)=>e.keyway_get(i)),a,'WASM state '+commands.length);}
function begin(i,trial,untimed){m=reference(i,trial,untimed);s=m.s;e.keyway_begin(i,trial,untimed);record('0 '+[i,trial,untimed].join(' '));
 const {net}=m;
 net.rooms.forEach((r,i)=>assert.deepEqual(r,Array.from({length:4},(_,j)=>e.keyway_get(32+i*4+j))));
 net.edges.forEach(([a,b],i)=>assert.deepEqual([a,b,direction(net,a,b)],Array.from({length:3},(_,j)=>e.keyway_get(72+i*3+j))));
 net.keys.forEach((k,i)=>assert.deepEqual(k,Array.from({length:3},(_,j)=>e.keyway_get(104+i*3+j))));
}
function tick(h=0,edge=0){assert.equal(e.keyway_tick(h,edge),m.tick(h,edge));record('1 '+h+' '+edge);}
function until(test,msg,held=0,max=220){for(let i=0;i<max&&!test();i++){if(finishing&&s.phase===1)return;assert.equal(s.phase,0,msg+' early terminal');tick(held,0);}assert.ok(test()||finishing&&s.phase===1,msg);}
function walk(x){until(()=>Math.abs(s.x-x)<=2,'x='+x,s.x<x?R:L,80);}
function settle(){until(()=>s.ground===1,'land');}
function floor(){settle();if(s.y<FLOOR){if(s.y===HIGH&&Math.abs(s.x-78)<=6)walk(64);tick(0,D);until(()=>s.y===FLOOR&&s.ground,'floor');}}
function at(x,y){floor();walk(x);if(y*16!==FLOOR){tick(0,A);until(()=>s.ground&&s.y===y*16,'actual jump to '+y);}}
function collect(){m.net.keys.forEach(([r,x,y],i)=>{if(r===s.room&&!(s.picked&(1<<i))){at(x,y);assert.ok(s.picked&(1<<i),'key physically collected '+i);}});}
function pass(next,allowLoss=false){let d=direction(m.net,s.room,next),old=s.room;
 if(d===L||d===R){floor();for(let i=0;i<80&&s.room===old&&!s.phase;i++)tick(d,0);}
 else{at(d===U?50:78,24);tick(0,d);}
 assert.equal(s.room,next,'entered room '+next);if(!allowLoss)assert.equal(s.phase,0,'legal route continues');
}
function finish(){finishing=true;at(64,m.net.goalY);finishing=false;assert.equal(s.phase,1,'actual physical exit');}
let realJumps=0,revisits=0;
for(let i=0;i<9;i++){
 begin(i,+(i===8),1);
 const x=s.x,y=s.y;tick(0,B);for(let n=0;n<40;n++)tick(R,A);assert.equal(s.x,x);assert.equal(s.y,y);tick(0,B);assert.equal(s.map,0);
 collect();
 if(i===8){
  pass(1);assert.equal(m.funds(),0);assert.equal(s.phase,0,'zero keys but accessible room key');
  collect();const picked=s.picked,opened=s.opened,inventory=m.funds();
  pass(0);assert.equal(s.picked,picked);assert.equal(s.opened,opened);assert.equal(m.funds(),inventory);
  pass(1);collect();assert.equal(s.picked,picked);assert.equal(m.funds(),inventory);pass(0);revisits+=3;
  for(let n=0;n<1400;n++)tick();assert.equal(s.phase,0);
  pass(3);collect();pass(4);collect();finish();
 }else{
  for(const next of m.net.route){const prior=s.opened;pass(next);if(s.opened===prior)revisits++;collect();}
  finish();
 }
 assert.ok(s.jumps>0);realJumps+=s.jumps;assert.ok(s.score>=300);const freeze=m.snapshot();tick(R,A);assert.deepEqual(m.snapshot(),freeze);
 begin(i,+(i===8),0);collect();pass(m.net.decoy,true);assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.score,0);assert.equal(m.funds(),0);
}
assert.ok(realJumps>=20&&revisits>=10);
let seed=0x651;function rng(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>10)%n;}
for(let k=0;k<260;k++){begin(rng(8),+(k%13===0),k%2);for(let i=0;i<80;i++)tick([0,L,R,U,D,L|R][rng(6)],[0,0,0,A,B,U,D][rng(7)]);}
const run=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(run.status,0,run.stderr);const rows=run.stdout.trim().split('\n');assert.equal(rows.length,expected.length);
for(let i=0;i<rows.length;i++)assert.equal(rows[i],expected[i],'native state '+i);
console.log('Keyway: '+rows.length+' native/WASM/independent 28-field states; nine real exits, nine proved resource failures; '+realJumps+' actual jumps, '+revisits+' permanently opened revisits; no key regeneration or time-only failure.');
