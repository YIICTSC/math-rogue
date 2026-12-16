type Move={x:number;y:number}
const pi=Math.PI
export const turnDifference=(to:number,from:number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value))

/** Input coordinates stay anchored during one hold on keyboard or touch;
 * the camera cannot create its own oscillating or circular movement. */
export function createFieldHeading(){
 let basis:number|undefined,lastManual=-Infinity,reversedFor=0
 return {
  release(){basis=undefined;reversedFor=0},
  manual(now:number){basis=undefined;lastManual=now;reversedFor=0},
  input(x:number,y:number,yaw:number):Move{
   basis??=yaw
   return {x:x*Math.cos(basis)+y*Math.sin(basis),y:-x*Math.sin(basis)+y*Math.cos(basis)}
  },
  follow(yaw:number,dx:number,dy:number,elapsed:number,now:number){
   if(!Number.isFinite(yaw)||!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<.25||now-lastManual<900)return yaw
   // World Z uses a 60-degree cell aspect (see ForestStage.zOf).
   const desired=Math.atan2(-dx,-dy/Math.sqrt(.75)),turn=turnDifference(desired,yaw)
   const dt=clamp(elapsed,0,48)
   if(Math.abs(turn)>pi*.68){
    reversedFor+=dt
    if(reversedFor<330)return yaw // short backsteps retain the current view
   }else if(Math.abs(turn)<pi*.46)reversedFor=0
   if(Math.abs(turn)<.055)return yaw
   const eased=turn*(1-Math.exp(-dt/190))
   return turnDifference(yaw+clamp(eased,-.0045*dt,.0045*dt),0)
  },
 }
}
