// Test navigator: breadth-first search over the actual authored field and its debris.
// No direct state changes; exported for physical keyboard/pointer driving.
export function relayRoute(x,y,gx,gy,debris){
 const q=[[x,y,[]]],seen=new Set();
 const dir=[[1,-2,0],[2,2,0],[4,0,-2],[8,0,2]];
 while(q.length){
  const [a,b,steps]=q.shift(),code=a+128*b;
  if(seen.has(code))continue;seen.add(code);
  if(Math.abs(a-gx)<=0&&Math.abs(b-gy)<= (gy>34?2:0)){
   const compressed=[];
   for(const mask of steps){const prev=compressed.at(-1);if(prev?.[0]===mask)prev[1]++;else compressed.push([mask,1]);}
   return compressed;
  }
  for(const [m,dx,dy] of dir){
   const ax=a+dx,by=b+dy;
   if(ax<10||ax>116||by<10||by>34||debris.some(([ox,oy,r])=>Math.abs(ax-ox)<=r&&Math.abs(by-oy)<=r))continue;
   if(!seen.has(ax+128*by))q.push([ax,by,[...steps,m]]);
  }
 }
 throw Error('No actual authored relay path to '+[gx,gy].join(','));
}
