import {readFileSync} from 'node:fs';
export const courses=JSON.parse(readFileSync(new URL('./waterlab-courses.json',import.meta.url),'utf8'));
export const pulseSave='learning-rogue:waterlab-pulse-line:v1';
export const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'KeyZ',32:'KeyX',64:'Escape'};
export const codes=['.','-','|','a','b','c','d','F','f','>','v','^','<','S','G','#'];
export const fields=['phase','age','cursor','head','heading','placed','remaining','pressure','points','filtered','valved','settling','event','serial','fault','distance','left','room','next','next2','next3','source','sink','edits'];
export const nativeFields=[...Array(145).keys()].filter(i=>!(i>=69&&i<=71)&&!(i>=117&&i<=119));
export function moves(start,target){
 const px=start%9,py=Math.floor(start/9),x=target%9,y=Math.floor(target/9);
 return [...Array(Math.abs(px-x)).fill(px>x?1:2),...Array(Math.abs(py-y)).fill(py>y?4:8)];
}
export function coursePlan(room,{damage=false,reverse=false}={}){
 const board=courses[room];if(!board)throw Error('unknown water course');
 let cursor=board.route[0]+1;
 const actions=[];const move=at=>{for(const k of moves(cursor,at))actions.push({k});cursor=at;};
 const at=i=>board.placements.find(p=>p.at===i);
 for(let i=1;i<board.route.length;i++){
  const target=board.route[i],from=board.route[i-1],s=at(target);
  if(s?.put){
   if(s.decoyBefore){
    if(reverse){
     move(target);actions.push({k:16},{k:32,w:{fault:3,pressure:1,head:from}},{k:16});
    }else{
     const spare=[...board.board].findIndex((c,j)=>c==='.'&&!board.route.includes(j));
     if(spare<0)throw Error('decoy has no spare');
     move(spare);actions.push({k:16});move(target);actions.push({k:16});
    }
   }else{move(target);actions.push({k:16});}
  }
  actions.push({k:32,w:{head:target,distance:i,phase:i===board.route.length-1?1:0}});
  if(s?.filter)actions.push({k:32,w:{head:target,settling:0,filtered:1,phase:0},capture:room===8});
  if(damage&&i===1)actions.push({k:32,w:{head:target,pressure:1,fault:1,phase:0}});
 }
 return actions;
}
