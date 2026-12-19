import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const [native,wasm,oracle,upstream]=process.argv.slice(2);
assert(native&&wasm&&oracle,'provide native harness, portable binary and independent native trig reference');
const module=new WebAssembly.Module(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const r=new WebAssembly.Instance(module).exports;
const read=i=>r.ar_get(i),all=(n,k)=>Array.from({length:n},(_,i)=>k(i));
const rows=[],commands=[];
function send(c,a,b){
 commands.push(`${c}${a} ${b}`);
 if(c==='r')r.ar_start(a,b);
 if(c==='t')r.ar_step(a,b);
 rows.push((c==='c'?[r.ar_component(a,b,0),r.ar_component(a,b,1)]:all(14,read)).join(',')+',');
}
const tick=(n,k,dt=30)=>{for(let i=0;i<n;i++)send('t',k,dt);};
function oracleRun(path){
 const p=spawnSync(path,{encoding:'utf8',input:commands.join('\n')+'\n',maxBuffer:20_000_000,timeout:20000});
 assert.equal(p.status,0,p.stderr);
 const a=p.stdout.trim().split('\n');assert.equal(a.length,rows.length);return a;
}
const L=1,R=2,A=4,B=8,U=16,D=32;
send('r',0,0);assert.equal(read(13),6);
const x0=read(0);
tick(20,A);assert(read(0)>x0);assert(read(3)>0);
const moving=read(3);tick(8,0);assert(read(3)<moving&&read(3)>0);
tick(50,B);assert(read(3)<0,'source B accelerates into reverse after braking');
const angle=read(2);tick(5,L);assert(read(2)<angle);tick(5,R);assert.equal(read(2),angle);
tick(1,U);assert.equal(read(7),1);const frozen=read(5);tick(10,L);assert.equal(read(5),frozen);
tick(1,A);assert.equal(read(7),0);tick(1,0);tick(1,U);tick(1,D);assert.equal(read(7),5);
send('r',0,0);
tick(126,A);assert(read(4),'driving away from the authored road registers off road');assert(read(3)<(2.2*65536),'original off-road speed penalty is active');
assert(read(0)<=640*65536,'outer fence keeps the car within the map');
send('r',0,1);
tick(32,A);assert.equal(read(9),1,'first checkpoint on the real full course');
tick(6,A|L);tick(24,A);
assert.equal(read(7),4,'representative Rush drive is actual steering and hits its second checkpoint');
assert.equal(read(9),2);
const trialTime=read(12);
const trackResults=[];
function finishCourse(i){
 send('r',i,0);
 const target=r.ar_route(i,-1,0)*r.ar_route(i,-1,3);
 let frames=0;
 for(;frames<4000&&read(7)===0;frames++){
   const n=read(8),dx=r.ar_route(i,n,0)-read(0)/65536,dy=r.ar_route(i,n,1)-read(1)/65536;
   const wanted=Math.atan2(dx,-dy),base=read(2)/1e6;
   let error=wanted-base;while(error>Math.PI)error-=Math.PI*2;while(error< -Math.PI)error+=Math.PI*2;
   const speed=read(3)/65536,dist=Math.hypot(dx,dy);
   const steer=error>.064?R:error<-.064?L:0;
   const limit=Math.abs(error)>.55?1.15:dist<61?2.1:dist<100?3.0:4.4;
   const pedal=speed>limit+.32?B:speed<limit?A:0;
   tick(1,steer|pedal);
 }
 assert.equal(read(7),4,`course ${i+1} did not finish within normal physics: ${frames} frames; gates ${read(9)}/${target}`);
 assert.equal(read(9),target);assert.equal(read(10),r.ar_route(i,-1,3));assert(read(11)>0);
 trackResults.push({route:i+1,checkpoints:read(9),ms:read(12)});
}
for(let id=0;id<6;id++)finishCourse(id);
// Vehicle vectors across the entire valid arc, signed speeds, and turn-wrap boundaries.
let rng=10901;
for(let i=0;i<4096;i++){
 rng=(Math.imul(rng,1664525)+1013904223)>>>0;
 const angle=rng%411776;
 rng=(Math.imul(rng,1664525)+1013904223)>>>0;
 send('c',rng%458753-131072,angle);
}
for(let s=0;s<18;s++){
 send('r',s%6,s&1);
 for(let j=0;j<40;j++){
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  tick(1,(rng>>>25)&63,16+(rng%35));
 }
}
const n=oracleRun(native);for(let i=0;i<rows.length;i++)assert.equal(rows[i],n[i],commands[i]+' at '+i);
const o=oracleRun(oracle);let maxVector=0,maxPosition=0;
for(let i=0;i<rows.length;i++){
 const a=rows[i].split(',').slice(0,-1).map(Number),b=o[i].split(',').slice(0,-1).map(Number);
 if(commands[i].startsWith('c')){
  maxVector=Math.max(maxVector,Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
 }else{
  maxPosition=Math.max(maxPosition,Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
  assert.deepEqual(a.slice(2),b.slice(2),commands[i]+' meaningful state against independent trig on row '+i);
 }
}
assert(maxVector<=1&&maxPosition<=12,`desktop trig reference outside Q16 tolerance: ${maxVector}; ${maxPosition}`);
if(upstream){
 const meta=JSON.parse(readFileSync('vendor/ardu-racer/UPSTREAM.json','utf8'));
 const code=readFileSync(join(upstream,meta.source.path),'utf8').split('\n');
 for(const [path,[lo,hi]] of Object.entries(meta.source.excerpts))
  assert.equal(readFileSync('vendor/ardu-racer/'+path,'utf8'),code.slice(lo-1,hi).join('\n')+'\n');
 console.log('PASS all 3 byte-exact upstream vehicle excerpts (private reference location only)');
}
console.log('PASS source vehicle, all six courses, true steering trial '+trialTime+' ms, '+rows.length+' native/WASM states, independent vectors/positions max Q16 '+maxVector+'/'+maxPosition);
console.log(JSON.stringify(trackResults));
