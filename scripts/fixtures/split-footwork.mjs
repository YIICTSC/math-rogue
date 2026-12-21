export const authored=[[[25,0,1,2],[50,2,0,3],[75,1,0,3]],[[22,2,1,3],[44,0,0,2],[73,2,0,3]],[[31,1,1,2],[57,0,1,2],[78,1,0,2],[100,2,1,3]],[[20,0,0,2],[51,2,0,2],[79,0,1,2],[104,1,1,3]],[[24,2,1,2],[47,0,1,2],[65,2,0,1],[89,0,1,2]],[[22,1,1,2],[50,0,0,1],[68,1,0,1],[97,2,1,2]],[[18,2,0,1],[44,0,0,1],[63,2,1,2],[83,0,0,1],[110,1,1,2]],[[24,0,1,1],[43,2,0,1],[65,1,0,1],[89,2,1,1],[109,0,0,2]],[[24,0,1,2],[43,2,0,2]]];
export function stridePlan([at,lane,required,width],from,last){
 const visited=new Set(),q=[[from,last,[]]];
 while(q.length){
  const [x,old,path]=q.shift();if(visited.has(x+','+old))continue;visited.add(x+','+old);
  const foot=1-old;
  for(const trim of [0,-1,1]){
   const xp=x+(foot===0?3:5)+trim;const history=[...path,{foot,trim,x:xp,lane}];
   if(xp>=at){if(xp<=at+width&&foot===required)return history;}
   else q.push([xp,foot,history]);
  }
 }throw Error('No alternate-stride path from '+from+' to mat '+at);
}
export const mask=(p)=>(p.foot===0?16:32)|(p.trim===-1?1:p.trim===1?2:0);
