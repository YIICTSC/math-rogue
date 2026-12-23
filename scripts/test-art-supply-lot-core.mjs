import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const path=process.argv[2]??'public/arcade/art-supply-lot/core.wasm';
const native=process.argv[3],data=process.env.LOT_WASM_B64?Buffer.from(process.env.LOT_WASM_B64,'base64'):readFileSync(path);
const {module,instance:{exports:core}}=await WebAssembly.instantiate(data);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const codes={'.':0,L:1,R:2,U:4,D:8,A:16,B:32,M:64};
const counts=[[1,3],[2,4],[1,3]],price=[[2,4],[2,3],[1,3]];
let snapshots=0;
const frame=()=>Array.from({length:25},(_,i)=>core.lot_get(i));
function trace(stage,duration,seq){
 core.lot_begin(stage,duration);
 const states=[frame()];
 for(const k of seq){
  if(k==='T')core.lot_timeout();else core.lot_tick(codes[k]);
  states.push(frame());
 }
 if(native){
  const r=spawnSync(native,[String(stage),String(duration),seq],{encoding:'utf8',maxBuffer:8_000_000});
  assert.equal(r.status,0,r.stderr);
  const expect=states.map(s=>s.join(',')).join('\n');
  assert.equal(r.stdout.trim(),expect);
 }
 snapshots+=states.length;
 return states;
}
function solution(stage){
 core.lot_begin(stage,0);const f=frame();
 const options=counts.map((pair,i)=>{
  const found=[];
  for(let a=0;a<12;a++)for(let b=0;b<12;b++)if(a*pair[0]+b*pair[1]===f[16+i])found.push([a,b]);
  return found;
 });
 for(const a of options[0])for(const b of options[1])for(const c of options[2]){
  const vals=[a,b,c];
  if(vals.flat().reduce((x,y)=>x+y,0)>f[6]||vals.reduce((acc,k,i)=>acc+k[0]*price[i][0]+k[1]*price[i][1],0)>f[4])continue;
  return vals.map(k=>'L'+'A'.repeat(k[0])+'R'+'A'.repeat(k[1])+'D').join('')+'A';
 }
 assert.fail('No certificate for '+stage);
}
for(let i=0;i<10;i++){
 const s=solution(i),end=trace(i,0,s).at(-1);
 assert.equal(end[0],1);assert.equal(end[1],i);assert.ok(end[12]>=200);
 assert.deepEqual(end.slice(13,16),end.slice(16,19));
 if(i===0)console.log('short certificate',s);
}
const refund=trace(0,0,'RAB');assert.equal(refund[2][4],refund[0][4]-4);assert.equal(refund[3][4],refund[0][4]);assert.equal(refund[3][13],0);assert.equal(refund[3][20],0);
assert.deepEqual(trace(0,0,'UAAA').at(-1).slice(0,1),[3]);
assert.equal(trace(0,780,'.'.repeat(779)).at(-1)[0],0);
assert.equal(trace(0,780,'.'.repeat(780)).at(-1)[0],2);
assert.equal(trace(0,0,'.'.repeat(1320)+solution(0)).at(-1)[0],1);
assert.equal(trace(0,0,'.'.repeat(801)+'T').at(-1)[0],2);
const pause=trace(0,4,'M....AM....');assert.equal(pause[6][4],pause[0][4]);assert.equal(pause[11][0],2);
for(let run=0,seed=2017;run<70;run++){
 const seq=Array.from({length:333},()=>{seed=(Math.imul(1103515245,seed)+12345)|0;return 'LRUDAB....M'[(seed>>>18)%11];}).join('');
 for(const v of trace(run%10,run%3?0:80,seq)){assert.ok(v[4]>=0&&v[5]<=v[6]&&v[7]<=3);assert.ok(v.slice(19).every(k=>k>=0));}
}
console.log('Art Supply Lot: '+snapshots+' '+(native?'native/WASM identical':'WASM')+' frames; sha256 '+createHash('sha256').update(data).digest('hex'));
