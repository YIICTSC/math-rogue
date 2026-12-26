import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fields,readCore,bots,tokens,choose,route,distance} from './fixtures/star-assembly-driver.mjs';
const layouts=[[[4,1],[6,5],[8,2],[10,4],[12,2],[11,5],[3,4],[5,2],[9,5],[7,1],[2,5],[13,5]],[[3,1],[5,5],[7,4],[10,2],[12,4],[11,1],[4,4],[8,1],[9,5],[6,1],[2,5],[13,1]],[[3,2],[4,4],[6,3],[10,2],[12,4],[9,5],[5,1],[8,4],[11,1],[7,5],[2,1],[13,5]],[[2,1],[4,5],[7,1],[10,4],[13,2],[11,6],[5,0],[8,6],[12,1],[6,4],[3,5],[9,1]],[[3,4],[6,1],[7,5],[10,4],[11,2],[12,6],[5,3],[8,2],[12,1],[4,5],[2,1],[9,6]],[[2,0],[4,6],[6,2],[10,2],[12,4],[13,6],[5,5],[7,1],[9,3],[11,5],[3,2],[8,4]],[[2,5],[3,1],[6,6],[10,4],[12,2],[11,5],[4,2],[8,0],[9,6],[13,1],[5,4],[7,3]],[[2,2],[4,5],[5,1],[10,2],[12,5],[11,4],[3,6],[8,1],[9,5],[13,1],[6,4],[7,6]],[[4,1],[6,5],[8,2],[10,4],[12,2],[11,5],[3,4],[5,2],[9,5],[7,1],[2,5],[13,5]]];
const plans=[[3,2,8,10,6],[3,2,9,9,6],[4,3,9,9,5],[4,3,10,8,5],[4,3,10,11,5],[5,3,11,10,4],[5,4,12,9,4],[6,4,12,8,4],[3,3,10,10,6]];
const dock={x:1,y:3},lab={x:13,y:3},clip=(n,a,b)=>Math.max(a,Math.min(n,b));
class Reference {
 constructor(stage,trial,host){
  const i=trial?8:clip(stage,0,7),[quota,assemblyGoal,tokenCount,robotDelay,globeDelay]=plans[i],initialIntegrity=i===6||i===7?3:4;
  this.trial=!!trial;this.s={phase:0,stage:i,age:0,px:1,py:3,carry:-1,own:0,quota,assembly:0,assemblyGoal,marks:0,marksNeed:1,pauses:0,pauseNeed:i===0?0:1,charges:0,pauseTicks:0,integrity:initialIntegrity,initialIntegrity,reason:0,score:10*initialIntegrity,moveCd:0,globeX:13,globeY:3,globeCd:0,noise:0,robots:i>=4&&i<8?2:1,tokenCount,robotDelay,globeDelay,host:+!!host,tagFlash:0,ownFlash:0};
  this.couriers=[{x:10,y:3,c:-1,cd:0,rest:0},{x:12,y:5,c:-1,cd:3,rest:0}];
  this.materials=layouts[i].map(([x,y],n)=>({x,y,state:n<tokenCount?0:-1,tag:0}));
 }
 view(){
  const v={...this.s};this.couriers.forEach((b,i)=>Object.assign(v,{['bot'+i+'X']:b.x,['bot'+i+'Y']:b.y,['bot'+i+'Carry']:b.c,['bot'+i+'Cd']:b.cd,['bot'+i+'Rest']:b.rest}));
  this.materials.forEach((t,i)=>Object.assign(v,{['token'+i+'X']:t.x,['token'+i+'Y']:t.y,['token'+i+'State']:t.state,['token'+i+'Tag']:t.tag}));return v;
 }
 tick(held,edge){
  const s=this.s,m=this.materials,b=this.couriers;
  if(s.phase||edge&64)return;
  s.age++;for(const k of ['moveCd','noise','tagFlash','ownFlash','pauseTicks'])s[k]=Math.max(0,s[k]-1);
  const finished=()=>s.assembly>=s.assemblyGoal;
  const p=()=>({x:s.px,y:s.py});
  function transferToShelf(){if(s.carry!==-1&&distance(p(),dock)===0){m[s.carry].state=4;s.carry=-1;s.own++;s.charges=Math.min(3,s.charges+1);s.ownFlash=10;}}
  function pickup(){if(s.carry!==-1)return;const n=m.findIndex(t=>t.state===0&&distance(t,p())===0);if(n!==-1){m[n].state=1;s.carry=n;}}
  function release(n,where){Object.assign(m[n],{x:where.x,y:where.y,state:0});}
  function stepTo(at,to,horizontalFirst){
   const horizontal=at.x!==to.x&&(horizontalFirst||at.y===to.y);
   return horizontal?{x:at.x+Math.sign(to.x-at.x),y:at.y}:{x:at.x,y:at.y+Math.sign(to.y-at.y)};
  }
  if(s.moveCd===0){const move=[[-1,0,1],[1,0,2],[0,-1,4],[0,1,8]].find(x=>(held|edge)&x[2]);
   if(move){const x=clip(s.px+move[0],0,14),y=clip(s.py+move[1],0,6);if(x!==s.px||y!==s.py){s.px=x;s.py=y;s.moveCd=2;}}
  }
  transferToShelf();pickup();
  if(edge&16&&!finished()){
   const target=b.slice(0,s.robots).find(x=>x.c!==-1&&distance(p(),x)<=1);
   if(target){if(m[target.c].tag===0){s.marks++;m[target.c].tag=1;}release(target.c,target);target.c=-1;target.rest=12;target.cd=s.robotDelay;s.tagFlash=12;}
  }
  pickup();transferToShelf();
  if(edge&32&&finished()&&s.pauseTicks===0&&s.charges){s.charges--;s.pauseTicks=27;s.pauses++;}
  if(!finished())for(const [i,bot] of b.slice(0,s.robots).entries()){
   if(finished())break;
   if(bot.rest>0){bot.rest--;continue;}if(bot.cd>0){bot.cd--;continue;}bot.cd=s.robotDelay-1;
   if(bot.c!==-1){
    Object.assign(bot,stepTo(bot,lab,(i+s.age)%2===1));
    if(distance(bot,lab)===0){m[bot.c].state=5;bot.c=-1;s.assembly++;
     if(finished()){for(const other of b.slice(0,s.robots))if(other.c!==-1){release(other.c,other);other.c=-1;}s.globeX=lab.x;s.globeY=lab.y;s.globeCd=s.globeDelay;}
    }
   }else{
    const nearest=m.map((t,j)=>({t,j,d:distance(t,bot)})).filter(x=>x.t.state===0).sort((a,b)=>a.d-b.d||a.j-b.j)[0];
    if(nearest){Object.assign(bot,stepTo(bot,nearest.t,(i+s.age)%2===1));if(distance(bot,nearest.t)===0){nearest.t.state=2+i;bot.c=nearest.j;}}
   }
  }
  if(finished()&&s.pauseTicks===0){
   if(s.globeCd)s.globeCd--;else{const next=stepTo({x:s.globeX,y:s.globeY},{x:Math.max(3,s.px),y:s.py},s.age%2===1);s.globeX=next.x;s.globeY=next.y;s.globeCd=s.globeDelay-1;}
   if(s.px>2&&s.globeX===s.px&&s.globeY===s.py&&!s.noise){s.integrity--;s.noise=20;if(s.carry!==-1){release(s.carry,p());s.carry=-1;}}
  }
  const remaining=s.own+m.filter(t=>t.state>=0&&t.state<4).length;
  if(s.integrity<=0){s.phase=2;s.reason=1;}
  else if(finished()&&s.marks<s.marksNeed){s.phase=2;s.reason=2;}
  else if(remaining<s.quota){s.phase=2;s.reason=3;}
  else if(s.own>=s.quota&&s.marks>=s.marksNeed&&s.pauses>=s.pauseNeed)s.phase=1;
  else if(this.trial&&!s.host&&s.age>=1200){s.phase=2;s.reason=4;}
  s.score=Math.max(0,100*s.own+25*s.marks+15*s.pauses+10*s.integrity-Math.min(100,Math.floor(s.age/30)));
 }
}
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm,'native executable and wasm path required');
const e=(await WebAssembly.instantiate(await readFile(wasm),{})).instance.exports, commands=[],expect=[];
let ref,transitions=0;
function assertConservation(s){
 const m=tokens(s),b=bots(s);assert.equal(m.length,s.tokenCount);
 const count=k=>m.filter(t=>t.state===k).length;
 assert.equal(count(1),s.carry>=0?1:0);if(s.carry>=0)assert.equal(m[s.carry].state,1);
 assert.equal(count(4),s.own);assert.equal(count(5),s.assembly);assert.equal(m.reduce((n,t)=>n+t.tag,0),s.marks);
 for(const bot of b){assert.equal(count(2+bot.i),bot.c>=0?1:0);if(bot.c>=0)assert.equal(m[bot.c].state,2+bot.i);}
 assert.equal(m.reduce((n,t)=>n+ +(t.state>=0&&t.state<=5),0),s.tokenCount);assert.ok(s.charges>=0&&s.charges<=3);
 assert.ok(s.px>=0&&s.px<=14&&s.py>=0&&s.py<=6);if(s.assembly>=s.assemblyGoal)assert.ok(b.every(x=>x.c<0));
}
function check(){
 const actual=readCore(e),want=ref.view();
 assert.deepEqual(actual,want,'WASM differs from independent reference at '+JSON.stringify({stage:want.stage,age:want.age}));assertConservation(actual);
 expect.push(fields.map(k=>want[k]));return actual;
}
function begin(stage,trial=0,host=1){commands.push([0,stage,trial,host]);ref=new Reference(stage,trial,host);e.survey_begin(stage,trial,host);return check();}
function tick(held=0,edge=0){commands.push([1,held,edge,0]);transitions++;ref.tick(held,edge);e.survey_tick(held,edge);return check();}
function until(s,pred,f=()=>[0,0],max=3000){for(let i=0;i<max&&!pred(s)&&!s.phase;i++){const [h,a]=f(s);s=tick(h,a);}assert.ok(pred(s),'condition not achieved '+JSON.stringify({age:s.age,stage:s.stage,reason:s.reason,phase:s.phase,own:s.own,marks:s.marks,assembly:s.assembly,pauses:s.pauses}));return s;}
function mark(s){return until(s,q=>q.marks>0,q=>choose(q,{markOnly:true}),700);}
function home(s){return until(s,q=>q.px===1&&q.py===3,q=>[route(q,dock),0],300);}
function oneDelivery(s){return until(s,q=>q.own>=1,q=>choose(q,{ignorePause:true}),800);}
for(let i=0;i<9;i++){
 let s=begin(i,+ (i===8),1),prev=s;let witness=0;while(!s.phase&&s.age<2500){const [h,a]=choose(s);prev=s;s=tick(h,a);if(s.marks>prev.marks){assert.equal(a,16);assert.ok(bots(prev).some(b=>b.c>=0&&distance({x:s.px,y:s.py},b)<=1));const t=tokens(s).find(t=>t.tag);assert.ok(t&&t.state<4);witness++;}}
 assert.equal(s.phase,1,'actual stage win '+i);assert.ok(s.own>=s.quota&&s.marks>=s.marksNeed&&s.pauses>=s.pauseNeed&&witness>0);
 console.log('real stage',i===8?'short':i+1,'age',s.age,'logged',s.own,'assembly',s.assembly,'tags',s.marks,'pauses',s.pauses);
}
{
 let s=begin(0,1,1);s=until(s,q=>q.phase!==0);assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.marks,0);
}
{
 let s=begin(0,1,1);s=mark(s);s=oneDelivery(s);s=home(s);s=until(s,q=>q.assembly===q.assemblyGoal);assert.equal(s.own,1);
 const charge=s.charges,g=[s.globeX,s.globeY];s=tick(0,32);assert.equal(s.pauses,1);assert.equal(s.charges,charge-1);assert.equal(s.pauseTicks,27);
 for(let i=0;i<26;i++){s=tick();assert.deepEqual([s.globeX,s.globeY],g);assert.ok(s.pauseTicks>0);}
 s=until(s,q=>q.pauseTicks===0&&(q.globeX!==g[0]||q.globeY!==g[1]),()=>[0,0],40);assert.ok(s.phase===0);
 s=until(s,q=>q.px===11&&q.py===3,q=>[route(q,{x:11,y:3},false),0]);s=until(s,q=>q.phase!==0);assert.equal(s.reason,1);assert.equal(s.integrity,0);
}
for(const host of [0,1]){
 let s=begin(0,1,host);s=mark(s);s=oneDelivery(s);s=home(s);s=until(s,q=>q.age>=(host?1410:1200)||q.phase!==0);assert.equal(s.age,host?1410:1200);
 if(host){assert.equal(s.phase,0);s=until(s,q=>q.phase!==0,q=>choose(q));assert.equal(s.phase,1);}
 else {assert.equal(s.phase,2);assert.equal(s.reason,4);}
}
// Even if the learner has not earned a pause charge before assembly, the contest is recoverable.
{
 let s=begin(0,1,1);s=mark(s);s=home(s);s=until(s,q=>q.age>=1410);assert.equal(s.own,0);assert.equal(s.charges,0);assert.equal(s.assembly,s.assemblyGoal);
 const t=tokens(s).find(x=>x.state===0&&x.x===4&&x.y===1);assert.ok(t);s=until(s,q=>q.carry>=0,q=>[route(q,t,false),0],200);s=home(s);assert.equal(s.own,1);assert.equal(s.charges,1);
 s=until(s,q=>q.phase!==0,q=>choose(q));assert.equal(s.phase,1);assert.ok(s.age>1410);
}
let seed=0x3f281ef2;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
for(let stage=0;stage<9;stage++)for(let k=0;k<22;k++){
 let s=begin(stage,+(stage===8),k%2);for(let j=0;j<137;j++){const h=[0,1,2,4,8,3,12,16,32,0][rng()%10],a=[0,0,0,16,32,64,3,0][rng()%8];s=tick(h,a);}
}
const p=spawnSync(native,[],{input:commands.map(x=>x.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:60*1024*1024});assert.equal(p.status,0,p.stderr);
const lines=p.stdout.trimEnd().split('\n');assert.equal(lines.length,expect.length);for(let i=0;i<lines.length;i++)assert.deepEqual(lines[i].split(' ').map(Number),expect[i],'native exact line '+i);
console.log('SURVEY_NATIVE_ORACLE',transitions,'transitions ×',fields.length,'fields exact: finite shared materials, true autonomous handoffs, tag/real contact, assembly and pause expiry, natural noise/missed inspection, native timeout, late unlimited, all9 worlds');
