import {type Match,type Move} from './engine.ts';
import {HERO_SLUGS} from './roster.ts';

export type VoiceAction='ready'|'jump'|'attack'|'block'|'damage'|'super'|'assist'|'win'|'defeat';
export type VoiceCue={hero:number;action:VoiceAction;priority:number;side:0|1};
type Snapshot={phase:Match['phase'];event:number;fighters:{move:Move|null;age:number;y:number;hp:number;guard:boolean}[]};
export const voiceSnapshot=(s:Match):Snapshot=>({phase:s.phase,event:s.event.id,fighters:s.fighters.map(({move,age,y,hp,guard})=>({move,age,y,hp,guard}))});
const generated=new Set<VoiceAction>(['ready','jump','super','assist','win']);
const attackVariants=[[2,5],[1,2],[1,2],[2,5],[4,5],[4,5]];
const blockVariants=[[1,5],[1,2],[1,4],[1,3],[1,4],[1,3]];
const damageVariants=[[1,3],[1,5],[1,2],[1,5],[1,2],[1,2]];
export function voicePath(cue:VoiceCue,random=Math.random){
 const hero=HERO_SLUGS[cue.hero];if(!hero)return null;
 if(cue.hero>=6)return 'sfx/school-clash-voices/'+hero+'/'+cue.action+'.ogg';
 if(generated.has(cue.action))return 'sfx/school-clash-voices/'+hero+'/'+cue.action+'.ogg';
 const choices=cue.action==='attack'?attackVariants[cue.hero]:cue.action==='block'?blockVariants[cue.hero]:cue.action==='damage'?damageVariants[cue.hero]:[1,3];
 const index=Math.min(choices.length-1,Math.max(0,Math.floor(random()*choices.length)));
 return 'sfx/high-school-voices/'+hero.toUpperCase()+'/'+cue.action+'-'+choices[index]+'.ogg';
}
export function readyCue(s:Match):VoiceCue{return {hero:s.fighters[0].hero,side:0,action:'ready',priority:3};}
export class ClashVoicePlan{
 private cooldown=[-1000,-1000];
 private damageCooldown=[-1000,-1000];
 observe(before:Snapshot,after:Match):VoiceCue[]{
  const out:VoiceCue[]=[];
  const emit=(side:0|1,action:VoiceAction,priority:number,hero=after.fighters[side].hero)=>out.push({hero,side,action,priority});
  if(before.phase!==after.phase){
   if(after.phase==='ready')out.push(readyCue(after));
   if(after.phase==='round'&&after.winner!==2&&after.winner!==-1){const loser=(1-after.winner) as 0|1;if(after.fighters[loser].hp===0)emit(loser,'defeat',5);}
   if(after.phase==='result'&&after.winner!==2&&after.winner!==-1)emit(after.winner,'win',6);
  }
  if(before.phase!=='fight'||after.phase!=='fight')return out;
  for(const side of [0,1] as const){
   const b=before.fighters[side],f=after.fighters[side],move=f.move;
   const started=move!==null&&(move!==b.move||f.age<b.age);
   if(started&&move==='skill')emit(side,'super',4);
   else if(started&&move==='assist'){/* Pair-specific voices are sequenced by the match UI. */}
   else if(started&&(move==='light'||move==='heavy'||move==='throw')&&after.ticks-this.cooldown[side]>=70){this.cooldown[side]=after.ticks;emit(side,'attack',1);}
   else if(b.y===0&&f.y>0&&f.pose==='jump'&&after.ticks-this.cooldown[side]>=70){this.cooldown[side]=after.ticks;emit(side,'jump',1);}
   if(f.hp<b.hp&&after.ticks-this.damageCooldown[side]>=85){this.damageCooldown[side]=after.ticks;if(!f.guard)emit(side,'damage',1);}
  }
  if(after.event.id!==before.event&&(after.event.kind==='block'||after.event.kind==='parry')){
   const defender=after.event.kind==='parry'?after.event.side:(1-after.event.side) as 0|1;
   if(after.ticks-this.cooldown[defender]>=70){this.cooldown[defender]=after.ticks;emit(defender,'block',1);}
  }
  return out.sort((a,b)=>b.priority-a.priority||a.side-b.side);
 }
}
