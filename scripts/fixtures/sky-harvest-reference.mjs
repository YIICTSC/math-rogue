// Independent executable reference and legal input planner for the greenhouse collector.
export const fields=['phase','age','col','cd','arm','dir','panelMask','caught','quota','score','misses','spawned','active','peak','nextSpawn','lastHeight','lastScore','lastCatch','lastDrop','reason','blocked','lo','hi','left','untimed','level','speed','gap'];
export const quotas=[4,5,6,7,8,9,10,11,3],speeds=[2,2,3,3,3,3,4,4,2],gaps=[31,29,28,26,24,22,20,19,30];
export const L=1,R=2,A=16,B=32;
const bit=(m,c)=>c>=0&&c<=14&&Boolean(m&(1<<c));
export function moveRobot(col,cd,arm,dir,panelMask,held){
 const mov=Number(!!(held&R))-Number(!!(held&L)),aim=Number(!!(held&B))-Number(!!(held&A));let blocked=0;
 cd=Math.max(0,cd-1);
 if(mov&&!cd){if(bit(panelMask,col+mov)){col+=mov;cd=3;}else{blocked=col+mov;cd=2;}}
 if(aim&&(arm===0||aim===dir)){dir=aim;arm=Math.min(84,arm+6);}else arm=Math.max(0,arm-6);
 return [col,cd,arm,dir,blocked];
}
export function hitsLeaf(col,arm,dir,leaf){
 const x=16+16*col+dir*Math.floor(arm/2),y=96-arm;
 return arm>=8&&Math.abs(x-(16+16*leaf[2]))<=9&&Math.abs(y-leaf[3])<=8;
}
export function reference(level,trial,untimed){
 const stage=trial?8:level,s={phase:0,age:0,col:7,cd:0,arm:0,dir:1,panelMask:32767,caught:0,quota:quotas[stage],score:0,misses:0,spawned:0,active:0,peak:0,nextSpawn:1,lastHeight:0,lastScore:0,lastCatch:0,lastDrop:-1,reason:0,blocked:0,lo:0,hi:14,left:-1,untimed,level:stage,speed:speeds[stage],gap:gaps[stage],leaves:Array.from({length:4},()=>[0,0,0,0,0])};
 let serial=172+stage*157;
 const snapshot=()=>[...fields.map(k=>s[k]),...s.leaves.flat()];
 function bounds(){s.lo=s.hi=s.col;while(bit(s.panelMask,s.lo-1))s.lo--;while(bit(s.panelMask,s.hi+1))s.hi++;}
 function tick(held){
  if(s.phase)return s.phase;
  s.age++;[s.col,s.cd,s.arm,s.dir,s.blocked]=moveRobot(s.col,s.cd,s.arm,s.dir,s.panelMask,held);bounds();
  if(s.age>=s.nextSpawn){
   if(s.caught+s.active>=s.quota)s.nextSpawn=s.age+1;
   else{
    const i=s.leaves.findIndex(q=>!q[0]);if(i>=0){
     serial=(Math.imul(serial,1664525)+1013904223)>>>0;
     const base=(serial>>>16)%15;let p=base;for(let j=0;j<15;j++){p=(base+j)%15;if(bit(s.panelMask,p))break;}
     s.spawned++;s.leaves[i]=[1,s.spawned,p,16,(s.spawned+stage)%3];s.active++;s.peak=Math.max(s.peak,s.active);s.nextSpawn=s.age+s.gap;
    }
   }
  }
  for(const q of s.leaves){
   if(s.phase)break;if(!q[0])continue;q[3]+=s.speed;
   if(hitsLeaf(s.col,s.arm,s.dir,q)){
    q[0]=0;s.active--;s.caught++;s.lastCatch=q[1];s.lastHeight=Math.max(0,Math.floor((108-q[3])/2));s.lastScore=10+2*s.lastHeight;s.score+=s.lastScore;
    if(s.caught>=s.quota)s.phase=1;
   }else if(q[3]>=108){
    q[0]=0;s.active--;s.misses++;s.lastDrop=q[2];s.panelMask&=~(1<<q[2]);bounds();
    if(q[2]===s.col){s.reason=1;s.phase=2;}else if(s.lo===s.hi){s.reason=2;s.phase=2;}
   }
  }
  return s.phase;
 }
 return {s,tick,snapshot};
}
const masks=[0,A,B,L,L|A,L|B,R,R|A,R|B];
// Plan the earliest physical hit; no state injection. Pure robot kinematics, known visible leaf,
// current connected floor. Breadth expansion bounds the sequence to the leaf's actual floor deadline.
export function planCapture(s,target){
 const initial=[s.col,s.cd,s.arm,s.dir],nMax=Math.ceil((108-target[3])/s.speed);
 let layer=[{r:initial,m:[]}];
 for(let t=1;t<=nMax;t++){
  const q=[...target];q[3]+=s.speed*t;let next=[],seen=new Set();
  // Prefer high catches (earliest frame) and avoid holes.
  for(const node of layer)for(const mask of masks){
   const r=moveRobot(...node.r,s.panelMask,mask).slice(0,4),key=r.join(',');
   if(seen.has(key))continue;seen.add(key);const m=[...node.m,mask];
   if(hitsLeaf(r[0],r[2],r[3],q))return m;
   next.push({r,m});
  }
  layer=next;
 }
 return null;
}
export function nextLeaf(s){return s.leaves.filter(q=>q[0]).sort((a,b)=>b[3]-a[3]||a[1]-b[1])[0];}
