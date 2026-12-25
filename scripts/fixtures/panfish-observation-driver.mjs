export const L=1,R=2,U=4,D=8,A=16,B=32,PERIOD=120,FIELDS=78;
export const STILL=0,HORIZONTAL=1,SLOW=2,VERTICAL=3;
export function decodePanfish(row){return {phase:row[0],ticks:row[1],x:row[2],depth:row[3],slow:row[4],delay:row[5],still:row[6],motion:row[7],integrity:row[8],count:row[9],found:row[10],score:row[11],observed:row[12],moved:row[13],duplicates:row[14],obstructions:row[15],lastEvent:row[16],lastFish:row[17],reason:row[18],level:row[19],trial:row[20],untimed:row[21],left:row[22],retracts:row[23],slowMoves:row[24],reactMask:row[25],weeds:row.slice(32,48),fish:Array.from({length:row[9]},(_,i)=>{const a=row.slice(48+i*6,54+i*6);return {kind:a[0],x:a[1],depth:a[2],need:a[3],interest:a[4],latch:a[5]};})};}
export const stepsX=(a,b)=>Array(Math.abs(a-b)).fill(a<b?R:L);
const down=n=>Array(n).fill(D);
export function visitFish(s,index){
 const f=s.fish[index];if(!f||s.observed&(1<<index))return [];
 const safe=x=>x>0&&x<15&&(!s.weeds[x]||s.weeds[x]>f.depth);
 const avoid=x=>!s.fish.some((g,j)=>j!==index&&(s.observed&(1<<j))&&g.need===VERTICAL&&g.depth<=f.depth&&Math.abs(g.x-x)<=1);
 const options=[];
 for(let target=1;target<=14;target++){
  if(!safe(target)||Math.abs(target-f.x)>(f.need===STILL?3:1))continue;
  if(f.need===HORIZONTAL||f.need===SLOW){
   for(const start of [target-1,target+1])if(safe(start))options.push({start,target,cost:Math.abs(target-f.x)*40+Math.abs(s.x-start)+(avoid(start)?0:200)});
  }else options.push({start:target,target,cost:Math.abs(target-f.x)*40+Math.abs(s.x-target)+(avoid(target)?0:200)});
 }
 options.sort((a,b)=>a.cost-b.cost||a.start-b.start);
 if(!options.length)throw Error('No safe approach');
 const q=options[0],cmd=[B,...s.slow?[A]:[],...stepsX(s.x,q.start),...down(f.depth)];
 if(f.need===HORIZONTAL)cmd.push(q.target>q.start?R:L);
 else if(f.need===SLOW)cmd.push(A,q.target>q.start?R:L);
 else if(f.need===STILL)cmd.push(...Array(7).fill(0));
 return cmd;
}
export const shortFirst=[L,D,D,L];
export const shortWin=[...shortFirst,B,...Array(7).fill(R),...Array(4).fill(D),...Array(7).fill(0)];
export const shortLose=[R,...Array(9).fill(D)];
export const duplicateRoute=[...shortFirst,B,R,D,D,L,R,D,D,L,R,D,D,L];
