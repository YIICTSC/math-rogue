import {networks} from './keyway-archive-networks.mjs';
export const L=1,R=2,U=4,D=8,A=16,B=32,FLOOR=832,HIGH=384,MIDDLE=624;
export const fields=['phase','room','x','y','vy','ground','inventory','picked','opened','visited','spent','score','left','untimed','level','map','age','reason','transitions','blocked','goalRoom','roomCount','doorCount','keyCount','goalY','jumps','lastDoor','collected'];
export function count(n){return n.toString(2).replaceAll('0','').length;}
export function direction(net,a,b){const [x,y]=net.rooms[a],[xx,yy]=net.rooms[b];return xx<x?L:xx>x?R:yy<y?U:D;}
// Independent explicit room/collected/opened state search, instead of the
// compiled core's open-component closure. Collection within a reachable
// room is a legal beneficial move and can be assumed before leaving.
export function reachable(net,r,p,o){
 let queue=[[r,p,o]],seen=new Set();
 for(let i=0;i<queue.length;i++){
  let [room,picked,opened]=queue[i];picked|=net.rooms[room][2];
  const id=[room,picked,opened].join(',');if(seen.has(id))continue;seen.add(id);
  if(room===net.goal)return true;
  let funds=count(picked)-count(opened);
  for(let d=0;d<net.edges.length;d++){
   const [a,b]=net.edges[d],other=a===room?b:b===room?a:-1;if(other<0)continue;
   if(opened&(1<<d))queue.push([other,picked,opened]);else if(funds>0)queue.push([other,picked,opened|(1<<d)]);
  }
 }
 return false;
}
export function reference(level,trial,untimed){
 const stage=trial?8:level,net=networks[stage],s={phase:0,room:0,x:56,y:FLOOR,vy:0,ground:1,picked:0,opened:0,visited:1,score:0,left:-1,untimed,level:stage,map:0,age:0,reason:0,transitions:0,blocked:0,goalRoom:net.goal,roomCount:net.rooms.length,doorCount:net.edges.length,keyCount:net.keys.length,goalY:net.goalY,jumps:0,lastDoor:-1};
 const neighbor=(edge,r)=>{const [a,b]=net.edges[edge];return a===r?b:b===r?a:-1;};
 const find=d=>net.edges.findIndex((_,i)=>neighbor(i,s.room)>=0&&direction(net,s.room,neighbor(i,s.room))===d);
 function funds(){return count(s.picked)-count(s.opened);}
 function traverse(d){
  const e=find(d);if(e<0)return;
  if(!(s.opened&(1<<e))){if(funds()===0){s.blocked=e+1;return;}s.opened|=1<<e;}
  s.room=neighbor(e,s.room);s.visited|=1<<s.room;s.lastDoor=e;s.transitions++;s.vy=0;s.ground=1;
  const spawn={1:[114,FLOOR],2:[14,FLOOR],4:[78,HIGH],8:[50,HIGH]}[d];[s.x,s.y]=spawn;
  if(!reachable(net,s.room,s.picked,s.opened)){s.phase=2;s.reason=1;}
 }
 function snapshot(){const all={...s,inventory:funds(),spent:count(s.opened),collected:count(s.picked)};return fields.map(k=>all[k]);}
 function tick(held,edge){
  if(s.phase)return s.phase;
  s.age++;if(edge&B){s.map^=1;return 0;}if(s.map)return 0;
  s.blocked=0;const dx=((held&R)!==0?2:0)-((held&L)!==0?2:0);s.x=Math.min(124,Math.max(4,s.x+dx));
  const downDoor=s.ground&&s.y===HIGH&&Math.abs(s.x-78)<=6&&find(D)>=0;
  if((edge&D)&&s.ground&&s.y<FLOOR&&!downDoor){s.y+=17;s.ground=0;s.vy=0;}
  if((edge&A)&&s.ground){s.vy=-112;s.ground=0;s.jumps++;}
  const old=s.y;s.vy+=10;s.y+=s.vy;s.ground=0;
  if(s.vy>=0){
   const floors=[[HIGH,40,88],[MIDDLE,12,38],[MIDDLE,90,116],[FLOOR,4,124]];
   const landing=floors.find(([y,l,r])=>y===FLOOR?s.y>=y:old<=y&&s.y>=y&&s.x>=l&&s.x<=r);
   if(landing){s.y=landing[0];s.vy=0;s.ground=1;}
  }
  net.keys.forEach(([r,x,y],i)=>{if(r===s.room&&Math.abs(s.x-x)<=4&&Math.abs(s.y-y*16)<=64)s.picked|=1<<i;});
  if(s.y===FLOOR&&s.x===4&&held&L)traverse(L);
  else if(s.y===FLOOR&&s.x===124&&held&R)traverse(R);
  else if(s.y===HIGH&&s.ground&&edge&U&&Math.abs(s.x-50)<=6)traverse(U);
  else if(s.y===HIGH&&s.ground&&edge&D&&Math.abs(s.x-78)<=6)traverse(D);
  if(!s.phase&&s.room===net.goal&&Math.abs(s.x-64)<=4&&Math.abs(s.y-net.goalY*16)<=48){s.phase=1;s.score=300+25*(stage===8?1:stage)+5*funds();}
  return s.phase;
 }
 return {s,net,snapshot,tick,funds};
}
