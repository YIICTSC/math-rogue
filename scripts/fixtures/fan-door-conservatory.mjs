import assert from 'node:assert/strict';
export const width=15,height=9;
export const motion=[-1,1,-width,width];
export const directions=[-width,1,width,-1];
export const keys=' LRUDABX';
const point=(x,y)=>y*width+x;
export const shortProof={
 rightHandStall:'RA',blockedCorner:point(4,3),freeDestination:point(4,2),extraStalls:'AA',
 releaseAndSweep:'RRBLA',reservedCorner:point(4,3),openingPad:point(3,3),pivot:point(5,2),witnessTicks:2,
};
/** Independent graph planner on the authored board data. The planner does not use fd_step. */
export function routeOf(e,stage){
 e.fd_begin(stage,0);
 const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const floor=range(width*height,i=>!!e.fd_cell(i)),mark=range(4,i=>e.fd_marker(i));
 const gates=range(2,i=>({pivot:e.fd_gate(i,0),pad:e.fd_gate(i,1),initial:e.fd_gate(i,2)}));
 const start={pos:e.fd_get(1),hold:0,planted:0,angle:gates.map(g=>g.initial),path:''};
 const q=[start],seen=new Set();
 const encode=s=>[s.pos,s.hold,s.planted,...s.angle].join(',');
 const record=s=>{const k=encode(s);if(seen.has(k))return;seen.add(k);q.push(s);};
 const arm=(s,i)=>gates[i].pivot+directions[s.angle[i]];
 for(let index=0;index<q.length;index++){
  const s=q[index];if(s.planted===3)return {plan:s.path,states:seen.size,gates,floor,mark};
  for(let i=0;i<4;i++){
   const pos=s.pos+motion[i];
   if(floor[pos]&&pos!==arm(s,0)&&pos!==arm(s,1))record({...s,pos,path:s.path+keys[1+i]});
  }
  const gate=gates.findIndex(g=>g.pad===s.pos);
  if(gate!==-1){
   for(const [word,d] of [['A',1],['B',-1]]){
    const a=s.angle[gate],next=(4+a+d)&3,v=gates[gate].pivot;
    const target=v+directions[next],sweep=target+directions[a];
    const fixed=[arm(s,1^gate),s.pos,...mark.slice(0,2).map((b,i)=>s.hold===i+1?-1:s.planted&(1<<i)?mark[2+i]:b)];
    if(floor[target]&&floor[sweep]&&!fixed.includes(target)&&!fixed.includes(sweep)){
     const angle=s.angle.slice();angle[gate]=next;record({...s,angle,path:s.path+word+'    '});
    }
   }
  }else if(s.hold){
   if(mark[1+s.hold]===s.pos)record({...s,hold:0,planted:s.planted|(1<<(s.hold-1)),path:s.path+'B'});
  }else{
   const i=mark.slice(0,2).indexOf(s.pos);
   if(i!==-1&&!(s.planted&(1<<i)))record({...s,hold:i+1,path:s.path+'B'});
  }
 }
 throw Error('authored stage cannot be solved: '+stage);
}
export function advance(e,route){
 for(const c of route){const i=keys.indexOf(c);assert(i>=0);e.fd_step(i);}
}
