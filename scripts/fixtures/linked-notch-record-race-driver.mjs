/* Independent classroom inventory / elapsed-time / physical room model. */
export const L=1,R=2,U=4,D=8,A=16,B=32,THRESH=12,BONUS=6,N=13,CAP=4;
export const targets=[0,0,1,2,3,4,1,2,0,3,4,1,2],tags=[0,1,0,0,2,0,1,2,2,1,2,2,1];
const otherQueue=[1,0,2,3,5,4,7,6,8,10,9,12,11],P=[
 [2,5,1,5,3,6,2,44],[1,6,0,4,4,5,3,15],[3,4,0,6,4,5,2,18],[2,6,2,5,4,4,0,46],[1,5,0,6,3,5,2,13],[3,4,1,5,4,6,2,20],[2,6,1,4,4,5,0,48],[1,4,2,6,4,5,3,16]
];
export const globalFields=['phase','ticks','level','trial','untimed','reason','budget','gate','r1x','r1y','r2x','r2y','wx','wy','cpunext','cpuperiod','cpuactions','cpulast','left','score'];
export const sideFields=['x','y','gauge','head','len','sel','hand0','hand1','hand2','hand3','prev','consumed','filed','prepared','records','fifo0','fifo1','nstand','removed','placed','accepted','placements','bonuses','draws','spent','moves','blocked','rejected','started','event','dead','occupancy','count','stock','selected','tag'];
export const fields=[...globalFields,...sideFields.map(x=>'h'+x),...sideFields.map(x=>'c'+x)];
const pop=n=>n.toString(2).split('1').length-1;
export const tagOf=(s,id)=>(tags[id]+s.level%3)%3;
export const station=(s,t)=>t===0?[2,s.gate]:t===1?[1,1]:t===2?[1,3]:t===3?[s.r1x,s.r1y]:[s.r2x,s.r2y];
export const slot=(s,t)=>t===0?[3,s.gate]:t===1?[1,0]:[1,4];
export function sideOf(s,k){
 let a=Object.fromEntries(sideFields.map(f=>[f,s[k+f]]));a.hand=Array.from({length:a.len},(_,i)=>a['hand'+i]);a.fifo=Array.from({length:a.nstand},(_,i)=>a['fifo'+i]);return a;
}
function pack(s,k,a){const result={...s};const summary={...a,len:a.hand.length,nstand:a.fifo.length,occupancy:a.fifo.reduce((n,i)=>n|1<<targets[i],0),count:pop(a.records),stock:N-a.head,selected:a.hand[a.sel]??-1,tag:a.hand.length?tagOf(s,a.hand[a.sel]):-1};for(let i=0;i<4;i++)summary['hand'+i]=a.hand[i]??-1;for(let i=0;i<2;i++)summary['fifo'+i]=a.fifo[i]??-1;for(const f of sideFields)result[k+f]=summary[f];return result;}
function derived(s){return {...s,left:s.trial&&!s.untimed?Math.max(0,650-s.ticks):0,score:300*pop(s.hrecords)+10*s.hplacements+Math.max(0,s.budget-s.hspent)};}
export function beginNotch(st,trial,untimed){
 const level=Math.max(0,Math.min(7,st)),[gate,r1x,r1y,r2x,r2y,wx,wy,period]=P[level],cpuperiod=period-(trial?0:4);
 let s={phase:0,ticks:0,level,trial:+!!trial,untimed:+!!untimed,reason:0,budget:78+level*3+(trial?0:12),gate,r1x,r1y,r2x,r2y,wx,wy,cpunext:cpuperiod,cpuperiod,cpuactions:0,cpulast:0};
 for(const k of ['h','c'])s=pack(s,k,{x:0,y:gate,gauge:0,head:0,sel:0,hand:[],prev:-1,consumed:0,filed:0,prepared:0,records:0,fifo:[],removed:-1,placed:-1,accepted:0,placements:0,bonuses:0,draws:0,spent:0,moves:0,blocked:0,rejected:0,started:0,event:0,dead:0});
 return derived(s);
}
const dirs=new Map([[R,[1,0]],[L,[-1,0]],[U,[0,-1]],[D,[0,1]]]);
const occupied=(a,t)=>a.fifo.some(i=>targets[i]===t);
function pass(s,a,x,y){return x>=0&&x<7&&y>=0&&y<5&&(x!==3||y===s.gate)&&(x!==s.wx||y!==s.wy)&&!a.fifo.some(i=>{const [u,v]=slot(s,targets[i]);return x===u&&y===v;});}
export const passable=(s,k,x,y)=>pass(s,sideOf(s,k),x,y);
const remaining=(a,t)=>targets.filter((target,i)=>target===t&&!(a.consumed&(1<<i))).length;
function exhausted(s,a){return +(a.records!==3&&(a.spent>=s.budget||[0,1,2].some(t=>!(a.prepared&(1<<t))&&!remaining(a,t))||[0,1].some(t=>!(a.records&(1<<t))&&!remaining(a,t+3))||a.head===N&&!a.hand.length));}
function refill(a,cpu){if(a.gauge>=THRESH&&a.hand.length<CAP&&a.head<N){a.hand.push(cpu?otherQueue[a.head]:a.head);a.head++;a.gauge-=THRESH;a.draws++;a.event=1;}}
function advanceGauge(a,cpu){a.event=0;a.gauge=Math.min(THRESH,a.gauge+1);refill(a,cpu);}
function consume(a,id){a.consumed|=1<<id;a.hand.splice(a.sel,1);a.sel=Math.max(0,Math.min(a.sel,a.hand.length-1));}
function action(s,a,key,cpu){
 key&=63;if(dirs.has(key)){const [dx,dy]=dirs.get(key);a.spent++;if(pass(s,a,a.x+dx,a.y+dy)){a.x+=dx;a.y+=dy;a.moves++;a.started=1;a.event=2;}else{a.blocked++;a.event=3;}return;}
 if(key===A){if(a.hand.length)a.sel=(a.sel+1)%a.hand.length;a.event=8;return;}
 if(key!==B)return;
 const id=a.hand[a.sel],t=targets[id];if(id===undefined){a.event=7;a.rejected++;return;}
 if(a.x===0&&a.y===s.gate){a.filed|=1<<id;consume(a,id);refill(a,cpu);a.event=6;return;}
 const [x,y]=station(s,t),allowed=a.x===x&&a.y===y&&(t<3?!occupied(a,t):a.prepared===7&&!(a.records&(1<<(t-3))));
 if(!allowed){a.event=7;a.rejected++;return;}
 if(t<3){a.removed=a.fifo.length===2?a.fifo.shift():-1;a.fifo.push(id);a.placed=id;a.prepared|=1<<t;a.placements++;}
 else a.records|=1<<(t-3);
 if(a.prev===tagOf(s,id)){a.bonuses++;a.gauge+=BONUS;}a.prev=tagOf(s,id);a.accepted++;a.started=1;consume(a,id);refill(a,cpu);a.gauge=Math.min(THRESH,a.gauge);a.event=t<3?4:5;
}
function route(s,a,x,y){
 const seen=new Set([a.x+7*a.y]),q=[{x:a.x,y:a.y,actions:[]}];
 for(let i=0;i<q.length;i++){const t=q[i];if(t.x===x&&t.y===y)return t.actions;
  for(const [key,[dx,dy]] of dirs){const nx=t.x+dx,ny=t.y+dy,id=nx+7*ny;if(seen.has(id)||!pass(s,a,nx,ny))continue;seen.add(id);q.push({x:nx,y:ny,actions:[...t.actions,key]});}
 }return null;
}
export const pathNotch=(s,k,x,y)=>route(s,sideOf(s,k),x,y);
function rivalChoice(s,a){
 let target=[0,1,2].find(t=>!(a.prepared&(1<<t)));
 if(target===undefined&&occupied(a,0))target=[1,2].find(t=>!occupied(a,t)&&remaining(a,t));
 if(target===undefined)target=a.records&1?4:3;
 let idx=a.hand.findIndex(id=>targets[id]===target),where=station(s,target);
 if(idx<0&&a.hand.length===CAP){idx=a.hand.findIndex(id=>{const t=targets[id];return (t<3?a.prepared&(1<<t):a.records&(1<<(t-3)))||remaining(a,t)>1;});if(idx>=0)where=[0,s.gate];}
 if(a.x!==where[0]||a.y!==where[1])return route(s,a,...where)?.[0]??0;
 return idx<0?0:a.sel===idx?B:A;
}
export function oracleNotch(old,mask){
 if(old.phase)return old;let s={...old,ticks:old.ticks+1,cpulast:0};
 if(s.trial&&!s.untimed&&s.ticks>=650)return derived({...s,phase:3,reason:4});
 const h=sideOf(s,'h'),c=sideOf(s,'c');advanceGauge(h,false);advanceGauge(c,true);action(s,h,mask,false);
 if(s.ticks>=s.cpunext){const k=c.dead?0:rivalChoice(s,c);s.cpunext+=s.cpuperiod;if(k){s.cpulast=k;s.cpuactions++;action(s,c,k,true);}}
 h.dead=exhausted(s,h);c.dead=exhausted(s,c);
 if(h.records===3&&c.records===3){s.phase=2;s.reason=3;}else if(h.records===3)s.phase=1;else if(c.records===3){s.phase=2;s.reason=1;}else if(h.dead){s.phase=2;s.reason=2;}
 return derived(pack(pack(s,'h',h),'c',c));
}
export const readNotchCore=c=>Object.fromEntries(fields.map((k,i)=>[k,c.notch_get(i)]));
export const unpackNotchAttrs=a=>Object.fromEntries(fields.map(k=>[k,Number(a[k])]));
export const vector=s=>fields.map(k=>s[k]);
export function assertNotch(s,assert){
 for(const k of ['h','c']){
  const a=sideOf(s,k),queue=k==='h'?Array.from({length:N},(_,i)=>i):otherQueue;
  assert(a.gauge>=0&&a.gauge<=THRESH&&a.head>=0&&a.head<=N&&a.hand.length<=CAP&&a.fifo.length<=2);
  assert.equal(a.head,a.draws);assert.equal(a.head,a.hand.length+pop(a.consumed));assert.equal(a.hand.length+pop(a.consumed)+(N-a.head),N);
  assert.equal(new Set(a.hand).size,a.hand.length);assert.equal(new Set(a.fifo).size,a.fifo.length);
  assert.deepEqual(a.hand,queue.slice(0,a.head).filter(id=>!(a.consumed&(1<<id))),'exact drawn identity and queue order');
  assert.equal(a.consumed&~queue.slice(0,a.head).reduce((n,id)=>n|1<<id,0),0);
  assert.equal(a.filed&~a.consumed,0);assert(a.fifo.every(id=>a.consumed&(1<<id)));assert(a.fifo.every(id=>targets[id]<3));assert.equal(new Set(a.fifo.map(id=>targets[id])).size,a.fifo.length);
  assert.equal(a.accepted,pop(a.consumed)-pop(a.filed));assert.equal(a.accepted,a.placements+pop(a.records));assert(a.bonuses<=Math.max(0,a.accepted-1));assert.equal(a.spent,a.moves+a.blocked);assert(pass(s,a,a.x,a.y));
  assert(a.sel>=0&&a.sel<Math.max(1,a.len));if(a.records)assert.equal(a.prepared,7);
 }
 if(s.phase===1){assert.equal(s.hrecords,3);assert.notEqual(s.crecords,3);}
 if(s.phase===2&&s.reason===1)assert.equal(s.crecords,3);
 if(s.phase===2&&s.reason===3){assert.equal(s.hrecords,3);assert.equal(s.crecords,3);}
}
export function restoreNotch(stage,history){let s=beginNotch(stage,false,true);for(const key of history){s=oracleNotch(s,key);if(s.phase)return null;}return s;}
/* Human target sequence for test: actual IDs and station actions, no force state.
   Allow ordinary players to choose either tag and different legal stand orders. */
export function humanDecision(s){
 const h=sideOf(s,'h');let t=[0,1,2].find(n=>!(h.prepared&(1<<n)));if(t===undefined)t=h.records&1?4:3;
 const idx=h.hand.findIndex(id=>targets[id]===t),where=station(s,t);
 if(h.x!==where[0]||h.y!==where[1])return pathNotch(s,'h',...where)?.[0]??0;
 return idx<0?0:h.sel===idx?B:A;
}
