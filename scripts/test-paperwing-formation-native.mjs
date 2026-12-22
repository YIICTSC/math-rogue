import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [binary,path]=process.argv.slice(2);
const mod=await WebAssembly.compile(await readFile(path));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {wing_begin,wing_tick,wing_get:n}=new WebAssembly.Instance(mod).exports;
const steps=[],seen=[];
const mark=()=>seen.push(Array.from({length:32},(_,i)=>n(i)).join(' '));
function begin(stage,trial,host){steps.push('b '+stage+' '+trial+' '+host);wing_begin(stage,trial,host);mark();}
function tick(mask=0,edge=0,count=1){for(let i=0;i<count;i++){const e=i===0?edge:0;steps.push('t '+mask+' '+e);wing_tick(mask,e);mark();}}
function direction(){
 const d=n(20)-n(9);
 return Math.abs(d)>21?(d>0?2:1):0;
}
function clearArch(){
 const expect=n(3)+1,stock=n(4);
 for(let i=0;i<220&&n(3)<expect&&!n(0);i++){
  const y=n(10),ay=n(21)*8,dy=n(22),aim=direction();
  const forward=dy>0?8:4,reverse=dy>0?4:8;
  const otherSide=dy<0?y<ay:y>ay;
  tick((aim||n(19)<16?0:forward)|aim|(otherSide?reverse:0));
 }
 assert.equal(n(3),expect);
 assert.equal(n(4),stock);
 assert.equal(n(26),16);
 assert.equal(n(27),3);assert.equal(n(28),3);
}
function movePastWithoutFormation(){
 const g=n(3),s=n(4);
 for(let i=0;i<180&&n(4)===s&&!n(0);i++){
  const dy=n(22),otherSide=dy<0?n(10)<n(21)*8:n(10)>n(21)*8;
  // Move decisively back to the far side before recrossing after a miss.
  const reverse=dy>0?4:8,forward=dy>0?8:4;
  let aim=direction();
  if(otherSide){tick(aim|reverse,0,14);aim=direction();}
  tick(aim||forward);
 }
 assert.equal(n(3),g);assert.equal(n(4),s-1);assert.equal(n(25),2);assert(n(26)<16);
}

for(let c=0;c<8;c++){
 begin(c,0,0);tick(0,48);
 assert.equal(n(17),3);assert(n(8)>0);
 for(let g=0;g<3;g++)clearArch();
 assert.equal(n(0),1);assert(n(2)<250);
}
begin(0,1,0);tick(0,48);while(n(2)<361&&!n(0))tick();
assert.equal(n(0),3);assert.equal(n(2),360);assert.equal(n(3),0);
assert.equal(n(26),0,'stationary formation is not a photo');
begin(0,1,1);tick(0,48);tick(0,0,1550);
assert.equal(n(0),0);assert.equal(n(8),-1);assert.equal(n(19),16);assert.equal(n(3),0);
clearArch();clearArch();assert.equal(n(0),1);
begin(0,1,1);tick(0,16);movePastWithoutFormation();
assert.equal(n(27),1);assert.equal(n(28),1,'one recruited wing cannot complete a frame');
begin(0,1,1);tick(0,48);tick(0,0,65);
assert.equal(n(19),16);tick(0,32);assert.equal(n(19),0);
movePastWithoutFormation();assert.equal(n(27),1);assert.equal(n(28),1);
begin(0,1,1);for(let i=0;i<3;i++)movePastWithoutFormation();
assert.equal(n(0),2);assert.equal(n(8),-1);
for(let i=0;i<22;i++){
 begin(i%8,i%2,i%3===0?1:0);let s=(i+1)*613;
 for(let j=0;j<460;j++){s=(Math.imul(s,1103515245)+12345)>>>0;tick((s>>>4)&15,j%53===0?(s>>>11)&48:0);}
}
const run=spawnSync(binary,[],{input:steps.join('\n')+'\n',encoding:'utf8',maxBuffer:12*1024*1024});
assert.equal(run.status,0,run.stderr);
assert.deepEqual(run.stdout.trim().split('\n'),seen);
console.log('Paperwing Formation native==WASM '+seen.length+' states; eight authored courses, native crossing/contact, single-wing refusal, broken lock rejection, genuine no-timer terminal, natural timed and retake losses.');
