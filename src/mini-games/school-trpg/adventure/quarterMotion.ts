import { battleCueDelay, type BattleArt, type BattleCue, type BattlePoint } from './battleFeedback';

type XY = { x:number;y:number };
export type MotionSample={time:number;x:number;y:number;flash:number;opacity:number};
type Clip={ start:number; duration:number; x:number;y:number; kind:'lunge'|'hit'|'move' };
export const actorKey=(point:BattlePoint)=>point.side==='foe'?'foe/'+point.index:point.side==='party'?'party/'+point.id:'hero';
const melee=new Set<BattleArt>(['slash','thrust','crush','riposte','breach','whirlwind','shadowStrike','faultLine','galePike']);
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const envelope=(u:number,peak:number)=>u<0||u>1?0:u<peak?u/peak:(1-u)/(1-peak);
export function quarterHitDelay(art:BattleArt,from:XY,to:XY){
  return from.x===to.x&&from.y===to.y?0:melee.has(art)?90:110;
}

// Each cue is a timeline, not a data-attribute animation. More than one hit on
// the same actor therefore still produces a response, and different targets
// of a shared strike each react separately.
export function quarterMotionPlan(cue:BattleCue, point:(p:BattlePoint)=>XY){
  const clips=new Map<string,Clip[]>(), attacks=new Set<string>();
  const add=(key:string,clip:Clip)=>{const list=clips.get(key)??[];list.push(clip);clips.set(key,list);};
  for(const [i,e] of cue.events.entries()){
    const from=point(e.from),to=point(e.to),actor=actorKey(e.from),target=actorKey(e.to);
    const delay=battleCueDelay(cue,i);
    const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
    const hitDelay=quarterHitDelay(e.art,from,to);
    if(e.outcome==='move'||e.outcome==='push'){
      // Actor is already rendered at the destination. Track back to its
      // recorded departure until this event, then traverse that exact path.
      add(target,{start:delay,duration:180,x:-dx,y:-dy,kind:'move'});continue;
    }
    const action=actor+'/'+e.art;
    if(actor!==target&&!attacks.has(action)){
      const strength=melee.has(e.art)?Math.min(.6,46/length):Math.min(.12,12/length);
      add(actor,{start:delay,duration:melee.has(e.art)?210:170,x:dx*strength,y:dy*strength,kind:'lunge'});
      attacks.add(action);
    }
    if((e.hp??0)<0||e.outcome==='block'){
      const strength=Math.min(1,11/length);
      add(target,{start:delay+hitDelay,duration:176,x:dx*strength,y:dy*strength,kind:'hit'});
    }
  }
  return clips;
}

export function quarterMotionSamples(clips:readonly Clip[],duration:number,down:boolean,reduced:boolean):MotionSample[]{
  const hitEnd=clips.filter(c=>c.kind==='hit').reduce((n,c)=>Math.max(n,c.start+110),0);
  const times=new Set([0,duration,...clips.flatMap(c=>[Math.min(duration,c.start),Math.min(duration,c.start+c.duration*.43),Math.min(duration,c.start+c.duration)])]);
  for(let i=16;i<duration;i+=16)times.add(i);
  return [...times].sort((a,b)=>a-b).map(time=>{
    let x=0,y=0,flash=0;
    for(const clip of clips){
      const u=(time-clip.start)/clip.duration;
      const amount=clip.kind==='move'?1-clamp(u,0,1):envelope(u,clip.kind==='hit'?.23:.43);
      if(!reduced){x+=clip.x*amount;y+=clip.y*amount;}
      if(clip.kind==='hit')flash=Math.max(flash,envelope(u,.23));
    }
    return {time,x,y,flash,opacity:down?1-clamp((time-hitEnd)/Math.max(80,Math.min(200,duration-hitEnd)),0,1):1};
  });
}

// Number labels stagger independently; the spell itself remains centered.
export function quarterPopupSlot(cue:BattleCue,index:number){
  const event=cue.events[index];
  if(!event||(!event.hp&&event.outcome!=='miss'))return {x:0,y:0};
  const actor=actorKey(event.to),time=battleCueDelay(cue,index);
  let count=0;
  for(let i=0;i<index;i++){
    const prior=cue.events[i];
    if((prior.hp||prior.outcome==='miss')&&actorKey(prior.to)===actor&&time-battleCueDelay(cue,i)<280)count++;
  }
  return {x:count===0?0:(count%2===1?1:-1)*Math.min(48,Math.ceil(count/2)*22),y:-Math.min(28,count*9)};
}
