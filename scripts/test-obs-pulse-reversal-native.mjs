import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pulseShortPath,pulseShortFinish,pulseFullPaths,pulseFullAges,pulseFullScores} from './fixtures/obs-pulse-reversal-rush-driver.mjs';
const args=process.argv.slice(2),nativeOnly=args[0]==='--native-only',wasm=nativeOnly?null:args[0],native=nativeOnly?args[1]:args[1];
assert(native);
const commands=[],cases=[];
function begin(stage,seed,short,label){const start=commands.length;commands.push([0,stage,seed,short]);const item={label,start,stage,seed,short};cases.push(item);return item;}
function step(k=0){commands.push([1,k,0,0]);}
function steps(n,edges=[]){for(let i=0;i<n;i++)step(edges.includes(i)?16:0);}
function stop(){commands.push([2,0,0,0]);}
let t=begin(0,0,1,'slots');step(16);step(16);step(16);steps(30);step(16);t.end=commands.length;
t=begin(0,0,1,'boundary');steps(45);t.end=commands.length;
t=begin(0,1,1,'mirror-boundary');steps(45);t.end=commands.length;
for(const seed of [0,1]){t=begin(0,seed,1,'short-win-'+seed);steps(pulseShortFinish,pulseShortPath);steps(20,[0,2]);t.end=commands.length;}
t=begin(0,0,1,'damage-loss');steps(300);t.end=commands.length;
t=begin(0,0,1,'quota-loss');steps(400,[0]);t.end=commands.length;
t=begin(0,0,1,'host-cut');steps(20,[15]);stop();steps(100,[0,5]);t.end=commands.length;
for(let i=0;i<8;i++){t=begin(i,0,0,'full-'+i);steps(pulseFullAges[i],pulseFullPaths[i]);steps(20,[0,3,6]);t.end=commands.length;}
let rng=151;
for(let run=0;run<24;run++){t=begin(run%8,run&1,run%3===0?'1':0,'random-'+run);for(let i=0;i<650;i++){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;step((rng>>>0)%7===0?16:0);}t.end=commands.length;}
const input=commands.map(x=>x.join(' ')).join('\n')+'\n';
const result=spawnSync(native,{input,encoding:'utf8',maxBuffer:64*1024*1024});assert.equal(result.status,0,result.stderr);
const lines=result.stdout.trim().split('\n');assert.equal(lines.length,commands.length);
const rows=lines.map(line=>line.split(' ').map(Number));
for(let i=0;i<rows.length;i++){
 const [ret,...v]=rows[i];assert.equal(v.length,92);assert(v.every(Number.isInteger));assert(v[4]>=13&&v[4]<=51);assert([-1,0,1].includes(v[5]));assert(v[12]>=0&&v[12]<=2);
 assert.equal(v[12],v[24]+v[27]);assert(v[6]<=v[7]);assert(v[8]>=0&&v[8]<=3);assert(v[14]>=0);
 if(i&&commands[i][0]===1){
   const prev=rows[i-1].slice(1);
   assert.equal(ret,v[0]);
   if(prev[0])assert.deepEqual(v,prev,'terminal state immutable');
   else{
     assert.equal(v[3],prev[3]+1);
     assert(v[6]>=prev[6]);assert(v[8]<=prev[8]);assert(v[10]>=prev[10]);assert(v[11]>=prev[11]);
     if(commands[i][1]&16){
      if(prev[12]===2){assert.equal(v[10],prev[10]);assert.equal(v[11],prev[11]+1);if(v[4]!==13&&v[4]!==51)assert.equal(v[5],prev[5],'full slot never reverses');}
      else{assert.equal(v[10],prev[10]+1);assert.equal(v[20],prev[4],'accepted signal comes from old position');assert.equal(v[11],prev[11]);}
     }
   }
 }
}
const get=label=>{const c=cases.find(x=>x.label===label);assert(c);return rows.slice(c.start,c.end).map(r=>r.slice(1));};
const end=label=>get(label).at(-1);
const slots=get('slots');assert.equal(slots[1][10],1);assert.equal(slots[2][10],2);assert.equal(slots[3][11],1);assert.equal(slots[3][5],slots[2][5]);assert.equal(slots.at(-1)[10],3);
assert.deepEqual(end('boundary').slice(4,6),[13,0]);assert.deepEqual(end('mirror-boundary').slice(4,6),[51,0]);
for(const s of [0,1]){const v=end('short-win-'+s);assert.equal(v[0],1);assert.equal(v[3],pulseShortFinish);assert.equal(v[6],2);assert.equal(v[8],3);assert.equal(v[9],290);}
assert.deepEqual([end('damage-loss')[0],end('damage-loss')[17],end('damage-loss')[8]],[2,1,0]);
assert.deepEqual([end('quota-loss')[0],end('quota-loss')[17]],[2,2]);
assert.deepEqual([end('host-cut')[0],end('host-cut')[17]],[3,3]);
const full=[];
for(let i=0;i<8;i++){const v=end('full-'+i);assert.equal(v[0],1);assert.equal(v[3],pulseFullAges[i]);assert.equal(v[9],pulseFullScores[i]);assert.equal(v[6],v[7]);full.push([i+1,v[3],v[6],v[8],v[9]]);}
for(let i=0;i<24;i++)assert([1,2].includes(end('random-'+i)[0]),'autonomous short/course ends by actual events');
if(!nativeOnly){
 const bytes=await readFile(wasm),{instance:{exports:e}}=await WebAssembly.instantiate(bytes);
 for(let i=0;i<commands.length;i++){
  const [op,a,b,c]=commands[i];const ret=op===0?(e.pulse_begin(a,b,c),0):op===1?e.pulse_step(a):(e.pulse_end(),0);
  const line=[ret,...Array.from({length:92},(_,f)=>e.pulse_get(f))].join(' ');
  assert.equal(line,lines[i],'native/WASM exact state at operation '+i);
 }
 console.log('WASM SHA256',createHash('sha256').update(bytes).digest('hex'));
}
console.log('PASS '+(nativeOnly?'native': 'native/WASM identical')+' '+rows.length+' operations ×92 state fields; paired slots atomic/full refusal, two symmetric short wins, damage and quota loss, host-cut freeze, eight actual full clears '+JSON.stringify(full)+', randomized terminal and invariant traces.');
