import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [native,wasm,source,license]=process.argv.slice(2);
const upstream=readFileSync(source,'utf8').split('\n');
assert(upstream.slice(392,399).join('\n').includes('abs(poops[i].x - my.x) <= 8'));
assert(upstream.slice(442,450).join('\n').includes('if(poops[i].visible)'));
for(const dest of ['vendor/inajob-poop-panic','public/arcade/poop-panic-puddle-park'])assert.deepEqual(readFileSync(dest+'/COPYING.txt'),readFileSync(license));
const module=new WebAssembly.Module(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const w=new WebAssembly.Instance(module).exports,tape=[],results=[];
const get=i=>w.cp_get(i);
const item=i=>Array.from({length:4},(_,j)=>w.cp_item(i,j));
const live=()=>Array.from({length:get(7)},(_,i)=>item(i)).filter(a=>a[3]===1);
const liveDistance=([x,y])=>Math.max(Math.abs(x-get(1)),Math.abs(y-get(2)));
function send(op,a=0,b=0){
 tape.push([op,a,b].join(' '));
 if(op==='N'){const value=w.cp_near(a,b);results.push(String(value));return value;}
 if(op==='B')w.cp_begin(a,b);else if(op==='T')w.cp_tick(a);
 results.push([...Array.from({length:24},(_,i)=>get(i)),...Array.from({length:get(7)},(_,i)=>item(i)).flat()].join(' '));
}
let boundaries=0;
for(let x=-12;x<=12;x++)for(let y=-12;y<=12;y++){
 assert.equal(send('N',x,y),Number(Math.abs(x)<=8&&Math.abs(y)<=8));++boundaries;
}
send('B',0,1);assert.deepEqual([get(1),get(2),get(4),get(5),get(6),get(20)],[63,39,540,7,7,10]);
for(let i=0;i<50;++i)send('T',0);assert.equal(get(8),2);assert.equal(get(11),0);assert.equal(get(10),0);
for(let i=50;i<540&&!get(0);i++)send('T',0);
assert.equal(get(0),2);assert.equal(get(3),327);assert.equal(get(9),0);assert.equal(get(11),0);
send('B',0,1);for(let i=0;!get(0)&&i<540;i++)send('T',2);
assert.equal(get(0),2);assert.equal(get(1),120);assert(get(10)>0);assert.equal(get(9),0);assert.equal(get(11),0,'walking alone does not qualify');
const signatures=new Set();
function complete(level,short,avoid=false){
 send('B',level,short);let emptyRunning=0;
 for(let i=0;i<1500&&!get(0);i++){
  const point=live().sort((a,b)=>liveDistance(a)-liveDistance(b))[0], oldCount=get(9);
  let mask=0;
  if(point){
   const [x,y]=point, dx=x-get(1),dy=y-get(2);
   mask=(dx<0?1:dx>0?2:0)|(dy<0?4:dy>0?8:0);
  } else ++emptyRunning;
  send('T',avoid&&i>34?2:mask);
  assert.equal(get(8),live().length);
  assert.equal(get(7),get(8)+get(9),'each item is either pending or actually cleared');
  if(get(9)>oldCount){
   assert(Math.abs(get(13)-get(1))<=8&&Math.abs(get(14)-get(2))<=8);
   assert.equal(get(11),1);
  }
 }
 assert(get(0)>0);assert(emptyRunning>0);
 if(avoid){assert.notEqual(get(0),1);assert.equal(get(11),1);}
 else{
  assert.equal(get(0),1);assert.equal(get(3),get(4));assert(get(9)>=get(5));assert(get(17)<get(6));
  signatures.add(Array.from({length:get(7)},(_,i)=>item(i).slice(0,2).join(',')).join(';'));
  const last=get(3);send('T',15);assert.equal(get(3),last,'no callback/action repeats after end');
 }
}
complete(0,1);complete(0,1,true);
for(let level=0;level<6;level++)complete(level,0);
assert.equal(signatures.size,7,'all six new authored schedules and the independent trial differ');
const proc=spawnSync(native,{input:tape.join('\n')+'\n',encoding:'utf8',maxBuffer:12*1024*1024});
assert.equal(proc.status,0,proc.stderr);assert.deepEqual(proc.stdout.trimEnd().split('\n').map(s=>s.trimEnd()),results);
console.log('PASS',boundaries,'proximal rule boundaries, 6 full wins and 1 short win, idle/movement-only and qualified losses;',results.length,'native/WASM frames match');
