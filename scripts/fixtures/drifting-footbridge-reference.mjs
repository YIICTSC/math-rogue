import assert from 'node:assert/strict';
export const fields='phase age trial stage variant section lane x y active front activeticks hop fromx fromy tox toy targetlane hopdir buffer prev qual marks markcount score attach offset travel carried fromride fromflow fromtravel opposite sectionopp p0 p1 p2 v0 v1 v2 w0 w1 w2 dx0 dx1 dx2 armed life maxlife occupied sunk sinks sinklanding reason hops buffered ignored cleared used landings banks missed dup reject blocked padl padr frontspeed lastland notice'.split(' ');
export const L=1,R=2,U=4,D=8,A=16,B=32,T=18;
const centers=[60,65,62,67,59,66,61,63],clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),sign=n=>n<0?-1:n>0?1:0;
export const vector=s=>fields.map(k=>s[k]);
function setup(w,section){
 const i=w.trial?w.variant:w.stage,f=(i+section)%2?-1:1,b=8*(centers[i]+(section?(i%2?-3:3):0));
 const speed=[f*(3+i%2),-f*(3+(i+1)%2),f*(3+Number(i%3===2))],half=[12+i%3,12+(i+section)%3,13+(i+1)%3].map(z=>8*z);
 const p=[b-speed[0]*T,b+speed[0]*10-speed[1]*(2*T+10),b+speed[0]*10+speed[1]*8-speed[2]*(3*T+18)];
 Object.assign(w,{section,active:0,front:1024*section-96,frontspeed:2+Number(i%3===2),attach:-1,offset:0,travel:0,fromtravel:0,sectionopp:0,fromride:-1,fromflow:0,armed:0,occupied:0,sunk:0,maxlife:74+(i+section)%4*5,padl:b-176,padr:b+176});
 w.life=w.maxlife;
 for(let j=0;j<3;j++){w['v'+j]=speed[j];w['w'+j]=half[j];w['p'+j]=clamp(p[j],half[j]+32,992-half[j]);w['dx'+j]=0;}
}
export function beginBridge(trial,stage,variant){
 const w=Object.fromEntries(fields.map(k=>[k,0]));Object.assign(w,{trial:Number(!!trial),stage:stage&7,variant:variant&7,attach:-1,fromride:-1,lastland:-1});
 setup(w,0);w.x=(w.padl+w.padr)/2;return w;
}
function fail(w,reason){Object.assign(w,{phase:2,reason,attach:-1,hop:0,buffer:0});}
function advanceCurrent(w){
 w.activeticks++;w.front+=w.frontspeed;
 for(let j=0;j<3;j++){
  const p='p'+j,v='v'+j,r=w['w'+j],previous=w[p],lo=r+32,hi=992-r;let next=previous+w[v];
  if(next<lo){next=2*lo-next;w[v]=Math.abs(w[v]);}else if(next>hi){next=2*hi-next;w[v]=-Math.abs(w[v]);}
  w[p]=next;w['dx'+j]=next-previous;
 }
 if(w.attach!==-1){
  const delta=w['dx'+w.attach];w.x+=delta;w.travel+=Math.abs(delta);w.carried+=Math.abs(delta);if(w.attach===1)w.occupied++;
 }
 if(w.armed&&!w.sunk){
  w.life--;if(w.life===0){w.sunk=1;w.sinks++;if(w.attach===1)fail(w,2);}
 }
}
function takeoff(w,d){
 const base=w.section*4,dest=w.lane+Number(d===U)-Number(d===D),x=clamp(w.x+(d===R?96:d===L?-96:0),32,992);
 if(dest<base||dest>base+4||x===w.x&&dest===w.lane){w.blocked++;return;}
 w.fromride=w.attach;w.fromflow=w.attach<0?0:sign(w['v'+w.attach]);w.fromtravel=w.travel;
 Object.assign(w,{attach:-1,offset:0,travel:0,fromx:w.x,fromy:w.y,tox:x,toy:dest*256,targetlane:dest,hop:T,hopdir:d});w.hops++;
 if(w.lane!==base||dest!==base){w.active=1;w.qual=1;}
}
function evidence(w){
 const flag=1<<w.section;
 if(w.attach!==1||w.hop||w.sunk||!w.sectionopp||w.travel<24&&!(w.marks&flag)){w.reject++;w.notice=2;return;}
 if(w.marks&flag){w.dup++;w.notice=3;return;}
 w.marks|=flag;w.markcount++;w.notice=1;
}
function landed(w){
 w.lane=w.targetlane;w.landings++;w.lastland=-1;const first=w.section*4;
 if(w.lane===first){w.active=0;return;}
 if(w.lane===first+4){
  if(w.x<w.padl||w.x>w.padr){fail(w,4);return;}
  if(!(w.marks&(1<<w.section))){fail(w,5);return;}
  w.banks++;w.active=0;
  if(w.section===0){setup(w,1);return;}
  if(w.marks!==3){fail(w,5);return;}
  w.phase=1;w.score=500+clamp(600-w.activeticks,0,600)+10*w.stage;return;
 }
 const j=w.lane-first-1;w.lastland=j;
 if(j===1&&w.sunk){w.sinklanding++;fail(w,2);return;}
 if(Math.abs(w.x-w['p'+j])>w['w'+j]){w.missed++;fail(w,1);return;}
 w.attach=j;w.offset=w.x-w['p'+j];w.travel=0;
 if(j===1){
  const opposite=w.fromride>=0&&w.fromride!==1&&w.fromflow!==0&&w.fromflow===-sign(w.v1)&&w.fromtravel>=24;
  if(opposite){w.opposite++;w.sectionopp=1;}w.armed=1;
 }
}
export function stepBridge(w,mask,cut=0){
 if(w.phase)return w;
 if(cut){Object.assign(w,{phase:3,reason:cut===1?6:7,buffer:0});return w;}
 const just=mask&~w.prev;w.prev=mask;w.age++;
 const dir=[U,D,L,R].find(bit=>just&bit)||0;
 if(w.active)advanceCurrent(w);else Object.assign(w,{dx0:0,dx1:0,dx2:0});if(w.phase)return w;
 if(just&B&&w.buffer){w.buffer=0;w.cleared++;}
 if(just&A)evidence(w);
 if(w.hop){
  if(dir){if(w.buffer)w.ignored++;else{w.buffer=dir;w.buffered++;}}
 }else if(w.buffer){const next=w.buffer;w.buffer=0;w.used++;if(dir)w.ignored++;takeoff(w,next);}
 else if(dir)takeoff(w,dir);
 if(w.hop){
  const elapsed=T-(--w.hop);
  w.x=w.fromx+Math.trunc((w.tox-w.fromx)*elapsed/T);
  w.y=w.fromy+Math.trunc((w.toy-w.fromy)*elapsed/T);
  if(!w.hop)landed(w);
 }
 if(!w.phase&&w.active&&w.y<=w.front)fail(w,3);
 return w;
}
/* Exact route planner built from visible geometry and public physical state.
 * All progress arises solely from actions and the same independent forward clock.
 */
export function planBridge(start,kind='win'){
 const s={...start},events=[],states=[];
 const act=(k=0,n=1)=>{for(let j=0;j<n&&!s.phase;j++){events.push(k);stepBridge(s,k);states.push({...s});}};
 const need=(f,label,k=0)=>{for(let i=0;i<1000&&!f(s)&&!s.phase;i++)act(typeof k==='function'?k(s):k);assert(f(s),label+' '+JSON.stringify(s));};
 const pulse=k=>{if(s.prev&k)act();act(k);};
 const hop=d=>{pulse(d);assert(s.hop>0);need(w=>w.hop===0,'real hop landing');};
 const reject=()=>{const n=s.reject,m=s.markcount;pulse(A);assert.equal(s.reject,n+1);assert.equal(s.markcount,m);act();};
 const checkAttached=j=>{assert.equal(s.attach,j);assert.equal(s.x,s['p'+j]+s.offset);assert.equal(s.hop,0);};
 const drift=(j,min)=>{checkAttached(j);while(s.travel<min&&!s.phase){const before={...s};act();assert.equal(s.x-before.x,s['dx'+j]);assert.equal(s.x,s['p'+j]+s.offset);}assert(s.travel>=min);};
 const bankHop=(withCancel=false)=>{
  const n=s.hops;pulse(U);assert.equal(s.hops,n+1);assert(s.hop>0);
  if(withCancel){act();const denied=s.reject,marks=s.marks;pulse(A);assert.equal(s.reject,denied+1);assert.equal(s.marks,marks);assert(s.hop>0);act();pulse(L);assert.equal(s.buffer,L);act();const ignored=s.ignored;pulse(R);assert.equal(s.buffer,L);assert.equal(s.ignored,ignored+1);act();const clear=s.cleared;pulse(B);assert.equal(s.buffer,0);assert.equal(s.cleared,clear+1);assert.equal(s.hops,n+1);}
  need(w=>w.hop===0,'first actual moving support');checkAttached(0);
 };
 const read=()=>{
  checkAttached(1);assert(s.sectionopp&&s.fromtravel>=24&&s.fromflow===-sign(s.v1));drift(1,24);
  const old=s.markcount,bit=1<<s.section;pulse(A);assert.equal(s.markcount,old+1);assert(s.marks&bit);act();const dup=s.dup;pulse(A);assert.equal(s.dup,dup+1);assert.equal(s.markcount,old+1);act();
 };
 const section=(only=false)=>{
  const priorSection=s.section,phase=s.phase;
  bankHop(true);drift(0,32);
  const before=s.x,hops=s.hops,p0=s.p0;pulse(U);assert.equal(s.fromx,before+s.dx0);assert.equal(s.fromride,0);assert.equal(s.hops,hops+1);assert(s.fromtravel>=32);assert.equal(s.p0-p0,s.dx0);
  need(w=>w.hop===0,'actual opposite-flow landing');checkAttached(1);assert.equal(s.sectionopp,1);read();
  if(only)return;
  const h=s.hops;pulse(U);assert.equal(s.hops,h+1);act();pulse(U);assert.equal(s.buffer,U);assert.equal(s.hops,h+1);act();const ignored=s.ignored;pulse(R);assert.equal(s.ignored,ignored+1);assert.equal(s.buffer,U);
  need(w=>w.hop===0,'actual landing on third support');checkAttached(2);const x=s.x,used=s.used;act();assert.equal(s.used,used+1);assert.equal(s.fromride,2);assert.equal(s.fromx,x+s.dx2);assert(s.hop>0);assert.equal(s.buffer,0);
  need(w=>w.hop===0,'actual safe-bank landing');assert(s.banks===priorSection+1&&s.phase>=phase);assert.equal(s.active,0);
 };
 if(kind==='idle'){reject();hop(L);hop(R);act(0,200);assert.equal(s.qual,0);assert.equal(s.phase,0);return {events,states,s};}
 if(kind==='missing'){
  while(s.x>144)hop(L);hop(U);assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.attach,-1);assert.equal(s.missed,1);return {events,states,s};
 }
 if(kind==='scroll'){bankHop();const x=s.x,carry=s.carried;need(w=>w.phase===2,'actual advancing front');assert.equal(s.reason,3);assert(s.front>=s.y);assert(s.carried>carry&&s.x!==x);return {events,states,s};}
 if(kind==='skipmark'){
  const oldMarks=s.marks;bankHop();hop(U);checkAttached(1);assert.equal(s.sectionopp,0);drift(1,24);reject();
  hop(U);checkAttached(2);hop(U);assert.equal(s.phase,2);assert.equal(s.reason,5);assert.equal(s.marks,oldMarks);return {events,states,s};
 }
 if(kind==='sink'||kind==='sinklanding'){
  section(true);assert.equal(s.armed,1);
  if(kind==='sink'){need(w=>w.phase===2,'actual occupied sink');assert.equal(s.reason,2);assert.equal(s.sunk,1);assert.equal(s.sinklanding,0);assert(s.occupied>=s.maxlife-2);}
  else{
   need(w=>w.life<=10,'actual armed countdown');const where=s.v1<0?L:R;
   pulse(where);assert(s.hop>0&&s.attach===-1);need(w=>w.sunk===1,'collapse while airborne');assert.equal(s.phase,0);assert(s.hop>0);need(w=>w.phase===2,'landing at absent folded support');assert.equal(s.reason,2);assert.equal(s.sinklanding,1);assert(Math.abs(s.x-s.p1)<=s.w1,'attempt at the actual former support trajectory');
  }
  return {events,states,s};
 }
 if(kind==='partial'){section(true);return {events,states,s};}
 if(kind==='middle'){section();assert.equal(s.section,1);assert.equal(s.banks,1);assert.equal(s.markcount,1);assert.equal(s.phase,0);return {events,states,s};}
 if(kind==='resume'){
  assert.equal(s.attach,1);assert(s.marks&1);const h=s.hops;pulse(U);act();pulse(U);need(w=>w.hop===0,'real third support resume');checkAttached(2);act();assert.equal(s.hops,h+2);need(w=>w.hop===0,'real mid-pad resume');assert.equal(s.section,1);section();
 }else{
  if(s.section===0)section();
  if(kind==='late'){const age=s.age,front=s.front,active=s.activeticks,p=[s.p0,s.p1,s.p2];act(0,2700);assert.equal(s.age,age+2700);assert.equal(s.front,front);assert.equal(s.activeticks,active);assert.deepEqual([s.p0,s.p1,s.p2],p);}
  section();
 }
 assert.equal(s.phase,1);assert.equal(s.marks,3);assert.equal(s.markcount,2);assert.equal(s.banks,2);assert.equal(s.opposite,2);assert(s.score>0&&s.carried>0);
 return {events,states,s};
}
