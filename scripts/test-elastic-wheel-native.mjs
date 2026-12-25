import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [nativePath,wasmPath]=process.argv.slice(2);
assert.ok(nativePath&&wasmPath,'native and wasm executable required');
const e=(await WebAssembly.instantiate(readFileSync(wasmPath),{})).instance.exports;
const names=["phase","age","mode","row","material","air","slope","charge","chargeDir","spent","x","y","vx","vy","peak","hits","target","p1","lo1","hi1","p2","lo2","hi2","score","reason","stage","short","host","runTicks","bounces","bumps","launchCharge","perfect","bestDistance","lastY1","lastY2","attemptsLeft"],table=[[310,50,0,3,240,0,1],[320,50,6,10,150,2,7],[380,70,10,18,210,3,10],[400,90,0,4,270,1,4],[420,70,10,17,180,4,12],[430,50,1,5,300,2,6],[440,90,7,13,240,4,10],[460,70,10,18,300,4,10],[270,50,6,10,150,2,7]];
assert.equal(e.wheel_get(-1),-1);assert.equal(e.wheel_get(names.length),-1);
const mlim=(v,min,max)=>Math.min(max,Math.max(min,v));
const tr=(n,d)=>Math.trunc(n/d);
class Ref {
 begin(stage,short,host){Object.assign(this,{phase:0,age:0,row:0,material:1,air:1,slope:0,spent:0,bestDistance:0,stage:short?8:mlim(stage,0,7),short:+!!short,host:+!!host});
  const [target,p1,lo1,hi1,p2,lo2,hi2]=table[this.stage];Object.assign(this,{target,p1,lo1,hi1,p2,lo2,hi2});this.reset();}
 reset(){Object.assign(this,{mode:0,charge:0,chargeDir:1,x:0,y:0,vx:0,vy:0,peak:0,hits:0,runTicks:0,bounces:0,bumps:0,launchCharge:0,perfect:0,score:0,reason:0,lastY1:-1,lastY2:-1});}
 get attemptsLeft(){return 3-this.spent;}
 configure(edge){
  const dirs=[4,8,1,2].filter(n=>edge&n);
  if(dirs[0]===4)this.row=(this.row+2)%3;
  else if(dirs[0]===8)this.row=(this.row+1)%3;
  else if(dirs[0]){
   const key=['material','air','slope'][this.row];this[key]=mlim(this[key]+(dirs[0]===1?-1:1),0,2);
  }
  if(edge&32)Object.assign(this,{row:0,material:1,air:1,slope:0});
  if(edge&16)Object.assign(this,{mode:1,charge:1,chargeDir:1});
 }
 finish(r){this.reason=r;this.mode=3;const distance=tr(this.x,256);this.bestDistance=Math.max(this.bestDistance,distance);
  this.score=Math.max(0,distance+80*((this.hits&1?1:0)+(this.hits&2?1:0))+40*this.perfect-10*this.spent);
  if(!r)this.phase=1;else if(!this.attemptsLeft)this.phase=2;return this.phase;}
 tick(held,edge){
  if(this.phase)return this.phase;
  if(edge&64){if(this.mode===1)Object.assign(this,{mode:0,charge:0,chargeDir:1});return 0;}
  this.age++;
  if(this.short&&!this.host&&this.age>=600){Object.assign(this,{phase:2,mode:3,reason:3});return 2;}
  if(this.mode===3){if(edge&48)this.reset();return 0;}
  if(this.mode===0){this.configure(edge);return 0;}
  if(this.mode===1){
   if(held&16){this.charge+=this.chargeDir;if(this.charge===24)this.chargeDir=-1;if(this.charge===0)this.chargeDir=1;}
   else{
    const mat=[{push:0,lift:50},{push:110,lift:0},{push:-20,lift:-20}][this.material];
    this.vx=430+30*this.charge+mat.push+40*this.air-55*this.slope;
    this.vy=165+135*this.slope+25*this.air+mat.lift;
    this.spent++;this.mode=2;this.launchCharge=this.charge;this.perfect=+(this.charge>=19&&this.charge<=21);
   }return 0;
  }
  const prev=this.x;this.x+=this.vx;this.y+=this.vy;this.vy-=31;this.runTicks++;
  const tile=tr(this.x,12288),oldTile=tr(prev,12288);
  let ground='plain';if(tile>0){if((tile+2*this.stage)%5===0)ground='spring';else if((tile+this.stage)%3===1)ground='grit';}
  if(this.y>0)this.vx=Math.max(0,this.vx-3);
  else {
   this.y=0;
   if(this.vy < -90){
    const restitution=[150,184,204][this.material]+8*this.air+(ground==='spring'?22:ground==='grit'?-28:0);
    this.vy=tr(-this.vy*Math.min(230,restitution),256);this.bounces++;
   }else this.vy=0;
   if(ground==='spring'&&oldTile!==tile&&this.vx>280){this.vy=Math.max(this.vy,150+22*this.air+[0,12,40][this.material]);this.vx+=32;this.bumps++;}
   const loss=10+[5,0,8][this.material]-2*this.air+(ground==='spring'?-3:ground==='grit'?13:0);this.vx=Math.max(0,this.vx-loss);
  }
  this.peak=Math.max(this.peak,this.y);
  for(const k of [1,2])if(prev<256*this['p'+k]&&this.x>=256*this['p'+k]){
   const y=tr(this.y,256);this['lastY'+k]=y;
   if(y>=this['lo'+k]&&y<=this['hi'+k])this.hits|=k;
  }
  if(this.x>=256*this.target)return this.finish(this.hits===3?0:2);
  if(this.vx===0&&this.y===0||this.runTicks>=360)return this.finish(1);
  return 0;
 }
}
const r=new Ref(),commands=[],lines=[];
function check(label){
 const expected=names.map(k=>r[k]),actual=names.map((_,i)=>e.wheel_get(i));
 assert.deepEqual(actual,expected,'WASM '+label+' '+commands.length);
 lines.push(expected.join(','));
}
function begin(stage,short=0,host=1){r.begin(stage,short,host);e.wheel_begin(stage,short,host);commands.push('b '+stage+' '+short+' '+host);check('begin');}
function tick(held=0,edge=0){const p=r.tick(held,edge);assert.equal(e.wheel_tick(held,edge),p);commands.push('t '+held+' '+edge);check('tick');return p;}
function cfg(m,a,s){
 for(const [i,key,target] of [[0,'material',m],[1,'air',a],[2,'slope',s]]){while(r.row!==i)tick(8,8);while(r[key]!==target){const dir=r[key]<target?2:1;tick(dir,dir);}}
}
function fire(n){
 tick(16,16);while(r.charge!==n)tick(16,0);
 tick();assert.equal(r.mode,2);assert.equal(r.launchCharge,n);
}
function run(noise=false){let i=0;while(r.mode===2&&!r.phase){tick(noise?(i%2?63:16):0,noise?(i%2?63:16):0);assert.ok(++i<370);}assert.equal(r.mode,3);return [r.phase,r.hits,r.x,r.y,r.peak,r.bounces,r.bumps,r.lastY1,r.lastY2];}
const plans=[[1,0,0,20],[0,2,1,20],[2,1,2,20],[2,0,1,21],[0,1,2,20],[2,1,1,19],[2,2,2,20],[1,2,2,20],[1,1,1,20]];
for(let i=0;i<9;i++){begin(i,i===8?1:0);cfg(...plans[i].slice(0,3));fire(plans[i][3]);run();assert.equal(r.phase,1,'known solution '+i);assert.equal(r.hits,3);assert.equal(r.spent,1);assert.ok(r.x>=r.target*256&&r.lastY1>=0&&r.lastY2>=0&&r.bounces>0);}
begin(0,1);cfg(1,1,1);fire(20);const expected=run();begin(0,1);cfg(1,1,1);fire(20);assert.deepEqual(run(true),expected,'inputs cannot steer after launch');
begin(0,1);tick(16,16);tick(16,0);const age=r.age;tick(0,64);assert.equal(r.age,age);assert.equal(r.mode,0);assert.equal(r.spent,0);tick();
for(let i=0;i<3;i++){fire(1);run();assert.ok(r.reason);assert.equal(r.spent,i+1);if(i<2){assert.equal(r.phase,0);tick(32,32);assert.equal(r.mode,0);}}
assert.equal(r.phase,2);assert.equal(r.attemptsLeft,0);
begin(0,1,0);for(let i=0;i<600;i++)tick();assert.equal(r.phase,2);assert.equal(r.reason,3);
begin(0,1,1);for(let i=0;i<1200;i++)tick();assert.equal(r.phase,0);cfg(1,1,1);fire(20);run();assert.equal(r.phase,1);
let sweep=0,wins=0,misses=0,stops=0;const starts=new Set(),landings=new Set();
for(let stage=0;stage<9;stage++)for(let mat=0;mat<3;mat++)for(let air=0;air<3;air++)for(let slope=0;slope<3;slope++)for(const charge of (stage===8?[4,12,20]:[20])){
 begin(stage,stage===8?1:0);cfg(mat,air,slope);fire(charge);starts.add(r.vx+','+r.vy);run();landings.add([r.x,r.peak,r.bounces].join(','));sweep++;if(r.phase===1)wins++;else if(r.reason===1)stops++;else if(r.reason===2)misses++;
}
assert.ok(wins>20&&misses>20&&stops>20&&starts.size>20&&landings.size>50,'real material/air/slope/launch outcomes');
const proc=spawnSync(nativePath,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:96*1024*1024});assert.equal(proc.status,0,proc.stderr);const actual=proc.stdout.trim().split('\n');
assert.equal(actual.length,lines.length);for(let i=0;i<lines.length;i++)assert.equal(actual[i],lines[i],'native mismatch '+i);
console.log('Elastic Wheel: '+commands.length+' transitions × '+names.length+' fields, native/WASM/independent reference agree; '+sweep+' setup/charge combinations, '+wins+' real wins, '+misses+' marker misses, '+stops+' short rolls. 8 full courses + short, failure budget, focus cancel, native timeout, host untimed, passive input invariance.');
