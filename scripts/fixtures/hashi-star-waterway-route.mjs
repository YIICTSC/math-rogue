// Independent board-solving test oracle. No source board or generator is used.
function perpendicular([a,b],[c,d],islands){
 const [ax,ay]=islands[a],[bx,by]=islands[b],[cx,cy]=islands[c],[dx,dy]=islands[d];
 const horizontal=ay===by;
 if(horizontal===(cy===dy))return false;
 const low=(u,v,w)=>Math.min(u,w)<v&&v<Math.max(u,w);
 return horizontal?low(ax,cx,bx)&&low(cy,ay,dy):low(cx,ax,dx)&&low(ay,cy,by);
}
export function enumerateWaterway(islands,edges,cap=2){
 const demand=islands.map(r=>r[2]),options=edges.map((_,i)=>edges.flatMap((e,j)=>j<i&&perpendicular(edges[i],e,islands)?[j]:[]));
 const links=edges.map(e=>e.slice(0,2)),levels=edges.map(()=>0),counts=demand.map((_,i)=>links.filter(e=>e.includes(i)).length),results=[];
 function isOneNetwork(){
  const seen=[0];
  for(let k=0;k<seen.length;k++)for(const [e,[a,b]] of links.entries())if(levels[e]){
   const next=a===seen[k]?b:b===seen[k]?a:-1;
   if(next!==-1&&!seen.includes(next))seen.push(next);
  }
  return seen.length===demand.length;
 }
 function search(i){
  if(results.length>=cap)return;
  if(i===links.length){
   if(demand.every(n=>n===0)&&isOneNetwork())results.push(levels.slice());
   return;
  }
  const [a,b]=links[i];
  --counts[a];--counts[b];
  const limit=Math.min(2,demand[a],demand[b],options[i].some(j=>levels[j])?0:2);
  for(let c=Math.max(0,demand[a]-2*counts[a],demand[b]-2*counts[b]);c<=limit;c++){
   levels[i]=c;demand[a]-=c;demand[b]-=c;search(i+1);demand[a]+=c;demand[b]+=c;
  }
  levels[i]=0;++counts[a];++counts[b];
 }
 search(0);return results;
}
export const parseWaterway=rows=>rows.split(';').filter(Boolean).map(l=>l.split(',').map(Number));
export const observeWaterway=el=>el.evaluate(e=>{
 const {hsIslands,hsBridges,hsPhase,hsCursor,hsStage,hsEvent,hsQualified,hsMoves,hsFilled,hsRefused,hsConnected,hsDegreeOk}=e.dataset;
 const rows=s=>s.split(';').filter(Boolean).map(l=>l.split(',').map(Number));
 return {phase:+hsPhase,stage:+hsStage,cursor:+hsCursor,connected:+hsConnected,degreeOK:+hsDegreeOk,
  event:+hsEvent,qualified:hsQualified==='true',moves:+hsMoves,filled:+hsFilled,refused:+hsRefused,islands:rows(hsIslands),bridges:rows(hsBridges)};
});
export async function solveWaterway({observe,press,until}) {
 const board=await observe(),possible=enumerateWaterway(board.islands,board.bridges);
 if(possible.length!==1)throw Error('Newly authored Waterway layout must have exactly one solution');
 const solution=possible[0];
 for(let i=0;i<solution.length;i++){
  let s=await observe();if(s.phase!==2||until?.(s))return s;
  for(let l=0;s.cursor!==i&&l<solution.length;l++){await press(2);s=await observe();}
  if(s.cursor!==i)throw Error('Native bridge selector did not reach '+i);
  while(s.bridges[i][2]>solution[i]){await press(32);s=await observe();}
  while(s.bridges[i][2]<solution[i]){
   const used=s.moves;await press(16);s=await observe();
   if(s.moves!==used+1)throw Error('Native bridge "+": refused legal installation '+i+' '+JSON.stringify(s));
   if(s.phase!==2||until?.(s))return s;
  }
 }
 return observe();
}
