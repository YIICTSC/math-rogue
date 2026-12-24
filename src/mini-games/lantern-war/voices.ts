import {audioService}from'../../services/audioService';
import manifest from'./voiceManifest.json';
import type {BattleVoiceKind} from './battleVoiceLines';
import {battleVoiceClip} from './battleVoiceClips';
import type {LanternPlaybackClip} from './enemyGrowthVoices';
const clips=manifest as Record<string,{id:string;path:string;duration:number}>;
let token=0,serialGeneration=0,serialActive=0;const spoken=new Set<string>();
function firstEvent(eventKey:string){if(spoken.has(eventKey))return false;spoken.add(eventKey);if(spoken.size>500)spoken.delete(spoken.values().next().value!);return true;}
export function stopLanternVoice(){token++;serialGeneration++;serialActive=0;audioService.stopLanternWarVoices();}
export function beginLanternBattleVoice(){stopLanternVoice();spoken.clear();}
export async function playLanternLine(speaker:string,text:string){stopLanternVoice();const clip=clips[speaker+'\n'+text];if(!clip||!audioService.canPlayConversationVoice())return false;return audioService.playLanternWarVoiceFile(clip.id);}
export function battleVoice(actor:string,kind:BattleVoiceKind,eventKey:string,ally?:string,technique?:string){
 if(!firstEvent(eventKey)||!audioService.canPlayConversationVoice())return;
 const clip=battleVoiceClip(actor,kind,ally,technique);
 if(clip)void audioService.playLanternWarVoiceFile(clip.id,true);
}

export async function playLanternSequence(lines:{speaker:string;text:string}[]){for(const line of lines){const expected=token+1;await playLanternLine(line.speaker,line.text);if(token!==expected)return false;}return true;}

/** One dry voice lane for an actual CombatStage event. Existing callers of
 * battleVoice retain their historical overlapping API; the game scene now
 * serializes speaker and target reactions, with no stale queued event. */
export async function playLanternBattleCues(cues:readonly LanternPlaybackClip[],key:string,stillActive=()=>true){
 if(!firstEvent(key)||!cues.length||serialActive||!stillActive()||!audioService.canPlayConversationVoice())return false;
 const generation=++serialGeneration;serialActive=generation;
 const valid=()=>generation===serialGeneration&&stillActive()&&audioService.canPlayConversationVoice();
 const cancel=()=>{if(generation===serialGeneration){serialGeneration++;serialActive=0;}};
 const hidden=()=>{if(document.hidden)cancel();};
 if(typeof window!=='undefined')window.addEventListener('learning-rogue:sports-voice-muted',cancel);
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',hidden);
 let played=false;
 try{
  for(const cue of cues){
   if(!valid())return false;
   // This service resolves only after the actual clip ends (HTMLAudio, or
   // WebAudio duration). Long approved enemy lines are not chopped at 1.6s.
   const completed=await audioService.playLanternWarVoiceFile(cue.id,false);
   if(!valid())return false;
   if(completed)played=true;
  }
  return played;
 }finally{
  if(typeof window!=='undefined')window.removeEventListener('learning-rogue:sports-voice-muted',cancel);
  if(typeof document!=='undefined')document.removeEventListener('visibilitychange',hidden);
  if(serialActive===generation)serialActive=0;
 }
}
/** Results start fresh, speak the result and every distinct level-up in
 * order. A repeat render cannot interrupt or replay a completed queue. */
export function playLanternResultCues(cues:readonly LanternPlaybackClip[],key:string,stillActive=()=>true){
 if(spoken.has(key))return Promise.resolve(false);
 stopLanternVoice();
 return playLanternBattleCues(cues,key,stillActive);
}
