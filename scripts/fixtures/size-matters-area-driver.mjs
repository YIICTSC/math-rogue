export const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,PERIOD=120,FIELDS=148;
export const count=shape=>shape.reduce((n,x)=>n+Number(!!x),0);
export function split(shape,axis,cut){let low=0,high=0;for(let i=0;i<36;i++)if(shape[i]){if((axis===0?i%6:Math.floor(i/6))<cut)low++;else high++;}return [low,high];}
export function decode(row){return {phase:row[0],ticks:row[1],number:row[2],goal:row[3],done:row[4],life:row[5],score:row[6],kind:row[7],cursor:row[8],axis:row[9],cutAt:row[10],picked:row[11],other:row[12],feedback:row[13],wrong:row[14],answers:row[15],level:row[16],trial:row[17],untimed:row[18],left:row[19],selA:row[20],selB:row[21],subLeft:row[22],subRight:row[23],areas:row.slice(24,27),reason:row[27],cells:Array.from({length:3},(_,i)=>row.slice(40+36*i,76+36*i))};}
const move=(a,b)=>Array(Math.abs(a-b)).fill(a<b?RIGHT:LEFT);
export function areaActions(s,right=true){
 if(s.phase)return [];
 if(s.feedback)return [A];
 const areas=s.cells.map(count);
 if(s.kind===0){const large=areas[0]>areas[1]?0:1,want=right?large:1-large;return [...move(s.cursor,want),A];}
 if(s.kind===1){
  const choices=[];
  for(let axis=0;axis<2;axis++)for(let cut=1;cut<=5;cut++){const [a,b]=split(s.cells[0],axis,cut),ok=a>0&&a===b;if(ok===right)choices.push({axis,cut,cost:Number(axis!==s.axis)+Math.abs(cut-s.cutAt)});}
  choices.sort((a,b)=>a.cost-b.cost||a.axis-b.axis||a.cut-b.cut);
  if(!choices.length)throw Error('No '+(right?'equal':'unequal')+' cut');
  const q=choices[0];return [...q.axis===s.axis?[]:[q.axis===1?UP:DOWN],...move(s.cutAt,q.cut),A];
 }
 let pair;
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)if((areas[i]===areas[j])===right&&!pair)pair=[i,j];
 if(!pair)throw Error('No pair');
 if(s.picked>=0&&pair.includes(s.picked)){const q=pair.find(x=>x!==s.picked);return [...move(s.cursor,q),A];}
 return [...s.picked>=0?[B]:[],...move(s.cursor,pair[0]),A,...move(pair[0],pair[1]),A];
}
export const shortWin=[RIGHT,A,A,A,A,A,RIGHT,RIGHT,A];
export const shortLose=[A,A,A,A,A];
