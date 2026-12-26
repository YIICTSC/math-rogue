import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {HoistReference,planHoist,castAt,FIELDS,ray} from './fixtures/specimen-hoist-reference.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);
const {instance,module}=await WebAssembly.instantiate(readFileSync(wasm),{});assert.deepEqual(WebAssembly.Module.imports(module),[]);
const c=instance.exports,cmds=[],expect=[],reports=[];let ref,budget,prior;
const snap=()=>[...FIELDS.map((_,i)=>c.hoist_get(i)),...Array.from({length:32},(_,i)=>c.hoist_sample(Math.floor(i/4),i%4))];
function record(){
 const s=ref.snapshot(),r=snap();assert.deepEqual(r,s,'real WASM vs independent geometric rules at '+cmds.at(-1));
 assert.equal(ref.tries+ref.starts,budget);assert(ref.energy>=0&&ref.starts>=ref.hits);
 assert.equal(ref.samples.filter(x=>x[3]===1).length,+(ref.load>=0));assert.equal(ref.returned,ref.samples.filter(x=>x[3]===2&&x[2]!==3).length);
 assert.equal(ref.heavy,ref.samples.filter(x=>x[3]===2&&x[2]===1).length);
 assert.equal(ref.credit,ref.samples.filter(x=>x[3]===2).reduce((a,x)=>a+[3,6,4,0][x[2]],0));
 if(prior){if(ref.credit>prior.credit){assert.equal(ref.reach,0);assert.equal(ref.motion,0);assert(prior.load>=0);}
  if(prior.motion===2&&prior.load>=0&&ref.motion===2){const drop=prior.reach-ref.reach;assert(drop>=0&&drop<=[2,1,1,1][prior.samples[prior.load][2]]);assert.equal(ref.load,prior.load);}
  if(prior.motion===1&&ref.load>=0&&prior.load<0){const picked=ref.samples[ref.load],r0=[2,3,2,3][picked[2]]*16;
   assert((ref.px-picked[0]*16)**2+(ref.py-picked[1]*16)**2<=r0*r0);
   for(let h=prior.reach+1;h<ref.reach;h++){const [px,py]=ray(ref.locked,h);
    assert(!prior.samples.some(q=>q[3]===0&&(px-q[0]*16)**2+(py-q[1]*16)**2<=([2,3,2,3][q[2]]*16)**2),'earliest actual intersection');}
  }
 }
 if(ref.phase===1)assert(ref.returned>=ref.need&&ref.credit>=ref.goal&&ref.heavy>=ref.heavyneed&&ref.returned>ref.heavy&&!ref.motion&&!ref.reach);
 if(ref.phase===2)assert(ref.reason===4||(!ref.motion&&(!ref.energy||!ref.tries)));
 prior=ref.clone();expect.push(s.join(' '));
}
function start(t,s,v){prior=null;ref=new HoistReference(t,s,v);budget=ref.tries;c.hoist_begin(t,s,v);cmds.push('0 '+t+' '+s+' '+v);record();}
function tick(m=0,stop=0){ref.tick(m,stop);c.hoist_tick(m,stop);cmds.push('1 '+m+' '+stop+' 0');record();}
function replay(cmd){for(const [m,n] of cmd)for(let k=0;k<n;k++)tick(m);}
function terminal(){const s=snap();for(const m of [0,16,32,1,2,8,63]){tick(m);assert.deepEqual(snap(),s);}}
for(let t=0;t<=1;t++)for(let v=0;v<8;v++){
 const win=planHoist(t,v,v),loss=planHoist(t,v,v,{lose:true});assert(win.phase===1&&loss.phase===2);
 start(t,v,v);replay(win.commands);assert.deepEqual(snap(),win.state);terminal();
 reports.push({trial:t,stage:v,age:win.age,credit:win.credit,returned:win.returned,heavy:win.heavy,score:win.score});
 if(t)assert(win.age<1200,'short path within 20 seconds');
 start(t,v,v);replay(loss.commands);assert.equal(ref.phase,2);assert.equal(ref.reason,1);assert.equal(ref.credit,0);assert.equal(ref.aborts,budget);terminal();
}
const exhaust=planHoist(1,0,0,{exhaust:true});start(1,0,0);replay(exhaust.commands);assert(ref.reason===2&&ref.energy===0&&ref.tries>0);terminal();
const late=planHoist(1,0,0,{late:1600});start(1,0,0);replay(late.commands);assert.equal(ref.phase,1);assert(ref.age>1600);terminal();
start(1,0,0);for(let i=0;i<1500;i++)tick();assert.equal(ref.starts,0);assert.equal(ref.credit,0);assert.equal(ref.phase,0);tick(0,1);assert.equal(ref.phase,3);terminal();
start(1,0,0);tick(16);tick(0,2);assert.equal(ref.phase,2);assert.equal(ref.reason,4);terminal();
let loads=[0,0,0,0],rates=[[],[],[],[]],blocked=0,empty=0;
for(let t=0;t<=1;t++)for(let v=0;v<8;v++)for(let a=-12;a<=12;a+=2){
 const p=castAt(new HoistReference(t,v,v),a,{partial:true});
 if(!p)continue;start(t,v,v);replay(p.commands);
 if(ref.load>=0){const k=ref.samples[ref.load][2];loads[k]++;const reach=ref.reach,oldCredit=ref.credit;
  const before=ref.reelticks;while(ref.motion&&!ref.phase)tick();
  const ticks=ref.reelticks-before;rates[k].push([reach,ticks]);
  assert.equal(ticks,[Math.ceil(reach/2),reach*2,reach,reach*3][k]);
  if(k===3&&ref.samples.some(q=>q[2]===2&&q[3]===0))blocked++;
  assert.equal(ref.credit,oldCredit+[3,6,4,0][k]);
 }else empty++;
}
assert(loads.every(x=>x>0)&&blocked>0&&empty>0,'all sample classes/blocked and empty rays');
let rng=0xdec12745;
function random(){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0;}
for(let i=0;i<40;i++){start(i%2,i%8,(i*5)%8);for(let j=0;j<250;j++){tick([0,0,0,16,32,48,1,2,63][random()%9],j===249&&i%7===0?1:0);}}
const p=spawnSync(native,[],{input:cmds.join('\n')+'\n',encoding:'utf8',maxBuffer:128*1024*1024});
assert.equal(p.status,0,p.stderr);const lines=p.stdout.trimEnd().split('\n');assert.equal(lines.length,expect.length);for(let i=0;i<lines.length;i++)assert.equal(lines[i].trimEnd(),expect[i],'native/WASM/reference '+i);
console.log('PASS native/WASM independent ray reference',expect.length,'transitions ×',FIELDS.length+32,'fields');
console.log('PASS full8/short8 true win+loss, two inert energy failure, actual first hit and return rates, abort, idle, hostcut, late true win',JSON.stringify({reports,exhaust,late:{age:late.age},loads,blocked,empty,rateWitness:rates.map(a=>a[0])}));
