// Independent reference from the original Learning Rogue design; no upstream code.
export const full=[[3,20,43,2,1,5,45,32,4],[3,21,45,3,2,5,44,34,4],[4,19,39,3,1,5,46,32,4],[4,22,46,4,2,5,40,34,4],[4,20,41,4,2,6,43,40,4],[5,22,43,3,2,4,47,28,4],[5,19,40,4,3,6,42,38,4],[5,21,42,4,3,5,46,34,4]],trial=[[2,20,43,2,1,5,45,32,4],[2,21,44,3,2,5,44,34,4],[2,19,39,3,1,5,46,32,4],[2,22,46,4,2,5,40,34,4],[2,20,41,4,2,6,43,40,4],[2,22,43,3,2,4,47,28,4],[2,19,40,4,3,6,42,38,4],[2,21,42,4,3,5,46,34,4]];
export const fields=['phase','level','trial','variant','ticks','anchor','goal','length','gap','dx','dy','speed','amplitude','gravity','radius','swing','angle','x','y','vx','vy','px','py','nx','ny','ready','eta','releases','transfers','score','stars','flight','flighttotal','event','distance','camera','guide','reason','hitx','hity','hitt','origin'];
const tab=Array.from({length:256},(_,i)=>Math.round(Math.sin(i*Math.PI/128)*1024)),Q=256;
const sin=p=>tab[p&255],scale=(v,q)=>(Math.trunc(v*q/1024)||0);
export function position(s,i,t,phase){
 const p=station(s,i,t),angle=scale(s.amplitude,sin(phase));return {x:p.x+scale(s.length*Q,sin(angle)),y:p.y+scale(s.length*Q,sin(angle+64)),angle};
}
export function station(s,i,t){return {x:(16+i*s.gap+(i*11)%5-2)*Q+scale(s.dx*Q,sin(t*2+i*57)),y:(17+(i*7)%5-2)*Q+scale(s.dy*Q,sin(t*3+i*83+31))};}
function attach(s){
 const p=position(s,s.anchor,s.ticks,s.swing),n=position(s,s.anchor,s.ticks+1,s.swing+s.speed);
 s.angle=p.angle;s.x=p.x;s.y=p.y;s.vx=n.x-p.x;s.vy=n.y-p.y;
}
export function atRing(s,t,x,y,vx){
 const {x:px,y:py}=station(s,s.anchor+1,t),rx=x-px,ry=y-(py+s.length*Q);
 return vx>0&&rx*rx+ry*ry<=(s.radius*Q)**2;
}
function missed(s,t,x,y){if(y>64*Q)return 1;return x<station(s,s.anchor,t).x-55*Q||x>station(s,s.anchor+1,t).x+32*Q?2:0;}
function trajectory(s){
 let x=s.x,y=s.y,vy=s.vy;
 for(let j=1;j<160;j++){x+=s.vx;vy+=s.gravity;y+=vy;if(atRing(s,s.ticks+j,x,y,s.vx))return j;if(missed(s,s.ticks+j,x,y))return 0;}return 0;
}
function observe(s){
 const p=station(s,s.anchor,s.ticks),n=station(s,Math.min(s.goal,s.anchor+1),s.ticks);
 s.px=p.x;s.py=p.y;s.nx=n.x;s.ny=n.y;
 s.eta=s.phase===0?trajectory(s):0;s.ready=+(s.eta>0);
 s.distance=Math.max(s.distance,Math.max(0,Math.trunc((s.x-s.origin)/Q)));s.camera=Math.max(0,Math.trunc(s.x/Q)-26);
 return s;
}
export function make(level,isTrial,seed){
 level=Math.max(0,Math.min(7,level));const variant=seed&7,c=(isTrial?trial[variant]:full[level]);
 const s=Object.fromEntries(fields.map(k=>[k,0]));Object.assign(s,{level,trial:+!!isTrial,variant,guide:1},Object.fromEntries(['goal','length','gap','dx','dy','speed','amplitude','gravity','radius'].map((k,i)=>[k,c[i]])));
 attach(s);s.origin=s.x;return observe(s);
}
export function tick(prev,edge=0){
 if(prev.phase>=2)return {...prev};
 const s={...prev,ticks:Math.min(10_000_000,prev.ticks+1),event:0};
 if(edge&32){s.guide=1-s.guide;s.event=5;}
 if(prev.phase===0&&(edge&16)){s.phase=1;s.releases++;s.flight=0;s.event=1;}
 if(s.phase===0){s.swing=(s.swing+s.speed)&255;attach(s);}
 else {
  s.flight++;s.flighttotal++;s.x+=s.vx;s.vy+=s.gravity;s.y+=s.vy;
  if(atRing(s,s.ticks,s.x,s.y,s.vx)){
   Object.assign(s,{hitx:s.x,hity:s.y,hitt:s.ticks});s.anchor++;s.transfers++;s.score+=100+Math.max(0,30-s.flight);s.swing=0;s.event=2;
   if(s.anchor===s.goal){s.phase=2;s.event=3;s.stars=s.ticks<=s.goal*90?3:s.ticks<=s.goal*180?2:1;}
   else{s.phase=0;attach(s);}
  }else{const reason=missed(s,s.ticks,s.x,s.y);if(reason){s.phase=3;s.event=4;s.reason=reason;}}
 }
 return observe(s);
}
export function vector(s){const pods=Array.from({length:6},(_,i)=>i>s.goal?[-1,-1]:Object.values(station(s,i,s.ticks))).flat();return [...fields.map(k=>s[k]),...pods];}
