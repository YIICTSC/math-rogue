import type { BattleCue } from './battleFeedback';
import type { FrontierHeroVoice,FrontierHeroVoiceSpeaker } from './frontierHeroVoice';
import { battleHeroShout,battleHeroVoiceCandidate,type BattleVoiceKind,type FrontierBattleShout } from './battleHeroVoicePlan';
import { BATTLE_VOICE_CONTEXT } from './battleHeroVoicePcm';
export {BATTLE_VOICE_CONTEXT} from './battleHeroVoicePcm';
export const HERO_BATTLE_VOICE_COOLDOWN_MS=1100;
export const HERO_BATTLE_VOICE_MAX_PLAY_MS=1100;
const MIN_START_REMAINING_MS=200;
export type BattleHeroVoiceOutput=Pick<FrontierHeroVoiceSpeaker,'speak'|'prepare'|'dispose'>;
export type BattleHeroVoiceSession={speaker:BattleHeroVoiceOutput;lastRevision?:number;lastAt:number;counts:Partial<Record<BattleVoiceKind,number>>;ready:Set<FrontierBattleShout>};
export function battleVoiceSession(speaker:BattleHeroVoiceOutput):BattleHeroVoiceSession {
 return {speaker,lastAt:-Infinity,counts:{},ready:new Set()};
}
export type BattleHeroVoiceHandle={cancel:()=>void;playing:()=>boolean;settled:Promise<void>};
const idle=():BattleHeroVoiceHandle=>({cancel:()=>{},playing:()=>false,settled:Promise.resolve()});
/** A new cue, defeat/victory, exit, or settings change aborts the owned voice.
 * Never begin cold synthesis. Once a warmed cry starts within the actual cue,
 * a continuing battle may finish its last syllable, for at most 1.1 seconds. */
export function startBattleHeroCue(session:BattleHeroVoiceSession,voice:FrontierHeroVoice,cue:BattleCue,signal:AbortSignal,allowed:()=>boolean,now=()=>performance.now(),scheduler={set:(f:()=>void,ms:number)=>globalThis.setTimeout(f,ms),clear:(id:ReturnType<typeof setTimeout>)=>globalThis.clearTimeout(id)}):BattleHeroVoiceHandle {
 if(session.lastRevision===cue.revision||signal.aborted)return idle();
 session.lastRevision=cue.revision;
 const candidate=battleHeroVoiceCandidate(cue);
 if(!candidate||!voice.enabled)return idle();
 const count=session.counts[candidate.kind]??0;
 session.counts[candidate.kind]=count+1;
 const line=battleHeroShout(candidate,count);
 if(!line||!session.ready.has(line)||candidate.delay>cue.duration-MIN_START_REMAINING_MS)return idle();
 const controller=new AbortController(),inner=controller.signal,opened=now();
 let started=false,done=false,resolveSettled!:()=>void;
 const settled=new Promise<void>(resolve=>{resolveSettled=resolve});
 const finish=(abort=true)=>{
  if(done)return;
  done=true;scheduler.clear(timer);scheduler.clear(deadline);signal.removeEventListener('abort',cancel);
  if(abort)controller.abort();resolveSettled();
 };
 const cancel=()=>finish();
 const timer=scheduler.set(()=>{
  if(signal.aborted||inner.aborted||!allowed()||now()-opened>cue.duration-MIN_START_REMAINING_MS||now()-session.lastAt<HERO_BATTLE_VOICE_COOLDOWN_MS){finish();return;}
  session.lastAt=now();started=true;
  // This is a prepared clip. The real speaker still checks global mute,
  // selected profile and AbortSignal before creating its AudioBufferSource.
  void session.speaker.speak(voice,line,inner,BATTLE_VOICE_CONTEXT).then(()=>finish(false),()=>finish());
 },candidate.delay);
 const deadline=scheduler.set(()=>finish(),cue.ending?Math.min(cue.duration,candidate.delay+HERO_BATTLE_VOICE_MAX_PLAY_MS):candidate.delay+HERO_BATTLE_VOICE_MAX_PLAY_MS);
 signal.addEventListener('abort',cancel,{once:true});
 return {cancel,playing:()=>started&&!done,settled};
}
