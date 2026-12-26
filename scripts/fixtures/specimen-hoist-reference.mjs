/* Independent rule oracle: continuous ray coordinates represented in sixteenths.
 * A separately authored model computes each intersection from squared geometric distance. */
export const FIELDS=['phase','age','angle','sweep','motion','reach','locked','load','tries','energy','credit','returned','heavy','goal','need','score','starts','miss','aborts','count','stage','trial','variant','reason','prev','clockt','last','effort','reelticks','castticks','hits','px','py','heavyneed','lastreel'];
const VALUE=[3,6,4,0],COST=[1,3,2,4],RADIUS=[2,3,2,3];
const vect=a=>[a,16-Math.floor(a*a/30)];
export const ray=(a,d)=>{const [x,y]=vect(a);return [47*16+d*x,8*16+d*y];};
export function specimenLayout(z,short){
 const m=z%2?-1:1;
 const selected=[
 [-9-z%3,25+(z*3)%7,0],[7+z%3,38+(z*2)%8,1],
 [-2+z%4,35+(z*3)%7,2],[-2+z%4,16+z%3,3],
 [-12+z%2,46-z%4,0],[11-z%2,24+z%5,1],[3+z%3,22+(z*2)%5,3],
 ...(!short?[[-5+z%2,43-z%3,2]]:[])
 ];
 return Array.from({length:8},(_,i)=>{if(!selected[i])return [0,0,0,3];
  const [a,d,k]=selected[i];return [...ray(m*a,d).map(x=>Math.floor((x+8)/16)),k,0];});
}
export class HoistReference{
 constructor(t,s,v){
  for(const f of FIELDS)this[f]=0;
  this.trial=+!!t;this.stage=s&7;this.variant=v&7;const z=t?this.variant:this.stage;
  this.angle=-12+z%5;this.sweep=1;this.locked=this.angle;this.load=this.last=-1;
  this.count=t?7:8;this.tries=t?4:6+(z>=4?1:0);this.energy=t?10:16+Math.floor(z/2);
  this.goal=t?8:z<2?11:z<5?14:17;this.need=t?2:z<4?3:4;this.heavyneed=t||z<5?1:2;
  this.samples=specimenLayout(z,!!t);this.update();
 }
 clone(){const b=Object.assign(Object.create(HoistReference.prototype),this);b.samples=this.samples.map(x=>[...x]);return b;}
 snapshot(){return FIELDS.map(f=>this[f]).concat(this.samples.flat());}
 update(){[this.px,this.py]=ray(this.motion===0?this.angle:this.locked,this.reach);}
 firstContact(){
  const q=this.samples.map((p,i)=>({i,p,d:(this.px-p[0]*16)**2+(this.py-p[1]*16)**2}))
   .filter(o=>o.p[3]===0&&o.d<=(16*RADIUS[o.p[2]])**2).sort((a,b)=>a.d-b.d||a.i-b.i);
  return q[0]?.i??-1;
 }
 home(){
  if(this.load!==-1){
   const obj=this.samples[this.load],k=obj[2];obj[3]=2;this.effort+=COST[k];this.energy=Math.max(0,this.energy-COST[k]);
   if(VALUE[k]){this.returned++;this.credit+=VALUE[k];this.heavy+=+(k===1);}else this.miss++;
   this.last=k;this.load=-1;
  }else{this.last=-1;this.miss++;}
  this.motion=this.reach=this.clockt=0;this.update();
  if(this.credit>=this.goal&&this.returned>=this.need&&this.heavy>=this.heavyneed&&this.returned>this.heavy){this.phase=1;this.score=100*this.credit+30*this.returned+40*this.tries+12*this.energy+25*this.heavy;}
  else if(this.tries===0||this.energy===0){this.phase=2;this.reason=this.tries===0?1:2;}
 }
 tick(mask=0,cut=0){
  if(this.phase)return;
  if(cut){[this.phase,this.reason]=cut===1?[3,3]:[2,4];return;}
  this.age++;const newButtons=mask&~this.prev;this.prev=mask;
  if(this.motion===0){
   if((newButtons&16)&&this.tries>0&&this.energy>0){
    this.motion=1;this.locked=this.angle;this.reach=0;this.tries-=1;this.energy-=1;this.effort+=1;this.starts+=1;this.lastreel=0;
   }else{
    this.clockt++;if(this.clockt===5){this.clockt=0;this.angle+=this.sweep;if(Math.abs(this.angle)===12)this.sweep=-Math.sign(this.angle);}
   }
   this.update();return;
  }
  if(this.motion===1){
   if(newButtons&32){this.aborts++;this.motion=2;this.update();return;}
   this.castticks++;
   let end=this.reach+2;
   while(this.reach<end){
    this.reach++;this.update();const hit=this.firstContact();
    if(hit!==-1){this.load=hit;this.samples[hit][3]=1;this.motion=2;this.hits++;break;}
    if(this.px<48||this.px>1472||this.py>960||this.reach>=72){this.motion=2;break;}
   }
   return;
  }
  this.reelticks++;this.lastreel++;
  const speed=this.load<0?4:[2,+(this.lastreel%2===0),1,+(this.lastreel%3===0)][this.samples[this.load][2]];
  this.reach=Math.max(0,this.reach-speed);this.update();if(this.reach===0)this.home();
 }
}
export function drive(s,instructions){for(const [mask,n] of instructions)for(let k=0;k<n;k++)s.tick(mask);return s;}
const merge=(a,b)=>{const z=[];for(const [m,n] of [...a,...b])if(n){if(z.at(-1)?.[0]===m)z.at(-1)[1]+=n;else z.push([m,n]);}return z;};
export function castAt(s,angle,{abort=false,partial=false}={}){
 const x=s.clone();let wait=0;
 while(x.motion||x.angle!==angle||(x.prev&16)){if(x.phase||wait>500)return null;x.tick(0);wait++;}
 if(x.phase)return null;
 const credit0=x.credit;x.tick(16);let n=0;
 if(abort){x.tick(32);x.tick(0);return {s:x,commands:merge([[0,wait]],[[16,1],[32,1],[0,1]]),delta:x.credit-credit0};}
 while(x.motion&&!x.phase&&n<500){
  x.tick(0);n++;
  if(partial&&x.motion===2&&x.load>=0)return {s:x,commands:merge([[0,wait]],[[16,1],[0,n]]),delta:x.credit-credit0};
 }
 if(x.motion)return null;
 return {s:x,commands:merge([[0,wait]],[[16,1],[0,n]]),delta:x.credit-credit0};
}
export function chooseHoist(s){
 const hit=[];
 for(let a=-12;a<=12;a++){
  const q=castAt(s,a);if(!q||!q.delta||q.s.phase===2)continue;
  const id=q.s.samples.map(x=>x[3]).join('');
  const prior=hit.findIndex(x=>x.id===id);
  const cand={...q,id};
  if(prior<0)hit.push(cand);else if(q.s.age<hit[prior].s.age)hit[prior]=cand;
 }
 return hit.sort((a,b)=>+(b.s.phase===1)-+(a.s.phase===1)||+(b.s.heavy>=b.s.heavyneed)-+(a.s.heavy>=a.s.heavyneed)||b.delta-a.delta||a.s.age-b.s.age);
}
function winning(s,depth=0,seen=new Set()){
 if(s.phase===1)return {s,commands:[]};
 if(s.phase||depth>=8)return null;
 const key=s.samples.map(x=>x[3]).join('')+'|'+s.tries+'|'+s.energy;
 if(seen.has(key))return null;seen.add(key);
 for(const q of chooseHoist(s)){
  const next=winning(q.s,depth+1,seen);if(next)return {s:next.s,commands:merge(q.commands,next.commands)};
 }
 return null;
}
export function planHoist(t,s,v,{late=0,lose=false,exhaust=false}={}){
 let x=new HoistReference(t,s,v),commands=[];if(late){drive(x,[[0,late]]);commands=[[0,late]];}
 if(lose){while(!x.phase){const q=castAt(x,x.angle,{abort:true});if(!q)throw Error('abort planner');x=q.s;commands=merge(commands,q.commands);} }
 else if(exhaust){
  for(let i=0;i<8&&!x.phase;i++){let q=null;for(let a=-12;a<=12;a++){const res=castAt(x,a);if(res?.s.last===3){q=res;break;}}if(!q)throw Error('no inert effort planner');x=q.s;commands=merge(commands,q.commands);}
 }else{
  const q=winning(x);if(!q)throw Error('no genuine hoist clear '+[t,s,v]);x=q.s;commands=merge(commands,q.commands);
 }
 return {commands,state:x.snapshot(),age:x.age,credit:x.credit,returned:x.returned,heavy:x.heavy,score:x.score,phase:x.phase,reason:x.reason,tries:x.tries,energy:x.energy};
}
