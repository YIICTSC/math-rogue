import { battleCueDelay, type BattleArt, type BattleCue, type BattleEvent } from './battleFeedback';

export type BattleVoiceKind = 'strike'|'cast'|'guard'|'hurt'|'evade';
// Short, authored Japanese cries for the fictional Frontier protagonist only.
// This bank is small enough to prepare locally with ChibiTTS before combat.
export const FRONTIER_BATTLE_SHOUTS = ['はっ！','せいっ！','いけっ！','ひびけ！','まだだ！','くっ！'] as const;
export type FrontierBattleShout = typeof FRONTIER_BATTLE_SHOUTS[number];
const castArts: ReadonlySet<BattleArt> = new Set(['arcane','wind','shock','fire','snare','frostLattice','cometfall','prismBolt','stormCircle','kilnBurst','archiveRay','tideWard','command']);
const guardArts: ReadonlySet<BattleArt> = new Set(['guard','heal','secondWind']);
const specialStrike: ReadonlySet<BattleArt> = new Set(['riposte','breach','whirlwind','shadowStrike','faultLine','galePike','splitArrow']);
const relevant = (event:BattleEvent) => !event.escort && event.outcome!=='move' && event.outcome!=='push';
export type BattleVoiceCandidate = {kind:BattleVoiceKind;index:number;delay:number;special:boolean};

// A cue may contain AOE hits, several foes/companions, and counterattacks.
// Prefer the actual protagonist's action; never voice a companion or foe.
export function battleHeroVoiceCandidate(cue:BattleCue):BattleVoiceCandidate|undefined {
 const own=cue.events.findIndex(event=>relevant(event)&&event.from.side==='hero');
 if(own>=0){
  const event=cue.events[own];
  const kind=guardArts.has(event.art)?'guard':castArts.has(event.art)?'cast':'strike';
  return {kind,index:own,delay:Math.max(0,battleCueDelay(cue,own)),special:specialStrike.has(event.art)||(kind==='cast'&&event.art!=='arcane'&&event.art!=='wind')};
 }
 const hurt=cue.events.findIndex(event=>relevant(event)&&event.from.side==='foe'&&event.to.side==='hero'&&(event.hp??0)<0&&event.outcome!=='block');
 if(hurt>=0)return {kind:'hurt',index:hurt,delay:Math.max(0,battleCueDelay(cue,hurt)+110),special:false};
 const evade=cue.events.findIndex(event=>relevant(event)&&event.from.side==='foe'&&event.to.side==='hero'&&event.outcome==='miss');
 if(evade>=0)return {kind:'evade',index:evade,delay:Math.max(0,battleCueDelay(cue,evade)+70),special:false};
 return undefined;
}

// Normal attacks are voiced on the first, fourth, seventh... eligible action.
// Special techniques may use a cry more often, subject to the same cooldown.
// Counters are per category/session rather than Math.random, so UI rerenders
// or one multi-hit attack never change the sequence or replay a voice.
export function battleHeroShout(candidate:BattleVoiceCandidate,ordinal:number):FrontierBattleShout|undefined {
 if(!candidate.special&&ordinal%3!==0)return undefined;
 const variation=Math.floor(ordinal/3)+(candidate.special?ordinal%3:0);
 switch(candidate.kind){
  case 'strike': return FRONTIER_BATTLE_SHOUTS[variation%2];
  case 'cast': return FRONTIER_BATTLE_SHOUTS[2+variation%2];
  case 'guard': return 'まだだ！';
  case 'hurt': return 'くっ！';
  case 'evade': return 'はっ！';
 }
}
