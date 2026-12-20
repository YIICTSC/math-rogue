const d=[[1,0,2],[-1,0,1],[0,1,8],[0,-1,4]];
export const end=[13,7];
export function route(grid,a,b){
 const q=[{xy:a,steps:[]}],map=new Set([a.join(',')]);
 for(const {xy:[x,y],steps} of q){
  if(x===b[0]&&y===b[1])return steps;
  for(const [dx,dy,dir] of d){
   const xx=x+dx,yy=y+dy,v=grid[yy]?.[xx],k=xx+','+yy;
   if(v===undefined||Number(v)&1||map.has(k))continue;
   map.add(k);q.push({xy:[xx,yy],steps:[...steps,{dir,x:xx,y:yy}]});
  }
 }
 return null;
}
// All destinations are traversable; compute an exact short order for up to 5.
export function plan(grid,from,remaining){
 if(!remaining.length)return {order:[],length:route(grid,from,end).length};
 let best;
 for(const [i,p] of remaining.entries()){
  const r=route(grid,from,p),v=plan(grid,p,remaining.filter((_,j)=>j!==i)),length=r.length+v.length;
  if(!best||length<best.length)best={order:[p,...v.order],length};
 }
 return best;
}
