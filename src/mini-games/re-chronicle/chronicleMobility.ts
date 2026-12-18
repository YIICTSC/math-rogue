import type { Block, Point } from './world.ts';
/** The craft kit is borrowed for one optional circuit in the existing backstage assembly room. */
export const MOBILITY_ROOM='backstageFoundry';
export const MOBILITY_BENCH={x:332,y:520};
export const TRANSFER_CURTAIN:Block=[689,458,13,62];
export const FOLD_TUNNEL:Block=[783,474,135,28];
export const MOTH_DRAFT:Block=[468,263,152,248];
export const MOTH_LEDGE:Block=[584,277,141,12];
export const MIST_GRILLE:Block=[1356,379,19,92];
export const MIST_CANOPY:Block=[1315,346,126,17];
export const MIST_LEDGE:Block=[1367,450,133,12];
export const IMPULSE_PLATE:Block=[967,359,75,13];
export const IMPULSE_BRIDGE:Block=[1064,378,125,12];
export const THREAD_ANCHOR={x:1138,y:296};
export const BEAT_NOTES=[{x:563,y:439},{x:645,y:401},{x:738,y:365}] as const;
export const TEST_FIXTURES=[
 {id:'heat',box:[1138,385,76,31] as Block},{id:'pressure',box:[1299,407,81,48] as Block},
] as const;
export type MobilityAction='fold'|'moth'|'mist'|'hook'|'protection'|'impulse';
export type MobilityWard='none'|'heat'|'pressure';
export type MobilityMessage='equipped'|'folded'|'unfolded'|'blocked'|'brake'|'latch'|'release'|'heat'|'pressure'|'bare'
 |'heatHit'|'pressureHit'|'cover'|'beat'|'ring'|'needsFold'|'torn'|'moth'|'mist'|'mothMark'|'mistMark';
type Swing={angle:number;swing:number;len:number;until:number};
export type MobilityState={
 ready:boolean; folded:boolean; moth:boolean; mist:boolean; mothMark:boolean; mistMark:boolean; ward:MobilityWard; charge:number; route:-1|0|1; curtainOpen:boolean; plateOpen:boolean;
 beatBits:number; ringBits:number; bridge:{when:number;box:Block}|null; rope:Swing|null; target:Point|null;
 heatDwell:number; pressureDwell:number; holdRiseUntil:number; message:MobilityMessage|null; messageUntil:number;
};
export type MobilityActor=Point&{vx:number;vy:number;grounded:boolean;gravity:1|-1;face:-1|1;hurt:number;dash:number;jumpBuffer:number;invulnerable:number};
type MobilityInput={action?:MobilityAction;dir:-1|0|1;jump:boolean;attack:boolean};
export const newMobility=():MobilityState=>({ready:false,folded:false,moth:false,mist:false,mothMark:false,mistMark:false,ward:'none',charge:0,route:0,curtainOpen:false,plateOpen:false,
 beatBits:0,ringBits:0,bridge:null,rope:null,target:null,heatDwell:0,pressureDwell:0,holdRiseUntil:0,message:null,messageUntil:0});
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
const overlaps=(p:Point,b:Block,height:number,half:number)=>p.x+half>b[0]&&p.x-half<b[0]+b[2]&&p.y>b[1]&&p.y-height<b[1]+b[3];
const say=(s:MobilityState,msg:MobilityMessage,tick:number)=>{s.message=msg;s.messageUntil=tick+96;};
export function toggleMobilityKit(s:MobilityState,tick:number){
 const ready=!s.ready;Object.assign(s,newMobility(),{ready});
 if(ready)say(s,'equipped',tick);
}
export function mobilityHitbox(s:MobilityState){return !s.ready?null:s.folded?{half:6,height:14}:s.moth?{half:7,height:19}:s.mist?{half:5,height:23}:null;}
export function mobilitySolids(s:MobilityState,solid:Block[]):Block[]{
 if(!s.ready)return solid;
 return [...solid,FOLD_TUNNEL,MIST_CANOPY,...s.mist?[]:[MIST_GRILLE],...s.curtainOpen?[]:[TRANSFER_CURTAIN],...s.plateOpen?[]:[IMPULSE_PLATE]];
}
export function mobilityPlatforms(s:MobilityState,base:readonly Block[],tick:number):readonly Block[]{
 return [...base,...s.ready?[MOTH_LEDGE,MIST_LEDGE]:[],...s.ready&&s.plateOpen?[IMPULSE_BRIDGE]:[],...s.ready&&s.bridge&&s.bridge.when>=tick?[s.bridge.box]:[]];
}
export function beatActive(tick:number,index:number){
 const phase=(tick+12*index)%68;
 return phase>=18&&phase<47;
}
export function mobilitySpeed(s:MobilityState){
 if(!s.ready)return 1;
 if(s.folded)return .78;
 if(s.moth)return .82;
 if(s.mist)return 1.14;
 return s.charge>=29?1+Math.min(.91,(s.charge-25)*.055):1;
}
export function applyMobility(s:MobilityState,p:MobilityActor,input:MobilityInput,tick:number,solids:Block[]){
 if(!s.ready)return;
 s.target=null;
 if(s.messageUntil<tick)s.message=null;
 const action=input.action;
 if(action==='protection'){
  s.ward=s.ward==='none'?'heat':s.ward==='heat'?'pressure':'none';
  say(s,s.ward==='none'?'bare':s.ward,tick);
 }
 if((action==='fold'||action==='moth'||action==='mist')&&!s.rope){
  const was=action==='fold'?s.folded:action==='moth'?s.moth:s.mist;
  const next=was?'normal':action;
  const size=next==='fold'?[14,6]:next==='moth'?[19,7]:next==='mist'?[23,5]:[31,9];
  const targetBlocks=next==='mist'?solids.filter(b=>b!==MIST_GRILLE):[...solids,MIST_GRILLE];
  if(targetBlocks.some(b=>overlaps(p,b,size[0],size[1])))say(s,'blocked',tick);
  else {
   s.folded=next==='fold';s.moth=next==='moth';s.mist=next==='mist';s.charge=0;
   say(s,s.folded?'folded':s.moth?'moth':s.mist?'mist':'unfolded',tick);
  }
 }
 if(action==='impulse'&&!s.rope&&!s.plateOpen&&Math.abs(p.x-1001)<33&&Math.abs(p.y-359)<14&&p.grounded){
  if(!s.folded)say(s,'needsFold',tick);
  else{
   s.plateOpen=true;p.vy=-10.4;p.vx=p.face*2.2;p.grounded=false;p.jumpBuffer=0;
   s.holdRiseUntil=tick+18;say(s,'cover',tick);
  }
 }
 if(action==='hook'){
  if(s.rope){s.rope=null;say(s,'release',tick);p.vy=Math.min(p.vy,-3.4);}
  else if(!p.hurt&&!s.folded&&!s.moth&&!s.mist){
   const dx=p.x-THREAD_ANCHOR.x,dy=p.y-17-THREAD_ANCHOR.y,l=Math.hypot(dx,dy);
   if(dy>26&&l<=157&&l>=46){
    s.rope={angle:clamp(Math.atan2(dx,dy),-1.06,1.06),swing:clamp(p.vx/l,-.045,.045),len:l,until:tick+95};
    p.dash=0;say(s,'latch',tick);
   }
  }
 }
 if(s.rope){
  const rope=s.rope;
  if(input.jump||p.hurt||tick>=rope.until){s.rope=null;p.jumpBuffer=0;p.vy=Math.min(p.vy,-3.4);say(s,'release',tick);}
  else{
   rope.swing=clamp((rope.swing-Math.sin(rope.angle)*.012+input.dir*.014)*.985,-.070,.070);
   rope.angle=clamp(rope.angle+rope.swing,-1.21,1.21);
   s.target={x:THREAD_ANCHOR.x+Math.sin(rope.angle)*rope.len,y:THREAD_ANCHOR.y+Math.cos(rope.angle)*rope.len+17};
   p.jumpBuffer=0;
  }
 }
 if(p.grounded&&!s.folded&&!s.moth&&!s.mist&&!p.hurt&&!p.dash&&!s.rope&&input.dir&&p.y===520&&p.x>297&&p.x<880){
  s.charge=input.dir===s.route? Math.min(54,s.charge+1):1;s.route=input.dir;
 }else if(!s.rope){s.charge=Math.max(0,s.charge-5);}
 if(!s.curtainOpen&&!s.folded&&p.grounded&&!s.moth&&!s.mist&&s.charge>=35&&p.y===520&&input.dir===1&&p.x>=TRANSFER_CURTAIN[0]-23&&p.x<=TRANSFER_CURTAIN[0]+3){
  s.curtainOpen=true;say(s,'torn',tick);
 }
 if(p.grounded){s.beatBits=0;s.ringBits=0;}
 if(!p.grounded&&!p.hurt&&!p.dash&&!s.rope&&!s.folded&&!s.moth&&!s.mist){
  for(let i=0;i<BEAT_NOTES.length;i++){
   const n=BEAT_NOTES[i],mask=1<<i;
   if(Math.abs(p.x-n.x)>49||Math.abs(p.y-n.y)>50)continue;
   if(input.jump&&!(s.beatBits&mask)&&beatActive(tick,i)){
    s.beatBits|=mask;p.vy=-8.5;p.jumpBuffer=0;s.holdRiseUntil=tick+14;say(s,'beat',tick);
   }else if(input.attack&&!(s.ringBits&mask)){
    s.ringBits|=mask;s.bridge={when:tick+156,box:[n.x+30,n.y-16,103,9]};
    p.vy=Math.min(p.vy,-6.1);s.holdRiseUntil=tick+10;say(s,'ring',tick);
   }
   break;
  }
 }
}
export function mobilityAir(s:MobilityState,p:MobilityActor,hold:boolean,falling:number){
 if(!s.ready||!s.moth||p.hurt)return falling;
 if(hold&&overlaps(p,MOTH_DRAFT,20,7)&&!p.grounded){
  return Math.max(-5.9,Math.min(-1.4,falling-.81));
 }
 return hold?Math.min(1.6,falling):falling;
}
export function finishMobility(s:MobilityState,p:MobilityActor,tick:number,hurt:()=>void){
 if(!s.ready)return;
 if(s.moth&&!s.mothMark&&p.grounded&&p.y===MOTH_LEDGE[1]&&p.x>=MOTH_LEDGE[0]){s.mothMark=true;say(s,'mothMark',tick);}
 if(s.mist&&!s.mistMark&&p.x>MIST_GRILLE[0]+MIST_GRILLE[2]+9&&p.x<MIST_LEDGE[0]+MIST_LEDGE[2]&&Math.abs(p.y-MIST_LEDGE[1])<18){s.mistMark=true;say(s,'mistMark',tick);}
 if(s.target&&Math.hypot(p.x-s.target.x,p.y-s.target.y)>13){
  s.rope=null;s.target=null;say(s,'release',tick);
 }
 for(const fixture of TEST_FIXTURES){
  const field=fixture.id==='heat'?'heatDwell':'pressureDwell';
  if(s.ward===fixture.id||!overlaps(p,fixture.box,21,5)){s[field]=0;continue;}
  if(++s[field]>=34&&!p.invulnerable){s[field]=0;say(s,fixture.id==='heat'?'heatHit':'pressureHit',tick);hurt();}
 }
}
