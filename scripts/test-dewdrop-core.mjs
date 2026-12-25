import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {dewState,winDew,loseDew} from './fixtures/dewdrop-colony-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native);
const e=wasm?(await WebAssembly.instantiate(await readFile(wasm),{})).instance.exports:null;
const proc=spawn(native,[],{stdio:['pipe','pipe','inherit']});
const lines=createInterface({input:proc.stdout})[Symbol.asyncIterator]();
const exit=new Promise((resolve,reject)=>{proc.on('exit',resolve);proc.on('error',reject);});
let s,rows=0,boards=new Set(),observed={damage:0,splits:0,merged:0,rejected:0,absorbed:0};
function wasmRow(){return [...Array.from({length:32},(_,i)=>e.dew_get(i)),...Array.from({length:96},(_,i)=>e.dew_get(100+i))];}
function bounds(a){
 const r=Math.ceil(Math.sqrt(a.mass))*16;
 assert.equal(a.radius*16,r);assert.equal(a.total,a.initialTotal);assert.equal(a.remaining,a.drops.filter(o=>o.mass).length);
 assert.equal(a.total,a.mass+a.drops.reduce((n,o)=>n+o.mass,0));assert.equal(a.left,-1);
 assert.ok(a.mass===0||a.x>=r&&a.x<=96*16-r&&a.y>=r&&a.y<=56*16-r);
 for(const o of a.drops.filter(o=>o.mass>0)){
  const rad=Math.ceil(Math.sqrt(o.mass))*16;
  assert.ok(o.x>=rad&&o.x<=96*16-rad&&o.y>=rad&&o.y<=56*16-rad,'physical drop bounds');
  assert.ok(o.dx>=-1&&o.dx<=1&&o.dy>=-1&&o.dy<=1&&o.settle>=0);
 }
 if(a.phase===1){assert.equal(a.remaining,0);assert.equal(a.mass,a.initialTotal);assert.ok(a.splits>0&&a.absorbed>0&&a.score>0);}
 if(a.phase===2){assert.equal(a.mass,0);assert.equal(a.score,0);assert.ok(a.damage>0);}
}
async function row(line){
 proc.stdin.write(line+'\n');const p=await lines.next();assert.ok(!p.done,'native row missing');
 const a=p.value.split(',').map(Number);rows++;if(e)assert.deepEqual(a,wasmRow(),'native/WASM state '+rows);const state=dewState(a);bounds(state);return state;
}
async function begin(i,trial,host){if(e)e.dew_begin(i,trial,host);s=await row('0 '+[i,trial,host].join(' '));assert.equal(s.age,0);assert.equal(s.mode,0);assert.equal(s.mass,s.initialMass);
 boards.add(s.drops.map(d=>[d.mass,d.x,d.y].join(':')).join(','));
 const largest=Math.max(...s.drops.map(d=>d.mass));assert.ok(largest>s.initialTotal-largest,'genuine split required');
 return s;
}
async function tick(held=0,edge=0){const old=s;if(e)e.dew_tick(held,edge);s=await row('1 '+held+' '+edge);
 if(old.phase){assert.deepEqual(s,old,'terminal frozen');return s;}
 assert.equal(s.age,old.age+1);
 const delta=k=>s[k]-old[k];assert.ok(delta('splits')>=0&&delta('absorbed')>=0&&delta('merged')>=0&&delta('damage')>=0);
 assert.equal(s.remaining,old.remaining+delta('splits')-delta('merged')-delta('absorbed'),'each real split creates exactly one droplet');
 if(s.mode){assert.equal(s.mass,old.mass);assert.equal(s.x,old.x);assert.equal(s.y,old.y);assert.equal(delta('damage'),0);assert.equal(delta('absorbed'),0);}
 if(delta('splits')){assert.equal(delta('splits'),1);assert.ok(old.pulseLife>0||delta('emitted')>0);assert.equal(s.mode,1);}
 for(const k of Object.keys(observed))observed[k]+=delta(k);
 return s;
}
async function drive(policy,done,limit=1500){for(let i=0;i<limit;i++){if(done(s))return s;assert.equal(s.phase,0);await tick(...policy(s));}throw Error('No real outcome');}
async function win(){await drive(winDew,s=>s.phase===1);assert.ok(s.splits>0&&s.absorbed>0);await tick(15,48);return s;}
async function lose(){await drive(loseDew,s=>s.phase===2);assert.ok(s.damage>0);await tick(15,48);return s;}
try{
 for(let i=0;i<9;i++){await begin(i,+(i===8),1);await win();await begin(i,+(i===8),0);await lose();}
 assert.equal(boards.size,9);
 await begin(0,1,1);
 // A outside of division cannot produce a pulse. B alone switches, not a win.
 await tick(0,16);assert.equal(s.emitted,0);await tick(0,32);assert.equal(s.mode,1);assert.equal(s.splits,0);assert.equal(s.remaining,3);
 const x=s.x,y=s.y,m=s.mass;
 for(let i=0;i<1200;i++)await tick();
 assert.equal(s.phase,0);assert.equal(s.age,1202);assert.equal(s.x,x);assert.equal(s.y,y);assert.equal(s.mass,m);assert.ok(s.merged>0,'colony continued in shield mode');
 await win();
 await begin(0,1,1);await tick(0,32);for(let i=0;i<1200;i++)await tick();await lose();
 // Real directional aiming and A dispatch a light dot while the player is stationary.
 await begin(0,1,1);await tick(0,32);const before=s;await tick(0,16);
 assert.equal(s.emitted,1);assert.ok(s.pulseLife>0);assert.equal(s.x,before.x);assert.equal(s.mass,before.mass);
 await tick(0,32);assert.equal(s.mode,0);assert.equal(s.pulseLife,0);
 // Movement is continuous and diagonal movement stays bounded.
 await begin(0,1,0);const q=s;await tick(10);assert.ok(s.x>q.x&&s.y>q.y);assert.ok(s.x-q.x<s.speed);
 let rnd=0xa3612;const rng=m=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return (rnd>>>12)%m;};
 for(let i=0;i<70;i++){
  await begin(rng(8),+(i%17===0),i%2);
  for(let n=0;n<150;n++)await tick(rng(16),[0,0,0,16,32][rng(5)]);
 }
 assert.ok(observed.splits>0&&observed.damage>0&&observed.merged>0&&observed.rejected>0&&observed.absorbed>0);
 console.log('Dewdrop Colony: '+rows+' real '+(e?'native/WASM exact 128-field':'native 128-field')+' states; 9 distinct boards won & lost, mass conserved, genuine division and growth, pulse rejection, opposite mode immunity, active 48s late wins/losses, deterministic terminal freeze; '+JSON.stringify(observed));
}finally{proc.stdin.end();lines.return?.();assert.equal(await exit,0);}
