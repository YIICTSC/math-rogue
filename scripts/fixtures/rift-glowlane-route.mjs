export const Directions=[[1,0,0],[0,1,32],[-1,0,64],[0,-1,96]];
export const startCell=(x,y)=>[Math.floor(x/256),Math.floor(y/256)];
export const center=x=>x*256+128;
export const diffAngle=(f,a)=>(a-f+192)%128-64;
export function route(grid,start,goal){
 const key=p=>p.join(':');
 const pending=[[start,[]]],seen=new Set([key(start)]);
 for(const [pos,path]of pending){
  if(key(pos)===key(goal))return path;
  for(const [dx,dy,yaw]of Directions){
   const to=[pos[0]+dx,pos[1]+dy],name=key(to);
   if(grid[to[1]]?.[to[0]]!=='0'||seen.has(name))continue;
   seen.add(name);pending.push([to,[...path,{from:pos,to,yaw,axis:dx?'x':'y',dir:dx||dy}]]);
  }
 }
 throw Error('New gallery is disconnected '+key(start)+' → '+key(goal));
}
