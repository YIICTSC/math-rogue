export const scaleRooms=[[[0,2],[4,3],[3,4]],[[5,3],[1,4],[2,5]],[[4,4],[2,3],[0,3]],[[3,5],[1,4],[5,2]],[[2,4],[0,2],[5,3]],[[3,3],[4,5],[1,3]],[[5,3],[2,4],[0,2]],[[1,5],[4,5],[0,3]]];
export const scaleTrial=[[0,2],[4,4]];
const arms=[-3,-2,-1,1,2,3];
export const solveCounter=(v)=>{const sign=Math.sign(arms[v[0]]),pool=arms.map((a,i)=>[a,i]).filter(a=>Math.sign(a[0])===-sign).map(x=>x[1]);const options=[-1,...pool];
for(const a of options)for(const b of options)for(const c of options){const v2=[a,b,c],w=v2.filter(x=>x>=0);if(new Set(w).size!==w.length)continue;
let sum=v[1]*arms[v[0]];for(let i=0;i<3;i++)if(v2[i]>=0)sum+=(i+1)*arms[v2[i]];
if(!sum)return v2;}
throw Error(`No solution for ${v}`);};
