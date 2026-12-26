import {useCallback,useEffect,useRef,useState} from 'react';
import {audioService} from '../../services/audioService';
import {IslandResidentChibiSpeaker,playIslandResidentChibi,primeIslandResidentVoice,type IslandChibiProfile,type IslandResidentUtterance} from './islandResidentChibi';
export type IslandResidentVoiceState='idle'|'preparing'|'speaking'|'muted'|'unavailable';

/** Own the active utterance (generation and playback), never an entire dialogue. */
export function useIslandResidentVoice(enabled:boolean){
 const [state,setState]=useState<IslandResidentVoiceState>('idle');
 const enabledRef=useRef(enabled);enabledRef.current=enabled;
 const engine=useRef<IslandResidentChibiSpeaker|null>(null);
 const active=useRef<{controller:AbortController,rendering:boolean}|null>(null);
 const cancel=useCallback(()=>{
  const job=active.current;active.current=null;
  if(job){job.controller.abort();if(job.rendering){engine.current?.dispose();engine.current=null;}}
 },[]);
 const stop=useCallback(()=>{cancel();setState(enabledRef.current?'idle':'muted');},[cancel]);
 const play=useCallback((profile:IslandChibiProfile,line:IslandResidentUtterance)=>{
  cancel();
  if(!enabledRef.current||document.hidden||!audioService.canPlayConversationVoice()){setState('muted');return;}
  primeIslandResidentVoice();
  const job={controller:new AbortController(),rendering:true};active.current=job;
  setState('preparing');
  void (async()=>{
   try{
    const speaker=engine.current??=new IslandResidentChibiSpeaker();
    const clip=await speaker.render(profile,line,job.controller.signal);job.rendering=false;
    if(active.current!==job||job.controller.signal.aborted)return;
    if(!enabledRef.current||document.hidden||!audioService.canPlayConversationVoice()){setState('muted');return;}
    if(!clip){setState('unavailable');return;}
    setState('speaking');
    const success=await playIslandResidentChibi(clip,job.controller.signal);
    if(active.current===job&&!job.controller.signal.aborted)setState(success?'idle':enabledRef.current&&audioService.canPlayConversationVoice()?'unavailable':'muted');
   }catch{if(active.current===job&&!job.controller.signal.aborted)setState('unavailable');}
   finally{if(active.current===job)active.current=null;}
  })();
 },[cancel]);
 useEffect(()=>{if(!enabled)stop();},[enabled,stop]);
 useEffect(()=>{
  const silence=()=>{if(active.current&&(!enabledRef.current||document.hidden||!audioService.canPlayConversationVoice())){cancel();setState('muted');}};
  const hide=()=>{if(active.current){cancel();setState('muted');}};
  const timer=setInterval(silence,75);
  window.addEventListener('learning-rogue:sports-voice-muted',silence);document.addEventListener('visibilitychange',silence);window.addEventListener('pagehide',hide);
  return ()=>{clearInterval(timer);window.removeEventListener('learning-rogue:sports-voice-muted',silence);document.removeEventListener('visibilitychange',silence);window.removeEventListener('pagehide',hide);cancel();engine.current?.dispose();engine.current=null;};
 },[cancel]);
 return {state,play,stop};
}
