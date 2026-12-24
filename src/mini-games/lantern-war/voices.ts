import {audioService}from'../../services/audioService';
import manifest from'./voiceManifest.json';
import type {BattleVoiceKind} from './battleVoiceLines';
import {battleVoiceClip} from './battleVoiceClips';
import type {LanternPlaybackClip} from './enemyGrowthVoices';
const clips=manifest as Record<string,{id:string;path:string;duration:number}>;
let token=0,serialGeneration=0,serialActive=0;let outstandingSpeech:Promise<boolean>|undefined;const spoken=new Set<string>();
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
export function playLanternBattleCues(cues:readonly LanternPlaybackClip[],key:string,stillActive=()=>true){
 if(!firstEvent(key)||!cues.length||serialActive||!stillActive()||!audioService.canPlayConversationVoice())return Promise.resolve(false);
 // A stopped HTMLAudio/WebAudio source may release its actual playback
 // promise on a later microtask or on a bounded WebAudio timer. Wait for
 // that cancelled prior generation before starting the next speaker.
 const previous=outstandingSpeech;
 const generation=++serialGeneration;serialActive=generation;
 const valid=()=>generation===serialGeneration&&stillActive()&&audioService.canPlayConversationVoice();
 const cancel=()=>{if(generation===serialGeneration){serialGeneration++;serialActive=0;}};
 const hidden=()=>{if(document.hidden)cancel();};
 if(typeof window!=='undefined')window.addEventListener('learning-rogue:sports-voice-muted',cancel);
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',hidden);
 const task=(async()=>{
 let played=false;
 try{
  if(previous)await new Promise<void>(resolve=>{
   let done=false;
   const finish=()=>{if(!done){done=true;clearTimeout(timer);resolve();}};
   const timer=setTimeout(finish,3000);
   void previous.then(finish,finish);
  });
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
 })();
 outstandingSpeech=task;
 const clear=()=>{if(outstandingSpeech===task)outstandingSpeech=undefined;};
 void task.then(clear,clear);
 return task;
}
/** Results start fresh, speak the result and every distinct level-up in
 * order. A repeat render cannot interrupt or replay a completed queue. */
export function playLanternResultCues(cues:readonly LanternPlaybackClip[],key:string,stillActive=()=>true){
 if(spoken.has(key))return Promise.resolve(false);
 stopLanternVoice();
 return playLanternBattleCues(cues,key,stillActive);
}
