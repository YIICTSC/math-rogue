import { useCallback,useEffect,useRef } from 'react';
import { audioService } from '../../../services/audioService';
import type { Adventure } from './state';
import type { BattleCue } from './battleFeedback';
import { heroVoiceFor, FrontierHeroVoiceSpeaker, unlockFrontierHeroVoice,type FrontierHeroVoice } from './frontierHeroVoice';
import { FRONTIER_BATTLE_SHOUTS } from './battleHeroVoicePlan';
import {battleVoiceSession,startBattleHeroCue,BATTLE_VOICE_CONTEXT,type BattleHeroVoiceSession,type BattleHeroVoiceHandle} from './battleHeroVoiceSchedule';
const enabled=()=>typeof document!=='undefined'&&!document.hidden&&audioService.canPlayConversationVoice();
// Do not let an unavailable/suspended OS audio context begin a cry after the
// cue: the real tap unlocks it. This check merely retries normal resume.
const canStart=()=>enabled()&&unlockFrontierHeroVoice()?.state==='running';
type VoiceWork={cancel:()=>void;handle?:BattleHeroVoiceHandle};

/** Warm the six fixed cries during exploration or between actions. Never
 * allow cold synthesis to claim an active cue or speak after its start window. */
export function useFrontierHeroVoiceRuntime(actorId:string|undefined,voice:FrontierHeroVoice|undefined,live:boolean,allowWarm:boolean,cue:BattleCue|null) {
 const profileKey=voice?JSON.stringify(voice):'';
 const sessionRef=useRef<BattleHeroVoiceSession|null>(null);
 const history=useRef<{id:string;session:BattleHeroVoiceSession}|null>(null);
 const work=useRef<VoiceWork|null>(null);
 const latest=useRef({cue,live,allowWarm});latest.current={cue,live,allowWarm};
 const stopWork=()=>{const active=work.current;work.current=null;active?.cancel()};
 useEffect(()=>{
  if(!actorId){history.current=null;return;}
  if(!voice?.enabled)return;
  const session=battleVoiceSession(new FrontierHeroVoiceSpeaker());
  const previous=history.current;
  // Settings changes cannot replay the active revision or reset its cadence.
  if(previous?.id===actorId){session.lastRevision=previous.session.lastRevision;session.lastAt=previous.session.lastAt;session.counts=previous.session.counts;}
  history.current={id:actorId,session};sessionRef.current=session;
  return ()=>{stopWork();session.speaker.dispose();if(sessionRef.current===session)sessionRef.current=null};
 },[actorId,profileKey]);
 useEffect(()=>{
  const session=sessionRef.current;
  if(!session||!voice?.enabled)return;
  const startWarm=()=>{
   if(!latest.current.allowWarm||!enabled()||session.ready.size===FRONTIER_BATTLE_SHOUTS.length)return;
   const controller=new AbortController(),{signal}=controller;
   const hide=()=>{if(document.hidden)controller.abort()};
   document.addEventListener('visibilitychange',hide);
   const current:VoiceWork={cancel:()=>{controller.abort();document.removeEventListener('visibilitychange',hide)}};
   work.current=current;
   void (async()=>{
    for(const phrase of FRONTIER_BATTLE_SHOUTS){
     if(signal.aborted||!enabled())break;
     if(session.ready.has(phrase))continue;
     if(await session.speaker.prepare(voice,phrase,signal,BATTLE_VOICE_CONTEXT)&&!signal.aborted)session.ready.add(phrase);
     else break;
    }
   })().catch(()=>{}).finally(()=>{document.removeEventListener('visibilitychange',hide);if(work.current===current)work.current=null});
  };
  if(cue&&live){
   stopWork();
   const controller=new AbortController(),handle=startBattleHeroCue(session,voice,cue,controller.signal,canStart);
   const hide=()=>{if(document.hidden)controller.abort()};document.addEventListener('visibilitychange',hide);
   const current:VoiceWork={handle,cancel:()=>{controller.abort();handle.cancel();document.removeEventListener('visibilitychange',hide)}};
   work.current=current;
   void handle.settled.then(()=>{document.removeEventListener('visibilitychange',hide);if(work.current===current){work.current=null;if(!latest.current.cue)startWarm()}});
  }else if(!cue&&live&&work.current?.handle?.playing()){
   // A continuing battle may finish only an already-started, warmed cry.
   // A new cue, result (live=false), exit or settings change stops it above.
   return;
  }else{stopWork();if(!cue)startWarm();}
 },[actorId,profileKey,cue?.revision,live,allowWarm]);
 // On iOS, actual gestures unlock the existing shared voice AudioContext.
 return useCallback(()=>{if(voice?.enabled&&audioService.canPlayConversationVoice())unlockFrontierHeroVoice()},[profileKey]);
}

/** Adventure engine uses its native BattleCue; other Frontier modes may pass
 * a cue derived only from their own actually accepted battle transitions. */
export function useFrontierHeroBattleVoice(adventure:Adventure|null,cue:BattleCue|null) {
 return useFrontierHeroVoiceRuntime(adventure?.id,adventure?heroVoiceFor(adventure.character):undefined,Boolean(adventure&&(adventure.delve?.encounter||cue?.ending)),Boolean(adventure&&adventure.fallenAt===null),cue);
}
