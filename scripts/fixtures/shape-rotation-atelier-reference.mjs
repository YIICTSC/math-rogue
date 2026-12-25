// Independent functional reference; no native core import.
export const vectors={1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]};
const hd=(a,b)=>Math.min((a-b+4)%4,(b-a+4)%4);
export function createShape(level,short,seed){
 const stage=short?8:Math.max(0,Math.min(7,level)),variant=short?(seed>>>0)&7:0;
 const cols=short?2:[2,2,3,3,3,4,4,4][stage],count=cols*2;
 let parts=Array.from({length:count},(_,i)=>{
  const target=(stage+3*variant+2*i+(i**2)%3)%4;
  const offset=i===(stage+variant)%count?0:1+(stage+variant+5*i+i**2)%3;
  return {shape:(i+3*stage+variant)%8,current:(target+offset)%4,target};
 });
 const minimum=parts.reduce((sum,p)=>sum+hd(p.current,p.target),0);
 return {phase:0,stage,cols,count,cursor:0,moves:0,minimum,budget:minimum+(short?2:2+Math.floor(stage/3)),score:0,stars:0,trial:+!!short,variant,turns:0,last:0,event:0,parts};
}
export function transition(s,k){
 if(s.phase)return s;
 if(vectors[k]){
  const [dx,dy]=vectors[k],x=s.cursor%s.cols+dx,y=Math.floor(s.cursor/s.cols)+dy;
  return x<0||x>=s.cols||y<0||y>=2?s:{...s,cursor:y*s.cols+x,turns:s.turns+1,last:k,event:1};
 }
 if(k!==16&&k!==32)return s;
 const parts=s.parts.map((p,i)=>i===s.cursor?{...p,current:(p.current+(k===16?3:1))%4}:p);
 const moves=s.moves+1,won=parts.every(p=>p.current===p.target),phase=won?1:moves===s.budget?2:0;
 const stars=!won?0:moves===s.minimum?3:moves===s.minimum+1?2:1;
 return {...s,parts,moves,phase,stars,score:won?100+20*s.count+30*stars+5*(s.budget-moves):0,turns:s.turns+1,last:k,event:won?3:phase===2?4:2};
}
export function flatten(s){
 const cells=key=>Array.from({length:8},(_,i)=>s.parts[i]?.[key]??-1);
 return [s.phase,s.stage,s.cols,s.count,s.cursor,s.moves,s.minimum,s.budget,s.budget-s.moves,s.parts.filter(p=>p.current===p.target).length,s.score,s.stars,s.trial,s.variant,-1,1,s.phase===2?1:0,s.turns,s.last,s.event,s.turns,0,0,0,...cells('shape'),...cells('current'),...cells('target')];
}
export function solveParts(start){
 let s=start,result=[];function send(k){result.push(k);s=transition(s,k);}
 for(let i=0;i<s.count&&!s.phase;i++){
  const p=s.parts[i];if(p.current===p.target)continue;
  while(Math.floor(s.cursor/s.cols)>Math.floor(i/s.cols))send(4);
  while(Math.floor(s.cursor/s.cols)<Math.floor(i/s.cols))send(8);
  while(s.cursor%s.cols>i%s.cols)send(1);
  while(s.cursor%s.cols<i%s.cols)send(2);
  const delta=(p.target-p.current+4)%4;
  for(let j=0;j<(delta===3?1:delta);j++)send(delta===3?16:32);
 }
 return result;
}
